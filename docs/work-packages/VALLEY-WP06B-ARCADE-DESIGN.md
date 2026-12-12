# Starlight Arcade design and build sequence

The arcade is a walk-in destination on Starlight Pier. Its first floor should be enjoyable to visit before choosing a game. David asked for a larger arcade, a staffed prize counter, rotating prizes, more cabinets and younger unicorns hanging out. This record defines the layout, game rules and review slices for WP06B.

## Ground floor

The floor is 1,900 × 1,040 world pixels. The camera follows the player while the shared Map, Bag, Book and Settings stay fixed on screen.

```mermaid
flowchart TD
    Counter["North · Starling’s counter"] --- Aisle["Central aisle"]
    Aisle --- West["West · Skill cabinets"]
    Aisle --- East["East · Reel gallery"]
    Aisle --- Lobby["South · Lobby and pier door"]
    East -. "Future stairs and lift" .-> Golf["Upstairs · Mini golf"]
```

- South. Enter from the pier into a wide lobby. The carpet and overhead signs lead to the counter. Keep the doorway free of queues, benches and cabinet collision.
- North. Put Starling behind the prize counter facing the main aisle. From the front, Talk opens Claim prizes, Ask about the arcade and Goodbye. Tapping the aisle sign also takes the player to Starling. The shelf shows four items and their ticket prices.
- West. Divide the floor into skill cabinets and hands-on machines. Start with Pearl Pitch and a claw cabinet. Leave a wide central route for the Dance and Darts machines.
- East. Put the reels in their own row. Leave floor space for the air hockey table and banks of maze machines. Put seating against the outer wall so Poppy, Milo and Sandy can hang out without obstructing play.
- North-east extension. Leave the gallery area available for the pool table and a future stair and lift landing. The upstairs plan keeps a direct return to the lobby and room for three miniature golf holes. Publish that floor only when all three holes, staircase/lift and Luma return work.

All cabinets, benches and barriers have shared traversal geometry for walking, touch navigation and companion following. Approach markers are outside fixtures. Use floor colours and real machine marquees for wayfinding. Render children at smaller scale with readable name tags and short lines about what they are doing. Every active control must work on a landscape tablet.

## Tickets, sparkles and prizes

- A game explicitly confirms its sparkle fee before play. Begin with one sparkle per round for the ground-floor prototype. Use the same Adventure currency shown as Shimmer in the HUD. Opening a machine is free. Re-entering an unfinished round restarts the game with the existing receipt. Just Games uses the same scene for free practice.
- Keep sparkles and tickets separate. Use tickets for every cabinet initially. Reels award tickets only. Trial capped sparkle awards later for repeatable skill milestones in rhythm, hockey, pool, darts, maze or golf. Start with a first qualifying result per skill cabinet per local day and a maximum of one returned sparkle for each qualifying result. Measure earn/spend rates against existing Beach play before enabling it. Tickets, prizes, game receipts and any sparkle rewards use the shared save transaction.
- Register 300 cosmetic Bag keepsakes, 75 each in Everyday, Special, Rare and Showcase. Start the tiers at 3, 6, 12 and 24 tickets. The catalogue combines fifteen illustrated themes with five distinct collectible types per tier. Keep stable item IDs and preserve the Moon Shell Pin and Pier Lantern Charm.
- Stock exactly one item per tier. Select each tier by an independently seeded 75-day permutation of unique items, indexed by the player's local calendar date. Refresh the line-up at midnight, without rerolling on reload and with every item returning once each rotation. Mark owned items, and validate the current day's stock at redemption. One local write applies the ticket debit and the reward together. The catalogue and rotation work offline and require no clock service.

## Cabinets and physics

### Claw machine · Cloud Claw

Three grabs per round. Move a gantry across one plane, tap a floor position or use arrows, then drop with a large button. The claw travels down, closes, lifts and carries any caught object to a visible chute. Use round capture radii in board space and favour the closest uncovered toy. Tune small and large toys to different forgiving radii. Freeze aiming input during the drop. Model capture and payout deterministically so touch and keyboard play behave alike. Use tweened gantry animation and simple geometry. Begin with tickets and pictured plushies. Physical plush rewards can use the existing catalogue once visual assets are ready.

### Rhythm · Pier Pulse

Four hooves or lanes. Watch a short original call-and-response pattern, then answer with big pads or keys. Begin with six to twelve notes at a moderate tempo. Provide a visual pulse and chord symbols, a slower practice mode and hold duration hints. Time hits against an audio or monotonic song clock, with symmetric early/late windows. Keep isolated input offsets per audio device where practical. Pause cleanly on blur. Licence original tracks or create them for the game. The preview can use simple percussion and visual cues.

### Reels · Starlight Reels

Show three symbols vertically on each of three reels. Press Stop for each reel. Each of the three horizontal rows scores two tickets when its three symbols match, for up to six tickets. Highlight exactly the rows that won. Show the three row rule before charging. Align scrolling against a fixed symbol strip and stop on a discrete position. Retain clear, generous timing and visible symbols for touch players. Winnings are tickets and the fixed cost stays visible.

### Table hockey · Pier Puck

The player drags their mallet within their half. Pointer position sets a bounded target, and the mallet follows with a capped speed so touch and keyboard generate comparable impacts. Use circle-to-circle impulse, wall rebound, a speed cap and swept goal crossing. Run at a fixed 120 Hz or use adaptive substeps for fast pucks. Opponent reactions should be delayed and capped, with time to recover between shots. A short match is first to three, with gentle assists in practice.

### Pool · Tidepool Billiards

Use an original small-table puzzle before considering opponent play. Aim by dragging the cue line, set power by draw-back or a large slider, then release. Use continuous or substepped circle collisions, tangential damping, rail restitution and clearly defined pockets. Stop low velocities for predictable settling. Score a fixed number of target balls in a few shots. Show an aim guide and allow keyboard cue rotation and adjustable power.

### Maze · Moonlight Maze

A young unicorn follows glowing hoofprints and rescues scattered tiny cloud critters while drifting night clouds patrol. Use an original board and different creature movement and scoring. Move from tile to tile and queue the next permitted turn, so swipes and arrow keys feel responsive. Give each cloud an individually predictable route. Offer safe alcoves and a short wind-down after contact. Win by escorting the critters to a stable before the lanterns go out. Test path reachability and behavioural differences from the cabinet inspiration.

### Darts · Lantern Darts

Throw soft beanbag darts at a circular lantern board. Drag to aim or steer with arrows, then release from a power meter with a slow sweep. Use a simple screen-plane ballistic endpoint. Separate scoring bands from presentation and make ring/sector boundaries deterministic. Offer five throws and a broad outer scoring band. Provide an accessible high-contrast aim guide.

### Upstairs mini golf · Moonbeam Mini Golf

Start with three holes of distinct character. The practice green teaches drag-to-aim and release, the second adds a bank shot, and the third has a gently moving tide gate. Model continuous movement in board space with damped velocity, rail collisions and shallow slopes. Advance into a cup only below its capture velocity. Use checkpoints for out of bounds and show Par, Strokes and Hole. Keep course data separate from the physics so iteration can add holes without new code. Depart from either floor with Luma and keep Continue on the pier.

### Physics review points

- Express positions and speeds in board coordinates. A 120 Hz simulation advances independently of drawing. Try the same scripted shots at 30, 60 and 120 rendered frames per second and compare their outcomes. Pause the simulation on focus loss and clear drag input on return.
- In hockey, test a fast puck crossing the goal line between steps, glancing rebounds and mallet contact at the centre line. Give the opponent a finite movement speed and a reaction delay a player can recognise.
- In pool, test head-on transfers, glancing cuts, several contacts in one step, pocket capture and the settle threshold. Set rail restitution and cloth damping separately so a good bank shot stays possible.
- In golf, test a slow ball capture, a fast ball passing over the hole, collisions at the tide gate and exact restoration at an out-of-bounds checkpoint. Make the gate readable both in colour and through its motion.
- Keep unit tests on geometry, timing and results. Use real touch play to review input latency, finger occlusion and how quickly a child can understand a miss or a win.

## Implementation and reviews

1. Review the larger floor, staff dialogue, 300-item rotation and three-symbol reels in the same existing World draft. Add the first claw game when it can be qualified as part of this slice. Check touch paths, isolation and economy before publishing the direct preview.
2. Qualify one shared fixed-step table engine against hockey's fast puck and pool's settling first. Compare Phaser's included Matter integration against small scale domain physics if the swept collision tests expose a real gap. Keep an engine decision tied to measured accuracy and package bytes. Stick to existing Phaser rendering and UI controls across cabinets.
3. Add Pier Pulse, Lantern Darts and Moonlight Maze through the existing catalogue and test them individually with paid Adventure and free practice. Time and touch controls should remain readable without sound.
4. Land the upstairs space when the authored courses, both entrances, companion routing and safe Continue pass. Review game pacing and costs with a physical tablet before broader qualification.

In every slice keep the original Beach route, Grand Final and Express rules. Confirm exit, safe Continue, no duplicate rewards, local-midnight stock change, touch/keyboard parity, and branch-preview save isolation. Review all source/asset licences and the startup/lazy bundle budget before adding dependencies. The package remains draft pending product review and WP06A integration.
