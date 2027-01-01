"""Offline tests: synthetic IDs and pixels only; never contact Google Drive."""
import contextlib
import hashlib
import io
import json
import sys
import unittest
from unittest.mock import Mock, patch

from PIL import Image

# Tests use the actual module; the workflow installs its normal dependencies.
import materialise_drive_asset as materialiser


class FakeDownload:
    def __init__(self, buffer, request, chunksize):
        self.buffer = buffer
        self.request = request

    def next_chunk(self):
        if isinstance(self.request, Exception):
            raise self.request
        self.buffer.write(self.request)
        return None, True


class MaterialiserTests(unittest.TestCase):
    def setUp(self):
        self.config = {
            "schemaVersion": 1, "stagingFolderId": "synthetic-folder",
            "allowedMimeTypes": ["image/png", "image/jpeg", "image/webp"],
            "maxSourceBytes": 100000, "maxOutputBytes": 100000,
            "allowedDestinationRoots": ["public/assets/generated/"],
        }
        image = io.BytesIO()
        Image.new("RGB", (30, 20), "blue").save(image, "PNG")
        self.payload = image.getvalue()
        self.digest = hashlib.sha256(self.payload).hexdigest()
        self.manifest = {
            "schemaVersion": 2,
            "source": {"provider": "google-drive", "sha256": self.digest, "bytes": len(self.payload)},
            "destination": "public/assets/generated/mock.webp",
            "transform": {"maxWidth": 15, "maxHeight": 10, "quality": 88},
            "revision": 1,
        }
        self.metadata = {
            "id": "synthetic-file", "mimeType": "image/png",
            "size": str(len(self.payload)), "parents": ["synthetic-folder"],
            "trashed": False, "sha256Checksum": self.digest,
        }
        self.files = Mock()
        self.service = Mock()
        self.service.files.return_value = self.files
        self.files.list.return_value.execute.return_value = {"files": [self.metadata]}
        self.files.get.return_value.execute.return_value = self.metadata
        self.files.get_media.return_value = self.payload
        self.download = patch.object(materialiser, "MediaIoBaseDownload", FakeDownload)
        self.download.start()
        self.addCleanup(self.download.stop)

    def retrieve(self, manifest=None):
        manifest = manifest or self.manifest
        identity = materialiser.source_identity(manifest, self.config)
        return materialiser.retrieve_source(self.service, self.config, manifest, identity)

    def fail_without_download(self, match):
        with self.assertRaisesRegex(materialiser.MaterialisationError, match):
            self.retrieve()
        self.files.get_media.assert_not_called()

    def test_v2_success_minimal_metadata_and_scope(self):
        self.assertEqual(self.retrieve(), self.payload)
        args = self.files.list.call_args.kwargs
        self.assertEqual(args["q"], "'synthetic-folder' in parents and trashed = false")
        self.assertEqual(args["corpora"], "user")
        self.assertNotIn("name", args["fields"])
        self.assertIn("sha256Checksum", args["fields"])
        self.files.get_media.assert_called_once_with(fileId="synthetic-file", supportsAllDrives=True)
        self.assertEqual(self.files.get.call_count, 2)

    def test_legacy_compatibility(self):
        self.metadata["name"] = "synthetic-name.png"
        old = dict(self.manifest, schemaVersion=1,
                   source={"provider": "google-drive", "fileId": "synthetic-file"},
                   expectedSourceName="synthetic-name.png")
        self.assertEqual(self.retrieve(old), self.payload)
        self.files.list.assert_not_called()
        self.files.get_media.assert_called_once()

    def test_legacy_wrong_name_redacted_pre_download(self):
        self.metadata["name"] = "PRIVATE-NAME"
        old = dict(self.manifest, schemaVersion=1,
                   source={"provider": "google-drive", "fileId": "synthetic-file"},
                   expectedSourceName="EXPECTED-PRIVATE-NAME")
        with self.assertRaisesRegex(materialiser.MaterialisationError, "Legacy source name") as failure:
            self.retrieve(old)
        self.assertNotIn("PRIVATE-NAME", str(failure.exception))
        self.files.get_media.assert_not_called()

    def test_wrong_parent(self):
        self.metadata["parents"] = ["other"]
        self.fail_without_download("approved staging folder")

    def test_trashed(self):
        self.metadata["trashed"] = True
        self.fail_without_download("trashed")

    def test_wrong_size(self):
        self.metadata["size"] = str(len(self.payload) + 1)
        self.fail_without_download("No unique")

    def test_wrong_hash(self):
        self.metadata["sha256Checksum"] = "f" * 64
        self.fail_without_download("No unique")

    def test_missing_checksum(self):
        self.metadata.pop("sha256Checksum")
        self.fail_without_download("lacks a usable SHA-256")

    def test_wrong_mime(self):
        self.metadata["mimeType"] = "application/vnd.google-apps.shortcut"
        self.fail_without_download("No unique")

    def test_duplicate_matches_across_pages(self):
        self.files.list.return_value.execute.side_effect = [
            {"files": [self.metadata], "nextPageToken": "next"},
            {"files": [dict(self.metadata, id="duplicate")]},
        ]
        self.fail_without_download("Multiple")

    def test_pagination_with_empty_page_and_unrelated_source(self):
        self.files.list.return_value.execute.side_effect = [
            {"files": [], "nextPageToken": "next"},
            {"files": [dict(self.metadata, id="unrelated", sha256Checksum="f"*64),
                       self.metadata]},
        ]
        self.assertEqual(self.retrieve(), self.payload)
        self.assertEqual(self.files.list.call_args.kwargs["pageToken"], "next")
        self.files.get_media.assert_called_once_with(fileId="synthetic-file", supportsAllDrives=True)

    def test_pagination_limit_and_stalled_token(self):
        self.files.list.return_value.execute.return_value = {"files": [], "nextPageToken": "repeat"}
        self.fail_without_download("did not advance")
        self.files.list.reset_mock()
        self.files.list.return_value.execute.side_effect = [{"nextPageToken": str(i)} for i in range(3)]
        with patch.object(materialiser, "MAX_LIST_PAGES", 3):
            self.fail_without_download("page limit")

    def test_incomplete_listing(self):
        self.files.list.return_value.execute.return_value = {"files": [self.metadata], "incompleteSearch": True}
        self.fail_without_download("incomplete")

    def test_metadata_drift_pre_download(self):
        self.files.get.return_value.execute.return_value = dict(self.metadata, mimeType="image/jpeg")
        self.fail_without_download("metadata changed")

    def test_metadata_drift_post_download(self):
        self.files.get.return_value.execute.side_effect = [
            self.metadata, dict(self.metadata, parents=["other"]),
        ]
        with self.assertRaisesRegex(materialiser.MaterialisationError, "approved staging folder"):
            self.retrieve()

    def test_payload_sha256_and_length_mismatch(self):
        for payload, message in [
            (b"x" * len(self.payload), "checksum"),
            (self.payload[:-1], "size does not match"),
            (self.payload+b"x", "exceeds its declared size"),
        ]:
            with self.subTest(message=message):
                self.files.get_media.return_value = payload
                with self.assertRaisesRegex(materialiser.MaterialisationError, message):
                    self.retrieve()

    def test_api_errors_redacted(self):
        secret = "https://private.test/files/PRIVATE-ID?name=PRIVATE-NAME"
        for operation in ("list", "get", "get_media"):
            with self.subTest(operation=operation):
                broken = getattr(self.files, operation)
                broken.side_effect = RuntimeError(secret)
                with self.assertRaises(materialiser.MaterialisationError) as failure:
                    self.retrieve()
                self.assertNotIn(secret, str(failure.exception))
                self.assertTrue(failure.exception.__suppress_context__)
                broken.side_effect = None

    def test_schema_validation_rejects_locators_and_invalid_identity(self):
        variants = [
            dict(self.manifest, expectedSourceName="do-not-publish"),
            dict(self.manifest, source=dict(self.manifest["source"], fileId="do-not-publish")),
            dict(self.manifest, source=dict(self.manifest["source"], sha256="invalid")),
            dict(self.manifest, source=dict(self.manifest["source"], bytes=True)),
            dict(self.manifest, source=dict(self.manifest["source"], bytes=100001)),
            dict(self.manifest, schemaVersion=True),
        ]
        for item in variants:
            with self.subTest(item=item["schemaVersion"]):
                with self.assertRaises(materialiser.MaterialisationError):
                    self.retrieve(item)
        self.service.files.assert_not_called()

    def test_deterministic_conversion_and_replacement(self):
        transform = self.manifest["transform"]
        output, w, h = materialiser.encode_image(self.retrieve(), transform, 100000)
        self.assertEqual((w, h), (15, 10))
        self.assertEqual(output, materialiser.encode_image(self.retrieve(), transform, 100000)[0])
        with Image.open(io.BytesIO(output)) as decoded:
            self.assertEqual(decoded.format, "WEBP")
            self.assertEqual(decoded.size, (15, 10))
        replacement = io.BytesIO()
        Image.new("RGB", (30, 20), "red").save(replacement, "PNG")
        new = replacement.getvalue()
        updated = dict(self.manifest, revision=2, source={
            "provider": "google-drive", "sha256": hashlib.sha256(new).hexdigest(), "bytes": len(new)
        })
        self.metadata.update(sha256Checksum=updated["source"]["sha256"], size=str(len(new)))
        self.files.get_media.return_value = new
        with self.assertRaises(materialiser.MaterialisationError):
            self.retrieve()
        self.assertNotEqual(output, materialiser.encode_image(self.retrieve(updated), transform, 100000)[0])
        with self.assertRaisesRegex(materialiser.MaterialisationError, "size limit"):
            materialiser.encode_image(new, transform, 1)

    def test_cli_success_and_failure_do_not_print_locator(self):
        old = dict(self.manifest, schemaVersion=1,
                   source={"provider": "google-drive", "fileId": "private-fixture-id"},
                   expectedSourceName="private-fixture-name")
        stdout, stderr = io.StringIO(), io.StringIO()
        with patch.object(sys, "argv", ["materialiser", "--manifest", "fixture.json"]), \
             patch.object(materialiser, "load_json", side_effect=[self.config, old]), \
             patch.object(materialiser, "drive_service", return_value=self.service), \
             patch.object(materialiser, "retrieve_source", return_value=self.payload), \
             patch.object(materialiser, "transform_image", return_value=(15, 10, 100)), \
             patch.object(materialiser.logging, "disable"), \
             contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            materialiser.cli()
        self.assertEqual(json.loads(stdout.getvalue()), {"schemaVersion": 1, "width": 15, "height": 10, "outputBytes": 100})
        self.assertEqual(stderr.getvalue(), "")
        with patch.object(materialiser, "main", side_effect=RuntimeError(
                "PRIVATE-URI/private-fixture-id/private-fixture-name")), \
             contextlib.redirect_stderr(stderr), self.assertRaises(SystemExit) as failure:
            materialiser.cli()
        self.assertEqual(failure.exception.code, 1)
        self.assertNotIn("private-fixture", stderr.getvalue())
        self.assertNotIn("PRIVATE-URI", stderr.getvalue())

    def test_destination_constraints_preserved(self):
        for value in ("/tmp/file.webp", "../file.webp", "public/other/file.webp",
                      "public/assets/generated/file.png"):
            with self.subTest(value=value):
                with self.assertRaises(materialiser.MaterialisationError):
                    materialiser.resolve_destination(value, self.config["allowedDestinationRoots"], [])
        resolved = materialiser.resolve_destination(self.manifest["destination"],
                                                    self.config["allowedDestinationRoots"], [])
        self.assertEqual(resolved, materialiser.ROOT / self.manifest["destination"])


if __name__ == "__main__":
    unittest.main()
