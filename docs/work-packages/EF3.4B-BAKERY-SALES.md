---
id: EF3.4B
title: Sunbeam Bakery mixed sales
status: waiting_human
autonomy: amber
depends_on: [EF3.4A]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Mixed sales, protected inventory, Shimmers, old saves and touch.
---

# EF3.4B · Sell spare treats to Cinnamon

[EF3.4A](EF3.4A-ECONOMY.md) shipped in [#420](https://github.com/tametheboardgame/unicorn-valley/pull/420) at 0b373a0d. [Production smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51015698448). David accepted the bread trial on 22 December and asked to bundle the selling system into one release. Keep [#424](https://github.com/tametheboardgame/unicorn-valley/pull/424) in draft for the expanded playtest. EF3.4C repeat beachcombing is a separate earning proposal.

## What Cinnamon buys

Each eligible treat earns 1 Shimmer. The three breads, Sunbeam Swirl, Strawberry Star Doughnut and Lemon Sparkle Cupcake cost 2 each. Moonflower Cupcake and Wobbly Cake Slice cost 3 each. The slice requires Maple’s completed cake quest. The quest cake itself stays protected. Selling never refills the shop.

The Bag stacks identical items together. Cloud Biscuit, Moon Sugar Ring, Rainbow Glaze Doughnut, Berry Cloud Cupcake and both Victory Café specials can come from ticket machines. Accepting them would let players trade tickets for Shimmers. Berry Bun also appears in a quest and costs only 1. Cinnamon excludes these items regardless of where they came from. No other vendor has eligible stock in the current food catalogue. Equipment, furnishings, currencies, special items and unidentified goods stay outside the selection.

## Playtest

Open the branch preview with `?diagnostics=1&visit=bakery`. This temporary Bag resets on refresh. In ordinary play, speak to Cinnamon and choose Sell.

1. Choose one Honey Oat Loaf and tap All for Lemon Sparkle Cupcakes. Review should show two loaves remaining, no cupcakes remaining, 3 Shimmers earned and a balance of 9.
2. Edit the selection, reduce the cupcakes by one and check the projected balance drops to 8. Cancel. Both stacks should be intact and the wallet should still show 6.
3. Select several stacks. Try Undo and Clear selection. Review and confirm a mixed sale. Check that the receipt and wallet agree. Selling every eligible treat in the preview takes the balance from 6 to 19. Three protected Berry Buns stay in the Bag.
4. Check the buying tabs. Buy and sell a loaf. The net cost should be 1 Shimmer and the morning stock should drop by one.

## Verification and release

[Unit tests](../../src/game/economy/BakeryResale.test.ts) cover all eight buy/sell cycles, a single write on a version 12 save, daily rollover, stock, protected items, invalid quantities, repeat submissions, failed writes and changes between review and confirmation. The [touch test](../../tests/play/ef3-4b-bakery-sales.spec.ts) checks the normal dialogue, selection, editing, cancellation, payment and reload. No save format changes.

Review the expanded counter with David before final qualification. Keep the release together. The wider earning-time comparison remains in EF3.4D.
