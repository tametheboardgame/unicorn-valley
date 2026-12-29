---
id: ENG-WP5
title: Everhorn performance foundation
status: in_progress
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
- Combined exact head: required non-draft full qualification and automatic immutable startup/save/reload/Continue smoke. Require current main ancestry, trusted exact Cloudflare check on both origins, protected Merge Gate. Only then merge and verify both production deployments, automatic production smoke and post-merge main CI. Follow with integration documentation reconciliation and release SHA; do not claim completed release until observed.
- Next independent product work: WP08 World quality upgrades; native tablet/low-power laptop acceptance and broader WP08 performance follow-up remain separate. Story House B02 awaits owner approval. No changes to either stream record.
