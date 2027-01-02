# Quest and unlock library

Generated with `npm run quest:library` from the live [quest registry](../../src/content/registries.ts) and [route notes](../../scripts/quests/routes.ts). Search on this page by name, area or ID.

26 registry definitions and 19 additional routes. Source mapping describes the implemented rules. Each route records the evidence available for actual play.

## Find by area

- **Championship Village** · [Grand Final Express](#unlock-grand-final-express) · [Valley Grand Final](#unlock-valley-grand-final)
- **Crystal Brook** · [Pebble and the Stone That Does Not Match](#quest-pebble-stone-that-doesnt-match) · [A Trail of Gold](#quest-wiggle-home) · [Ripple's Brook Song](#quest-ripple-brook-song) · [Echo and the Crystal Song](#quest-echo-crystal-song) · [Crystal Grotto door](#unlock-crystal-grotto) · [Crystal Cascade](#unlock-crystal-cascade) · [Crystal Cup](#unlock-crystal-cup)
- **Crystal Cup Race Hub** · [Crystal Cascade](#unlock-crystal-cascade) · [Crystal Cup](#unlock-crystal-cup)
- **Crystal Grotto** · [Echo and the Crystal Song](#quest-echo-crystal-song) · [Crystal Grotto door](#unlock-crystal-grotto)
- **Firefly Grove** · [Fern: Fireflies Know the Way](#quest-fern-fireflies-know-the-way)
- **Hollow Tree Nook** · [Pip and the Hollow Tree Whispers](#quest-pip-hollow-tree-whispers)
- **Mooncap Grove** · [Whispering Woods Cup](#unlock-woods-cup)
- **Moonflower Cottage** · [Pip's Mysterious Trail](#quest-pips-strange-egg)
- **Moonflower Glade** · [Pip’s welcome and the Moonflower Sparkle](#story-moonflower-sparkle) · [Pip's Mysterious Trail](#quest-pips-strange-egg) · [Willow's Moonflowers](#quest-willows-moonflowers) · [Willow and the Moonflowers After Dark](#quest-willow-moonflowers-after-dark) · [Pip and the Hollow Tree Whispers](#quest-pip-hollow-tree-whispers) · [Pebble's Peculiar Pieces](#quest-pebble-curious-pieces) · [Old Garden Gate](#future-old-garden-gate)
- **Rainbow Meadow** · [Marigold's Picnic Problem](#quest-marigold-picnic) · [Maple’s Perfect Picnic Spot](#quest-maple-perfect-picnic-spot) · [Pebble's Peculiar Pieces](#quest-pebble-curious-pieces) · [A Hop from Home](#quest-dottie-home) · [Juniper’s Butterfly Count](#quest-juniper-butterfly-count) · [Breeze and the View From Up There](#quest-breeze-windmill-view) · [Nova's First Race](#quest-nova-first-race) · [Nova, Clover and a Race With No Finish Line](#quest-nova-race-with-no-finish-line) · [Petal Parade](#unlock-petal-parade) · [Rainbow Meadow Cup](#unlock-meadow-cup)
- **Rainbow Run** · [Nova's First Race](#quest-nova-first-race) · [Sunrise Sprint](#unlock-sunrise-sprint) · [Petal Parade](#unlock-petal-parade) · [Valley Racing Pennant](#unlock-valley-racing-pennant) · [Rainbow Meadow Cup](#unlock-meadow-cup)
- **Starlight Beach** · [Coral and the Shells With Stories](#quest-coral-shells-with-stories) · [Coral Beachcombing in Adventure](#unlock-coral-beachcombing) · [Skipper and Follow the Wind](#quest-skipper-follow-the-wind) · [Lumi, Coral and the Light That Found the Sea](#quest-lumi-coral-light-found-sea) · [Shoreline Surge](#unlock-shoreline-surge) · [Starlight Beach Cup](#unlock-beach-cup) · [Grand Final Express](#unlock-grand-final-express)
- **Sunbeam Village** · [Willow's Moonflowers](#quest-willows-moonflowers) · [Willow and the Moonflowers After Dark](#quest-willow-moonflowers-after-dark) · [Maple and the Wobbly Cake Plan](#quest-maple-wobbly-cake-plan) · [Marigold's Picnic Problem](#quest-marigold-picnic) · [Tansy and the Lost Map Corners](#quest-tansy-lost-map-corners) · [Pebble's Peculiar Pieces](#quest-pebble-curious-pieces) · [Pebble and the Stone That Does Not Match](#quest-pebble-stone-that-doesnt-match) · [Candyland gate](#future-candyland)
- **Valley map** · [Unrevealed paths on the valley map](#future-unrevealed-map-paths)
- **Whispering Woods** · [Two Ears in the Dark](#quest-pipkin-home) · [Fern: Fireflies Know the Way](#quest-fern-fireflies-know-the-way) · [Who Left These Tiny Tracks?](#quest-woods-tiny-tracks) · [Lumi and the Starwell](#story-lumi-and-the-starwell) · [Lumi, Coral and the Light That Found the Sea](#quest-lumi-coral-light-found-sea) · [Mooncap Trail](#unlock-mooncap-trail) · [Whispering Woods Cup](#unlock-woods-cup)
- **Windmill Lookout** · [Breeze and the View From Up There](#quest-breeze-windmill-view)

## Routes

<a name="quest-first-sparkle"></a>
### A Little Sparkle

- `quest:first-sparkle` · Technical or legacy
- **Start.** Legacy registry definition. See the separate live opening discovery.
- **Outcome.** Retained for reference. Follow the Moonflower Sparkle route for current behaviour.
- **Evidence.** Registry or test reference.
- **Source** [placeholderContent.ts](../../src/content/placeholderContent.ts) · [PipIntro.ts](../../src/game/intro/PipIntro.ts)

**Engine steps in order**

1. Talk to Pip
2. Collect 1 × Moonflower Petal
3. Discover Moonflower Glade

<a name="quest-engine-demo"></a>
### A Sunny Little Errand

- `quest:engine-demo` · Technical or legacy
- **Start.** Started by automated quest-engine tests.
- **Outcome.** Exercises step persistence, inventory rewards and completion.
- **Evidence.** Registry or test reference.
- **Source** [QuestEngine.test.ts](../../src/game/quests/QuestEngine.test.ts)

**Engine steps in order**

1. Talk to Pip
2. Collect 2 × Berry Bun
3. Award 1 × Sunbeam Cushion
4. Set `flag:quest-engine-demo-complete` to `true`

<a name="story-moonflower-sparkle"></a>
### Pip’s welcome and the Moonflower Sparkle

- `story:moonflower-sparkle` · Discovery story · Moonflower Glade
- **Start.** Walk along the opening path until Pip appears. Finish the welcome and pick up the sparkle beside the path.
- **Outcome.** Adds the first discovery and tells the player to go back to Pip.
- **Leads to** [Pip's Mysterious Trail](#quest-pips-strange-egg)
- **Evidence.** Live fresh-save playthrough on 30 November 2026 confirmed welcome, pickup and the next conversation.
- **Source** [PipIntro.ts](../../src/game/intro/PipIntro.ts) · [MoonflowerGladeScene.ts](../../src/game/scenes/MoonflowerGladeScene.ts)

<a name="quest-pips-strange-egg"></a>
### Pip's Mysterious Trail

- `quest:pips-strange-egg` · Quest · Moonflower Glade, Moonflower Cottage
- **Start.** Talk to Pip after picking up the Moonflower Sparkle.
- **Outcome.** Follow the clues to the egg and return to Pip. The egg and Luma have their own continuing world state.
- **Prerequisites**
  - [Pip’s welcome and the Moonflower Sparkle](#story-moonflower-sparkle). Collect the sparkle and return to Pip.
- **Evidence.** Live fresh-save playthrough confirmed the first clue was saved. Full trail and hatch replay open.
- **Source** [PipIntro.ts](../../src/game/intro/PipIntro.ts) · [PipEggArc.ts](../../src/game/story/PipEggArc.ts)

**Engine steps in order**

1. Talk to Pip
2. Discover Silver Feather by the Stream
3. Discover Warm Moon-Moss
4. Discover Tiny Starry Tracks
5. Discover Pip's Strange Egg
6. Talk to Pip
7. Set `flag:pip-strange-egg-found` to `true`
8. Award 1 friendship with Pip

<a name="quest-willows-moonflowers"></a>
### Willow's Moonflowers

- `quest:willows-moonflowers` · Quest · Sunbeam Village, Moonflower Glade
- **Start.** Talk to Willow by the village garden, then look for three glowing crescent seeds in Moonflower Field.
- **Outcome.** Return the seeds, plant Willow’s garden and receive the Moonflower Lantern.
- **Leads to** [Willow and the Moonflowers After Dark](#quest-willow-moonflowers-after-dark)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [WorldStoryConversations.ts](../../src/game/story/WorldStoryConversations.ts) · [WillowMoonflowersStory.ts](../../src/game/story/WillowMoonflowersStory.ts)

**Engine steps in order**

1. Talk to Willow
2. Collect 3 × Moonflower seed
3. Talk to Willow
4. Use 3 × Moonflower seed
5. Award 1 × Moonflower Lantern
6. Award 5 friendship with Willow
7. Set `flag:willow-garden-planted` to `true`

<a name="quest-willow-moonflowers-after-dark"></a>
### Willow and the Moonflowers After Dark

- `quest:willow-moonflowers-after-dark` · Quest · Moonflower Glade, Sunbeam Village
- **Start.** Inspect the Moonflower pattern after the garden is planted.
- **Outcome.** Tell Willow about the pattern. The story leaves a Moonflower Night Memory.
- **Prerequisites**
  - [Willow's Moonflowers](#quest-willows-moonflowers). Willow’s garden has been planted.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [ExistingValleyQuestPackService.ts](../../src/game/story/ExistingValleyQuestPackService.ts) · [ExistingValleyQuestPackWorldManager.ts](../../src/game/world/ExistingValleyQuestPackWorldManager.ts)

**Engine steps in order**

1. Discover Moonflowers After Dark
2. Talk to Willow
3. Award 1 × Moonflower Night Memory
4. Award 8 friendship with Willow
5. Set `flag:r6-wp11-willow-after-dark-complete` to `true`

<a name="quest-pip-hollow-tree-whispers"></a>
### Pip and the Hollow Tree Whispers

- `quest:pip-hollow-tree-whispers` · Quest · Moonflower Glade, Hollow Tree Nook
- **Start.** Inspect the Hollow Tree marks, then listen at Moonflower Bridge.
- **Outcome.** Return to the tree, open the Nook and discover its light for Pip’s star jar reward.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [HollowTreeStoryService.ts](../../src/game/story/HollowTreeStoryService.ts)

**Engine steps in order**

1. Discover Whisper Marks
2. Set `flag:r6-hollow-tree-story-active` to `true`
3. Discover Bridge Echo
4. Discover Hollow Tree Nook
5. Set `flag:r6-hollow-tree-nook-open` to `true`
6. Discover Heart-light Shelf
7. Set `flag:r6-hollow-tree-story-active` to `false`
8. Award 14 friendship with Pip
9. Award 1 × Hollow Tree Star Jar

<a name="quest-maple-wobbly-cake-plan"></a>
### Maple and the Wobbly Cake Plan

- `quest:maple-wobbly-cake-plan` · Quest · Sunbeam Village
- **Start.** Talk to Maple and finish the ingredient and baking steps at the Bakery.
- **Outcome.** Hand in the cake to Maple. The cake story opens repeat baking and later picnic interactions.
- **Leads to** [Marigold's Picnic Problem](#quest-marigold-picnic) · [Maple’s Perfect Picnic Spot](#quest-maple-perfect-picnic-spot)
- **Evidence.** Existing browser coverage passed for the baking and quest hand-in; first-time discoverability remains open.
- **Source** [R6SupportingResidentContent.ts](../../src/game/population/R6SupportingResidentContent.ts) · [r6VillageContent.ts](../../src/content/r6VillageContent.ts)

**Engine steps in order**

1. Talk to Maple
2. Collect 1 × Wobbly Celebration Cake
3. Use 1 × Wobbly Celebration Cake
4. Set `flag:maple-cake-ready` to `true`
5. Talk to Maple
6. Award 12 friendship with Maple

<a name="quest-marigold-picnic"></a>
### Marigold's Picnic Problem

- `quest:marigold-picnic` · Quest · Sunbeam Village, Rainbow Meadow
- **Start.** Talk to Marigold once Maple’s baking story is complete.
- **Outcome.** Plan the picnic. Marigold and Nova can then appear at Picnic Hill.
- **Prerequisites**
  - [Maple and the Wobbly Cake Plan](#quest-maple-wobbly-cake-plan). Finish Maple’s cake quest before Marigold’s picnic conversation.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [WorldStoryConversations.ts](../../src/game/story/WorldStoryConversations.ts) · [CoreNpcPresenceService.ts](../../src/game/world/CoreNpcPresenceService.ts)

**Engine steps in order**

1. Talk to Marigold
2. Set `flag:marigold-picnic-ready` to `true`
3. Award 15 friendship with Marigold

<a name="quest-maple-perfect-picnic-spot"></a>
### Maple’s Perfect Picnic Spot

- `quest:maple-perfect-picnic-spot` · Quest · Rainbow Meadow
- **Start.** Try Maple’s picnic-spot interaction at Picnic Hill.
- **Outcome.** Discover the picnic spot and improve friendship with Maple.
- **Prerequisites**
  - [Maple and the Wobbly Cake Plan](#quest-maple-wobbly-cake-plan). Finish the cake quest so the picnic test is available.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [ExistingValleyQuestPackService.ts](../../src/game/story/ExistingValleyQuestPackService.ts) · [ExistingValleyQuestPackWorldManager.ts](../../src/game/world/ExistingValleyQuestPackWorldManager.ts)

**Engine steps in order**

1. Discover Maple’s Perfect Picnic Spot
2. Award 4 friendship with Maple
3. Set `flag:r6-wp11-maple-picnic-spot-complete` to `true`

<a name="quest-tansy-lost-map-corners"></a>
### Tansy and the Lost Map Corners

- `quest:tansy-lost-map-corners` · Quest · Sunbeam Village
- **Start.** Talk to Tansy. Search the notice area, Bakery recipe shelf and sundial.
- **Outcome.** Return to Tansy to restore the map and complete the local story.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [R6SupportingResidentContent.ts](../../src/game/population/R6SupportingResidentContent.ts) · [r6VillageContent.ts](../../src/content/r6VillageContent.ts)

**Engine steps in order**

1. Talk to Tansy
2. Set `flag:tansy-map-hunt-active` to `true`
3. Discover Notice-board Map Corner
4. Discover Bakery Map Corner
5. Discover Sundial Map Corner
6. Talk to Tansy
7. Set `flag:tansy-map-hunt-active` to `false`
8. Set `flag:tansy-map-restored` to `true`
9. Award 12 friendship with Tansy

<a name="quest-pebble-curious-pieces"></a>
### Pebble's Peculiar Pieces

- `quest:pebble-curious-pieces` · Quest · Sunbeam Village, Moonflower Glade, Rainbow Meadow
- **Start.** Talk to Pebble or collect the peculiar pieces you find while exploring.
- **Outcome.** Bring the set to Pebble for the Curiosity Display reward.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [WorldStoryConversations.ts](../../src/game/story/WorldStoryConversations.ts) · [PebbleCollectionStory.ts](../../src/game/story/PebbleCollectionStory.ts) · [r4PebbleStory.ts](../../src/content/r4PebbleStory.ts)

**Engine steps in order**

1. Collect Moon-glass Washer, Star-headed Screw, Rainbow Spring
2. Talk to Pebble
3. Use Moon-glass Washer, Star-headed Screw, Rainbow Spring
4. Award 1 × Pebble's Curiosity Display
5. Award 10 friendship with Pebble
6. Set `flag:pebble-sunbeam-fountain-repaired` to `true`

<a name="quest-pebble-stone-that-doesnt-match"></a>
### Pebble and the Stone That Does Not Match

- `quest:pebble-stone-that-doesnt-match` · Quest · Crystal Brook, Sunbeam Village
- **Start.** Inspect the odd stone at Crystal Brook, then show Pebble.
- **Outcome.** Check the Story House rubbing and the Reflection Pool, then return to Pebble for the bookend.
- **Evidence.** Browser check found the odd-stone hook on a fresh save. The complete hand-off still needs replay.
- **Source** [ExistingValleyQuestPackService.ts](../../src/game/story/ExistingValleyQuestPackService.ts) · [ExistingValleyQuestPackWorldManager.ts](../../src/game/world/ExistingValleyQuestPackWorldManager.ts)

**Engine steps in order**

1. Discover The Stone That Does Not Match
2. Talk to Pebble
3. Discover Old Story House Stone Rubbing
4. Discover Matching Reflection
5. Talk to Pebble
6. Award 1 × Odd Stone Bookend
7. Award 8 friendship with Pebble
8. Set `flag:r6-wp11-pebble-odd-stone-complete` to `true`

<a name="quest-pipkin-home"></a>
### Two Ears in the Dark

- `quest:pipkin-home` · Quest · Whispering Woods
- **Start.** Follow the pink pawprints from the acorn den to the log or greet Pipkin first.
- **Outcome.** Bring Pipkin home. Visit again to play.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [valleyCritters.ts](../../src/content/valleyCritters.ts) · [CritterQuest.ts](../../src/game/quests/CritterQuest.ts) · [ValleyCritter.ts](../../src/game/world/ValleyCritter.ts)

**Engine steps in order**

1. Discover Pipkin by the log
2. Discover Pipkin’s little den

<a name="quest-wiggle-home"></a>
### A Trail of Gold

- `quest:wiggle-home` · Quest · Crystal Brook
- **Start.** Follow the gold stars from the crystal den to the pool or greet Wiggle first.
- **Outcome.** Bring Wiggle home. Visit again to play.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [valleyCritters.ts](../../src/content/valleyCritters.ts) · [CritterQuest.ts](../../src/game/quests/CritterQuest.ts) · [ValleyCritter.ts](../../src/game/world/ValleyCritter.ts)

**Engine steps in order**

1. Discover Wiggle by the pool
2. Discover Wiggle’s little den

<a name="quest-dottie-home"></a>
### A Hop from Home

- `quest:dottie-home` · Quest · Rainbow Meadow
- **Start.** Look in the spotted den near the butterflies or greet Dottie beside Rainbow Pond.
- **Outcome.** Guide Dottie to the den and help her home. She stays there on later visits.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [valleyCritters.ts](../../src/content/valleyCritters.ts) · [CritterQuest.ts](../../src/game/quests/CritterQuest.ts) · [ValleyCritter.ts](../../src/game/world/ValleyCritter.ts)

**Engine steps in order**

1. Discover Dottie by Rainbow Pond
2. Discover Dottie’s little den

<a name="quest-juniper-butterfly-count"></a>
### Juniper’s Butterfly Count

- `quest:juniper-butterfly-count` · Quest · Rainbow Meadow
- **Start.** Try Juniper’s butterfly count in the Meadow.
- **Outcome.** Discover the butterfly count and improve friendship with Juniper.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [ExistingValleyQuestPackService.ts](../../src/game/story/ExistingValleyQuestPackService.ts) · [ExistingValleyQuestPackWorldManager.ts](../../src/game/world/ExistingValleyQuestPackWorldManager.ts)

**Engine steps in order**

1. Discover Juniper’s Butterfly Count
2. Award 4 friendship with Juniper
3. Set `flag:r6-wp11-juniper-butterfly-count-complete` to `true`

<a name="quest-breeze-windmill-view"></a>
### Breeze and the View From Up There

- `quest:breeze-windmill-view` · Quest · Rainbow Meadow, Windmill Lookout
- **Start.** Talk to Breeze, then ring the windmill bell.
- **Outcome.** Opens Windmill Lookout. Find the sky glint to complete the story and earn the pennant.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [MeadowWindmillStoryService.ts](../../src/game/story/MeadowWindmillStoryService.ts)

**Engine steps in order**

1. Discover Windmill Whisper Bell
2. Set `flag:r6-breeze-windmill-active` to `true`
3. Discover Windmill Lookout
4. Set `flag:r6-windmill-lookout-open` to `true`
5. Discover Sky Glint
6. Set `flag:r6-breeze-windmill-active` to `false`
7. Set `flag:r6-breeze-windmill-complete` to `true`
8. Award 1 × Windmill Sky Pennant

<a name="quest-nova-first-race"></a>
### Nova's First Race

- `quest:nova-first-race` · Quest · Rainbow Run, Rainbow Meadow
- **Start.** Meet Nova and take the tutorial run, then talk again.
- **Outcome.** Grants the Sunrise Sprint unlock flag and improves Nova’s friendship.
- **Leads to** [Nova, Clover and a Race With No Finish Line](#quest-nova-race-with-no-finish-line) · [Sunrise Sprint](#unlock-sunrise-sprint) · [Petal Parade](#unlock-petal-parade)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [WorldStoryConversations.ts](../../src/game/story/WorldStoryConversations.ts) · [NovaFirstRaceStory.ts](../../src/game/story/NovaFirstRaceStory.ts)

**Engine steps in order**

1. Talk to Nova
2. Finish your first Rainbow Run (`race-course:rainbow-run-nova-first-run`)
3. Talk to Nova
4. Award 5 friendship with Nova
5. Set `flag:sunrise-sprint-unlocked` to `true`

<a name="quest-nova-race-with-no-finish-line"></a>
### Nova, Clover and a Race With No Finish Line

- `quest:nova-race-with-no-finish-line` · Quest · Rainbow Meadow
- **Start.** Inspect Clover’s route doodle and talk to Nova.
- **Outcome.** Visit the Pond, Picnic Hill and Windmill route markers, then return to Nova for the pennant.
- **Prerequisites**
  - [Nova's First Race](#quest-nova-first-race). Complete Nova’s first race story.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [ExistingValleyQuestPackService.ts](../../src/game/story/ExistingValleyQuestPackService.ts) · [ExistingValleyQuestPackWorldManager.ts](../../src/game/world/ExistingValleyQuestPackWorldManager.ts)

**Engine steps in order**

1. Talk to Nova
2. Discover No-Finish Pond Turn
3. Discover No-Finish Picnic Turn
4. Discover No-Finish Windmill Turn
5. Talk to Nova
6. Award 1 × Friendship Route Pennant
7. Award 8 friendship with Nova
8. Award 6 friendship with Clover
9. Set `flag:r6-wp11-nova-no-finish-line-complete` to `true`

<a name="quest-ripple-brook-song"></a>
### Ripple's Brook Song

- `quest:ripple-brook-song` · Quest · Crystal Brook
- **Start.** Talk to Ripple and follow the sound clues around the Brook.
- **Outcome.** Return to Ripple for the Brook Prism Mobile.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [WorldStoryConversations.ts](../../src/game/story/WorldStoryConversations.ts) · [r5CrystalBrookStory.ts](../../src/content/r5CrystalBrookStory.ts) · [CrystalBrookStory.ts](../../src/game/story/CrystalBrookStory.ts)

**Engine steps in order**

1. Talk to Ripple
2. Collect 2 × Singing Shell
3. Talk to Ripple
4. Award 1 × Brook Prism Mobile
5. Award 10 friendship with Ripple
6. Set `flag:r5-brook-song-restored` to `true`

<a name="quest-echo-crystal-song"></a>
### Echo and the Crystal Song

- `quest:echo-crystal-song` · Quest · Crystal Brook, Crystal Grotto
- **Start.** Talk to Echo near the arch, enter the Grotto and make your first Crystalarium offering at the table.
- **Outcome.** The offering wakes the song. Find Echo by the pool, then play the blue, aqua and lavender notes in order to light the Grotto.
- **Leads to** [Crystal Grotto door](#unlock-crystal-grotto)
- **Evidence.** Native browser contract: sealed door, Echo conversation, entry to the Grotto table, first offering, notes, chime reward and reload. The test positions the player at interactions.
- **Source** [CrystalGrottoStoryService.ts](../../src/game/story/CrystalGrottoStoryService.ts) · [CrystalariumWorldOutcome.ts](../../src/game/minigames/crystalarium/CrystalariumWorldOutcome.ts)

**Engine steps in order**

1. Discover Crystal Grotto Chamber
2. Discover Crystalarium Opening Resonance
3. Set `flag:r6-crystal-grotto-open` to `true`
4. Discover Grotto Low Note
5. Discover Grotto Bright Note
6. Discover Grotto Bell Note
7. Discover Echo’s Crystal Song
8. Set `flag:r6-echo-crystal-song-active` to `false`
9. Set `flag:r6-echo-crystal-song-complete` to `true`
10. Set `flag:r6-crystal-grotto-glowing` to `true`
11. Award 1 × Echo Crystal Chime

<a name="unlock-crystal-grotto"></a>
### Crystal Grotto door

- `unlock:crystal-grotto` · Playable unlock · Crystal Brook, Crystal Grotto
- **Start.** Check the Grotto door after Echo starts the Crystal Song.
- **Outcome.** Echo opens physical access to the Grotto so the first offering can be made inside. Earlier adventure saves retain access through legacy evidence.
- **Prerequisites**
  - [Echo and the Crystal Song](#quest-echo-crystal-song). Talk to Echo to enter; complete the offering at the Grotto table to begin the numbered notes.
- **Evidence.** Native browser contract: the first Echo conversation allows entry, and the saved first offering unlocks the notes. The original resonance flag and legacy access survive reload.
- **Source** [CrystalBrookDepthWorldManager.ts](../../src/game/world/CrystalBrookDepthWorldManager.ts) · [CrystalariumGrottoGate.ts](../../src/game/minigames/crystalarium/CrystalariumGrottoGate.ts)

<a name="quest-fern-fireflies-know-the-way"></a>
### Fern: Fireflies Know the Way

- `quest:fern-fireflies-know-the-way` · Quest · Whispering Woods, Firefly Grove
- **Start.** Choose Listen with Fern at the patient fireflies, then follow the lights east into Firefly Grove.
- **Outcome.** Opens the Grove early in the story. Find the friendly tree and the Grove’s lantern plant to leave a permanent light trail.
- **Evidence.** Local Chromium verified the locked Grove, visible directions, the ordered tree and plant steps, one lantern reward and the permanent light trail after reload on [draft #352](https://github.com/tametheboardgame/unicorn-valley/pull/352).
- **Source** [WoodsDepthStoryService.ts](../../src/game/story/WoodsDepthStoryService.ts) · [WoodsDepthWorldManager.ts](../../src/game/world/WoodsDepthWorldManager.ts) · [FireflyGroveScene.ts](../../src/game/scenes/FireflyGroveScene.ts)

**Engine steps in order**

1. Discover Firefly Grove
2. Set `flag:r6-firefly-grove-open` to `true`
3. Set `flag:r6-fern-fireflies-active` to `true`
4. Discover Fern’s Light Trail
5. Discover Ancient Friendly Tree
6. Discover Heart of Firefly Grove
7. Set `flag:r6-fern-fireflies-active` to `false`
8. Set `flag:r6-fern-fireflies-complete` to `true`
9. Set `flag:r6-firefly-grove-lit` to `true`
10. Set `flag:r6-woods-light-trail` to `true`
11. Award 1 × Fern’s Firefly Lantern

<a name="quest-woods-tiny-tracks"></a>
### Who Left These Tiny Tracks?

- `quest:woods-tiny-tracks` · Quest · Whispering Woods
- **Start.** Notice the tiny tracks and investigate the hollow log.
- **Outcome.** Spot the little moss tail and complete the woodland encounter.
- **Evidence.** Local Chromium verified visible directions, an early visit to the ferns, all three discoveries and completion after reload on [draft #352](https://github.com/tametheboardgame/unicorn-valley/pull/352).
- **Source** [WoodsDepthStoryService.ts](../../src/game/story/WoodsDepthStoryService.ts) · [WoodsDepthWorldManager.ts](../../src/game/world/WoodsDepthWorldManager.ts)

**Engine steps in order**

1. Discover Tiny Mossy Tracks
2. Set `flag:r6-woods-tiny-tracks-active` to `true`
3. Discover Hollow Log Rustle
4. Discover Little Moss-tail
5. Set `flag:r6-woods-tiny-tracks-active` to `false`
6. Set `flag:r6-woods-tiny-tracks-complete` to `true`

<a name="story-lumi-and-the-starwell"></a>
### Lumi and the Starwell

- `story:lumi-and-the-starwell` · Discovery story · Whispering Woods
- **Start.** Discover Firefly Spiral and Humming Bark, then investigate the Starwell and meet Lumi.
- **Outcome.** Reveals the Starwell and saves the Lumi introduction used by the Beach follow-up.
- **Leads to** [Lumi, Coral and the Light That Found the Sea](#quest-lumi-coral-light-found-sea)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [LumiWoodsWorldManager.ts](../../src/game/story/LumiWoodsWorldManager.ts) · [r5LumiWoodsStory.ts](../../src/content/r5LumiWoodsStory.ts)

<a name="quest-coral-shells-with-stories"></a>
### Coral and the Shells With Stories

- `quest:coral-shells-with-stories` · Quest · Starlight Beach
- **Start.** Talk to Coral at Shell Cove, collect the three shells, arrange them in the circle and return.
- **Outcome.** Earn the Shell Story Card and unlock the Beachcombing activity in Adventure.
- **Leads to** [Coral Beachcombing in Adventure](#unlock-coral-beachcombing) · [Lumi, Coral and the Light That Found the Sea](#quest-lumi-coral-light-found-sea)
- **Evidence.** Local Chromium replayed the quest from a fresh save and verified the three shells, Shell Story Card and unlock after reload on [draft #353](https://github.com/tametheboardgame/unicorn-valley/pull/353).
- **Source** [StarlightBeachContentWorldManager.ts](../../src/game/story/StarlightBeachContentWorldManager.ts) · [RepeatableActivityEntryWorldManager.ts](../../src/game/activities/RepeatableActivityEntryWorldManager.ts)

**Engine steps in order**

1. Talk to Coral
2. Set `flag:coral-shell-stories-active` to `true`
3. Discover Shell Story Circle
4. Talk to Coral
5. Set `flag:coral-shell-stories-active` to `false`
6. Set `flag:coral-shell-stories-complete` to `true`
7. Set `flag:beachcombing-ready` to `true`
8. Award 1 × Shell Story Card
9. Award 12 friendship with Coral

<a name="unlock-coral-beachcombing"></a>
### Coral Beachcombing in Adventure

- `unlock:coral-beachcombing` · Playable unlock · Starlight Beach
- **Start.** Use the Beachcombing notebook on the sand south-east of Shell Cove after Coral’s quest.
- **Outcome.** Offers the existing beachcombing loop in the world. Just Games has independent sandbox access.
- **Prerequisites**
  - [Coral and the Shells With Stories](#quest-coral-shells-with-stories). Complete the story and earn the beachcombing-ready flag.
- **Evidence.** Local Chromium verified the notebook appears on hand-in, launches Beachcombing and remains available on return on [draft #353](https://github.com/tametheboardgame/unicorn-valley/pull/353).
- **Source** [StarlightBeachContentWorldManager.ts](../../src/game/story/StarlightBeachContentWorldManager.ts) · [RepeatableActivityEntryWorldManager.ts](../../src/game/activities/RepeatableActivityEntryWorldManager.ts)

<a name="quest-skipper-follow-the-wind"></a>
### Skipper and Follow the Wind

- `quest:skipper-follow-the-wind` · Quest · Starlight Beach
- **Start.** Talk to Skipper and follow the trail from the dune marker to Moonlit Point.
- **Outcome.** Return to Skipper to receive the route card and unlock Shoreline Surge.
- **Leads to** [Shoreline Surge](#unlock-shoreline-surge) · [Starlight Beach Cup](#unlock-beach-cup)
- **Evidence.** Local Chromium verified both clues, the hand-in and the saved race unlock on [draft #351](https://github.com/tametheboardgame/unicorn-valley/pull/351).
- **Source** [StarlightBeachContentWorldManager.ts](../../src/game/story/StarlightBeachContentWorldManager.ts)

**Engine steps in order**

1. Talk to Skipper
2. Set `flag:skipper-wind-story-active` to `true`
3. Discover Whistling Dune Marker
4. Discover Moonlit Cross-breeze
5. Talk to Skipper
6. Set `flag:skipper-wind-story-active` to `false`
7. Set `flag:beach-race-route-ready` to `true`
8. Award 1 × Star Kite Route Card
9. Award 12 friendship with Skipper

<a name="quest-lumi-coral-light-found-sea"></a>
### Lumi, Coral and the Light That Found the Sea

- `quest:lumi-coral-light-found-sea` · Quest · Starlight Beach, Whispering Woods
- **Start.** Inspect the unusual shell glimmer at Moonlit Point.
- **Outcome.** Compare Coral’s shell with the Starwell, then return to Coral. The shared lantern stays at Shell Cove.
- **Prerequisites**
  - [Coral and the Shells With Stories](#quest-coral-shells-with-stories). Complete Coral’s shell story.
  - [Lumi and the Starwell](#story-lumi-and-the-starwell). Reveal the Starwell and introduce yourself to Lumi.
- **Evidence.** Existing Chromium coverage passed the Beach-to-Woods follow-up and lasting Cove change from a prepared prerequisite save.
- **Source** [CrossRegionFollowUpStoryService.ts](../../src/game/story/CrossRegionFollowUpStoryService.ts)

**Engine steps in order**

1. Discover Moonlit Shell Glimmer
2. Discover Coral’s Wandering-light Theory
3. Discover Lumi’s Starwell Light Clue
4. Discover Sea-light in the Starwell
5. Discover The Light That Found the Sea
6. Award 1 × Shore and Starwell Lantern
7. Award 8 friendship with Lumi
8. Award 8 friendship with Coral
9. Set `flag:r65-wp13-light-found-sea-complete` to `true`

<a name="unlock-sunrise-sprint"></a>
### Sunrise Sprint

- `unlock:sunrise-sprint` · Playable unlock · Rainbow Run
- **Start.** Use the Sunrise Sprint start in the race hub.
- **Outcome.** A valid finish counts towards the Rainbow Meadow Cup and Valley Racing Pennant.
- **Prerequisites**
  - [Nova's First Race](#quest-nova-first-race). Earn the Sunrise Sprint unlock flag.
- **Leads to** [Valley Racing Pennant](#unlock-valley-racing-pennant) · [Crystal Cup](#unlock-crystal-cup)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RainbowCup.ts](../../src/game/racing/RainbowCup.ts) · [RaceProgression.ts](../../src/game/racing/RaceProgression.ts)

<a name="unlock-petal-parade"></a>
### Petal Parade

- `unlock:petal-parade` · Playable unlock · Rainbow Meadow, Rainbow Run
- **Start.** Use the Petal Parade entry by the Rainbow Meadow race hub.
- **Outcome.** Finish to record a Rainbow Meadow Cup result. An earlier finish preserves access.
- **Prerequisites**
  - [Nova's First Race](#quest-nova-first-race). Earn the Sunrise Sprint unlock flag.
- **Leads to** [Valley Racing Pennant](#unlock-valley-racing-pennant) · [Crystal Cup](#unlock-crystal-cup)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RainbowCup.ts](../../src/game/racing/RainbowCup.ts) · [RaceProgression.ts](../../src/game/racing/RaceProgression.ts)

<a name="unlock-crystal-cascade"></a>
### Crystal Cascade

- `unlock:crystal-cascade` · Playable unlock · Crystal Brook, Crystal Cup Race Hub
- **Start.** Take the Crystal Cup route and select Crystal Cascade.
- **Outcome.** Finish to record a Crystal Cup result. An existing Crystal Cascade finish preserves course access.
- **Prerequisites**
  - [Crystal Cup](#unlock-crystal-cup). Qualify for the Crystal Cup raceway.
- **Leads to** [Valley Racing Pennant](#unlock-valley-racing-pennant)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RainbowCup.ts](../../src/game/racing/RainbowCup.ts) · [RaceProgression.ts](../../src/game/racing/RaceProgression.ts)

<a name="unlock-mooncap-trail"></a>
### Mooncap Trail

- `unlock:mooncap-trail` · Playable unlock · Whispering Woods
- **Start.** Visit the Woods, then use the Mooncap Trail gate at the Mooncap Grove clubhouse.
- **Outcome.** Discovering the Woods unlocks the Cup. Finish to record a Whispering Woods Cup result.
- **Leads to** [Valley Racing Pennant](#unlock-valley-racing-pennant)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RainbowCup.ts](../../src/game/racing/RainbowCup.ts) · [R65RaceExpansionWorldManager.ts](../../src/game/racing/R65RaceExpansionWorldManager.ts)

<a name="unlock-shoreline-surge"></a>
### Shoreline Surge

- `unlock:shoreline-surge` · Playable unlock · Starlight Beach
- **Start.** Enter the Beach Cup clubhouse and use the Shoreline Surge gate after Skipper’s route is ready.
- **Outcome.** Finish to record a Starlight Beach Cup result.
- **Prerequisites**
  - [Skipper and Follow the Wind](#quest-skipper-follow-the-wind). Earn the beach race route flag.
- **Leads to** [Valley Racing Pennant](#unlock-valley-racing-pennant)
- **Evidence.** Local Chromium verified the locked hint, entry after Skipper’s quest and return to the beach on [draft #351](https://github.com/tametheboardgame/unicorn-valley/pull/351). A Cup-qualifying finish remains open.
- **Source** [RainbowCup.ts](../../src/game/racing/RainbowCup.ts) · [R65RaceExpansionWorldManager.ts](../../src/game/racing/R65RaceExpansionWorldManager.ts)

<a name="unlock-valley-racing-pennant"></a>
### Valley Racing Pennant

- `unlock:valley-racing-pennant` · Playable unlock · Rainbow Run
- **Start.** Check the Ribbon Journey in the Wonderbook.
- **Outcome.** Complete all five courses to record the Cup discovery and receive the pennant.
- **Prerequisites**
  - [Sunrise Sprint](#unlock-sunrise-sprint). Finish Sunrise Sprint.
  - [Petal Parade](#unlock-petal-parade). Finish Petal Parade.
  - [Crystal Cascade](#unlock-crystal-cascade). Finish Crystal Cascade.
  - [Mooncap Trail](#unlock-mooncap-trail). Finish Mooncap Trail.
  - [Shoreline Surge](#unlock-shoreline-surge). Finish Shoreline Surge.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RainbowCup.ts](../../src/game/racing/RainbowCup.ts) · [R65RaceExpansionWorldManager.ts](../../src/game/racing/R65RaceExpansionWorldManager.ts)

<a name="unlock-meadow-cup"></a>
### Rainbow Meadow Cup

- `unlock:meadow-cup` · Playable unlock · Rainbow Run, Rainbow Meadow
- **Start.** Talk to Nova by the clubhouse or at Picnic Hill, then enter her first race.
- **Outcome.** The four events are Nova’s first run, Sunrise Sprint, Petal Parade and Meadow Ribbon Trail. The Cup board records Adventure results and awards a trophy for winning the overall standings.
- **Leads to** [Grand Final Express](#unlock-grand-final-express)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RaceHubCups.ts](../../src/game/racing/RaceHubCups.ts) · [RainbowCupPoints.ts](../../src/game/racing/RainbowCupPoints.ts)

<a name="unlock-crystal-cup"></a>
### Crystal Cup

- `unlock:crystal-cup` · Playable unlock · Crystal Brook, Crystal Cup Race Hub
- **Start.** Follow the raceway entrance north of Crystal Brook.
- **Outcome.** The four events are Crystal Cascade, Brook Bridge Run, Grotto Glow Sprint and Crystal Lantern Trail.
- **Prerequisites**
  - [Sunrise Sprint](#unlock-sunrise-sprint). Finish Sunrise Sprint.
  - [Petal Parade](#unlock-petal-parade). Finish Petal Parade.
- **Leads to** [Crystal Cascade](#unlock-crystal-cascade) · [Grand Final Express](#unlock-grand-final-express)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RaceHubCups.ts](../../src/game/racing/RaceHubCups.ts) · [CrystalCupEntryScene.ts](../../src/game/scenes/CrystalCupEntryScene.ts)

<a name="unlock-woods-cup"></a>
### Whispering Woods Cup

- `unlock:woods-cup` · Playable unlock · Whispering Woods, Mooncap Grove
- **Start.** Discover Whispering Woods and enter the clubhouse at Mooncap Grove.
- **Outcome.** The four events are Mooncap Trail, Mossy Hollow Dash, Glowfern Sprint and Firefly Lantern Trail.
- **Leads to** [Grand Final Express](#unlock-grand-final-express)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RaceHubCups.ts](../../src/game/racing/RaceHubCups.ts)

<a name="unlock-beach-cup"></a>
### Starlight Beach Cup

- `unlock:beach-cup` · Playable unlock · Starlight Beach
- **Start.** Finish Skipper’s Follow the Wind and enter the Beach Cup clubhouse.
- **Outcome.** The four events are Shoreline Surge, Star Dunes Dash, Tide Pool Surf and Moonlit Point Surf.
- **Prerequisites**
  - [Skipper and Follow the Wind](#quest-skipper-follow-the-wind). Earn the beach race route flag.
- **Leads to** [Grand Final Express](#unlock-grand-final-express)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [RaceHubCups.ts](../../src/game/racing/RaceHubCups.ts) · [StarlightBeachScene.ts](../../src/game/scenes/StarlightBeachScene.ts)

<a name="unlock-grand-final-express"></a>
### Grand Final Express

- `unlock:grand-final-express` · Playable unlock · Starlight Beach, Championship Village
- **Start.** Finish all 16 events across the four regional Cups in Adventure and visit Platform 1.
- **Outcome.** The return ticket opens the Championship Village route. A race finish or a recorded Cup trail score counts towards the ticket, regardless of trophies.
- **Prerequisites**
  - [Rainbow Meadow Cup](#unlock-meadow-cup). Complete all four Meadow events.
  - [Crystal Cup](#unlock-crystal-cup). Complete all four Crystal events.
  - [Whispering Woods Cup](#unlock-woods-cup). Complete all four Woods events.
  - [Starlight Beach Cup](#unlock-beach-cup). Complete all four Beach events.
- **Leads to** [Valley Grand Final](#unlock-valley-grand-final)
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [GrandFinalProgression.ts](../../src/game/racing/GrandFinalProgression.ts) · [StarlightBeachScene.ts](../../src/game/scenes/StarlightBeachScene.ts)

<a name="unlock-valley-grand-final"></a>
### Valley Grand Final

- `unlock:valley-grand-final` · Playable unlock · Championship Village
- **Start.** Take the Express and enter the championship gate to start the land, surf and kart relay.
- **Outcome.** Any finish records completion. First place awards the Valley Grand Champion Trophy and Champion Unicart once.
- **Prerequisites**
  - [Grand Final Express](#unlock-grand-final-express). Use the Express to reach the venue.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [GrandFinalProgression.ts](../../src/game/racing/GrandFinalProgression.ts) · [GrandFinalResult.ts](../../src/game/racing/GrandFinalResult.ts)

<a name="future-old-garden-gate"></a>
### Old Garden Gate

- `future:old-garden-gate` · Future route · Moonflower Glade
- **Start.** Inspect the western gate.
- **Outcome.** Closed future route. Inspection says the path is closed for now.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [MoonflowerGladeInteractions.ts](../../src/game/interaction/MoonflowerGladeInteractions.ts)

<a name="future-candyland"></a>
### Candyland gate

- `future:candyland` · Future route · Sunbeam Village
- **Start.** Read the gate sign or inspect the boundary at the south fence.
- **Outcome.** The sign says Opening Soon and the gate remains closed. No present-day quest promises access.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [SunbeamVillageScene.ts](../../src/game/scenes/SunbeamVillageScene.ts) · [SunbeamVillageInteractions.ts](../../src/game/interaction/SunbeamVillageInteractions.ts)

<a name="future-unrevealed-map-paths"></a>
### Unrevealed paths on the valley map

- `future:unrevealed-map-paths` · Future route · Valley map
- **Start.** Inspect the planned north and south paths on the map.
- **Outcome.** Future map connections. Check in play that their presentation distinguishes them from current locked destinations.
- **Evidence.** Source mapped. In-game route verification is open.
- **Source** [ValleyMapTopology.ts](../../src/game/world/ValleyMapTopology.ts)
