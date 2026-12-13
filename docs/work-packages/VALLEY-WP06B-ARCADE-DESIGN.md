---
id: VALLEY-WP06B-ARCADE-DESIGN
title: Starlight Arcade design and build sequence
status: in_progress
autonomy: amber
depends_on: []
parallel_safe: false
human_gate: arcade_preview
mini_game_platform_impact: new - pier-puck - world-first
test_impact_stage: reviewed
test_impact_scope: Downstairs cabinet rules and round receipts, ticket purchases, scenery and movement around the closed staircase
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
    East -->|"Closed staircase"| Golf["Mini Golf opening soon"]
```

- South. The pier entrance leads into a clear foyer. Tap the threshold to return to the pier.
- West. Skill Alley houses Cloud Claw and Pearl Pitch. Rhythm & Darts has Pier Pulse and Lantern Darts. Moonlight Maze shares its nook with a constellation display and a viewing bench.
- East. Pier Puck and Tidepool Billiards stand side by side with matching 148 × 226 footprints oriented north–south. Three Starlight Reels cabinets fill the Reel Gallery. Pier Fizz and Moon Snacks flank the broad staircase to mini golf from the north-east. Tap either vending machine to see six treats priced at 3–5 arcade tickets. Enter the two-digit shelf number and press OK on the keypad or keyboard. The selected coil turns and drops the treat into the collection tray, and the ticket debit and Bag item are saved together after the drop. About one in ten valid attempts jams the machine for 15 seconds without charging. The other machine remains available.
- North. Starling's counter fronts the main walkway. Talk to Starling to claim prizes or ask about the arcade.
- Upstairs. Holes 1–3 go up the left side through Practice Green, Shell Bend and Tide Gate. Holes 4–6 come down the right through Driftwood Run, Star Bridge and Moonbeam Finish. Every tee has its hole number, and each bay opens onto the central walkway. The course layout stays available for development. For the downstairs release, the staircase has a Mini Golf opening soon sign, a solid barrier and no ascent interaction.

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

Choose two, three or four buttons and separately choose Slow, Normal or Fast. The default is two buttons at Slow speed in both the arcade and Just Games. The two- and three-button charts use even spacing. The four-button chart introduces some quicker pairs. Each chart has 24 notes and starts with a countdown. Tap a pad or press its key while it lights up near the gold line. Slower speeds give longer to see the notes and a wider hit window. Settings carry through Play again. Every two hits earn a ticket in the arcade, and the end screen shows the longest streak.

### Reels · Starlight Reels

Show three symbols vertically on each of three reels. Press Stop for each reel. Each of the three horizontal rows scores two tickets when its three symbols match, for up to six tickets. Highlight exactly the rows that won. Show the three row rule before charging. Label the cabinets Easy, Medium and Hard and increase the reel speed at each step. Each cabinet has its own paid round receipt. An existing Starlight Reels receipt belongs to Easy. Scroll the symbol strips vertically through the three-row window. Each reel locks the nearest visible step at the stop and settles on the ruled grid. Retain clear, generous timing and visible symbols for touch players. Winnings are tickets and the fixed cost stays visible.

### Table hockey · Pier Puck

Drag the pink mallet or steer it with WASD or the arrow keys. Both control methods use the same speed cap and stay in the player's half. Face the Harbour Keeper in a race to three goals. The player has a larger mallet, a wider goal to aim for and a longer pause before each serve. Each paid match costs one sparkle and awards two tickets per goal scored. Practice in Just Games is free, with a slower keeper and no ticket payout. Pause between shots or leave and reopen an unfinished match on the same receipt. After the third goal, show a dedicated win or loss screen with the final score, paid ticket award and buttons to play again or return.

Simulate puck drag, rail rebounds and mallet impacts at 120 Hz. Check the puck's swept crossing against the goal mouth and its radius. After a goal, serve towards the player who conceded it. Serve again if the puck stalls without awarding a goal. The keeper reacts at fixed intervals and moves more slowly than the player. The simulation is independent of Phaser rendering. Review the mallet speed, bank shots and keeper difficulty on a tablet before reusing the table primitives for Tidepool Billiards.

### Pool · Tidepool Billiards

The solo puzzle gives eight shots and three coloured balls, worth two tickets each. Drag an aim line, use a power slider and tap Shoot. Arrows and WASD can adjust the aim and power. The 120 Hz simulation handles ball contacts, rail rebounds, pocket capture and cloth drag. A scratched cue ball returns to an open spot after the balls settle.

### Maze · Moonlight Maze

Advance through Moonflower Paths, Cloudberry Crossings and Midnight Labyrinth in one round. The boards grow from 17 × 9 to 21 × 11, add more patrolling clouds and ask players to rescue four, five and six critters. Each critter earns one ticket and each cleared maze adds two. The Time Star adds eight seconds, the Moon Shield blocks one cloud collision and the Frost Spark freezes patrols for about five seconds. A hit without a shield sends the player back to the stable and costs 3.5 seconds.

**Later phase.** David liked the current three-level game. After the current Valley Lights section is finished, revisit the same Moonlight Maze game to add more levels, more intricate routes, new obstacles and additional power-up combinations. Plan and playtest that expansion as its own work package.

### Darts · Lantern Darts

Five soft darts use two timing steps. Tap Set angle to lock the horizontal sweep, then tap Throw to lock the force. Weak throws fall low and strong throws go high. The smaller bullseye earns two tickets and the remaining board earns one. The meter and guide show the locked angle, and the force sweep runs slower in free practice.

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
2. David confirmed the revised Pier Puck could be won on 13 December 2026 and requested result screens, new fixtures and the revised Cloud Claw. David accepted that polish on 13 December and requested shorter, wider table housings and working versions of the remaining downstairs games.
3. Tidepool Billiards (`tidepool-billiards`), Pier Pulse (`pier-pulse`), Lantern Darts (`lantern-darts`) and Moonlight Maze (`moonlight-maze`) are world-first games in the shared catalogue. Each has a paid arcade round, free Just Games practice and a score/replay screen. Review aiming, timing and navigation on the tablet.
4. David liked the Moonlight Maze and Tidepool Billiards playtests on 13 December. The follow-up makes Pier Pulse approachable at its default settings, and adds numbered stock, dispensing and occasional jams to vending.
5. David accepted the downstairs games and vending on 13 December and asked to release them with the mini golf staircase closed. After confirming that release, start playable strokes and scoring on a separate Moonbeam Mini Golf branch. Review game pacing and costs with a physical tablet before opening the staircase.

In every slice keep the original Beach route, Grand Final and Express rules. Confirm exit, safe Continue, no duplicate rewards, local-midnight stock change, touch/keyboard parity, and branch-preview save isolation. Review all source/asset licences and the startup/lazy bundle budget before adding dependencies. The downstairs release proceeds through WP06A integration, exact-head qualification and production verification.

Use the same arrow and WASD bindings whenever a cabinet has directional controls. Pearl Pitch aims with A / D or ← / → and pitches with W / ↑. Cloud Claw moves with A / D or ← / → and drops with S / ↓. Starlight Reels uses S / ↓ for its main action. Space and Enter also activate each cabinet's main action. Every game retains a touch route through the whole round.
