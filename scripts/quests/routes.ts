export interface QuestRoute {
  id: string;
  title?: string;
  kind?: 'story' | 'unlock' | 'future' | 'reference';
  areas: string[];
  start: string;
  outcome: string;
  sources: string[];
  requires?: { id: string; condition: string }[];
  evidence?: string;
}

const conversations = 'src/game/story/WorldStoryConversations.ts';
const localStories = 'src/game/story/ExistingValleyQuestPackService.ts';
const residents = 'src/game/population/R6SupportingResidentContent.ts';
const beach = 'src/game/story/StarlightBeachContentWorldManager.ts';
const cup = 'src/game/racing/RainbowCup.ts';
const regionalCups = 'src/game/racing/RaceHubCups.ts';
const grandFinal = 'src/game/racing/GrandFinalProgression.ts';

export const questRoutes: readonly QuestRoute[] = [
  {
    id: 'quest:first-sparkle',
    kind: 'reference',
    areas: [],
    start: 'Legacy registry definition. See the separate live opening discovery.',
    outcome: 'Retained for reference. Follow the Moonflower Sparkle route for current behaviour.',
    sources: ['src/content/placeholderContent.ts', 'src/game/intro/PipIntro.ts'],
  },
  {
    id: 'quest:engine-demo',
    kind: 'reference',
    areas: [],
    start: 'Started by automated quest-engine tests.',
    outcome: 'Exercises step persistence, inventory rewards and completion.',
    sources: ['src/game/quests/QuestEngine.test.ts'],
  },
  {
    id: 'story:moonflower-sparkle',
    title: 'Pip’s welcome and the Moonflower Sparkle',
    kind: 'story',
    areas: ['Moonflower Glade'],
    start:
      'Walk along the opening path until Pip appears. Finish the welcome and pick up the sparkle beside the path.',
    outcome: 'Adds the first discovery and tells the player to go back to Pip.',
    sources: ['src/game/intro/PipIntro.ts', 'src/game/scenes/MoonflowerGladeScene.ts'],
    evidence:
      'Live fresh-save playthrough on 30 November 2026 confirmed welcome, pickup and the next conversation.',
  },
  {
    id: 'quest:pips-strange-egg',
    areas: ['Moonflower Glade', 'Moonflower Cottage'],
    start: 'Talk to Pip after picking up the Moonflower Sparkle.',
    outcome:
      'Follow the clues to the egg and return to Pip. The egg and Luma have their own continuing world state.',
    sources: ['src/game/intro/PipIntro.ts', 'src/game/story/PipEggArc.ts'],
    requires: [
      { id: 'story:moonflower-sparkle', condition: 'Collect the sparkle and return to Pip.' },
    ],
    evidence:
      'Live fresh-save playthrough confirmed the first clue was saved. Full trail and hatch replay open.',
  },
  {
    id: 'quest:willows-moonflowers',
    areas: ['Sunbeam Village', 'Moonflower Glade'],
    start:
      'Talk to Willow by the village garden, then look for three glowing crescent seeds in Moonflower Field.',
    outcome: 'Return the seeds, plant Willow’s garden and receive the Moonflower Lantern.',
    sources: [conversations, 'src/game/story/WillowMoonflowersStory.ts'],
  },
  {
    id: 'quest:willow-moonflowers-after-dark',
    areas: ['Moonflower Glade', 'Sunbeam Village'],
    start: 'Inspect the Moonflower pattern after the garden is planted.',
    outcome: 'Tell Willow about the pattern. The story leaves a Moonflower Night Memory.',
    sources: [localStories, 'src/game/world/ExistingValleyQuestPackWorldManager.ts'],
    requires: [{ id: 'quest:willows-moonflowers', condition: 'Willow’s garden has been planted.' }],
  },
  {
    id: 'quest:pip-hollow-tree-whispers',
    areas: ['Moonflower Glade', 'Hollow Tree Nook'],
    start: 'Inspect the Hollow Tree marks, then listen at Moonflower Bridge.',
    outcome: 'Return to the tree, open the Nook and discover its light for Pip’s star jar reward.',
    sources: ['src/game/story/HollowTreeStoryService.ts'],
  },
  {
    id: 'quest:maple-wobbly-cake-plan',
    areas: ['Sunbeam Village'],
    start: 'Talk to Maple and finish the ingredient and baking steps at the Bakery.',
    outcome:
      'Hand in the cake to Maple. The cake story opens repeat baking and later picnic interactions.',
    sources: [residents, 'src/content/r6VillageContent.ts'],
    evidence:
      'Existing browser coverage passed for the baking and quest hand-in; first-time discoverability remains open.',
  },
  {
    id: 'quest:marigold-picnic',
    areas: ['Sunbeam Village', 'Rainbow Meadow'],
    start: 'Talk to Marigold once Maple’s baking story is complete.',
    outcome: 'Plan the picnic. Marigold and Nova can then appear at Picnic Hill.',
    sources: [conversations, 'src/game/world/CoreNpcPresenceService.ts'],
    requires: [
      {
        id: 'quest:maple-wobbly-cake-plan',
        condition: 'Finish Maple’s cake quest before Marigold’s picnic conversation.',
      },
    ],
  },
  {
    id: 'quest:maple-perfect-picnic-spot',
    areas: ['Rainbow Meadow'],
    start: 'Try Maple’s picnic-spot interaction at Picnic Hill.',
    outcome: 'Discover the picnic spot and improve friendship with Maple.',
    sources: [localStories, 'src/game/world/ExistingValleyQuestPackWorldManager.ts'],
    requires: [
      {
        id: 'quest:maple-wobbly-cake-plan',
        condition: 'Finish the cake quest so the picnic test is available.',
      },
    ],
  },
  {
    id: 'quest:tansy-lost-map-corners',
    areas: ['Sunbeam Village'],
    start: 'Talk to Tansy. Search the notice area, Bakery recipe shelf and sundial.',
    outcome: 'Return to Tansy to restore the map and complete the local story.',
    sources: [residents, 'src/content/r6VillageContent.ts'],
  },
  {
    id: 'quest:pebble-curious-pieces',
    areas: ['Sunbeam Village', 'Moonflower Glade', 'Rainbow Meadow'],
    start: 'Talk to Pebble or collect the peculiar pieces you find while exploring.',
    outcome: 'Bring the set to Pebble for the Curiosity Display reward.',
    sources: [
      conversations,
      'src/game/story/PebbleCollectionStory.ts',
      'src/content/r4PebbleStory.ts',
    ],
  },
  {
    id: 'quest:pebble-stone-that-doesnt-match',
    areas: ['Crystal Brook', 'Sunbeam Village'],
    start: 'Inspect the odd stone at Crystal Brook, then show Pebble.',
    outcome:
      'Check the Story House rubbing and the Reflection Pool, then return to Pebble for the bookend.',
    sources: [localStories, 'src/game/world/ExistingValleyQuestPackWorldManager.ts'],
    evidence:
      'Browser check found the odd-stone hook on a fresh save. The complete hand-off still needs replay.',
  },
  {
    id: 'quest:pipkin-home',
    areas: ['Whispering Woods'],
    start: 'Follow the pink pawprints from the acorn den to the log or greet Pipkin first.',
    outcome: 'Bring Pipkin home. Visit again to play.',
    sources: [
      'src/content/valleyCritters.ts',
      'src/game/quests/CritterQuest.ts',
      'src/game/world/ValleyCritter.ts',
    ],
  },
  {
    id: 'quest:wiggle-home',
    areas: ['Crystal Brook'],
    start: 'Follow the gold stars from the crystal den to the pool or greet Wiggle first.',
    outcome: 'Bring Wiggle home. Visit again to play.',
    sources: [
      'src/content/valleyCritters.ts',
      'src/game/quests/CritterQuest.ts',
      'src/game/world/ValleyCritter.ts',
    ],
  },
  {
    id: 'quest:dottie-home',
    areas: ['Rainbow Meadow'],
    start: 'Look in the spotted den near the butterflies or greet Dottie beside Rainbow Pond.',
    outcome: 'Guide Dottie to the den and help her home. She stays there on later visits.',
    sources: [
      'src/content/valleyCritters.ts',
      'src/game/quests/CritterQuest.ts',
      'src/game/world/ValleyCritter.ts',
    ],
  },
  {
    id: 'quest:juniper-butterfly-count',
    areas: ['Rainbow Meadow'],
    start: 'Try Juniper’s butterfly count in the Meadow.',
    outcome: 'Discover the butterfly count and improve friendship with Juniper.',
    sources: [localStories, 'src/game/world/ExistingValleyQuestPackWorldManager.ts'],
  },
  {
    id: 'quest:breeze-windmill-view',
    areas: ['Rainbow Meadow', 'Windmill Lookout'],
    start: 'Talk to Breeze, then ring the windmill bell.',
    outcome:
      'Opens Windmill Lookout. Find the sky glint to complete the story and earn the pennant.',
    sources: ['src/game/story/MeadowWindmillStoryService.ts'],
  },
  {
    id: 'quest:nova-first-race',
    areas: ['Rainbow Run', 'Rainbow Meadow'],
    start: 'Meet Nova and take the tutorial run, then talk again.',
    outcome: 'Grants the Sunrise Sprint unlock flag and improves Nova’s friendship.',
    sources: [conversations, 'src/game/story/NovaFirstRaceStory.ts'],
  },
  {
    id: 'quest:nova-race-with-no-finish-line',
    areas: ['Rainbow Meadow'],
    start: 'Inspect Clover’s route doodle and talk to Nova.',
    outcome:
      'Visit the Pond, Picnic Hill and Windmill route markers, then return to Nova for the pennant.',
    sources: [localStories, 'src/game/world/ExistingValleyQuestPackWorldManager.ts'],
    requires: [{ id: 'quest:nova-first-race', condition: 'Complete Nova’s first race story.' }],
  },
  {
    id: 'quest:ripple-brook-song',
    areas: ['Crystal Brook'],
    start: 'Talk to Ripple and follow the sound clues around the Brook.',
    outcome: 'Return to Ripple for the Brook Prism Mobile.',
    sources: [
      conversations,
      'src/content/r5CrystalBrookStory.ts',
      'src/game/story/CrystalBrookStory.ts',
    ],
  },
  {
    id: 'quest:echo-crystal-song',
    evidence:
      'Native browser contract: sealed door, Echo conversation, entry to the Grotto table, first offering, notes, chime reward and reload. The test positions the player at interactions.',
    areas: ['Crystal Brook', 'Crystal Grotto'],
    start:
      'Talk to Echo near the arch, enter the Grotto and make your first Crystalarium offering at the table.',
    outcome:
      'The offering wakes the song. Find Echo by the pool, then play the blue, aqua and lavender notes in order to light the Grotto.',
    sources: [
      'src/game/story/CrystalGrottoStoryService.ts',
      'src/game/minigames/crystalarium/CrystalariumWorldOutcome.ts',
    ],
  },
  {
    id: 'unlock:crystal-grotto',
    evidence:
      'Native browser contract: the first Echo conversation allows entry, and the saved first offering unlocks the notes. The original resonance flag and legacy access survive reload.',
    title: 'Crystal Grotto door',
    kind: 'unlock',
    areas: ['Crystal Brook', 'Crystal Grotto'],
    start: 'Check the Grotto door after Echo starts the Crystal Song.',
    outcome:
      'Echo opens physical access to the Grotto so the first offering can be made inside. Earlier adventure saves retain access through legacy evidence.',
    sources: [
      'src/game/world/CrystalBrookDepthWorldManager.ts',
      'src/game/minigames/crystalarium/CrystalariumGrottoGate.ts',
    ],
    requires: [
      {
        id: 'quest:echo-crystal-song',
        condition:
          'Talk to Echo to enter; complete the offering at the Grotto table to begin the numbered notes.',
      },
    ],
  },
  {
    id: 'quest:fern-fireflies-know-the-way',
    areas: ['Whispering Woods', 'Firefly Grove'],
    start:
      'Choose Listen with Fern at the patient fireflies, then follow the lights east into Firefly Grove.',
    outcome:
      'Opens the Grove early in the story. Find the friendly tree and the Grove’s lantern plant to leave a permanent light trail.',
    evidence:
      'Local Chromium verified the locked Grove, visible directions, the ordered tree and plant steps, one lantern reward and the permanent light trail after reload on [draft #352](https://github.com/tametheboardgame/unicorn-valley/pull/352).',
    sources: [
      'src/game/story/WoodsDepthStoryService.ts',
      'src/game/world/WoodsDepthWorldManager.ts',
      'src/game/scenes/FireflyGroveScene.ts',
    ],
  },
  {
    id: 'quest:woods-tiny-tracks',
    areas: ['Whispering Woods'],
    start: 'Notice the tiny tracks and investigate the hollow log.',
    outcome: 'Spot the little moss tail and complete the woodland encounter.',
    evidence:
      'Local Chromium verified visible directions, an early visit to the ferns, all three discoveries and completion after reload on [draft #352](https://github.com/tametheboardgame/unicorn-valley/pull/352).',
    sources: [
      'src/game/story/WoodsDepthStoryService.ts',
      'src/game/world/WoodsDepthWorldManager.ts',
    ],
  },
  {
    id: 'story:lumi-and-the-starwell',
    title: 'Lumi and the Starwell',
    kind: 'story',
    areas: ['Whispering Woods'],
    start: 'Discover Firefly Spiral and Humming Bark, then investigate the Starwell and meet Lumi.',
    outcome: 'Reveals the Starwell and saves the Lumi introduction used by the Beach follow-up.',
    sources: ['src/game/story/LumiWoodsWorldManager.ts', 'src/content/r5LumiWoodsStory.ts'],
  },
  {
    id: 'quest:coral-shells-with-stories',
    areas: ['Starlight Beach'],
    start:
      'Talk to Coral at Shell Cove, collect the three shells, arrange them in the circle and return.',
    outcome: 'Earn the Shell Story Card and unlock the Beachcombing activity in Adventure.',
    evidence:
      'Local Chromium replayed the quest from a fresh save and verified the three shells, Shell Story Card and unlock after reload on [draft #353](https://github.com/tametheboardgame/unicorn-valley/pull/353).',
    sources: [beach, 'src/game/activities/RepeatableActivityEntryWorldManager.ts'],
  },
  {
    id: 'unlock:coral-beachcombing',
    title: 'Coral Beachcombing in Adventure',
    kind: 'unlock',
    areas: ['Starlight Beach'],
    start:
      'Use the Beachcombing notebook on the sand south-east of Shell Cove after Coral’s quest.',
    outcome:
      'Offers the existing beachcombing loop in the world. Just Games has independent sandbox access.',
    evidence:
      'Local Chromium verified the notebook appears on hand-in, launches Beachcombing and remains available on return on [draft #353](https://github.com/tametheboardgame/unicorn-valley/pull/353).',
    sources: [beach, 'src/game/activities/RepeatableActivityEntryWorldManager.ts'],
    requires: [
      {
        id: 'quest:coral-shells-with-stories',
        condition: 'Complete the story and earn the beachcombing-ready flag.',
      },
    ],
  },
  {
    id: 'quest:skipper-follow-the-wind',
    areas: ['Starlight Beach'],
    start: 'Talk to Skipper and follow the trail from the dune marker to Moonlit Point.',
    outcome: 'Return to Skipper to receive the route card and unlock Shoreline Surge.',
    evidence:
      'Local Chromium verified both clues, the hand-in and the saved race unlock on [draft #351](https://github.com/tametheboardgame/unicorn-valley/pull/351).',
    sources: [beach],
  },
  {
    id: 'quest:lumi-coral-light-found-sea',
    evidence:
      'Existing Chromium coverage passed the Beach-to-Woods follow-up and lasting Cove change from a prepared prerequisite save.',
    areas: ['Starlight Beach', 'Whispering Woods'],
    start: 'Inspect the unusual shell glimmer at Moonlit Point.',
    outcome:
      'Compare Coral’s shell with the Starwell, then return to Coral. The shared lantern stays at Shell Cove.',
    sources: ['src/game/story/CrossRegionFollowUpStoryService.ts'],
    requires: [
      { id: 'quest:coral-shells-with-stories', condition: 'Complete Coral’s shell story.' },
      {
        id: 'story:lumi-and-the-starwell',
        condition: 'Reveal the Starwell and introduce yourself to Lumi.',
      },
    ],
  },
  {
    id: 'unlock:sunrise-sprint',
    title: 'Sunrise Sprint',
    kind: 'unlock',
    areas: ['Rainbow Run'],
    start: 'Use the Sunrise Sprint start in the race hub.',
    outcome: 'A valid finish counts towards the Rainbow Meadow Cup and Valley Racing Pennant.',
    sources: [cup, 'src/game/racing/RaceProgression.ts'],
    requires: [{ id: 'quest:nova-first-race', condition: 'Earn the Sunrise Sprint unlock flag.' }],
  },
  {
    id: 'unlock:petal-parade',
    title: 'Petal Parade',
    kind: 'unlock',
    areas: ['Rainbow Meadow', 'Rainbow Run'],
    start: 'Use the Petal Parade entry by the Rainbow Meadow race hub.',
    outcome: 'Finish to record a Rainbow Meadow Cup result. An earlier finish preserves access.',
    sources: [cup, 'src/game/racing/RaceProgression.ts'],
    requires: [{ id: 'quest:nova-first-race', condition: 'Earn the Sunrise Sprint unlock flag.' }],
  },
  {
    id: 'unlock:crystal-cascade',
    title: 'Crystal Cascade',
    kind: 'unlock',
    areas: ['Crystal Brook', 'Crystal Cup Race Hub'],
    start: 'Take the Crystal Cup route and select Crystal Cascade.',
    outcome:
      'Finish to record a Crystal Cup result. An existing Crystal Cascade finish preserves course access.',
    sources: [cup, 'src/game/racing/RaceProgression.ts'],
    requires: [{ id: 'unlock:crystal-cup', condition: 'Qualify for the Crystal Cup raceway.' }],
  },
  {
    id: 'unlock:mooncap-trail',
    title: 'Mooncap Trail',
    kind: 'unlock',
    areas: ['Whispering Woods'],
    start: 'Visit the Woods, then use the Mooncap Trail gate at the Mooncap Grove clubhouse.',
    outcome:
      'Discovering the Woods unlocks the Cup. Finish to record a Whispering Woods Cup result.',
    sources: [cup, 'src/game/racing/R65RaceExpansionWorldManager.ts'],
  },
  {
    id: 'unlock:shoreline-surge',
    title: 'Shoreline Surge',
    kind: 'unlock',
    areas: ['Starlight Beach'],
    start:
      'Enter the Beach Cup clubhouse and use the Shoreline Surge gate after Skipper’s route is ready.',
    outcome: 'Finish to record a Starlight Beach Cup result.',
    evidence:
      'Local Chromium verified the locked hint, entry after Skipper’s quest and return to the beach on [draft #351](https://github.com/tametheboardgame/unicorn-valley/pull/351). A Cup-qualifying finish remains open.',
    sources: [cup, 'src/game/racing/R65RaceExpansionWorldManager.ts'],
    requires: [
      { id: 'quest:skipper-follow-the-wind', condition: 'Earn the beach race route flag.' },
    ],
  },
  {
    id: 'unlock:valley-racing-pennant',
    title: 'Valley Racing Pennant',
    kind: 'unlock',
    areas: ['Rainbow Run'],
    start: 'Check the Ribbon Journey in the Wonderbook.',
    outcome: 'Complete all five courses to record the Cup discovery and receive the pennant.',
    sources: [cup, 'src/game/racing/R65RaceExpansionWorldManager.ts'],
    requires: [
      { id: 'unlock:sunrise-sprint', condition: 'Finish Sunrise Sprint.' },
      { id: 'unlock:petal-parade', condition: 'Finish Petal Parade.' },
      { id: 'unlock:crystal-cascade', condition: 'Finish Crystal Cascade.' },
      { id: 'unlock:mooncap-trail', condition: 'Finish Mooncap Trail.' },
      { id: 'unlock:shoreline-surge', condition: 'Finish Shoreline Surge.' },
    ],
  },
  {
    id: 'unlock:meadow-cup',
    title: 'Rainbow Meadow Cup',
    kind: 'unlock',
    areas: ['Rainbow Run', 'Rainbow Meadow'],
    start: 'Talk to Nova by the clubhouse or at Picnic Hill, then enter her first race.',
    outcome:
      'The four events are Nova’s first run, Sunrise Sprint, Petal Parade and Meadow Ribbon Trail. The Cup board records Adventure results and awards a trophy for winning the overall standings.',
    sources: [regionalCups, 'src/game/racing/RainbowCupPoints.ts'],
  },
  {
    id: 'unlock:crystal-cup',
    title: 'Crystal Cup',
    kind: 'unlock',
    areas: ['Crystal Brook', 'Crystal Cup Race Hub'],
    start: 'Follow the raceway entrance north of Crystal Brook.',
    outcome:
      'The four events are Crystal Cascade, Brook Bridge Run, Grotto Glow Sprint and Crystal Lantern Trail.',
    sources: [regionalCups, 'src/game/scenes/CrystalCupEntryScene.ts'],
    requires: [
      { id: 'unlock:sunrise-sprint', condition: 'Finish Sunrise Sprint.' },
      { id: 'unlock:petal-parade', condition: 'Finish Petal Parade.' },
    ],
  },
  {
    id: 'unlock:woods-cup',
    title: 'Whispering Woods Cup',
    kind: 'unlock',
    areas: ['Whispering Woods', 'Mooncap Grove'],
    start: 'Discover Whispering Woods and enter the clubhouse at Mooncap Grove.',
    outcome:
      'The four events are Mooncap Trail, Mossy Hollow Dash, Glowfern Sprint and Firefly Lantern Trail.',
    sources: [regionalCups],
  },
  {
    id: 'unlock:beach-cup',
    title: 'Starlight Beach Cup',
    kind: 'unlock',
    areas: ['Starlight Beach'],
    start: 'Finish Skipper’s Follow the Wind and enter the Beach Cup clubhouse.',
    outcome:
      'The four events are Shoreline Surge, Star Dunes Dash, Tide Pool Surf and Moonlit Point Surf.',
    sources: [regionalCups, 'src/game/scenes/StarlightBeachScene.ts'],
    requires: [
      { id: 'quest:skipper-follow-the-wind', condition: 'Earn the beach race route flag.' },
    ],
  },
  {
    id: 'unlock:grand-final-express',
    title: 'Grand Final Express',
    kind: 'unlock',
    areas: ['Starlight Beach', 'Championship Village'],
    start: 'Finish all 16 events across the four regional Cups in Adventure and visit Platform 1.',
    outcome:
      'The return ticket opens the Championship Village route. A race finish or a recorded Cup trail score counts towards the ticket, regardless of trophies.',
    sources: [grandFinal, 'src/game/scenes/StarlightBeachScene.ts'],
    requires: [
      { id: 'unlock:meadow-cup', condition: 'Complete all four Meadow events.' },
      { id: 'unlock:crystal-cup', condition: 'Complete all four Crystal events.' },
      { id: 'unlock:woods-cup', condition: 'Complete all four Woods events.' },
      { id: 'unlock:beach-cup', condition: 'Complete all four Beach events.' },
    ],
  },
  {
    id: 'unlock:valley-grand-final',
    title: 'Valley Grand Final',
    kind: 'unlock',
    areas: ['Championship Village'],
    start:
      'Take the Express and enter the championship gate to start the land, surf and kart relay.',
    outcome:
      'Any finish records completion. First place awards the Valley Grand Champion Trophy and Champion Unicart once.',
    sources: [grandFinal, 'src/game/racing/GrandFinalResult.ts'],
    requires: [
      { id: 'unlock:grand-final-express', condition: 'Use the Express to reach the venue.' },
    ],
  },
  {
    id: 'future:old-garden-gate',
    title: 'Old Garden Gate',
    kind: 'future',
    areas: ['Moonflower Glade'],
    start: 'Inspect the western gate.',
    outcome: 'Closed future route. Inspection says the path is closed for now.',
    sources: ['src/game/interaction/MoonflowerGladeInteractions.ts'],
  },
  {
    id: 'future:candyland',
    title: 'Candyland gate',
    kind: 'future',
    areas: ['Sunbeam Village'],
    start: 'Read the gate sign or inspect the boundary at the south fence.',
    outcome:
      'The sign says Opening Soon and the gate remains closed. No present-day quest promises access.',
    sources: [
      'src/game/scenes/SunbeamVillageScene.ts',
      'src/game/interaction/SunbeamVillageInteractions.ts',
    ],
  },
  {
    id: 'future:unrevealed-map-paths',
    title: 'Unrevealed paths on the valley map',
    kind: 'future',
    areas: ['Valley map'],
    start: 'Inspect the planned north and south paths on the map.',
    outcome:
      'Future map connections. Check in play that their presentation distinguishes them from current locked destinations.',
    sources: ['src/game/world/ValleyMapTopology.ts'],
  },
];
