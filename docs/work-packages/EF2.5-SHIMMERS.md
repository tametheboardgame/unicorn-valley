---
id: EF2.5
title: Shimmer icon
status: complete
autonomy: amber
depends_on: [EF2.4]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Currency icons in exploration, mobile, Bag and shop displays
---

# EF2.5 · Shimmers

[Shell Cove](EF2.4-SHELL-COVE.md) merged in #414 at 17f9d4d2. [Full checks](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50492445373) and [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50495577605) passed.

Use the approved [art pack](https://github.com/tametheboardgame/unicorn-valley/tree/8eadef627766b52fb65470a9a3f66b2c73a35a84/docs/art/eleanor/sprites) coin for small prices and balances and its two-tie pouch in the Bag. Preserve formatShimmers, ticket labels, save data, prices and rewards. EF2.6 owns the Grand Finale payout.

## Review

- Open /?diagnostics=1&scene=beach&visit=shell-cove on a preview host for a temporary save. Compare the HUD with the Bag and its separate ticket count.
- Check portrait and landscape, including during a snack boost. Check zero, one and larger balances.
- Check salon and Hornsmith offers, shop prices and locked or owned items. Confirm legible labels with and without cached art.
- Run formatter, treatment and beach economy tests. Review remaining currency surfaces and complete visual approval before qualification.

## Acceptance

David approved #415 at 81497628 on 19 December 2026. Browser review verified the gold HUD coin, the Bag pouch beside the ticket count and the coin after returning from the Bag. Draft CI passed in run 50496041054. All 17 focused tests passed again. The change preserves the currency formatter, save schema and purchase logic.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
