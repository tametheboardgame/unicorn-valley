---
id: VALLEY-WP06C
title: Moonbeam Mini Golf
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP06B]
parallel_safe: false
human_gate: tablet_playtest
mini_game_platform_impact: new - world-first course preview
test_impact_stage: provisional
test_impact_scope: Six greens, fixed-step putting, scorecard, upstairs interactions and preview route
---

# Moonbeam Mini Golf

PR #386 landed at eb1b6eb. Production smoke 49240437449 passed. The previous [arcade design](VALLEY-WP06B-ARCADE-DESIGN.md) sets the layout and release gate.

## Practice preview

Use /?diagnostics=1&golf=1 through 6 for direct play. Use /?diagnostics=1&golf=walk for the upstairs route from the arcade. Normal play keeps the stairs closed. Select any tee or complete the six in order. Drag towards the target or adjust aim and power with arrows or WASD and press Space. Each hole records the best completed attempt while the panel is open. No charge, persistent scores, rewards or save changes.

Practice Green teaches distance. Shell Bend teaches banking. Tide Gate rewards timing. Driftwood Run has spring drums. Star Bridge has offset crossings and a gentle downhill slope. Moonbeam Finish has a crescent, three lettered one-way warp pairs and a guarded cup.

## Before release

Review visibility, tablet controls, difficulty and costs with David. Check walking to all tees, stair return, Luma, HUD and pier Continue. Finalise the round and reward policy, catalogue assessment, course art and browser tests before opening the staircase. Remove the temporary direct preview when finalising. Keep the existing loading limits.

## Preview iteration 2

The first visit to hole one offers three unscored practice steps covering putting, angled shots and a shell obstacle. Skip at any time or replay from hole one. The dialog temporarily hosts the existing fullscreen and mute buttons. On exit they return to their original location. Each final-hole entrance matches its exit by letter and colour. Exit arrows indicate launch direction. No warp directly sinks the ball.

Local Chromium checks covered both controls, skip, replay, all three lessons, starting at zero strokes, the former winning portal shot and control restoration. Check physical tablet sizing and the difficulty of the three routes before acceptance.

## Preview iteration 3

Keep the shared audio and fullscreen controls at their normal top-right inset and Exit on the left. Mini Golf Tutorial replaces the game title during practice, with numbered steps, a no-score label and a highlighted instruction. Show the hole selector and scoreboard only during scored play. Compact landscape uses a side panel so the green stays visible.

## Preview iteration 4

Select 2 players to start a local match from hole one. Each player plays the same green before advancing. Player 1 starts each hole. A ready screen protects the handover. Each turn ends at the cup or eight strokes. Both scorecards show actual strokes, with no retries or hole selection. Lowest total wins, equal totals draw. Play again resets both cards. Leaving a match restores solo best scores and restarts the previous hole or lesson. Match state lasts only while the golf panel is open. No save or economy changes.

Tested a complete 12-turn draw and rematch with an accelerated clock in isolated Chromium, plus touch handovers, controls, exit confirmation and solo return in the built preview. Verify on a physical tablet before release and review the eight-stroke limit with David.

## Preview iteration 5

Multiplayer replaces the fixed two-player button. A fresh setup starts at two and offers every group size up to ten. Each player completes the same hole in number order. The scorecard highlights the incoming player and scrolls on short screens. Joint winners share first place. Play again keeps the group size and clears every score.

Verified all nine sizes in unit tests, including a partial tie. An accelerated Chromium run completed all 60 turns with ten players and reset the scores for a rematch. Touch checks covered the default count, ten-player selection, handover, exit and fresh setup.
