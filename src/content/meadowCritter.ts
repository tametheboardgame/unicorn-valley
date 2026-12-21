import type { DiscoveryDefinition, QuestDefinition } from './contentTypes';

export const DOTTIE_QUEST = 'quest:dottie-home' as const;
export const DOTTIE_FOUND = 'discovery:dottie-at-the-pond' as const;
export const DOTTIE_HOME = 'discovery:dottie-home' as const;

export const dottieQuest = {
  id: DOTTIE_QUEST,
  name: 'A Hop from Home',
  steps: [
    { type: 'unlock-discovery', discoveryId: DOTTIE_FOUND, recogniseEarlierDiscovery: true },
    { type: 'unlock-discovery', discoveryId: DOTTIE_HOME, recogniseEarlierDiscovery: true },
  ],
} as const satisfies QuestDefinition;

export const dottieDiscoveries = [
  {
    id: DOTTIE_FOUND,
    name: 'Dottie by Rainbow Pond',
    icon: '✿',
    description: 'Dottie tried to hop like the frogs. Her first hop was a little too big!',
    undiscoveredHint: 'Who is peeping out of the flowers to the right of Rainbow Pond?',
  },
  {
    id: DOTTIE_HOME,
    name: 'Dottie’s little den',
    icon: '♥',
    description: 'Dottie is home. Say hello by the spotted roof to see her happy hop.',
    undiscoveredHint: 'Find a little spotted roof near the butterflies in Rainbow Meadow.',
  },
] as const satisfies readonly DiscoveryDefinition[];
