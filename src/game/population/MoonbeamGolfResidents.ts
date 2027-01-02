import type { SupportingResidentDefinition } from './AmbientPopulationTypes';

// Only the upstairs arcade owns these three physical residents. Keeping their
// definitions in the common portrait registry does not create outdoor placements.
export const MOONBEAM_GOLF_RESIDENTS = [
  {
    id: 'resident:birdie',
    name: 'Birdie',
    role: 'Moonbeam golf regular',
    appearance: {
      bodyColour: 'mint',
      eyeColour: 'green',
      maneStyle: 'braid',
      maneColour: 'plum',
      tailStyle: 'braid',
      tailColour: 'plum',
      hornStyle: 'classic',
      marking: 'star',
      accessory: 'none',
    },
    talk: {
      lines: ['A gentle putt is often better than a huge one. Try the Practice Green first!'],
    },
  },
  {
    id: 'resident:dimple',
    name: 'Dimple',
    role: 'Curious Moonbeam golfer',
    appearance: {
      bodyColour: 'peach',
      eyeColour: 'aqua',
      maneStyle: 'fluffy',
      maneColour: 'gold',
      tailStyle: 'puff',
      tailColour: 'gold',
      hornStyle: 'short',
      marking: 'freckles',
      accessory: 'flower',
    },
    talk: {
      lines: ['The spring drums make the ball zoom! I like seeing how many it can bounce off.'],
    },
  },
  {
    id: 'resident:caddie',
    name: 'Caddie',
    role: 'Friendly Moonbeam course guide',
    appearance: {
      bodyColour: 'sky',
      eyeColour: 'amber',
      maneStyle: 'swept',
      maneColour: 'midnight',
      tailStyle: 'swish',
      tailColour: 'midnight',
      hornStyle: 'spiral',
      marking: 'moon',
      accessory: 'scarf',
    },
    talk: {
      lines: [
        'Look for the matching portal letters on the last hole. The arrow shows which way the ball will come out.',
      ],
    },
  },
] as const satisfies readonly SupportingResidentDefinition[];
