# Generated asset manifests

Each JSON manifest instructs the existing GitHub Actions WIF materialiser to retrieve one image from the approved Google Drive staging folder and write deterministic WebP into an approved repository asset root.

For every new manifest, use content-addressed schema 2. The values below are placeholders, not a real asset:

```json
{
  "schemaVersion": 2,
  "source": {
    "provider": "google-drive",
    "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
    "bytes": 123456
  },
  "destination": "public/assets/generated/example/fixture.webp",
  "transform": {
    "maxWidth": 768,
    "maxHeight": 768,
    "quality": 88
  },
  "revision": 1
}
```

Compute SHA-256 and byte count of the actual approved source, verify both against the privately staged file, and use a stable public destination. For a replacement, update the same privately staged file in place, verify its new checksum and byte count, then advance revision and those two fields. Keep any private Drive source identity or filename out of commits and logs. Schema 1 remains supported for unchanged legacy manifests only.

Security and validation are owned by `generated-assets/config.json` and `scripts/generated-assets/materialise_drive_asset.py`:

- the materialiser searches only untrashed direct children of the existing approved staging folder, with bounded pagination;
- only a unique exact content match is retrieved; absent checksums, ambiguous matches, incomplete results and metadata drift fail closed;
- the actual downloaded bytes must match the manifest hash and size;
- only PNG, JPEG and WebP sources are accepted; source and output byte limits are enforced;
- output must be a `.webp` below an approved generated-asset repository root;
- absolute paths and path traversal are rejected;
- the existing GitHub Actions WIF identity writes only to a development branch, never directly to `main`.

See [the generated asset pipeline](../../docs/story-house/GENERATED-ASSET-PIPELINE.md) and [operator runbook](../../docs/story-house/GENERATED-ASSET-RUNBOOK.md).
