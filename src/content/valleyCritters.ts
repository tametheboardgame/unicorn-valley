import type { DiscoveryDefinition, QuestDefinition } from './contentTypes';

export const DOTTIE_QUEST = 'quest:dottie-home' as const;
export const DOTTIE_FOUND = 'discovery:dottie-at-the-pond' as const;
export const DOTTIE_HOME = 'discovery:dottie-home' as const;

export const dottie = {
  id: 'dottie',
  name: 'Dottie',
  area: 'Rainbow Meadow',
  title: 'A Hop from Home',
  pose: 'mint',
  roof: 'den',
  door: 'Spotted den',
  quest: DOTTIE_QUEST,
  found: DOTTIE_FOUND,
  home: DOTTIE_HOME,
  spot: 'Dottie by Rainbow Pond',
  story: 'Dottie tried to hop like the frogs. Her first hop was a little too big!',
  searching: 'Look in the flowers to the right of Rainbow Pond.',
  following: 'Take Dottie left to the spotted roof near the butterflies.',
  reaction: 'A happy hop for you!',
  icon: '✿',
  den: { x: 984, y: 958 },
  lost: { x: 1880, y: 702 },
  trail: [
    [1092, 960],
    [1212, 950],
    [1340, 928],
    [1460, 912],
    [1620, 890],
    [1735, 830],
    [1820, 770],
  ],
} as const;

export const wiggle = {
  id: 'wiggle',
  name: 'Wiggle',
  area: 'Crystal Brook',
  title: 'A Trail of Gold',
  pose: 'worm',
  roof: 'geode',
  door: 'Crystal den',
  quest: 'quest:wiggle-home',
  found: 'discovery:wiggle-by-the-pool',
  home: 'discovery:wiggle-home',
  spot: 'Wiggle by the pool',
  story: 'Wiggle followed a glint of gold. It was his own horn in the water!',
  searching: 'Follow gold stars right to the little pool below the path.',
  following: 'Follow the stars left to the golden crystal roof.',
  reaction: 'A thank-you wiggle!',
  icon: '✦',
  den: { x: 660, y: 825 },
  lost: { x: 1630, y: 1610 },
  trail: [
    [740, 890],
    [805, 973],
    [847, 1070],
    [892, 1170],
    [955, 1260],
    [1040, 1330],
    [1140, 1370],
    [1240, 1420],
    [1340, 1470],
    [1440, 1510],
    [1540, 1560],
  ],
} as const;

export const pipkin = {
  id: 'pipkin',
  name: 'Pipkin',
  area: 'Whispering Woods',
  title: 'Two Ears in the Dark',
  pose: 'bunny',
  roof: 'acorn',
  door: 'Acorn den',
  quest: 'quest:pipkin-home',
  found: 'discovery:pipkin-by-the-log',
  home: 'discovery:pipkin-home',
  spot: 'Pipkin by the log',
  story:
    'A hollow log echoed each of Pipkin’s thumps. She thought another bunny was hiding inside!',
  searching: 'Follow pink pawprints right to the hollow log.',
  following: 'Hop back left to the acorn roof near the mushrooms.',
  reaction: 'Two bounces just for you!',
  icon: '♥',
  den: { x: 825, y: 888 },
  lost: { x: 1590, y: 793 },
  trail: [
    [927, 919],
    [1010, 926],
    [1095, 932],
    [1175, 930],
    [1254, 909],
    [1330, 887],
    [1410, 862],
    [1490, 830],
  ],
} as const;

export const critters = [dottie, wiggle, pipkin] as const;
export type Critter = (typeof critters)[number];

export const critterQuests = critters.map(
  (c): QuestDefinition => ({
    id: c.quest,
    name: c.title,
    steps: [c.found, c.home].map((discoveryId) => ({
      type: 'unlock-discovery' as const,
      discoveryId,
      recogniseEarlierDiscovery: true,
    })),
  }),
);

export const critterDiscoveries = critters.flatMap((c): DiscoveryDefinition[] => [
  { id: c.found, name: c.spot, icon: c.icon, description: c.story, undiscoveredHint: c.searching },
  {
    id: c.home,
    name: c.name + '’s little den',
    icon: '♥',
    description: c.name + ' is home. Visit the den to play again!',
    undiscoveredHint: c.following,
  },
]);

// The existing quest completions are durable. No second write, migration or claim button.
export function crossingProgress(
  save: { quests: { byQuestId: Partial<Record<Critter['quest'], { status: string }>> } } | null,
) {
  const missing = critters.filter((c) => save?.quests.byQuestId[c.quest]?.status !== 'completed');
  return { open: !missing.length, remaining: missing.length, next: missing[0] };
}
