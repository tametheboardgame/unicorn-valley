---
id: EF3.2C
title: Critter Crossing
status: approved
autonomy: amber
depends_on: [EF3.2A]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: new - critter-crossing - world-first
test_impact_stage: reviewed
test_impact_scope: Rescue unlock, cabinet access, catalogue practice, paid rounds and ticket settlement
---

# EF3.2C · Critter Crossing

[Try free practice](https://agent-world-ef3-2-missing-cr.unicorn-valley.pages.dev/?diagnostics=1&scene=critter-crossing). The diagnostic shortcut works on development and branch previews only. It does not complete a rescue.

## Ten levels

David approved the original cabinet at c5920b20. Lily Pond keeps those six puzzles. The other nine levels add 54 new trips. Each friend makes two crossings per level.

- Start with Lily Pond, then try First Starlight to learn how to collect stars. A friend must collect every star on the way to the correct den. A missed star stays lit.
- Starfall Summit has eight bridge rows and six stars per trip. Each trip needs at least six bridge changes. The puzzle tests check every possible arrangement across all 60 trips.
- In the Arcade each six-trip level costs one Shimmer. Finish the level to unlock the next. The next level button only opens the selector. Starting another level is a separate action. You can replay earlier levels.
- Free practice offers all ten levels after the cabinet unlock. Practice ticks last for the visit and never affect paid progress.

## Playtest

- Tap a plus sign to lay a bridge. Tap an existing bridge to remove it. Each row holds one bridge. Friends cross every bridge they meet. On short landscape screens the longer boards run left to right to keep touch targets large.
- Guide each friend to the glowing den. Press Go to watch the route. With a keyboard use up and down to choose a row, left and right to toggle its bridges and Space or Enter to go. On a sideways board, choose the column with left and right, then toggle bridges with up and down.
- Try a wrong turn and retry. Each level has six trips with no timer. A first attempt earns two points, a corrected trip earns one. Check rotation, pause, reduced motion and returning to the calling screen.
- On an older save, visit the cabinet beside the central carpet, just above Skill Alley. It should suggest a missing friend. No payment or change to access for any other game.
- Complete [the three rescues](EF3.2A-MEADOW-CRITTER.md) in any order. Check Book > Goals and revisit the cabinet after reloading. Just Games should now offer the same game in free practice.

## Implementation and checks

The three saved quest completions are the permanent unlock. This includes saves with existing rescues. There is no separate reward write or claim action. The world session uses the existing one-Shimmer price and a maximum of 12 tickets. Leaving mid-round retains the level on the receipt for a fresh attempt from trip one without charging again. The highest cleared level saves alongside the tickets. A settled receipt from the original preview counts as Level 1. Just Games cannot spend or award anything.

The scene shares the Arcade shell, catalogue and session contract. Its artwork loads on demand. The existing Arcade art bundle also contains the room art to keep the largest scene within budget.

Contracts cover the six rescue orders, old saves, solvable routes, resume and duplicate settlement, catalogue visibility, cabinet navigation and a complete paid touch round. The previous Chromium shard timed out on vending input. The keypad uses the layout snapshot change from #422, refreshing it on rotation. David approved the ten-level preview at 76fb42b4 on 21 December 2026 and authorised merge after qualification. Local validation passed 1,200 tests, build, performance and static smoke. A paid touch round awarded 12 tickets for one Shimmer. Draft CI failed the Pier Puck drag after keyboard input. The test now checks that the mallet reaches the initial touch before dragging, keeping the original end threshold. All six Chromium shards, cross-browser checks and the Merge Gate passed in run 50860174987. Merged as c4703663 in #423. Production smoke 50867535773 passed.
