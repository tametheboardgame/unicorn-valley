---
id: VALLEY-WP07B-CHESS
title: Sunbeam Chess · board and capture cues
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP00, MG-WP5]
parallel_safe: true
human_gate: WP07B.1 grouped visual and play review and separate release authority
mini_game_platform_impact: changed - sunbeam-chess
test_impact_stage: provisional
test_impact_scope: Board pieces, goals, legal captures and hints, lessons and puzzles, opponents, match resume, keyboard navigation and both callers
---

# WP07B.1 · Sunbeam Chess

26 December · agent/mg-wp07b-chess · main 379aa182 · Just Games. [Portfolio coordination](https://github.com/tametheboardgame/unicorn-valley/pull/434). Preserve the Academy modes, rules engine, journal and local progress. Additional courses belong to the existing Chess roadmap.

## Nine criteria

1. From Title → Just Games → Sunbeam Chess, completed all eight lessons and four puzzles via real board taps before and after. In Capture Carefully the F7 rook covered the destination star and a filled legal dot. The keyboard footer had cream text on a pale background. In Coach, the black pawn was substituted by a differently sized emoji. Medium teaching issues, no fault with legality.
2. [Board comparison and journeys](wp07b/chess.webp). First two rows compare the occupied goal and Coach game. Remaining pairs show the last lesson and puzzle, Academy, Coach exit, three opponent replies and catalogue. Original ivory and violet pieces drawn once per type and side, with contrasting outlines, consistent footprint and no emoji substitution. Retain the large squares and all piece IDs.
3. Dandelion, Clover and Sunbeam still offer three distinct opponent profiles. All responded after e4. Tried Hint, Restart, Opponents and return with simulated touch. Retain no-pressure Coach and the two teaching tracks.
4. Existing scope is sufficient. Eight graded movement and tactical lessons, four legal positions including check, escape and mate, and complete chess matches. No new piece behaviour or opponent engine.
5. Local validation and budgets passed including 1,246 unit tests. All 13 existing Chromium Canvas Academy checks plus new occupied goal and Village return tests passed. Includes check warning, legal moves, mate, history, undo, resume, keyboard and portrait containment.
6. A star on the corner survives occupation. A distinct outline marks legal captures. Text explains tap, keys, dots and rings. No animation, sound or timing needed. Existing escalating hints remain available.
7. Learning storage showed eight lesson IDs and four puzzle IDs, one solve per puzzle. Active Coach and Friendly can be resumed. No Adventure slot created in ordinary Just Games play.
8. Last lesson and puzzle finish at their own lists. Existing game outcomes and history remain intact. Verify full match win, loss and draw across callers in integrated testing.
9. Village plaza table via world interaction → Academy → Escape returned to Sunbeam Village. Catalogue plays returned to Just Games. Same scene and learning storage. No economy or save migration change.

Still require hosted review, prior-game record replay, physical observations, latest-base qualification and separate release authority. Stream coordination remains with #434.
