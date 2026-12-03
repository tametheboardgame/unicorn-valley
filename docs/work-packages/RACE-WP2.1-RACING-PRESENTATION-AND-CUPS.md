---
id: RACE-WP2.1
title: Race presentation, hub Cups and rider trial preview
status: in_progress
autonomy: amber
depends_on: [RACE-WP1, RACE-WP2, RACE-WP3]
parallel_safe: false
human_gate: racing-visual-and-series-acceptance
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: provisional
test_impact_scope: Shared race controls, race scenery, hub Cup progression and the opt-in rider trial
---

# Race presentation, hub Cups and rider trial preview

The 2 December playtest direction applies to all existing races. This review branch composes hub wayfinding #358 at `071cd92`, touch continuity #360 at `4970c62` and Cup results #359 at `4c1a254`. The prerequisite drafts remain available independently. This combined branch is for testing the new designs together. Reconcile the dependencies and obtain approval before selecting an integration route.

David approved the controls, racer name tags and presentation from Nova’s First Run in the first #361 preview on 2 December. That acceptance covers the race interface shown there. The Rainbow Run rebuild and the updated rider trial remain in draft for playtest.

## Existing races and hubs

- The tutorial and all five regular courses share rounded controls, HUD, countdown, name tags and result cards. Touch buttons retain the large targets in portrait and landscape. Regular courses have distinct skies, ground palettes and landmarks. The existing course IDs, timing, terrain collision and tutorial quest remain in use.
- Nova’s offers to start her tutorial or Sunrise Sprint use the shared rounded race card and keep the race hub or meadow visible around the prompt.
- Rainbow Run is a circular promenade around a walk-in clubhouse. The northern arc has individual arches for Nova’s First Run, Sunrise Sprint, Petal Parade and the opt-in Meadow Ribbon Trail. The south path returns to Rainbow Meadow. Nova stays beside the clubhouse when her existing quest puts her at the hub. Clover and Breeze trade friendly racing boasts with players in the plaza.
- The clubhouse dome ends at a straight eave, with the sign on the roof and the door and windows fully visible below.
- The clubhouse has its own traversable map and a board that switches between the Rainbow Meadow Cup and the valley-wide Rainbow Cup. The board sits behind the unicorn when it approaches the trophy table, keeping the unicorn visible. Inside, Clover and Breeze offer racing tips, describe their strengths and report their current Cup points once a round has been recorded. A race launched from this board returns to the clubhouse and reopens the Cup it came from. Continue still restores the Rainbow Run plaza.
- Crystal Cup Raceway has separate entrances for Crystal Cascade, Mooncap Trail and Shoreline Surge. Their existing discovery and quest rules apply and the regional entrances remain available.
- Rainbow Meadow Cup groups Sunrise Sprint and Petal Parade. Crystal Cup groups Crystal Cascade, Mooncap Trail and Shoreline Surge. Finishing both Meadow races grants access to the Crystal Cup board. Returning saves qualify from their existing race records. The independent Crystal Cascade entrance retains its Adventure unlock and the existing five-course Rainbow Cup still awards its pennant.
- Nova, Clover and Breeze make up the regular field. Nova uses her First Run racing artwork at player scale on all five regular courses. The board reports 5/3/2/1 points across each Cup. Only the latest result for a course launched from that Cup contributes. The points shown are for the current visit and reset on reload. Adventure race records and rewards keep their existing persistence.

## Rider trial prototype

- Meadow Ribbon Trail and Crystal Lantern Trail test a forward view. A larger foreground head, a visible drop and a Ducking cue show the riding stance. The chequered gantry and finish line mark the end. The unicorn advances automatically. Steer into three lanes, jump over logs and hold Duck under arches. A collision ends the attempt and leads directly to retry.
- The unicorn moves to the centre of each marked lane in both trails. Lane dividers, sparkles and obstacles share the road’s perspective, so the visible route agrees with the steering and collision rules. The lower controls sit farther out to keep the horn visible in the outer lanes.
- Collect gold sparkles by passing through their lane. Meadow has four and Crystal has five. The HUD shows the count during the run. A perfect finish makes Back to Race Hub the main action, with Race again underneath. A finish with missed sparkles makes Race again the main action and still offers a return. Both buttons are centred with a separate gap between their edges. Direct previews return to Home. A retry starts the score again and scores stay within the trial.
- Both hubs expose their trial gate in the opt-in review view with `racingPreview=1`. Either route can also be opened directly with `?scene=rider-trial` or `?scene=rider-trial&trail=crystal`. The trials have no race records or rewards. Adoption into the standard game and Just Games follows review of the prototype.

## Follow-up

- Agree whether seasonal or permanent Cup ranks belong in the Adventure save, then add an explicit persistence contract and promote the overall five-course scoreboard into a league after the Crystal Cup. Points in the current preview are per session.
- Prototype one graded slope and one mud segment on a side-on course using the existing deterministic movement model. Compare jump take-off and landing from slopes, reaction time at the crest, traction and NPC fairness before applying terrain physics to every course. The first racing preview focuses on presentation and leaves the established movement tuning in place.
- Check tablet controls, visual legibility, both hubs and Cup access before final qualification. Integration and production remain subject to explicit approval.

## Save-route verification

- [Draft CI on the plaza preview](https://github.com/tametheboardgame/unicorn-valley/actions/runs/46848713369) passed the fresh Adventure journey through both races, the return to Rainbow Run and Continue. The trace for the returning-save smoke test reached the second conversation with Nova after the race and exceeded its 45-second budget while finishing the hand-in.
- Cover the returning-save journey with two browser contracts. One follows the gate clue from Rainbow Run to Picnic Hill. The other uses Continue from a Meadow save with the picnic ready, drives the tutorial to its finish, returns to Picnic Hill and verifies Nova’s hand-in unlock. A local trace after the split still reached the second conversation at the 45-second cap. Allow 60 seconds for that real-time race and hand-in contract. The clue test and individual interaction assertions use their existing limits.
