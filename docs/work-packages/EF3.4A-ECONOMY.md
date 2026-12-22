---
id: EF3.4A
title: Shimmer earnings, prices and resale review
status: complete
autonomy: amber
depends_on: [EF3.2C]
parallel_safe: true
human_gate: economy
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Read-only review of earnings and inventory at c4703663. Existing tests exercise transactions. No price or save changes.
---

# EF3.4A · How far does a Shimmer go?

Reviewed 21 December 2026 at [c4703663](https://github.com/tametheboardgame/unicorn-valley/commit/c4703663). Preserve EF2.6 and EF2.7 prices and awards for the first playtest. The bread trial was approved on 22 December. See [EF3.4B](EF3.4B-BAKERY-SALES.md).

## Playing from an empty purse

- A new player can earn 2 Shimmers from one eligible quest. That covers a bow or a haircut. A single ordinary Cup finish pays 3, enough for either and one game. A first win pays 12, enough for both services and five games.
- A returning player can afford the 5-Shimmer Hornsmith visit after one podium. A champion starting from zero needs two repeat wins, three other podiums or five ordinary finishes for paint and trim together (13 or 14). A second-place Finale pays for either combination. Access still requires the relevant unlocks.
- A repeat bake costs 1 up front and pays 1, 2 or 3. Even a perfect bake nets only 2. Earning 14 this way takes seven perfect bakes while retaining the initial stake. Selling purchased food cannot solve an empty purse.
- These are counts of completed activities. Measure elapsed time including travel, retries and menus on a fresh and returning profile during EF3.4D. No minutes are inferred from race counts.

## Earnings and spending at release

- [Race earnings](../../src/game/racing/RaceEarnings.ts) pay 12 on the first win per event, 8 on later wins, 5 for second or third and 3 otherwise. Sixteen first wins yield 192 before other bonuses. [Grand Finale](../../src/game/racing/GrandFinalResult.ts) pays 30, 15, 8 or 0.
- [Reward policy](../../src/game/economy/EconomyRewardPolicy.ts) lists 18 named quests at 2 each, discoveries at 5, 10, 20 and 30 worth 1, 1, 2 and 2, and three activity milestones at 2 each. That totals 48 once if all conditions are met. Rescue completion unlocks the cabinet. Do not count each rescue as another paid quest.
- [Maple](../../src/game/activities/MapleBakingActivity.ts) pays for performance. A refunded ingredient charge is not income. Arcade tickets and free practice are separate from Shimmers.
- [Village shop](../../src/content/r4ShopContent.ts) pairs accessories and furnishings at 2, 4 and 6. [Unlock rules](../../src/game/economy/ShopProgression.ts) still apply. [Bakery](../../src/content/r6VillageContent.ts) items cost 1–4. [Victory Café and carts](../../src/content/championshipVillageShops.ts) charge 1–2 for snacks, 8 for paint and 5–6 for trim. Default paint and trim are free.
- [Hair and horn](../../src/game/economy/ServicePrices.ts) cost 2 and 5. The [beach](../../src/content/r65StarlightBeach.ts) shell ribbon costs 4 and advance ferry fare is 5. Paid cabinets and six-hole golf cost 1 per round. Resuming a paid receipt must never debit again.

## Recommended playtest, subject to approval

**EF3.4B · Selling.** Start with a Sell tab at Sunbeam Bakery. Offer 1 Shimmer each for Honey Oat Loaf, Moonrise Baguette and Starseed Rolls. All three cost 2, stack, have finite daily stock and carry no temporary effect. Show the available quantity, proposed quantity, proceeds and resulting balance before confirmation. Selling two loaves for 2 after paying 4 loses 2. Do not replenish daily stock on resale.

Only these three IDs qualified for the first trial. The [expanded counter](EF3.4B-BAKERY-SALES.md) explains which additional treats qualify and why. Reject unknown items, currencies, tickets, receipts, keys, quest resources, unique rewards, cosmetics, placed furniture, equipped items and active effects. Recheck against the latest save at confirmation. Reject stale quotes, invalid quantities and repeat submissions. Debit the stack and credit the wallet in one save using [ShimmerEconomyService](../../src/game/economy/ShimmerEconomyService.ts). Check that a zero stack disappears and a failed save leaves both values unchanged.

**EF3.4C · Earning without racing.** Trial a free repeat beachcombing challenge with a 2-Shimmer reward for completing a fresh page. Keep the first-page bonus separate. Require a new completion, never a reopened notebook. Confirm the repeat loop and receipt design before implementation. This gives a player with zero Shimmers a route back to two Arcade games.

**EF3.4D · Acceptance.** Test cancel, double tap, changed inventory, save failure, reload, old saves, daily rollover and buy/sell cycles. Verify no quest or unlock regresses and no ticket converts to Shimmers. Compare time to earn 2, 5 and 14 through racing, baking and beachcombing. Review the results before changing prices.
