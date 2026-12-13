---
id: VALLEY-WP06B-ARCADE-DESIGN
title: Starlight Arcade design and build sequence
status: in_progress
autonomy: amber
depends_on: []
parallel_safe: false
human_gate: arcade_preview
mini_game_platform_impact: new - pier-puck - world-first
---

# Starlight Arcade design and build sequence

The arcade is a walk-in destination on Starlight Pier. Its first floor should be enjoyable to visit before choosing a game. David asked for a larger arcade, a staffed prize counter, rotating prizes, more cabinets and younger unicorns hanging out. This record defines the layout, game rules and review slices for WP06B.

## Ground floor

Each floor is 2,720 × 1,660 world pixels. Low walls with pale stone caps and dark bases separate the bays from the broad central walkway. The staircase, the door threshold and the cabinets provide landmarks. The camera follows the player while the shared Map, Bag, Book and Settings stay fixed on screen.

```mermaid
flowchart TD
    Counter["North · Starling’s counter"] --- Aisle["Central aisle"]
    Aisle --- West["West · Skill cabinets"]
    Aisle --- East["East · Reel gallery"]
    Aisle --- Lobby["South · Lobby and pier door"]
    East <-->|"Staircase"| Golf["Upstairs · Mini golf"]
```

- South. The pier entrance leads into a clear foyer. Tap the threshold to return to the pier.
- West. Skill Alley houses Cloud Claw and Pearl Pitch. Rhythm & Darts has Pier Pulse and Lantern Darts. Moonlight Maze shares its nook with a constellation display and a viewing bench.
- East. Pier Puck and Tidepool Billiards stand side by side with their long axes running north–south. Three Starlight Reels cabinets fill the Reel Gallery. Pier Fizz and Moon Snacks flank the broad staircase to mini golf from the north-east. Both vending machines are scenery.
- North. Starling's counter fronts the main walkway. Talk to Starling to claim prizes or ask about the arcade.
- Upstairs. Holes 1–3 go up the left side through Practice Green, Shell Bend and Tide Gate. Holes 4–6 come down the right through Driftwood Run, Star Bridge and Moonbeam Finish. Every tee has its hole number, and each bay opens onto the central walkway. The staircase returns to the arcade. The course is open for a walkthrough while gameplay is in development.

All cabinets, benches and barriers have shared traversal geometry for walking, touch navigation and companion following. Approach markers are outside fixtures. Cabinet names and prices are fitted to the machines. Render children at smaller scale with readable name tags and short lines about what they are doing. Every active control must work on a landscape tablet.

Render the floor and low walls to cached textures. Keep wall depth tied to the shared traversal geometry. The arcade reuses the Beach player textures so walking through the door does not regenerate the same unicorn poses.

## Tickets, sparkles and prizes

- A game explicitly confirms its sparkle fee before play. Begin with one sparkle per round for the ground-floor prototype. Use the same Adventure currency shown as Shimmer in the HUD. Opening a machine is free. Re-entering an unfinished round restarts the game with the existing receipt. Just Games uses the same scene for free practice.
- Show the ticket balance below Shimmer on both arcade floors and in the Bag in all Adventure locations. Read the existing saved balance and refresh it after a cabinet round or a prize redemption.
- Keep sparkles and tickets separate. Use tickets for every cabinet initially. Reels award tickets only. Trial capped sparkle awards later for repeatable skill milestones in rhythm, hockey, pool, darts, maze or golf. Start with a first qualifying result per skill cabinet per local day and a maximum of one returned sparkle for each qualifying result. Measure earn/spend rates against existing Beach play before enabling it. Tickets, prizes, game receipts and any sparkle rewards use the shared save transaction.
- Register 300 cosmetic Bag keepsakes, 75 each in Everyday, Special, Rare and Showcase. The tiers cost 25, 100, 350 and 1,000 tickets. The catalogue combines fifteen illustrated themes with five distinct collectible types per tier. Keep stable item IDs and preserve the Moon Shell Pin and Pier Lantern Charm.
- Stock exactly one item per tier. Select each tier by an independently seeded 75-day permutation of unique items, indexed by the player's local calendar date. Refresh the line-up at midnight, without rerolling on reload and with every item returning once each rotation. Mark owned items, and validate the current day's stock at redemption. One local write applies the ticket debit and the reward together. The catalogue and rotation work offline and require no clock service.

## Cabinets and physics

### Claw machine · Cloud Claw

Three grabs per round. Show the machine from the front with a layered pile of twelve plushies in different shapes and angles. Pull the on-screen lever to drive the gantry left or right, or hold the arrow keys. The claw has a little inertia and leans while moving, so stopping above a small plush matters. The claw grabs the closest reachable plush. A centred, still grab has a 45% chance of slipping. An off-centre or moving grab raises that chance, up to 82%. When the grip slips, the toy falls back into the pile and can be grabbed again. Only a delivery into the chute scores. Test a miss, a slip, a clean catch and a released lever on a tablet. Direct taps on the window are for looking at the toys.

### Rhythm · Pier Pulse

Four hooves or lanes. Watch a short original call-and-response pattern, then answer with big pads or keys. Begin with six to twelve notes at a moderate tempo. Provide a visual pulse and chord symbols, a slower practice mode and hold duration hints. Time hits against an audio or monotonic song clock, with symmetric early/late windows. Keep isolated input offsets per audio device where practical. Pause cleanly on blur. Licence original tracks or create them for the game. The preview can use simple percussion and visual cues.

### Reels · Starlight Reels

Show three symbols vertically on each of three reels. Press Stop for each reel. Each of the three horizontal rows scores two tickets when its three symbols match, for up to six tickets. Highlight exactly the rows that won. Show the three row rule before charging. Label the cabinets Easy, Medium and Hard and increase the reel speed at each step. Each cabinet has its own paid round receipt. An existing Starlight Reels receipt belongs to Easy. Scroll the symbol strips vertically through the three-row window. Each reel locks the nearest visible step at the stop and settles on the ruled grid. Retain clear, generous timing and visible symbols for touch players. Winnings are tickets and the fixed cost stays visible.

### Table hockey · Pier Puck

Drag the pink mallet or steer it with WASD or the arrow keys. Both control methods use the same speed cap and stay in the player's half. Face the Harbour Keeper in a race to three goals. The player has a larger mallet, a wider goal to aim for and a longer pause before each serve. Each paid match costs one sparkle and awards two tickets per goal scored. Practice in Just Games is free, with a slower keeper and no ticket payout. Pause between shots or leave and reopen an unfinished match on the same receipt. After the third goal, show a dedicated win or loss screen with the final score, paid ticket award and buttons to play again or return.

Simulate puck drag, rail rebounds and mallet impacts at 120 Hz. Check the puck's swept crossing against the goal mouth and its radius. After a goal, serve towards the player who conceded it. Serve again if the puck stalls without awarding a goal. The keeper reacts at fixed intervals and moves more slowly than the player. The simulation is independent of Phaser rendering. Review the mallet speed, bank shots and keeper difficulty on a tablet before reusing the table primitives for Tidepool Billiards.

### Pool · Tidepool Billiards

Use an original small-table puzzle before considering opponent play. Aim by dragging the cue line, set power by draw-back or a large slider, then release. Use continuous or substepped circle collisions, tangential damping, rail restitution and clearly defined pockets. Stop low velocities for predictable settling. Score a fixed number of target balls in a few shots. Show an aim guide and allow keyboard cue rotation and adjustable power.

### Maze · Moonlight Maze

A young unicorn follows glowing hoofprints and rescues scattered tiny cloud critters while drifting night clouds patrol. Use an original board and different creature movement and scoring. Move from tile to tile and queue the next permitted turn, so swipes and arrow keys feel responsive. Give each cloud an individually predictable route. Offer safe alcoves and a short wind-down after contact. Win by escorting the critters to a stable before the lanterns go out. Test path reachability and behavioural differences from the cabinet inspiration.

### Darts · Lantern Darts

Throw soft beanbag darts at a circular lantern board. Drag to aim or steer with arrows, then release from a power meter with a slow sweep. Use a simple screen-plane ballistic endpoint. Separate scoring bands from presentation and make ring/sector boundaries deterministic. Offer five throws and a broad outer scoring band. Provide an accessible high-contrast aim guide.

### Upstairs mini golf · Moonbeam Mini Golf

For the layout preview, walk past six numbered tees, cups and obstacles from the circulation aisle around the fairways. In playable golf, the first green teaches drag-to-aim and release, Shell Bend adds a bank shot and Tide Gate adds a gently moving barrier. Driftwood Run adds staggered bumpers, Star Bridge puts two crossings in sequence and Moonbeam Finish bends around a crescent. Model continuous movement in board space with damped velocity, rail collisions and shallow slopes. Advance into a cup only below its capture velocity. Use checkpoints for out of bounds and show Par, Strokes and Hole. Keep course data separate from the physics so iteration can add holes without new code. Depart from either floor with Luma and keep Continue on the pier.

### Physics review points

- Express positions and speeds in board coordinates. A 120 Hz simulation advances independently of drawing. Try the same scripted shots at 30, 60 and 120 rendered frames per second and compare their outcomes. Pause the simulation on focus loss and clear drag input on return.
- In hockey, test a fast puck crossing the goal line between steps, glancing rebounds and mallet contact at the centre line. Give the opponent a finite movement speed and a reaction delay a player can recognise.
- In pool, test head-on transfers, glancing cuts, several contacts in one step, pocket capture and the settle threshold. Set rail restitution and cloth damping separately so a good bank shot stays possible.
- In golf, test a slow ball capture, a fast ball passing over the hole, collisions at the tide gate and exact restoration at an out-of-bounds checkpoint. Make the gate readable both in colour and through its motion.
- Keep unit tests on geometry, timing and results. Use real touch play to review input latency, finger occlusion and how quickly a child can understand a miss or a win.

## Implementation and reviews

1. David accepted the arcade layout on 12 December 2026 after reviewing the clear foyer and the six-hole upstairs layout at `2804544`. Keep this as the layout baseline while developing cabinets.
2. David confirmed the revised Pier Puck could be won on 13 December 2026 and requested result screens, new fixtures and the revised Cloud Claw. Review those changes on a tablet. Test the fixed-step table code against fast shots, rebounds and touch control. Use the same primitives for Tidepool Billiards where they fit, and add ball-to-ball collisions and pocket capture for that game. Consider Phaser's Matter integration if the table tests expose a gap in the small domain simulation.
3. Add Pier Pulse, Lantern Darts and Moonlight Maze through the existing catalogue and test them individually with paid Adventure and free practice. Time and touch controls should remain readable without sound.
4. Add the playable strokes and scoring to the upstairs courses. Review game pacing and costs with a physical tablet before broader qualification.

In every slice keep the original Beach route, Grand Final and Express rules. Confirm exit, safe Continue, no duplicate rewards, local-midnight stock change, touch/keyboard parity, and branch-preview save isolation. Review all source/asset licences and the startup/lazy bundle budget before adding dependencies. The package remains draft pending product review and WP06A integration.

Use the same arrow and WASD bindings whenever a cabinet has directional controls. Pearl Pitch aims with A / D or ← / → and pitches with W / ↑. Cloud Claw moves with A / D or ← / → and drops with S / ↓. Starlight Reels uses S / ↓ for its main action. Space and Enter also activate each cabinet's main action. Every game retains a touch route through the whole round.
