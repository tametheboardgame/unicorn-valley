---
id: VALLEY-WP07B-DISC
title: Rainbow Disc · timing and touch play
status: complete
autonomy: amber
depends_on: [VALLEY-WP00, MG-WP6]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - rainbow-disc
test_impact_stage: reviewed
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
8. Simulated touch and keyboard. Matched the baseline 2–0 using the new Throw button. Observed a partial target score, six clean passes, missed timing, a perfect eight and a wrong target with the previous best retained. Defence tests include a village goal. The hosted loss is recorded below.
9. Original world match and practice contracts passed. Just Games returned without an Adventure save. Recheck physical input at integration. No changes to launcher, horn coordinates, shared buttons, physics or score logic.

## Accepted player checkpoint

The owner accepted the visuals and play of [5217ff25](https://2de5f2d3.everhorn.pages.dev/) for final testing on 26 December 2026. [Portfolio checkpoint #434](https://github.com/tametheboardgame/unicorn-valley/pull/434) recorded it at 14:11 GMT. No gameplay changes since that preview.

A hosted Challenge match ended 0–2. Retry and exit worked without creating an Adventure slot. With a synthetic schema 12 profile, a new Chromium test used both Meadow interaction prompts to enter the match and practice. Leaving each and reloading preserved the player, seven Shimmers and an existing picture record. This supplements the 15 original checks. Reviewed assistance, tap and drag release, interruption, scoring and both callers.

Keep native device observations distinct from browser and simulated touch results. Require current-base qualification, immutable smoke and separate release authority. The portfolio coordination record remains with Just Games in #434.

## Qualification base, 26 December 2026

Includes released Crystalarium #432 (371ca6a9) and the integrated WP07B plan #434 (d71e51fe). No further changes to this game since the accepted preview. Any subsequent main change requires renewed qualification before merge.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
