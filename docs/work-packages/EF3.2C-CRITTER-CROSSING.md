---
id: EF3.2C
title: Critter Crossing
status: waiting_human
autonomy: amber
depends_on: [EF3.2A]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: new - critter-crossing - world-first
test_impact_stage: provisional
test_impact_scope: Rescue unlock, cabinet access, catalogue practice, paid rounds and ticket settlement
---

# EF3.2C · Critter Crossing

[Try free practice](https://agent-world-ef3-2-missing-cr.unicorn-valley.pages.dev/?diagnostics=1&scene=critter-crossing). The diagnostic shortcut works on development and branch previews only. It does not complete a rescue.

## Playtest

- Tap a plus sign to lay a bridge. Tap an existing bridge to remove it. Each row holds one bridge. Every friend travels downwards and crosses every bridge they meet.
- Guide each friend to the glowing den. Press Go to watch the route. With a keyboard use up and down to choose a row, left and right to toggle its bridges and Space or Enter to go.
- Try a wrong turn and retry. The six crossings have no timer. A first attempt earns two points, a corrected trip earns one. Check rotation, pause, reduced motion and returning to the calling screen.
- On an older save, visit the cabinet beside the central carpet, just above Skill Alley. It should suggest a missing friend. No payment or change to access for any other game.
- Complete [the three rescues](EF3.2A-MEADOW-CRITTER.md) in any order. Check Book > Goals and revisit the cabinet after reloading. Just Games should now offer the same game in free practice.

## Implementation and checks

The three saved quest completions are the permanent unlock. This includes saves with existing rescues. There is no separate reward write or claim action. The world session uses the existing one-Shimmer price and a maximum of 12 tickets. Leaving mid-round retains the receipt for a fresh attempt without charging again. Just Games cannot spend or award anything.

The scene shares the Arcade shell, catalogue and session contract. Its artwork loads on demand. The existing Arcade art bundle also contains the room art to keep the largest scene within budget.

Contracts cover the six rescue orders, old saves, solvable routes, resume and duplicate settlement, catalogue visibility, cabinet navigation and a complete paid touch round. The previous Chromium shard timed out on vending input. The keypad uses the layout snapshot change from #422, refreshing it on rotation. Human playtest, final CI and merge approval remain outstanding.
