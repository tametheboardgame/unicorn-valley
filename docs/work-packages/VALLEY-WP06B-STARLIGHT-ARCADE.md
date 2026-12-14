---
id: VALLEY-WP06B
title: Starlight Arcade
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05T, VALLEY-WP06A]
parallel_safe: false
human_gate: arcade_preview
mini_game_platform_impact: new - pier-puck - world-first
test_impact_stage: reviewed
test_impact_scope: Four world-first downstairs games, shorter table fixtures, fixed-step pool and maze, rhythm modes and timing, dart accuracy, paid round receipts, free Just Games practice and vending keypad purchases, and the closed mini golf staircase
---

# Starlight Arcade

David requested a bigger arcade with a staffed prize counter, rotating stock, original cabinets and young unicorns visiting. The [arcade design and build sequence](VALLEY-WP06B-ARCADE-DESIGN.md) covers both floors and the controls, physics and reward rules for each cabinet.

- The arcade is available from the first Beach visit. The ground floor uses open circulation around separate bays with high-contrast stone-capped walls. The main walkway connects the skill cabinets, reel gallery and Starling's counter. The staircase is blocked by a Mini Golf opening soon sign. The six-hole layout remains available for mini golf development. Poppy, Milo and Sandy have short conversations on the ground floor.
- Talk to Starling to see the daily shelf or ask about the arcade. The shelf has one prize each from Everyday, Special, Rare and Showcase. The 300 cosmetic keepsakes return in a fixed shuffled rotation, one of each tier each day. The four prices are 25, 100, 350 and 1,000 tickets.
- Pearl Pitch gives the player five pearls. A ring earns one ticket and a bullseye earns two. Cloud Claw gives three attempts at a jumbled pile of plushies. Slipped toys fall back into the pile. Each toy delivered to the chute earns two tickets. The three Starlight Reels cabinets have progressively faster reels and give two tickets for each matching row.
- Pier Puck is a first-to-three table hockey match against the Harbour Keeper. Its win and loss screens show the score, ticket award, replay and return. A completed paid match earns two tickets per player goal. The same game offers a slower free practice match in Just Games.
- Tidepool Billiards is an eight-shot pool puzzle. Pier Pulse offers two, three or four buttons at Slow, Normal or Fast speed, with an original 24-note chart for each layout. Lantern Darts locks both angle and force for each of its five throws. Moonlight Maze progresses through three levels with time, shield and freeze power-ups. All four games share the existing paid Adventure and free Just Games launch and return path.
- A paid round costs one sparkle from the Adventure balance. Entry shows the cost and balance before charging. Re-enter an unfinished round without paying again. Just Games offers free practice.
- Tickets buy the daily prizes and six numbered choices at each vending machine. The keypad starts a coil and drop animation. A rare jam puts that machine out of service briefly without taking tickets. Delivered treats and redeemed prizes appear in the Bag. The shared HUD shows the ticket balance below Shimmer on both arcade floors. The Bag shows the same balance throughout Adventure. Click-to-walk, Luma, quest progress and the Beach Continue point are preserved.

## Qualification and sequencing

The arcade builds on the accepted WP06A walkable scene, HUD and companion contracts. David accepted the arcade layout on 12 December 2026 at `2804544`. The World stream owns the shared registry edits. [WP06A PR #385](https://github.com/tametheboardgame/unicorn-valley/pull/385) merged at `1bfd25bd` after its [protected CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48869437681) and [deployment smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48869437767) passed. WP06B includes that integration commit. David confirmed the revised Pier Puck was winnable on 13 December and requested an arcade polish pass. David accepted the polish and asked for shorter, wider table housings paired with working versions of all four remaining downstairs games. David liked Moonlight Maze and Tidepool Billiards in the playtest. The next-phase expansion of Moonlight Maze is recorded in the design notes for after the current Valley Lights section. David accepted the downstairs build on 13 December, asked to close the staircase and authorised the downstairs production release. Start the separate Moonbeam Mini Golf implementation after verifying this deployment. The disposable direct preview uses separate save keys.

Check room geometry, the closed staircase with touch and keyboard, staff dialogue, the new vending and Maze Nook fixtures, the paid cabinets, four distinct daily offers, local midnight, Just Games isolation, no second charge when resuming, idempotent awards, legacy Easy receipts, independent Medium and Hard receipts, prize redemption and safe Continue. Check Pier Puck's swept goals and touch steering, table clearance, pool shots and pocket capture, rhythm timing, dart ring boundaries, and maze reachability and homecoming. The design record carries the next cabinet sequence and the upstairs mini golf plan.

Final review covers the scene, map collision, keyboard and touch interaction, stock and spend, save and paid receipt compatibility, result and return flows, and the cabinet and world tests. The reviewed PR records the final contract list. Capture the merge SHA, exact-head deployment smoke and production check when they are available.

The shared section roadmap stays with the existing [integration checkpoint #384](https://github.com/tametheboardgame/unicorn-valley/pull/384). Reconcile its arcade entry with this release and the separate Moonbeam Mini Golf follow-up after integration.
