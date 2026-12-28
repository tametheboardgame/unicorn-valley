---
id: VALLEY-WP07B-DARTS
title: Lantern Darts · table practice
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - lantern-darts
test_impact_stage: reviewed
test_impact_scope: Angle, force, moving target, live sight and paid scoring
---

# WP07B.2 · Lantern Darts

26 December 2026. [Portfolio](VALLEY-WP07B-MINI-GAME-PORTFOLIO.md). Baseline 379aa182, unchanged cabinet on released 371ca6a9 and planning merge d71e51fe. Keep the canonical scene and launcher. Practice choices are local to Just Games. Classic is the default.

## Nine criteria

1. Just Games → Lantern Darts. Scored 3/10. Both timing instructions relied on green and every throw had the same centre. Medium accessibility gap.
2. [Middle four frames](wp07b/tables.webp). Retain the lantern, board and throw animation. Paired arrows mark both timing windows. Cover the old central star when a different target is in play.
3. Guided widens the bull and tracks the live predicted height. Classic keeps the original bull. Stars changes the required angle and force on each throw and ends on the centre.
4. Five throws per round. Three courses, five distinct Stars positions. Preserve existing paid sweep periods and board radius.
5. Completed all three via the menu and timed touch input, 10/10 on each. Checked the star and both gauges after each change. Geometry tests project every ideal throw onto the displayed target.
6. Choose before play. Tap once to set angle and again for power. Arrows and words supplement the colour cue, including paid Classic. Audio is unnecessary.
7. Practise the centre with a sight, remove it or chase the next star. Retry after five throws without changing a save.
8. Verified misses, one for a board hit, two for the marked target and the five-star celebration. No extra points or throws.
9. Free return left Adventure storage unchanged. Paid launch retains Classic and a single charge. Recheck full ticket settlement after integration.

## Evidence and gates

[Portrait controls](wp07b/tables-phone.webp). Local Chromium, simulated touch and controlled clocks for reproducible shots. These outcomes establish reachability. Child difficulty and device latency need human judgement. TablePractice, PierPuckRules, DownstairsArcadeRules, StarlightArcadeService, the new table practice browser suite, MG-WP4 and WP19 Arcade cover the shared review. Nine focused Chromium Canvas checks passed including both vending keypads, jam recovery, four paid launches, a retained Puck receipt and the upstairs Golf group charge. No live profile used.

## Acceptance and cumulative review

On 27 December 2026 the owner accepted the visuals and gameplay in [the grouped preview](https://37a1ff0e.everhorn.pages.dev/) at `eeba595d1a1eeb27275864aebb9e352550bdf789` for final testing. The review covers this group only. Device unspecified. Release authorisation remains separate.

Revalidated against d71e51fe. Reviewed the cumulative diff with no change to the accepted runtime, launcher, Adventure saves or economy. Local validation passed again with 1,260 unit tests, build, architecture, performance budgets and static smoke. Require current-head qualification, immutable smoke and integrated regression, including older profiles and physical observation.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
