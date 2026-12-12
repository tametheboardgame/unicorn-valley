---
id: VALLEY-WP06B
title: Starlight Arcade
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05T, VALLEY-WP06A]
parallel_safe: false
human_gate: arcade_preview
mini_game_platform_impact: new - pier-puck - world-first
test_impact_stage: provisional
test_impact_scope: Pier Puck fixed-step table physics, tabletop controls, paid match recovery and free Just Games practice alongside the approved two-floor arcade
---

# Starlight Arcade

David requested a bigger arcade with a staffed prize counter, rotating stock, original cabinets and young unicorns visiting. The [arcade design and build sequence](VALLEY-WP06B-ARCADE-DESIGN.md) covers both floors and the controls, physics and reward rules for each cabinet.

- The arcade is available from the first Beach visit. Both floors use open circulation around separate bays with high-contrast stone-capped walls. The main walkway connects the skill cabinets, reel gallery, Starling's counter and the future games. One staircase leads to the upstairs mini golf walkthrough, with three numbered holes on each side of the aisle. Poppy, Milo and Sandy have short conversations on the ground floor.
- Talk to Starling to see the daily shelf or ask about the arcade. The shelf has one prize each from Everyday, Special, Rare and Showcase. The 300 cosmetic keepsakes return in a fixed shuffled rotation, one of each tier each day. The four prices are 25, 100, 350 and 1,000 tickets.
- Pearl Pitch gives the player five pearls. A ring earns one ticket and a bullseye earns two. Cloud Claw gives three front-facing drops from a touch lever for two tickets per plush. Starlight Reels scrolls vertically through three symbols per reel and gives two tickets for each matching row.
- Pier Puck is a first-to-three table hockey match against the Harbour Keeper. A completed paid match earns two tickets per player goal. The same game offers a slower free practice match in Just Games.
- A paid round costs one sparkle from the Adventure balance. Entry shows the cost and balance before charging. Re-enter an unfinished round without paying again. Just Games offers free practice.
- Tickets buy the daily prizes. Owned items are marked and appear in the Bag. The shared HUD shows the ticket balance below Shimmer on both arcade floors. The Bag shows the same balance throughout Adventure. Click-to-walk, Luma, quest progress and the Beach Continue point are preserved.

## Qualification and sequencing

The arcade builds on the accepted WP06A walkable scene, HUD and companion contracts. David accepted the arcade layout on 12 December 2026 at `2804544`. The World stream owns the shared registry edits and will integrate WP06A before rechecking the WP06B diff against main. Review Pier Puck controls and match pacing on a tablet before qualifying this package. The disposable direct preview uses separate save keys.

Check room geometry, both floor transfers, staff dialogue, the paid cabinets, four distinct daily offers, local midnight, Just Games isolation, no second charge when resuming, idempotent awards, prize redemption and safe Continue. Check Pier Puck's swept goal crossing, rebounds, frame-rate independence and touch steering. The design record carries the next cabinet sequence and the upstairs mini golf plan.
