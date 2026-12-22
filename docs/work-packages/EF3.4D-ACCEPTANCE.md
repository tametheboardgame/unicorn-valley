---
id: EF3.4D
title: Selling and earning acceptance
status: waiting_human
autonomy: amber
depends_on: [EF3.4B, EF3.4C]
parallel_safe: true
human_gate: economy
mini_game_platform_impact: Existing Adventure and Just Games contracts exercised.
test_impact_stage: provisional
test_impact_scope: Mixed sale persistence, repeat rewards, progression, Arcade isolation and affordability.
---

# EF3.4D · Selling and earning review

22 December 2026. [PR #424](https://github.com/tametheboardgame/unicorn-valley/pull/424) combines [Cinnamon’s counter](EF3.4B-BAKERY-SALES.md) and [Coral’s notebook](EF3.4C-CORAL.md). Both activities use the existing Bag. No schema migration, shop price or race payout changes.

## Balance finding

Coral gives a player with an empty purse a way to play two Arcade rounds after the shell quest. A fast player can also earn the cost of premium cart paint and trim in seven pages. The former four-tap shortcut has been removed. The count rises from four to eight targets across ten illustrated scenes with shuffled clues. Visiting landmarks fills a separate checklist. The collection stops growing after three distinct discoveries, but completing another page is still paid. The cart shop still checks Champion status.

Keep the trial at 2 Shimmers for playtesting. Before release, check the new hunt with a player who has to search for each target. Do not change unrelated prices to compensate.

## Measured time to net 2, 5 and 14 Shimmers

Coral’s measurements below predate the illustrated panoramas. They describe the earlier input speed and exclude image loading and visual search.

The three numbers on each line are elapsed seconds to reach those thresholds, including every completed round needed to cross them. Each profile started with the activity unlocked. The first profile had no prior activity award. The returning profile had claimed it. Baking began with the required 1 Shimmer, excluded from net earnings. Racing and beachcombing began at zero.

- Coral, first visit, 2.7 / 7.1 / 18.9 seconds. Returning, 2.2 / 6.4 / 17.7. Automation knows the correct positions and waits 300 ms per find. These figures exclude human search time.
- Maple, first visit, 9.2 / 18.0 / 52.6 seconds. Returning, 8.7 / 24.8 / 56.4. A strong Sunshine bake earned 3 less the 1 ingredient cost. The first profile also received the existing 2-Shimmer milestone.
- Sunrise Sprint, first visit, 12.8 / 25.9 / 64.8 seconds. Returning, 12.6 / 25.5 / 64.6. Held Run without jumps. Five ordinary finishes earned 15. Neither profile won. A first win still pays 12 and a repeat win pays 8 under [EF3.4A](EF3.4A-ECONOMY.md).

These are scripted Chromium runs with canvas rendering, one run per profile and activity. They test rapid input and are unsuitable for predicting a child’s reading speed. Timers ran from scene readiness through the result that crossed each threshold. The controlled runs used diagnostic positioning at the venue and course selection, real input, activity menus, return and replay. They exclude inter-region travel, unlocking the activities and browser startup. No failed player attempts occurred in these samples. Do not treat browser or test harness timeouts as game retries.

## Short walks and return visits

A second pass started 180 game units to the left of each activity, walking into interaction range. The gate approach went below the left post because a direct horizontal path hits its collider. The Bakery run repeated the short walk for each bake. Beachcombing used the replay button. Races returned through the hub and reopened the gate. The timings below include these approaches and menus, in the same 2 / 5 / 14 order. No travel across the Valley is assumed.

- Coral, first visit, 3.2 / 7.5 / 18.0 seconds. Returning, 3.0 / 6.8 / 17.8.
- Maple, first visit, 9.4 / 19.8 / 56.5 seconds. Returning, 9.3 / 27.8 / 61.7.
- Sunrise Sprint, first visit, 13.2 / 13.2 / 39.1 seconds. Returning, 13.2 / 13.2 / 39.5 seconds. Each finish in this pass paid 5. The ordinary and podium payouts explain why finish position matters more than the short approach.

## Functional checks

- The [Bakery contracts](../../src/game/economy/BakeryResale.test.ts) cover all eight products, daily stock, invalid or duplicate payments, mixed baskets, changed wallet or items, old saves and blocked storage. An empty stack disappears. Resale always returns less than the purchase price.
- The [Coral contracts](../../src/game/activities/CoralBeachcombingActivity.test.ts) cover paid repeats, one milestone, three discoveries, failed writes and recovery. From zero, a page funds two Pearl Pitch rounds. Six tickets buy a Cloud Biscuit for three tickets. Cinnamon refuses the biscuit. The next page leaves all three remaining tickets and the biscuit intact.
- The [Adventure scenarios](../../tests/play/r6.5-wp14-repeatable-activities.spec.ts) check the actual shell quest unlock, retained shells, automatic checks for four real landmarks, wrong and duplicate picture input, a second paid page and a practice session with no save changes. Portrait controls and return to the beach were checked separately. Blocking the primary write alone leaves a valid recovery checkpoint. The failure test blocks that checkpoint, verifies the unchanged save, retries the last clue and reloads to verify one payment. A missing Adventure save cannot be silently replaced.
- [The original Bakery scenario](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51019385941/job/157517050799) exceeded 45 seconds. The [replacement tests](../../tests/play/ef3-4b-bakery-sales.spec.ts) share the real Cinnamon dialogue and mixed selection, then separately exercise editing and cancellation or confirmation and reload. Only the requested object crosses the browser boundary. The timeout and assertions remain in force.
- The shared reward listener, policy and service load together. Combining them in the build keeps the 112-file JavaScript limit. No size limit or qualification requirement changed.

Local validation passed, including 1,223 unit tests, type checking, the build and static smoke. Targeted browser tests passed locally. Hosted checks on the new commit remain separate.

## Release decision

David accepted mixed Bakery sales and Coral’s Picture Hunt. WP08B will address the remaining artwork defects. The 2-Shimmer repeat rate still awaits review. Keep the combined PR in draft until acceptance. Then refresh against main, complete final review and qualification, and verify the combined merge and production smoke before closing this package.
