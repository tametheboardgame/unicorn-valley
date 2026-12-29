---
id: ENG-WP5
title: Everhorn performance foundation
status: complete
autonomy: green
depends_on: []
parallel_safe: false
human_gate: Owner approved performance-only production release on 29 December 2026; WP08 physical device acceptance remains independent
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Save recovery and no-op reads, initial canvas and graphics texture registration, dynamic repaints, scene lifetimes, build budget and full browser regression
---

# ENG-WP5 · Performance foundation

David confirmed that the optimised same-art World preview was noticeably better and asked for the fix across the game. At 17:47 GMT on 29 December he explicitly chose “Merge and deploy performance fixes” rather than waiting for WP08.

## Boundaries and implementation

This is one atomic release from current main, combining the separately qualified save-read #458 and game-wide rendering #459. The save and test source blobs are identical to #458; the remaining runtime and tests are identical to #459. No World artwork, Story House B02, save schema, player progression or economy changes. Both product streams must refresh to the new main and requalify independently. Use the shared texture helpers for future World work, without merging the composite review preview.

- [Save-read investigation](ENG-WORLD-PERFORMANCE-INVESTIGATION.md): current-checkpoint authority, unnecessary read/repair work avoided, recovery and future version guards retained.
- [Paint-once implementation](ENG-WORLD-PAINT-ONCE-ALL-SCENES.md): new static canvases painted before registration; 12 direct and nine material indirect sites. Retain dynamic repaints, clock/seeded layout and texture lifecycle. No global retention cache. Keep unchanged startup/build budgets.
- Code review checked the complete deltas, ownership and failure paths; no test removed or relaxed. Existing game architecture and deployment rules remain sufficient with the new shared helper guidance. No claim of FPS or native-device qualification.

## Prior evidence and final gate

- Exact #458 head 9176b704: [52552508231](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52552508231) passed all six shards, attempt 2, and the separate actual deployed save-recovery/browser smoke evidence is recorded in the investigation. Median isolated read work 467 to 205 ms per 2,400 operations; redundant setItem calls 2,400 to zero.
- Exact #459 head 42cce887: [52568103775](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52568103775) passed all six shards, compatibility, Merge Gate and unchanged budgets. Comparative nine-scene upload work reduced 17.6–49.2%, 372/375 texture hashes matched (dynamic text/randomised art differences). Cold Arcade ground and upper uploads reduced 43.2% and 49.2%, all 165 matched texture hashes and unchanged warm uploads. No graphics downgrade.
- Combined exact head: qualification and deployment evidence recorded below.
- Next independent product work: WP08 World quality upgrades; native tablet/low-power laptop acceptance and broader WP08 performance follow-up remain separate. Story House B02 awaits owner approval. No changes to either stream record.

## Verified release and integration checkpoint · 29 December 2026

- Exact combined #459 head `5049321db6b9f52ecc7513a0f048e055c1ead99f`; [full CI 52578872584](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52578872584) passed on attempt 2, all six Chromium shards, compatibility, unit/build and Merge Gate; [independent immutable candidate smoke 52578872586](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52578872586) passed. Shard 6 hit the job deadline on first attempt; bounded failed-job retry passed without any source or test changes.
- Merged at `75ef2bcca59be16a4c2a70b4bc8d60a9823a570d` at 19:10 GMT; Git tree `f40501c3e4a06ab5c136664410223ded276245eb` identical to the qualified candidate. #458 superseded by identical runtime/test blobs. Both Cloudflare production deployments passed: [Everhorn immutable](https://cb6895b9.everhorn.pages.dev/) and [legacy immutable](https://bbbe8dfd.unicorn-valley.pages.dev/); [production startup/save/reload/Continue 52593482566](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52593482566) passed. David notified 19:20 GMT.
- [Post-merge main CI 52593482575](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52593482575) passed attempt 2 at 20:12 GMT. Attempt 1 shard 4 failed Sunbeam movement p95 184.8 ms (required <180 ms) and the Coral fresh Adventure observation 45 s timeout, both cleared on targeted retry; all checks now green. No numerical budget or gameplay assertion changed.
- Source-bound full Chromium discovery: 610 identities in 118 files. Early CI-health review logged in [#320](https://github.com/tametheboardgame/unicorn-valley/issues/320#issuecomment-8198705274), with bounded review of runner headroom and input readiness; no scheduler rewrite or relaxed gate.
- Existing AGENTS.md reviewed; shared painter, persistence and parallel release rules were reconciled in #459 and remain sufficient. No meaningless change needed at this checkpoint. Root ENG-WP5 pointer cleared; independent World WP08 and Story House B02 continue under their own records. The World owner received the precise main SHA and painter integration guidance in [#457](https://github.com/tametheboardgame/unicorn-valley/pull/457#issuecomment-8197074214). Physical-device review, additional World painting adoption and any later CI-health corrective work are separate, not claimed complete.
