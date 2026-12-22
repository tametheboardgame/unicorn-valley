---
id: EF3.4B
title: Sunbeam Bakery sales
status: waiting_human
autonomy: amber
depends_on: [EF3.4A]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Bakery inventory, Shimmers, confirmation, persistence and touch.
---

# EF3.4B · Sell spare bread to Cinnamon

[EF3.4A](EF3.4A-ECONOMY.md) shipped in [#420](https://github.com/tametheboardgame/unicorn-valley/pull/420) at 0b373a0d. [Production smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51015698448). The first trial covers bread only. EF3.4C beachcombing still needs a separate decision.

## Playtest

Open the branch preview with `?diagnostics=1&visit=bakery`. It uses a temporary Bag that resets on refresh. In ordinary play, speak to Cinnamon and choose Sell at her counter.

1. Check that three Honey Oat Loaves and one Moonrise Baguette are available. Starseed Rolls should be disabled until you have some.
2. Choose two loaves. Check the offer shows 2 Shimmers, a new balance of 8 and one loaf left. Cancel and check you still have three loaves and 6 Shimmers.
3. Repeat and confirm. Check the receipt and wallet, then sell the last loaf. The empty stack should disappear from the Bag.
4. Check the buying tabs. All three breads still cost 2 each. Selling pays 1 each and leaves daily stock unchanged.

## Verification

BakeryResale.test.ts covers the restricted item list, quantities, stale and repeated offers, save failure and stock. The activities-economy browser test uses a normal saved profile to check touch, cancellation, payment and reload. No save migration or ticket changes. Human playtest and final qualification remain open.
