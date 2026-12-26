---
id: VALLEY-WP07B-CLAW
title: Cloud Claw · practice and feedback
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Grouped WP07B.2 play and visual acceptance, then separate release authorisation
mini_game_platform_impact: changed - cloud-claw
test_impact_stage: provisional
test_impact_scope: Lever, settling, three-drop drills, original slip odds, return and settlement
---

# WP07B.2 · Cloud Claw

26 December 2026. [Just Games portfolio #434](https://github.com/tametheboardgame/unicorn-valley/pull/434). Baseline round at `379aa182`. Compared the Arcade code with released `371ca6a9`, which added #432 and left this cabinet unchanged. The three skill cabinets share a preview and paid regression journey. Preserve the same scene, launcher, session and save contract.

## Nine criteria

1. Title → Just Games → Cloud Claw → Start grabbing. A three-drop round ended at 1/3. Even an exactly centred and stationary grab can slip 45% of the time. This made it difficult to learn what good alignment looks like. A teaching gap, not a fault in the agreed paid odds.
2. [Second pair and new outcomes](wp07b/arcade-skills.webp). Keep the illuminated frame, articulated claw and twelve plush toys. The Steady arrow shows the grip position. Trio marks eligible toys and names the shape. The last arrow now clears at the result. Shallow landscape phones reuse the inactive lever space for the picker.
3. Steady adds six local units to the grip radius and removes random slips. Classic retains real grip widths, swing and slip probability. Trio requires the named shape at normal precision, without random slips.
4. Three drops. Four of each shape, two rows. Trio changes the starting shape on replay and asks for each exactly once. Unit checks exercise every order, caught items, the wrong shape and displaced toys.
5. Repeat tests covered a complete miss, two Steady catches and all three catches in both drills. For precision, drove the lever with timed A presses on a controlled browser clock. The touch journey covers all three prompts and a different first request on replay. The earlier lever and keyboard contracts passed.
6. Tap a drill or use Left and Right before Start. A named shape plus arrows works without colour or sound. Slide the lever, release to settle, then Drop. The normal cabinet still warns about settling.
7. Keep the selected drill between attempts until exit. No new storage. A missed grab permits the next attempt. Classic can still drop a slipped toy at a new position.
8. Captures show caught counts and 0 to 6 points. Scoring remains two per actual catch. Tested the original grip and chance across the rail including moved and previously collected toys.
9. The paid path always uses Classic. Existing paid play and wallet checks passed. Free selection, Trio goals and replay never advance a paid receipt or create an Adventure slot.

## Checks and remaining gates

See [the phone captures](wp07b/arcade-phones.webp). Chromium Canvas and simulated touch. Local unit and browser contracts include CabinetPractice, StarlightArcadeService, the MG-WP4 caller and input cases and WP19 Starlight Arcade. The paid journey uses a test save, three cabinets, daily redemption, exit and reload. No live saves used.

Keep hosted play, human review, physical device observations, integrated regression, final impact review and current-base qualification distinct. No release authorised.
