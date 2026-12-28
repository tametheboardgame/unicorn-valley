---
id: VALLEY-WP07B-PUCK
title: Pier Puck · table practice
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - pier-puck
test_impact_stage: reviewed
test_impact_scope: Keeper decisions, goals, touch, return and original paid receipt
---

# WP07B.2 · Pier Puck

26 December 2026. [Portfolio](VALLEY-WP07B-MINI-GAME-PORTFOLIO.md). Baseline 379aa182, unchanged cabinet on released 371ca6a9 and planning merge d71e51fe. Keep the canonical scene and launcher. Practice choices are local to Just Games. Classic is the default.

## Nine criteria

1. Just Games → Pier Puck. Lost 0–3 against the standard keeper. No crash. A learner had no way to practise drawing the keeper out before a counterattack. Low priority.
2. [Bottom four frames](wp07b/tables.webp). Retain the bright rink, player star, contrasting mallets and separate dragging area. Show keeper choices on the idle rink and remove them while playing.
3. Gentle overcommits to the wings, leaving the centre open. Classic keeps the original pursuit. Striker anticipates the path and challenges further up the rink. Preserve the wider opposing goal and larger player mallet.
4. One full match against each of three keepers. First to three. No extra goals, opponents or changes to collision physics.
5. Ordinary menu and touch drag. Played to 3–1 against Gentle, 3–0 against Classic and both 3–0 and 2–3 against Striker. Checked rotation, pausing and reopening a paid match on its original receipt.
6. Choose before serving. The keeper hint suggests drawing wide or a bank shot. Drag below the rink so the puck stays visible. Keep keyboard movement and visible score.
7. Try the same opening against a different defence. Change opponents before starting, never during a point. Replay without a persistent ranking.
8. Observed final scores for a win and a partial loss, followed by replay and exit. Paid scoring still awards two tickets per actual goal, maximum six.
9. Free match left Adventure storage unchanged. One paid entry, receipt retained after return. Paid keeper ignores the free choice.

## Evidence and gates

[Portrait controls](wp07b/tables-phone.webp). Local Chromium, simulated touch and controlled clocks for reproducible shots. These outcomes establish reachability. Child difficulty and device latency need human judgement. TablePractice, PierPuckRules, DownstairsArcadeRules, StarlightArcadeService, the new table practice browser suite, MG-WP4 and WP19 Arcade cover the shared review. Nine focused Chromium Canvas checks passed including both vending keypads, jam recovery, four paid launches, a retained Puck receipt and the upstairs Golf group charge. No live profile used.

## Acceptance and cumulative review

On 27 December 2026 the owner accepted the visuals and gameplay in [the grouped preview](https://37a1ff0e.everhorn.pages.dev/) at `eeba595d1a1eeb27275864aebb9e352550bdf789` for final testing. The review covers this group only. Device unspecified. Release authorisation remains separate.

Revalidated against d71e51fe. Reviewed the cumulative diff with no change to the accepted runtime, launcher, Adventure saves or economy. Local validation passed again with 1,260 unit tests, build, architecture, performance budgets and static smoke. Require current-head qualification, immutable smoke and integrated regression, including older profiles and physical observation.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
