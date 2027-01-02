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
      lines: [
        'A gentle putt is often better than a huge one. Try the Practice Green first!',
        'If the shell is in your way, try banking a gentle shot off the top rail.',
      ],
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
      lines: [
        'The spring drums make the ball zoom! I like seeing how many it can bounce off.',
        'On Star Bridge, aim for both wooden crossings so your ball stays dry.',
      ],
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
        'The moving pearl on Tide Gate leaves a gap. Take your shot when it swings away.',
      ],
    },
  },
] as const satisfies readonly SupportingResidentDefinition[];
