#!/usr/bin/env python3
"""Materialise one generated image from the approved Google Drive staging folder."""

from __future__ import annotations

import argparse
import fnmatch
import hashlib
import io
import json
import logging
import re
import sys
from pathlib import Path
from typing import Any

import google.auth
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT / "generated-assets" / "config.json"
MAX_LIST_PAGES = 100
PAGE_SIZE = 100
METADATA_FIELDS = "id,mimeType,size,parents,trashed,sha256Checksum"
SHA256_PATTERN = re.compile(r"[0-9a-f]{64}")


class MaterialisationError(ValueError):
    """An explicitly safe, non-sensitive diagnostic."""


DRIVE_READONLY_SCOPE = "https://www.googleapis.com/auth/drive.readonly"


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def require_mapping(value: Any, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise MaterialisationError(f"{label} must be an object.")
    return value


def resolve_destination(
    destination: str,
    allowed_roots: list[str],
    allowed_patterns: list[str],
) -> Path:
    candidate = Path(destination)
    if candidate.is_absolute() or ".." in candidate.parts:
        raise MaterialisationError("Destination must be a repository-relative path without '..'.")

    normalised = candidate.as_posix()
    root_allowed = any(normalised.startswith(root) for root in allowed_roots)
    pattern_allowed = any(fnmatch.fnmatchcase(normalised, pattern) for pattern in allowed_patterns)
    if not root_allowed and not pattern_allowed:
        raise MaterialisationError("Destination is outside approved generated-asset destinations.")
    if candidate.suffix.lower() != ".webp":
        raise MaterialisationError("Generated assets must materialise as .webp files.")

    absolute = (ROOT / candidate).resolve()
    if ROOT not in absolute.parents:
        raise MaterialisationError("Destination resolves outside the repository.")
    return absolute


def drive_service():
    credentials, _ = google.auth.default(scopes=[DRIVE_READONLY_SCOPE])
    return build("drive", "v3", credentials=credentials, cache_discovery=False)


def source_identity(manifest: dict[str, Any], config: dict[str, Any]) -> tuple[str, str | None, int | None]:
    source = require_mapping(manifest.get("source"), "source")
    if source.get("provider") != "google-drive":
        raise MaterialisationError("source.provider must be 'google-drive'.")
    version = manifest.get("schemaVersion")
    if type(version) is not int or version not in (1, 2):
        raise MaterialisationError("Unsupported generated-asset manifest schemaVersion.")
    if version == 1:
        file_id = source.get("fileId")
        if not isinstance(file_id, str) or not file_id.strip():
            raise MaterialisationError("source.fileId is required for legacy manifests.")
        return file_id.strip(), None, None
    if set(source) != {"provider", "sha256", "bytes"} or set(manifest) != {
        "schemaVersion", "source", "destination", "transform", "revision"
    }:
        raise MaterialisationError("Schema 2 requires only the documented content-addressed fields.")
    if type(manifest["revision"]) is not int or manifest["revision"] < 1:
        raise MaterialisationError("revision must be a positive integer.")
    if set(require_mapping(manifest["transform"], "transform")) - {"maxWidth", "maxHeight", "quality"}:
        raise MaterialisationError("Schema 2 transform has unsupported fields.")
    digest = source["sha256"]
    size = source["bytes"]
    if not isinstance(digest, str) or not SHA256_PATTERN.fullmatch(digest):
        raise MaterialisationError("source.sha256 must be a lowercase SHA-256 hex digest.")
    if type(size) is not int or not 0 < size <= int(config["maxSourceBytes"]):
        raise MaterialisationError("source.bytes must be an integer within the source size limit.")
    return "", digest, size


def metadata_size(metadata: dict[str, Any]) -> int:
    raw = metadata.get("size")
    if not isinstance(raw, str) or not re.fullmatch(r"[0-9]+", raw):
        raise MaterialisationError("Drive source size is missing or invalid.")
    return int(raw)


def validate_metadata(metadata, config, expected_id, manifest, digest=None, size=None):
    if metadata.get("id") != expected_id:
        raise MaterialisationError("Drive source identity changed.")
    if metadata.get("trashed") is not False:
        raise MaterialisationError("Drive source is trashed or has unknown trash status.")
    if metadata.get("parents") != [str(config["stagingFolderId"])]:
        raise MaterialisationError("Drive source is not directly inside the approved staging folder.")
    if metadata.get("mimeType") not in config["allowedMimeTypes"]:
        raise MaterialisationError("Unsupported source MIME type.")
    actual_size = metadata_size(metadata)
    if not 0 < actual_size <= int(config["maxSourceBytes"]):
        raise MaterialisationError("Source size is outside the configured limit.")
    if digest is not None:
        if metadata.get("sha256Checksum") != digest or actual_size != size:
            raise MaterialisationError("Drive source checksum or size changed.")
    elif manifest.get("expectedSourceName") and metadata.get("name") != manifest["expectedSourceName"]:
        raise MaterialisationError("Legacy source name does not match the manifest.")
    return actual_size


def lookup_content_address(service, config, digest, size):
    # No name lookup, recursive search, broad fallback or unrelated-media downloads.
    folder = str(config["stagingFolderId"])
    if not re.fullmatch(r"[A-Za-z0-9_-]+", folder):
        raise MaterialisationError("Invalid staging folder configuration.")
    matches = []
    token = None
    seen_tokens = set()
    for _ in range(MAX_LIST_PAGES):
        args = {
            "q": f"'{folder}' in parents and trashed = false",
            "fields": f"nextPageToken,incompleteSearch,files({METADATA_FIELDS})",
            "pageSize": PAGE_SIZE,
            "spaces": "drive",
            "corpora": "user",
            "supportsAllDrives": True,
            "includeItemsFromAllDrives": True,
        }
        if token:
            args["pageToken"] = token
        page = service.files().list(**args).execute()
        if page.get("incompleteSearch"):
            raise MaterialisationError("Drive staging search was incomplete.")
        children = page.get("files", [])
        if not isinstance(children, list):
            raise MaterialisationError("Drive staging search returned invalid metadata.")
        for entry in children:
            # A matching-size eligible binary without a checksum might be the source or a
            # duplicate. Fail closed rather than downloading it to determine identity.
            if entry.get("mimeType") not in config["allowedMimeTypes"]:
                continue
            if metadata_size(entry) != size:
                continue
            checksum = entry.get("sha256Checksum")
            if not isinstance(checksum, str) or not SHA256_PATTERN.fullmatch(checksum):
                raise MaterialisationError("An eligible staging candidate lacks a usable SHA-256 checksum.")
            if checksum == digest:
                validate_metadata(entry, config, entry.get("id"), {}, digest, size)
                if not isinstance(entry.get("id"), str) or not entry["id"]:
                    raise MaterialisationError("Drive source identity is missing.")
                matches.append(entry)
                if len(matches) > 1:
                    raise MaterialisationError("Multiple staging sources match the requested content.")
        token = page.get("nextPageToken")
        if not token:
            if len(matches) != 1:
                raise MaterialisationError("No unique staging source matches the requested content.")
            return matches[0]
        if not isinstance(token, str) or token in seen_tokens:
            raise MaterialisationError("Drive staging pagination did not advance.")
        seen_tokens.add(token)
    raise MaterialisationError("Drive staging search exceeded its page limit.")


class BoundedBuffer(io.BytesIO):
    def __init__(self, limit):
        super().__init__()
        self.limit = limit

    def write(self, data):
        if self.tell() + len(data) > self.limit:
            raise MaterialisationError("Downloaded source exceeds its declared size.")
        return super().write(data)


def retrieve_source(service, config, manifest, identity):
    file_id, digest, size = identity
    try:
        matched = None
        if digest is not None:
            matched = lookup_content_address(service, config, digest, size)
            file_id = matched["id"]
        fields = METADATA_FIELDS if digest is not None else "id,name,mimeType,size,parents,trashed"
        metadata = service.files().get(
            fileId=file_id, fields=fields, supportsAllDrives=True
        ).execute()
        declared_size = validate_metadata(metadata, config, file_id, manifest, digest, size)
        if matched is not None and any(metadata.get(key) != matched.get(key) for key in METADATA_FIELDS.split(",")):
            raise MaterialisationError("Drive source metadata changed between search and retrieval.")
        request = service.files().get_media(fileId=file_id, supportsAllDrives=True)
        buffer = BoundedBuffer(declared_size)
        downloader = MediaIoBaseDownload(buffer, request, chunksize=1024 * 1024)
        for _ in range((declared_size + 1024 * 1024 - 1) // (1024 * 1024) + 1):
            _, done = downloader.next_chunk()
            if done:
                break
        else:
            raise MaterialisationError("Drive download exceeded its chunk limit.")
        payload = buffer.getvalue()
        if len(payload) != declared_size:
            raise MaterialisationError("Downloaded source size does not match Drive metadata.")
        if digest is not None and hashlib.sha256(payload).hexdigest() != digest:
            raise MaterialisationError("Downloaded source checksum does not match the manifest.")
        # Check metadata after media retrieval too: folder moves, trash and replacements
        # can occur after the pre-download validation.
        final_metadata = service.files().get(
            fileId=file_id, fields=fields, supportsAllDrives=True
        ).execute()
        validate_metadata(final_metadata, config, file_id, manifest, digest, size)
        if any(final_metadata.get(key) != metadata.get(key) for key in fields.split(",")):
            raise MaterialisationError("Drive source metadata changed during retrieval.")
        return payload
    except MaterialisationError:
        raise
    except Exception:
        # HTTP errors may include private request URIs, identifiers or response bodies.
        raise MaterialisationError("Drive metadata or media retrieval failed; inspect the restricted staging setup privately.") from None


def encode_image(
    payload: bytes,
    transform: dict[str, Any],
    max_output_bytes: int,
) -> tuple[bytes, int, int]:
    max_width = int(transform.get("maxWidth", 1600))
    max_height = int(transform.get("maxHeight", 1600))
    quality = int(transform.get("quality", 88))

    if max_width <= 0 or max_height <= 0:
        raise MaterialisationError("maxWidth and maxHeight must be positive.")
    if not 1 <= quality <= 100:
        raise MaterialisationError("quality must be between 1 and 100.")

    with Image.open(io.BytesIO(payload)) as image:
        image.verify()

    with Image.open(io.BytesIO(payload)) as image:
        image.load()
        image.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)

        if image.mode not in {"RGB", "RGBA"}:
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")

        buffer = io.BytesIO()
        image.save(buffer, "WEBP", quality=quality, method=6)
        width, height = image.size

    output = buffer.getvalue()
    if len(output) > max_output_bytes:
        raise MaterialisationError("Materialised output is outside the configured size limit.")
    with Image.open(io.BytesIO(output)) as image:
        image.verify()
    return output, width, height


def transform_image(payload, destination, transform, max_output_bytes):
    output, width, height = encode_image(payload, transform, max_output_bytes)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(output)
    return width, height, len(output)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--receipt-file")
    args = parser.parse_args()

    config = load_json(CONFIG_PATH)
    if config.get("schemaVersion") != 1:
        raise MaterialisationError("Unsupported generated-assets config schemaVersion.")

    manifest_path = (ROOT / args.manifest).resolve()
    if ROOT not in manifest_path.parents:
        raise MaterialisationError("Manifest path resolves outside the repository.")
    manifest = load_json(manifest_path)
    identity = source_identity(manifest, config)

    destination_value = str(manifest.get("destination") or "").strip()
    if not destination_value:
        raise MaterialisationError("destination is required.")
    destination = resolve_destination(
        destination_value,
        [str(value) for value in config["allowedDestinationRoots"]],
        [str(value) for value in config.get("allowedDestinationPatterns", [])],
    )

    transform = require_mapping(manifest.get("transform", {}), "transform")

    logging.disable(logging.CRITICAL)
    service = drive_service()
    payload = retrieve_source(service, config, manifest, identity)
    width, height, output_size = transform_image(
        payload,
        destination,
        transform,
        int(config["maxOutputBytes"]),
    )

    relative_destination = destination.relative_to(ROOT).as_posix()
    result = {
        "schemaVersion": manifest["schemaVersion"],
        "width": width,
        "height": height,
        "outputBytes": output_size,
    }
    print(json.dumps(result, indent=2))

    if args.receipt_file:
        receipt_path = Path(args.receipt_file)
        receipt_path.parent.mkdir(parents=True, exist_ok=True)
        receipt_path.write_text(relative_destination + "\n", encoding="utf-8")


def cli():
    try:
        main()
    except MaterialisationError as error:
        print(f"Materialisation failed: {error}", file=sys.stderr)
        raise SystemExit(1) from None
    except Exception:
        print("Materialisation failed; check the manifest, image and restricted staging setup privately.", file=sys.stderr)
        raise SystemExit(1) from None


if __name__ == "__main__":
    cli()
