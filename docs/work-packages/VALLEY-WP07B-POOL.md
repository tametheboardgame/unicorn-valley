---
id: VALLEY-WP07B-POOL
title: Tidepool Billiards · table practice
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - tidepool-billiards
test_impact_stage: reviewed
test_impact_scope: Racks, shots, cue guide, orientation and original paid layout
---

# WP07B.2 · Tidepool Billiards

26 December 2026. [Portfolio](VALLEY-WP07B-MINI-GAME-PORTFOLIO.md). Baseline 379aa182, unchanged cabinet on released 371ca6a9 and planning merge d71e51fe. Keep the canonical scene and launcher. Practice choices are local to Just Games. Classic is the default.

## Nine criteria

1. Just Games → Tidepool Billiards. Finished eight shots with 0/3. No crash. A fixed rack made learning the first pocket and varying the next round unnecessarily difficult. Low priority.
2. [First four frames](wp07b/tables.webp). Keep the shell pockets, coloured balls and table. Bound the dotted Harbour line at the cushion. Remove the choice buttons at break.
3. Harbour places balls near pockets with a straight opening shot and longer sight. Classic retains the original spread. Reef groups the balls and requires planning angled shots.
4. Three racks with the original three balls, eight shots, rebound, friction and pocket rules. Clear all three in each rack. No mandatory unlock.
5. Played each rack via the menu. All three cleared in three shots each with controlled touch input. The rule test reproduces those nine shots using the public physics loop. Checked keyboard aliases, touch and rotation.
6. Tap a rack or use Left and Right. Harbour starts lined up with the first pocket. Adjust direction and power with the normal controls. Preserve the original short guide on Classic.
7. Retry the opening and optimise the number of shots or change the rack before playing. No account record or extra currency.
8. Verified zero on the old rack and three colours pocketed for six points in each new round, replay and exit. No extra shot allowed after clearing.
9. Free play made no Adventure save. Paid launch retains the original layout and receipt. Recheck a paid full round after integration.

## Evidence and gates

[Portrait controls](wp07b/tables-phone.webp). Local Chromium, simulated touch and controlled clocks for reproducible shots. These outcomes establish reachability. Child difficulty and device latency need human judgement. TablePractice, PierPuckRules, DownstairsArcadeRules, StarlightArcadeService, the new table practice browser suite, MG-WP4 and WP19 Arcade cover the shared review. Nine focused Chromium Canvas checks passed including both vending keypads, jam recovery, four paid launches, a retained Puck receipt and the upstairs Golf group charge. No live profile used.

## Acceptance and cumulative review

On 27 December 2026 the owner accepted the visuals and gameplay in [the grouped preview](https://37a1ff0e.everhorn.pages.dev/) at `eeba595d1a1eeb27275864aebb9e352550bdf789` for final testing. The review covers this group only. Device unspecified. Release authorisation remains separate.

Revalidated against d71e51fe. Reviewed the cumulative diff with no change to the accepted runtime, launcher, Adventure saves or economy. Local validation passed again with 1,260 unit tests, build, architecture, performance budgets and static smoke. Require current-head qualification, immutable smoke and integrated regression, including older profiles and physical observation.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
