---
id: EF2.6
title: Grand Finale podium prizes
status: complete
autonomy: amber
depends_on: [EF2.5]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Grand Final Adventure payout, result display, save retries and isolated previews
---

# EF2.6 · Grand Finale

[EF2.5](EF2.5-SHIMMERS.md) merged in #415 at 12465ae9 after [qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50497684767). [Production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50502428330) passed.

David chose 30 / 15 / 8 Shimmers for first / second / third. A paint costs 8 and trim costs 5–6. A win covers two sets. Second covers one set. Third covers the price of a paint. Champion equipment still requires a win.

Each completed full Adventure race can pay once. Fourth place and practice pay nothing. The saved finish count in miniGameRecords starts from zero for older saves. A retry reuses the finish number. The trophy and Unicart remain unique. EF2.7 covers the wider race economy.

## Playtest

Use /?diagnostics=1&visit=finale&place=1 on the branch preview. Substitute 2, 3 or 4 for other finishes. These links use an in-memory save and a staged finish. Check the first-place celebration, then Continue, and compare the prize with the wallet. Race again starts a fresh race. Reload resets the preview.

38 focused tests passed locally across GrandFinalProgression, SaveService and formatShimmers. They include persisted balance checks, duplicate submissions and fresh replays for each finish. David approved #416 at 14794474 on 19 December 2026. The deployed previews showed the correct prizes for all three podium positions. The 38 tests passed again at final review.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
