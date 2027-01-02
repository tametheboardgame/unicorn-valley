# PT-03 — physical entrances and exits, stage 1

Parent: combined preview integration, checkpoint d8c429ceab6da6b27e6b42aa05442f35f63a875e. This is the first staged candidate, not a complete global migration or production release.

## Shared contract

Ordinary doors opt into `activationMode: 'walk-through'`, independent of the old automatic trigger type. The contextual prompt and blue affordance exclude walk-through targets. The invisible painted-door click/touch area merely asks the established click-to-move controller to walk to the collision-clear threshold. It cannot invoke a transition directly. Keyboard, movement pad, and click navigation all cross the same 34px player-centre threshold. The coordinator tracks previous occupancy per target and scene; initial spawn, new/unlocked door underfoot, modal-suppressed crossing, continued save, and held position do not activate. A deliberate later outside-to-inside crossing does. Selection is revalidated against live availability and reachability, and existing explicit talk, inspect, start, buy and use contracts are unchanged.

## Stage 1 migrated targets

- Moonflower Cottage exterior: narrow threshold (560,692) between flowerbeds; outdoor return (560,760) outside threshold; large painted door surface remains tappable. Interior exit: physical bottom gap (750,985) vs original interior player spawn (750,945). Preserves interior save checkpoint.
- Sunbeam Bakery, Twinkle & Thread, Story House, Rosehip, Bluebell, Sunpetal: each threshold is the authored visual doorstep plus 20px south, clear of the solid building collider; existing distinct approach is their return spawn. Their common interior exit uses its authored visual exit position (750,970), not the old approach.
- All three residences retain their unique art and occupancy; shops retain resident Talk/selection/transactions. Candylane remains locked explicit Inspect. Legacy region gates untouched in this stage.
- Existing native regressions that used old entrance or exit buttons now walk their final leg, retaining their other assertions.

## Remaining migration audit

- Glade → Village is currently owned by both the coordinator bridge and `WorldTraversalPolishManager`; village exits use legacy automatic targets. Resolve duplicate crossing ownership, keep actual bridge, destination save/facing and no return bounce.
- Meadow → Village/Rainbow Run uses scene-local rectangular walk-through plus explicit bridge targets. R5RegionGatewayManager owns Meadow ↔ Brook ↔ Woods and Crystal Cup threshold (130px), R65StarlightBeachGatewayManager owns Woods ↔ Beach. Consolidate without changing current physical passages or locked race semantics.
- Meadow Mane Attraction, Rainbow/Crystal Cup clubhouses and exits, Woods/Beach hub doors and exits: use actual door geometry, not broad approach range; retain race gates as explicit Start or Check unlock.
- Meadow windmill, Glade Hollow Tree, Woods Firefly Grove and Crystal Brook Grotto (plus their exits) must distinguish locked feedback from open traversal. Grotto entry must retain `canEnterGrotto` separately from completed resonance, repaired by the Valley Lights package. Coordinate geometry and Echo/lock fixes before migrating.
- Hornsmith: explicit Talk until first conversation opens door, then walk-through service entrance. Mane/Hornsmith interior NPC and shopping remain explicit.
- Existing `createWalkInDoorTargets` still duplicates automatic crossing and explicit `:tap` (Beach Arcade, stairs/exit, Championship venue/rooms); migrate to single walk-through contract after verified stage 1, coordinate stair collision and Championship art/signposting. Grand Final train boarding remains deliberate and locked eligibility cannot be bypassed.
- Confirm every arrival and Continue spawn lies outside its paired threshold, all routes by physical keyboard/touch/click, non-navigation actions stay explicit, and no prompts overlap. Recheck coordinates whenever a new graphics checkpoint is integrated.

## Evidence

29 focused unit assertions passed locally, production typecheck and focused format/lint/architecture separately checked. Added native browser Title Continue routes covering real Cottage and Bakery entry by painted touchscreen tap, physical keyboard return/reentry, no contextual entrance/exit button or bounce, and a real saved Cottage Continue. Hosted exact-candidate and existing affected-suite qualification is required before integration.
