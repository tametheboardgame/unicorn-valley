---
id: VALLEY-WP06C
title: Moonbeam Mini Golf
status: complete
autonomy: amber
depends_on: [VALLEY-WP06B]
parallel_safe: false
human_gate: tablet_playtest
mini_game_platform_impact: new - moonbeam-golf - world-first
test_impact_stage: reviewed
test_impact_scope: Six greens, scorecards, stair traversal, shared admission, save validation and turn recovery
---

# Moonbeam Mini Golf

PR #386 landed at eb1b6eb. Production smoke 49240437449 passed. The previous [arcade design](VALLEY-WP06B-ARCADE-DESIGN.md) sets the layout and release gate.

## Arcade entry and pricing

Take the stairs between the vending machines in Starlight Arcade. Tap any numbered tee upstairs. All tees offer the same six-hole round starting at hole one. Choose Solo for the skippable tutorial or Multiplayer to choose 2–10 players (default two). The confirmation screen shows the wallet balance. Only Pay 1 sparkle and play spends currency. One sparkle covers everyone for six holes. Golf awards no arcade tickets. Each new round requires a separate confirmation.

The optional Adventure golf receipt records the player count and completed turns. Solo records completed holes. Exit saves completed turns, with the current turn restarting on free resume from any tee. A confirmed abandonment closes the receipt. Insufficient balance, cancelled setup and failed purchases do not debit the wallet. A stale receipt cannot replace a later result. Continue still returns to the pier.

Just Games launches the same moonbeam-golf session in free sandbox mode. Solo and multiplayer are both available without reading or writing an Adventure receipt. Both routes use the scene manifest and shared return contract. Temporary pier, direct practice and admission diagnostics have been removed.

Practice Green teaches distance. Shell Bend teaches banking. Tide Gate rewards timing. Driftwood Run has spring drums. Star Bridge has offset crossings and a gentle downhill slope. Moonbeam Finish has a crescent, three lettered one-way warp pairs and a guarded cup.

## Release review

David accepted the gameplay, set a single one-sparkle group price and authorised merge and deployment on 14 December. The paid and sandbox routes passed targeted Chromium tests. All 1,075 unit tests passed, including failed payments, stale receipts and player rotation. Physical hardware was not available for automated checks. The original loading limits remain in force.

PR #389 owns the catalogue and manifest registration. The integration checkpoint should record the verified merge and deployment references and resume the Valley Lights close-out with #384.

## Earlier playtest notes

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
