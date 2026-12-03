---
id: RACE-WP2.1
title: Race presentation, hub Cups and rider trials
status: in_progress
autonomy: amber
depends_on: [RACE-WP1, RACE-WP2, RACE-WP3]
parallel_safe: false
human_gate: racing-visual-and-series-acceptance
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: provisional
test_impact_scope: Shared race controls, race scenery, hub Cup progression, rider trials and save recovery
---

# Race presentation, hub Cups and rider trials

The 2 December playtest direction applies to all existing races. This review branch composes hub wayfinding #358 at `071cd92`, touch continuity #360 at `4970c62` and Cup results #359 at `4c1a254`. The prerequisite drafts remain available independently. This combined branch is for testing the new designs together. Reconcile the dependencies and obtain approval before selecting an integration route.

David approved the controls, racer name tags and presentation from Nova’s First Run in the first #361 preview on 2 December. That acceptance covers the race interface shown there. The Rainbow Run rebuild and the updated rider trial remain in draft for playtest.

## Existing races and hubs

- The tutorial and all five regular courses share rounded controls, HUD, countdown, name tags and result cards. Touch buttons retain the large targets in portrait and landscape. Regular courses have distinct skies, ground palettes and landmarks. The existing course IDs, timing, terrain collision and tutorial quest remain in use.
- Nova’s offers to start her tutorial or Sunrise Sprint use the shared rounded race card and keep the race hub or meadow visible around the prompt.
- Petal Parade and the Meadow Ribbon Trail open with Sunrise Sprint after a player finishes the tutorial and reports back to Nova. Previously recorded Petal Parade runs can still be replayed. Petal Parade uses the same requirement on the clubhouse board and at its gate.
- All race gate unlock messages use the shared blue guidance panel. Jump signs and gold Boost signs use rounded race plates, and the nearer track lanes draw over the farther ones. A gold sparkle counter replaces the extra pickup notice, and the shared HUD carries the course name.
- The clubhouse and Rainbow Run plaza use the Meadow music, and Crystal Cup Raceway uses the Crystal Brook music. Speedy Sprints starts with an active race or trail and stops at the result.
- Rainbow Run is a circular promenade around a walk-in clubhouse. The northern arc has individual arches for Nova’s First Run, Sunrise Sprint, Petal Parade and Meadow Ribbon Trail. The south path returns to Rainbow Meadow. Nova has a name tag beside the clubhouse when her quest places her at the hub. Clover and Breeze trade friendly racing boasts with players in the plaza.
- The clubhouse dome ends at a straight eave, with the sign on the roof and the door and windows fully visible below.
- The clubhouse has its own traversable map and a board for the Rainbow Meadow Cup. The board sits behind the unicorn when it approaches the trophy table, keeping the unicorn visible. Inside, Clover and Breeze offer racing tips, describe their strengths and report their current Cup points once a round has been recorded. A rainbow trophy sits on the central display table, and the board uses rounded controls. Back to Race Hub returns the player to the event’s gate, including launches from the Cup board. The Picnic Hill version of Nova’s First Run still returns to Picnic Hill for the hand-in.
- Crystal Cup Raceway has separate entrances for Crystal Cascade, Mooncap Trail, Shoreline Surge and Crystal Lantern Trail. Their existing discovery and quest rules apply and the regional entrances remain available.
- The Rainbow Meadow Cup has Nova’s First Run, Sunrise Sprint, Petal Parade and Meadow Ribbon Trail. The Crystal Cup has Crystal Cascade, Mooncap Trail, Shoreline Surge and Crystal Lantern Trail. Finishing both regular Meadow races opens the Crystal Cup board, including on returning saves. The Valley Racing Pennant is a Cottage decoration awarded for finishing the five original races. Trophies already earned in the preview remain in the Bag.
- Regular races award 5/3/2/1 by place. Finishing the tutorial earns five Meadow points, and the trials award one point per sparkle when the player reaches the finish. Meadow’s regular races give the player a small speed and clearance boost. The clubhouse displays the saved best result per event, whether the player starts at a gate or at the board. Cup boards distinguish a saved best time from a scored Cup result.
- When all events are scored, the Cup board shows a podium and the final points. Finishing first overall earns one trophy in the Bag, including a shared first on equal points. A new win starts a short animated podium ceremony using the player’s unicorn, the medallists and the rainbow trophy. The ceremony returns the player to that event’s hub gate after a short pause. The Reduced Motion setting shows the same ceremony without animation. Retries can improve the saved points. Scores use the existing activity records and survive a reload. Existing tutorial completion counts towards Meadow. A previously completed regular race needs a new result to rank against the other racers.

## Rider trials

- Meadow Ribbon Trail and Crystal Lantern Trail test a forward view. A larger foreground head, a visible drop and a Ducking cue show the riding stance. The chequered gantry and finish line mark the end. The unicorn advances automatically. Steer into three lanes, jump over logs and hold Duck under arches. A collision ends the attempt and leads directly to retry.
- The unicorn moves to the centre of each marked lane in both trails. Lane dividers, sparkles and obstacles share the road’s perspective, so the visible route agrees with the steering and collision rules. The lower controls sit farther out to keep the horn visible in the outer lanes.
- Collect gold sparkles by passing through their lane. Meadow has four and Crystal has five. The HUD shows the count during the run. A perfect finish makes Back to Race Hub the main action. A finish with missed sparkles makes Race again the main action and still offers a return. A retry starts a fresh run and the Cup retains the best completed score.
- Both trail gates are present in normal Adventure. Meadow Ribbon Trail shares Sunrise Sprint’s Nova unlock. Crystal Lantern Trail shares the Crystal board’s requirement to finish Sunrise Sprint and Petal Parade. Gates and Cup boards use the shared racing launcher, record Cup scores and return to the corresponding gate. Both trails are selectable in Just Games as practice variants and return to the catalogue without touching Adventure storage.
- Phones and tablets use native buttons with at least 48 CSS pixels in each direction. Duck stays held until release or cancellation. Race controls are disabled during the Cup ceremony, which returns automatically to the gate.
- A browser storage failure keeps the finished sparkle count on screen and offers Retry save or Leave without saving. The Cup trophy and podium appear after the score is saved. Crystal Cup Raceway opens through the world or Continue. The old direct boot shortcut cannot set the Adventure checkpoint. The trail diagnostic URL requires `diagnostics=1` and has no Adventure side effects.

## Four-Cup progression proposal

- Rainbow Meadow Cup stays at Rainbow Run with Nova’s First Run, Sunrise Sprint, Petal Parade and Meadow Ribbon Trail.
- Crystal Cup stays at Crystal Cup Raceway with Crystal Cascade and Crystal Lantern Trail. Add a course shaped around the Crystal Grotto approach and another along Crystal Brook’s bridges.
- Whispering Woods gets its own Cup at Mooncap Grove with Mooncap Trail, two routes through the woods and a lantern trail.
- Starlight Beach gets its own Cup near Skipper’s existing course, with Shoreline Surge and routes themed around Star Dunes, Tide Pools and Moonlit Point.
- Each Cup has four distinct events. Use the current race and rider systems. Move the saved Mooncap and Shoreline results with their events when they move to the new Cups. Preserve previously earned trophies as keepsakes.
- Completion of all four Cups unlocks a single finale. Completing every event counts regardless of finishing place. Winning a regional Cup still earns its trophy. The proposed Valley Grand Final brings the four regions together in one longer race.

## Follow-up

- Prototype one graded slope and one mud segment on a side-on course using the existing deterministic movement model. Compare jump take-off and landing from slopes, reaction time at the crest, traction and NPC fairness before applying terrain physics to every course. The first racing preview focuses on presentation and leaves the established movement tuning in place.
- Check tablet controls, visual legibility, both hubs and Cup access before final qualification. Integration and production remain subject to explicit approval.

## Save-route verification

- [Draft CI on the plaza preview](https://github.com/tametheboardgame/unicorn-valley/actions/runs/46848713369) passed the fresh Adventure journey through both races, the return to Rainbow Run and Continue. The trace for the returning-save smoke test reached the second conversation with Nova after the race and exceeded its 45-second budget while finishing the hand-in.
- Cover the returning-save journey with two browser contracts. One follows the gate clue from Rainbow Run to Picnic Hill. The other uses Continue from a Meadow save with the picnic ready, drives the tutorial to its finish, returns to Picnic Hill and verifies Nova’s hand-in unlock. A local trace after the split still reached the second conversation at the 45-second cap. Allow 60 seconds for that real-time race and hand-in contract. The clue test and individual interaction assertions use their existing limits.
