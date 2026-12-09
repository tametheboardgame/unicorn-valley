import type { SupportingResidentDefinition } from './AmbientPopulationTypes';

export const R6_RACE_HUB_RESIDENTS = {
  rainbow: {
    plaza: {
      id: 'resident:sunny',
      name: 'Sunny',
      role: 'Rainbow Run plaza host',
      appearance: {
        bodyColour: 'buttercup',
        eyeColour: 'green',
        maneStyle: 'braid',
        maneColour: 'aqua',
        tailStyle: 'plume',
        tailColour: 'aqua',
        hornStyle: 'classic',
        marking: 'sparkles',
        markingColour: 'gold',
        accessory: 'flower',
      },
      talk: {
        lines: [
          'Welcome! Pick a gate and give it a go.',
          'I can help you choose a race or catch up on the Cup.',
        ],
      },
    },
    clubhouse: {
      id: 'resident:daisy',
      name: 'Daisy',
      role: 'Rainbow Run clubhouse host',
      appearance: {
        bodyColour: 'peach',
        eyeColour: 'amber',
        maneStyle: 'fluffy',
        maneColour: 'rose',
        tailStyle: 'curl',
        tailColour: 'rose',
        hornStyle: 'short',
        marking: 'heart',
        markingColour: 'rose',
        accessory: 'bow',
      },
      talk: {
        lines: [
          'I keep the Cup scores here. What would you like to know?',
          'I’ve got time for a racing tip while you’re here.',
        ],
      },
    },
  },
  crystal: {
    plaza: {
      id: 'resident:facet',
      name: 'Facet',
      role: 'Crystal Raceway plaza host',
      appearance: {
        bodyColour: 'lavender',
        eyeColour: 'blue',
        maneStyle: 'crest',
        maneColour: 'midnight',
        tailStyle: 'ribbon',
        tailColour: 'midnight',
        hornStyle: 'crystal',
        marking: 'star',
        markingColour: 'sky',
        accessory: 'ribbon',
      },
      talk: {
        lines: [
          'Those shiny paths are full of sparkles. See how many you can spot!',
          'Try the Lantern Trail if you fancy a ride without the other racers.',
        ],
      },
    },
    clubhouse: {
      id: 'resident:glint',
      name: 'Glint',
      role: 'Crystal Cup clubhouse host',
      appearance: {
        bodyColour: 'pearl',
        eyeColour: 'aqua',
        maneStyle: 'cascade',
        maneColour: 'ice',
        tailStyle: 'braid',
        tailColour: 'lilac',
        hornStyle: 'moon',
        marking: 'moon',
        markingColour: 'plum',
        accessory: 'bell',
      },
      talk: {
        lines: [
          'The Cup board shows your best result for each event. Come have a look!',
          'You can try an event again whenever you feel like it.',
        ],
      },
    },
  },
} as const satisfies Record<
  'rainbow' | 'crystal',
  Record<'plaza' | 'clubhouse', SupportingResidentDefinition>
>;

export const BEACH_CUP_HOST = {
  id: 'resident:shellby',
  name: 'Shellby',
  role: 'Starlight Beach Cup host',
  appearance: {
    bodyColour: 'peach',
    eyeColour: 'aqua',
    maneStyle: 'braid',
    maneColour: 'aqua',
    tailStyle: 'plume',
    tailColour: 'aqua',
    hornStyle: 'classic',
    marking: 'sparkles',
    markingColour: 'gold',
    accessory: 'flower',
  },
  talk: {
    lines: [
      'Welcome to the Beach Cup! Two races on the sand, two out on the waves.',
      'Catch some air on your board, then try a trick. A good landing gives you a boost!',
      'The race records board shows how you are doing in all four events.',
    ],
  },
} as const satisfies SupportingResidentDefinition;
