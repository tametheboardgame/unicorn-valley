# Story House generated asset pipeline

## Purpose

This is the approved route for moving ChatGPT-generated artwork into Unicorn Valley without
passing binary image data through the GitHub connector.

The production hand-off is:

**ChatGPT image generation → Google Drive Generated Asset Staging → GitHub Actions via
Workload Identity Federation → deterministic WebP in a development branch → Cloudflare preview**

The pipeline was proven end to end during R6.5-WP19H3.11-R4 on 28 September 2026, including
replacement of the same staged Drive file ID and successful redeployment of the replacement.

## Authentication

GitHub Actions authenticates to Google using GitHub OIDC and Google Cloud Workload Identity
Federation. No service-account JSON key is used or permitted.

Repository Actions variables:

- `GCP_WORKLOAD_IDENTITY_PROVIDER`: full Workload Identity Provider resource name.
- `GCP_ASSET_SERVICE_ACCOUNT`: dedicated generated-asset service-account email.

The service account has no long-lived key. It is granted only the minimum Workload Identity User
binding required for `tametheboardgame/unicorn-valley`, and the Drive staging folder is shared
with that service account as Viewer.

The workflow requests `id-token: write` solely so `google-github-actions/auth` can exchange
GitHub's short-lived OIDC assertion for short-lived Google credentials.

## Drive staging boundary

Drive hierarchy:

- `Unicorn Valley`
  - `Generated Asset Staging`

The staging folder ID is recorded in `generated-assets/config.json`. A source image is accepted
only when Drive reports that it is directly inside that folder.

ChatGPT may create a new staged file or replace an existing staged file in place. Replacement in
place is preferred during iteration. With schema 2 the manifest's content hash and byte count
must identify the new bytes, and the revision increases. Never commit a private source locator or
filename.

The staging area is a hand-off boundary, not long-term game content storage.

## Repository components

- `.github/workflows/generated-asset-materialisation.yml`
  authenticates through WIF, downloads/processes selected manifests, verifies the result, commits
  changed generated images and pushes them to the existing development branch.
- `scripts/generated-assets/materialise_drive_asset.py`
  validates Drive metadata, downloads the bytes and performs deterministic image conversion.
- `generated-assets/config.json`
  owns staging folder identity, source/output size limits, accepted MIME types and approved
  repository destinations.
- `generated-assets/manifests/*.json`
  contains small text instructions for each staged asset.
- `docs/story-house/GENERATED-ASSET-RUNBOOK.md`
  is the repeatable operator checklist.

## Destination policy

Generated output must be WebP.

Approved destinations are deliberately narrow:

- generic generated assets: `public/assets/generated/`
- Story House generated illustrations:
  `public/stories/<story-id>/illustrations/generated/<asset-name>.webp`

Generated Story House artwork must stay inside the `illustrations/generated` subtree. Historic,
licensed or other source artwork remains separate, making provenance obvious in the repository.

The materialiser rejects absolute paths, path traversal and destinations outside the configured
roots/patterns.

## Modern Story House cover convention

Modern Story House covers normally **reuse an already approved modern reader illustration**. A
cover is a presentation of an existing illustration, not a separate generated-art deliverable.

Canonical rule:

1. Finish and approve the title's modern reader illustration set first.
2. Select the strongest existing reader illustration for the catalogue cover.
3. In `book.json`, point `coverSets[].id = "modern"` directly at that existing generated WebP.
   Do not copy, crop, rename or rematerialise the image just to make a cover.
4. The Story House library adds the book title itself with the shared
   `story-library-cover-title` treatment. **Do not bake title text into the image.**
5. Modern catalogue covers use the existing shared `object-fit: cover` presentation. Start with
   the normal centred crop. If human preview shows that the focal subject is poorly framed, add
   only the smallest story-specific `object-position` rule needed to centre the important subject.
6. Regenerate `public/stories/catalogue.json` from the story manifest after changing
   `coverSets`.

Do **not** create a new Drive staging file, generated-asset manifest or duplicate WebP solely for a
modern cover. If one is created accidentally, remove the redundant manifest/output/staged source
before merge.

A dedicated modern cover asset is an exception, not the normal pipeline. Use one only when the
existing approved reader set genuinely cannot produce an acceptable catalogue crop and the
exception has been explicitly human-approved.

## Source and output validation

Current materialisation rules include:

- source provider must be Google Drive;
- Drive file must be directly inside the configured staging folder;
- accepted source MIME types are PNG, JPEG and WebP;
- maximum source size is controlled by `maxSourceBytes`;
- destination must be repository-relative and end in `.webp`;
- resize uses the manifest's `maxWidth` and `maxHeight`;
- WebP quality uses the manifest's `quality`;
- maximum output size is controlled by `maxOutputBytes`;
- the resulting WebP is reopened/verified in Actions before commit.

## Manifest contract

Example Story House generated illustration:

```json
{
  "schemaVersion": 2,
  "source": {
    "provider": "google-drive",
    "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
    "bytes": 123456
  },
  "destination": "public/stories/the-tale-of-peter-rabbit/illustrations/generated/garden-v01.webp",
  "transform": {
    "maxWidth": 1600,
    "maxHeight": 1600,
    "quality": 88
  },
  "revision": 1
}
```

The values above are synthetic placeholders, not a real asset. New manifests must use schema 2.
Compute the lowercase SHA-256 and exact byte count of the approved original staged bytes before
upload. The manifest contains neither Drive file ID nor source filename. Increment revision and
update both identity fields on replacement, using the same public destination.

The materialiser lists only untrashed direct children of the existing configured folder with
minimal metadata (ID, MIME, size, parent, trash status and SHA-256; never filenames). Search is
bounded to 100 pages of 100 items; incomplete search, repeated pagination token, duplicate hash
and size, or missing usable checksum on a same-size eligible candidate stops without downloading.
A single candidate must match the expected hash, size and folder. The materialiser rechecks its
metadata immediately before and after download, verifies the downloaded byte count and SHA-256,
and applies existing size, MIME and destination checks. It does not download unrelated children,
use a broader search, or fall back to names. Google documents that [SHA-256 metadata is available
for binary Drive content when provided](https://developers.google.com/workspace/drive/api/reference/rest/v3/files).
An unavailable checksum is not a reason to widen access.

Schema 1 remains supported for legacy manifests only; do not copy their source locators into new
manifests or documentation. Success and error diagnostics omit private Drive names, IDs, API URIs
and configuration data. Investigate private staging issues only within the authorised boundary.

## Story House provenance rules

For generated Story House illustrations:

1. Do not overwrite historic/public-domain source artwork. Generated artwork gets its own
   `illustrations/generated` subtree.
2. Keep stable, descriptive asset IDs/names. Prefer scene meaning over generation sequence.
3. Record generated-art provenance in the story manifest or companion documentation rather than
   describing generated artwork as public-domain source illustration.
4. Preserve text rights and illustration rights as separate concerns. A public-domain text does
   not make newly generated artwork public domain.
5. Attach reader illustrations to stable chapter/block IDs so prose pagination can change without
   relying on line numbers.
6. Materialise into a feature/content branch and review in Cloudflare before merge.
7. Do not run generated-asset materialisation directly against `main`.

## Schema 2 qualification

Run the offline unit suite with the usual pipeline dependencies installed:
`python -m unittest discover -s scripts/generated-assets -p 'test_materialise_drive_asset.py'`.
It uses synthetic files/metadata and real Pillow encoding; no Drive calls or credentials.

Before production use, validate the existing WIF identity against a separately authorised,
non-sensitive synthetic image staged privately in the same folder on a development branch:
first materialisation and same-destination replacement, metadata/hash/size checks, output
dimensions and deterministic WebP verification. Commit no private source details; keep the
staging file transfer private. Do not claim WIF schema 2 proven until the actual run succeeds.

## R4 acceptance proof

R4 proved both required paths:

- first materialisation: a generated PNG was staged in Drive, retrieved through WIF, converted to
  WebP, committed by GitHub Actions and deployed by Cloudflare;
- replacement materialisation: the same Drive file ID was replaced in place with different image
  bytes, the manifest revision was incremented, Actions retrieved the new bytes and Cloudflare
  deployed the replacement.

This two-pass proof is the reference acceptance test for future changes to the pipeline.

### Schema 2 actual two-pass verification (31 December 2026)

The approved existing staging folder, service account, read-only Drive scope, WIF identity and materialisation destination constraints were unchanged. A non-sensitive synthetic 64 × 48 technical fixture was privately staged, then its bytes were replaced in place. The new manifest contained only the verified SHA-256, byte count, destination, transform and revision. No Story House image-generation allowance was consumed.

- First materialisation: [run 53041362905](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53041362905), job 164241391386; the real workflow installed the normal Google SDK and passed all 21 offline tests, validated the unique staged source hash and bytes, and wrote a verified 494-byte WebP. Exact isolated output commit `7b72c1fd040881a30cb3b01453bdb5a46d797239`, blob `fe82227e43833b886328060a44981e7a4391c248`.
- Replacement: [run 53041578715](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53041578715), job 164242057622; same private staged file and same public destination, revised checksum, byte count and revision. Actual workflow again passed 21/21 tests and produced a different verified 482-byte WebP at isolated commit `e9a3173a1eb4495efb8bcacde232971656551a69`, blob `e85764dc6961e9d6ee60d21fcc139e3a07f2f8e5`.
- Independent actual Git output readback visually confirmed the first and replacement fixtures differed as intended; both public workflow logs were checked for the private source identity, source name and staging folder identity, none present. The original source identifiers remain private. The smoke branch and synthetic files are not production content and must not be merged into main.

This qualifies the same WIF route for schema 2, including replacement without publishing a Drive locator. Protected repository CI remains required for engineering integration. The original-illustration quota remains separate; do not use a different provider or bypass its reset.
