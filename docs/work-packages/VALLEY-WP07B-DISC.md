---
id: VALLEY-WP07B-DISC
title: Rainbow Disc · timing and touch play
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP00, MG-WP6]
parallel_safe: true
human_gate: Grouped WP07B.1 preview acceptance and separate release authority
mini_game_platform_impact: changed - rainbow-disc
test_impact_stage: provisional
test_impact_scope: Match, three drills, lane signalling, touch and keyboard timing, World and catalogue returns
---

# WP07B.1 · Rainbow Disc

Just Games · agent/mg-wp07b-disc from 379aa182 · 26 December. [Coordination and full ledger](https://github.com/tametheboardgame/unicorn-valley/pull/434). No new entry, save, reward, course or shared runtime changes. Respect [the approved sport](../minigames/RAINBOW-DISC-EXPANSION-DESIGN.md).

## Nine criteria

1. On main, Title → Just Games → Rainbow Disc → Match → Gentle. A 2–0 win and return worked. Medium usability gap. Tapping a receiver selected it with little contrast and gave no way to throw with a second tap. The only touch route required dragging a small disc while watching a separate moving bar. Practice counted five throws even when all missed. Defence could lose its only movement cue. Low severity, a drag outside the canvas could leave the disc detached.
2. [Before and after](wp07b/disc.webp). First pair is the original match. Next two pairs show the painted Meadow pitch, normal play, defence, last pass and finish. Last two show practice and streak outcomes. Keep the existing resident art, positions, markings and board aspect. New local texture loads on demand. Use named open and marked targets, selected ring and boxed meter. Keep feedback clear of result text.
3. Gentle, Standard and Challenge already vary tolerance, speed, minimum drag, defender movement, cue distance and duration. Keep Gentle's pass line visible through the decision. Retain all practice timing profiles. Challenge five-throw score 3, Standard passing 6/6, Gentle Streak 8/8.
4. Keep first to two goals, three catches per attack, readable two-step defence, four attack patterns and variable timing windows. Practice offers five scored targets, six lane choices and eight progressively tighter calls. Existing meaningful variants meet the target without extra modes.
5. Local production build validation passed including 1,246 unit tests, budget and static smoke. 15/15 Chromium Canvas contracts passed including the new tap-to-throw case and existing Meadow, defence, match, practice, keyboard and portrait checks. Rechecked the match and streak through their results after moving confetti away from text.
6. Tap a labelled lane or target, then Throw inside the box. Drag and keyboard share the same release rule. Returning to the menu drops stale controls. A drag that leaves the canvas or loses focus is cancelled. Reduced motion omits optional flashes, shake and receiver feints, retaining the route line. No sound required.
7. The practice hub retains each drill best for this visit. New replay verified after a wrong target. Keep free access and the existing assistance selection.
8. Simulated touch and keyboard. Matched the baseline 2–0 using the new Throw button. Observed a partial target score, six clean passes, missed timing, a perfect eight and a wrong target with the previous best retained. Defence tests include a village goal. Still check a full match loss.
9. Original world match and practice contracts passed. Just Games returned without an Adventure save. Recheck prior-save return and physical input at integration. No changes to launcher, horn coordinates, shared buttons, physics or score logic.

Await grouped UX acceptance, final cumulative review, current-base qualification and release authority.
