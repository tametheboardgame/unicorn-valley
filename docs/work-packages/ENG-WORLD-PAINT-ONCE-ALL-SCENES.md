---
id: ENG-WORLD-PAINT-ONCE-ALL-SCENES
title: Paint new canvases once across Everhorn
status: in_progress
autonomy: amber
depends_on: []
parallel_safe: true
human_gate: Exact head qualification and explicit release approval
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Cross-cutting initial texture upload, artwork, dynamic repaint, lifecycle and browser contracts
---

# ENG · Paint newly created canvas textures once across Everhorn

**Status:** Draft implementation; local and protected qualification in progress.  
**User scope:** 29 December 2026: David tested the matched World previews and found the optimised version noticeably immediately better. He explicitly requested “Great, fix it in all the places”. This authorises implementation, not production deployment.

## Scope
- Centralise the same Phaser paint-before-registration technique demonstrated by World probe `ca7029f81ede8699ef102047058686a58538093f`. Every existing main-branch `textures.createCanvas()` followed by initial paint/refresh is replaced with one initial upload of already-painted pixels.
- 12 creation sites across ten files: creator/Unicorn portraits and animation frames (2), dialogue portraits, shared Arcade Challenge, Pier Puck, Sunbeam Chess, Coral picture hunt, race tracks, Grand Final ground/crowd/kart (3), Arcade Shop, Bag Summon. Existing already-painted component registration stays unchanged. Later dynamic Coral, Bag, Finale scrolling and existing Unicorn texture refreshes are retained.
- Caller lifecycle and texture keys unchanged, no new persistent caches, no new scene registries, no art reduction, no save/schema changes. Shared helper uses the same Phaser canvas pool/context as `createCanvas`, releases unregistered canvases and never overwrites an existing key.
- Co-locate the helper with already-startup UI helpers; fixed existing 112 JS chunk budget remains unchanged. First naïve build had 113; corrected build 112, 11 startup chunks, 539.1 KiB gzip initial graph (actual 552055 bytes); gate passes.

## Verification and release gates
Local typecheck, 219 unit files/1329 tests (including five helper contracts), production build and architecture boundary policy checked first candidate. Final chunk group build passes unchanged budget. Exact final browser and protected CI pending; representative actual creator, race, Grand Final, chess, Coral, Bag and Arcade interaction checks underway. No FPS or actual-device qualification claim from cloud. Require exact-head CI, rendered artwork/interaction comparison, fresh native Galaxy Tab S8 and laptop review where appropriate.
World #453/#457 remain separately owned. World probe has already demonstrated 32–49% fewer submitted texture pixels across seven scene entries, preserving artwork; coordinate integration of the shared helper after separate branch work, not a silent overwrite of World. Save-read fix #458 is independently qualified and must not be accidentally dropped. No main merge/deployment without explicit release approval.
