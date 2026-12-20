---
id: EF2.7
title: Race earnings
status: complete
autonomy: amber
depends_on: [EF2.6]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Race and trail earnings, result labels, existing saves and replay
---

# EF2.7 · Race earnings

[EF2.6](EF2.6-GRAND-FINALE.md) merged at dd568acf in #416. [Qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50504616240) and [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50509671603) passed.

David chose 12 for a first win per course, 8 for a repeat win, 5 for second or third and 3 for any other finish. These are totals. Ordinary stock costs 2, 4 or 6. A first win buys two top-priced items, a repeat win buys a 6 and a 2, a podium buys a 4 and any finish covers a 2.

All four Cups use the same schedule. Nova, 10 other land races and two surf races use finishing position. The three trails compare collected sparkles with existing rival scores, sharing ranks on ties. A crash or restart before finishing pays nothing. Pickups never pay separately. Practice awards no Adventure currency. The Grand Finale retains 30 / 15 / 8.

Existing wins use saved Cup scores, the Nova win flag or best trail score. A finish time or podium ribbon alone cannot prove a win. A permanent course flag preserves each win across subsequent losses.

## Playtest

On the preview host open /?diagnostics=1&scene=race&visit=earnings&place=1 for an accelerated Sunrise Sprint finish. Use won=1 to simulate a recorded win or set place to 2, 3 or 4. Race Again starts a full run. Reload resets the temporary save.

69 local tests passed across RaceResults, RainbowCupPoints, GrandFinalProgression, SaveService and formatShimmers. David approved the preview on 19 December 2026. Review covered the payout and save paths, replay flags, trail rankings and temporary preview isolation. The draft browser job reached its 25-minute limit after 56 passes. Full qualification runs the sharded suite and cross-browser checks. EF2.8 covers the summoned Bag.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
