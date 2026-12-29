---
id: ENG-WORLD-PAINT-ONCE-ALL-SCENES
title: Paint new canvases once across Everhorn
status: complete
autonomy: amber
depends_on: []
parallel_safe: true
human_gate: Exact head qualification and explicit release approval
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Cross-cutting initial texture upload, artwork, dynamic repaint, lifecycle and browser contracts
---

# ENG · Paint newly created canvas textures once across Everhorn

**Status:** Both rendering iterations qualified, merged and deployed in the performance-only release, see [ENG-WP5](ENG-WP5-PERFORMANCE-FOUNDATION.md).  
**User scope:** 29 December 2026: David tested the matched World previews and found the optimised version noticeably immediately better. He explicitly requested “Great, fix it in all the places”. This authorises implementation, not production deployment.

## Scope
- Centralise the same Phaser paint-before-registration technique demonstrated by World probe `ca7029f81ede8699ef102047058686a58538093f`. Every existing main-branch `textures.createCanvas()` followed by initial paint/refresh is replaced with one initial upload of already-painted pixels.
- 12 creation sites across ten files: creator/Unicorn portraits and animation frames (2), dialogue portraits, shared Arcade Challenge, Pier Puck, Sunbeam Chess, Coral picture hunt, race tracks, Grand Final ground/crowd/kart (3), Arcade Shop, Bag Summon. Existing already-painted component registration stays unchanged. Later dynamic Coral, Bag, Finale scrolling and existing Unicorn texture refreshes are retained.
- Caller lifecycle and texture keys unchanged, no new persistent caches, no new scene registries, no art reduction, no save/schema changes. Shared helper uses the same Phaser canvas pool/context as `createCanvas`, releases unregistered canvases and never overwrites an existing key.
- Co-locate the helper with already-startup UI helpers; fixed existing 112 JS chunk budget remains unchanged. First naïve build had 113; corrected build 112, 11 startup chunks, 539.1 KiB gzip initial graph (actual 552055 bytes); gate passes.

## Verification and release gates
Local typecheck, 219 unit files/1329 tests (including five helper contracts), production build and architecture boundary policy checked first candidate. Final chunk group build passes unchanged budget. Exact final browser and protected CI pending; representative actual creator, race, Grand Final, chess, Coral, Bag and Arcade interaction checks underway. No FPS or actual-device qualification claim from cloud. Require exact-head CI, rendered artwork/interaction comparison, fresh native Galaxy Tab S8 and laptop review where appropriate.
World #453/#457 remain separately owned. World probe has already demonstrated 32–49% fewer submitted texture pixels across seven scene entries, preserving artwork; coordinate integration of the shared helper after separate branch work, not a silent overwrite of World. Save-read fix #458 is independently qualified and must not be accidentally dropped. No main merge/deployment without explicit release approval.

## Follow-on: indirect Graphics texture registration

The pinned Phaser string-key `Graphics.generateTexture` path delegates to blank `createCanvas`, rasterises, then refreshes. The canvas overload rasterises without registration. Use a type-only `PaintedGraphicsTexture` helper for nine material static Graphics call sites, avoiding a Phaser runtime import in otherwise pure art modules. External native canvas becomes the texture manager's source on successful `addCanvas`; failure disposes its backing store. Existing-key redraw retains the original Phaser overload. The 2×2 collision textures and intentional dynamic Arcade playfield updates remain unchanged: these are not meaningful cold artwork allocations.

The exact pinned Phaser production-art harness tested both Starlight Arcade floors cold and warm: 12 then 4 new registrations on both builds, baseline 12 then 4 refreshes vs candidate zero; warm returns zero new registrations or refreshes on both. All sixteen final artwork canvas SHA-256 fingerprints, dimensions, registration order and static display object snapshots identical. The real local game using disposable default save at Starlight Beach separately verified all four scene entries, 43.2% and 49.2% fewer initial canvas upload pixels ground/upper; identical warm upload counts/pixels. All 165 final canvas hashes matched across entries, no browser/readback errors. [Exact benchmark evidence](evidence/world-paint-graphics-arcade-proof.json). These are measured upload work reductions, not FPS or native-device benchmarks.

Follow-on typecheck, production build and unchanged 112-chunk/11-startup-chunk budget passed. 219 unit files/1,330 tests passed; the one local-only missing-docs fixture was corrected and its 3 tests passed separately (220 files/1,333 tests). No assertions weakened. Full qualification must be repeated after incorporating this follow-on into #459. #458 exact full CI previously passed on attempt 2; no production release authorised.

## Release decision (29 December, 17:47 GMT)

Exact graphics-inclusive `42cce887` passed [full CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52568103775), all six Chromium shards, compatibility, unchanged build budget, whole-game smoke and Merge Gate. The separately hosted smoke was skipped while draft; the combined performance-only final PR requires independent immutable smoke. David explicitly approved merging and deploying the two engineering fixes. The previously reviewed composite World preview is not the release target. No new World artwork or Story House batch B02 is included.

## Release checkpoint

Both rendering changes released in #459 at `75ef2bcca59be16a4c2a70b4bc8d60a9823a570d`, with exact combined protected CI, immutable candidate smoke, both production deployments and production smoke, and final main CI verified. See [ENG-WP5 release evidence](ENG-WP5-PERFORMANCE-FOUNDATION.md#verified-release-and-integration-checkpoint--29-december-2026). The scope is complete on the existing production game; WP08's additional InteriorPainting and physical-device acceptance remain independently owned.
