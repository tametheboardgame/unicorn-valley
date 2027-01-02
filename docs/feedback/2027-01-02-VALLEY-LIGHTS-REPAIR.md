# PT-35/53 — Valley Lights continuity repair (candidate)

Integrated baseline: `844527721089ee21bf2e465ae3d53df5e4e31cd4`. Draft/preview only; no main or production release.

## Repair and invariants

- Fern's moving resident **Talk** and the existing **Listen with Fern** landmark now use the same idempotent Fireflies Know the Way service. The former did not start that quest. The closed Grove sign tells the player to talk to Fern (or use the old quest-linked prompt). The Firefly Lantern mini-game remains separate.
- The Wonderbook's Chapter 3 hint follows the actual persisted Fern step. Chapter 4's clue and the cross-region entry condition share the same prerequisite predicate; a revealed Starwell without the finished Lumi introduction now points to that conversation instead of the unavailable green glimmer.
- Existing in-progress cross-region saves keep their next authored clue; missing past prerequisites do not reset active quests.
- Pip's native Glade Talk checks the hatch flag at activation and uses exactly the tracker hint after the hatch. Existing pre-hatch dialogue and quest completion remain unchanged. The final Cottage interaction and existing final voice still controls the persistent Chapter 5 flag.
- No new rewards, altered gate requirements, migration, synthetic quest advancement or new music. Five existing Fern recordings are reused by exact speaker/text bindings; no new audio generated.

## Exact post-hatch Pip lines available for later recording

These are `kind=short`, `speakerId=character:pip`. Record only reachable lines not already available, after the integrated script freeze. The old final Cottage lines remain unchanged. The tracker itself should not trigger speech.

- Look for a green glimmer below Moonlit Point at Starlight Beach. Choose Look closely.
- Show the shell-glimmer to Coral at Shell Cove. Choose Ask Coral.
- Take Coral’s clue to Lumi by the Starwell in Whispering Woods. Choose Ask Lumi.
- Compare the glimmer with the reflection in the Starwell.
- Tell Coral what the Starwell showed you at Shell Cove. Choose Tell Coral.
- Visit Coral’s shell table at Shell Cove on Starlight Beach. Help her finish the three-shell story.
- Follow Lumi’s lights in Whispering Woods to find the Starwell.
- Talk to Lumi in Whispering Woods and finish the whole conversation about the Starwell.
- Follow the Patient light trail at Lantern Clearing, just west of Firefly Grove.
- Enter Firefly Grove and touch the bark of the Ancient Friendly Tree.
- Inside Firefly Grove, find the lantern plant and choose Watch the lights.
- Talk to Fern at Lantern Clearing in Whispering Woods to start Fireflies Know the Way.
- The lantern at home still carries the lights you brought together.
- Meet Pip in Moonflower Glade and follow the trail to the egg.
- Find Echo in Crystal Brook and finish the Crystal Song.
- Return to the Cottage to check the egg in its nest.
- Go to Moonflower Cottage. Pip is waiting by the lantern.
- Follow the Sunbeam Village sign. Pip is waiting beside the entrance path.

## Qualification

- Service test: a persisted Chapter 4 state with revealed Starwell but missing Lumi introduction; actual authored discoveries and final save; reward and lantern finish once.
- Browser tests: normal moving Fern Talk and legacy Listen both take the real Grove route, plus existing touch route and revisit/reload. Another browser regression resumes the post-hatch, post-Grove save without Lumi intro, talks to Pip and Lumi through the native conversation UI, traverses the Woods/Beach gateways and authored five interactions, enters the Cottage and completes the actual finale dialogue; after reload the persistent lantern stays lit. Position staging accelerates walking; no goal-completion flags are injected after start.
- Full integrated branch qualification remains owned by the integration lead; candidate results will be reported with exact SHA and run links.
