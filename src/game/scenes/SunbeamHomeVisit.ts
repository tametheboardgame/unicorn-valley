import type Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { furnishHome, type HomeId } from '../world/SunbeamHomeArt';
import { getVillageInteriorMap, type VillageInteriorAnchorId } from '../world/VillageInteriorMap';

const visits = {
  'rosehip-cottage': {
    choices: ['Rosehip', 'Honey', 'Mint'],
    invitation: 'Pour a cup at the round table.',
    welcome: 'I saved the jam biscuits for you. Shall we have our tea by the roses?',
  },
  'bluebell-cottage': {
    choices: ['Rain', 'Breeze', 'Starlight'],
    invitation: 'Try it on the chimes!',
    welcome: 'I heard your chime from the window. Shall we let the wind play it too?',
  },
  'sunpetal-cottage': {
    choices: ['Sunflower', 'Poppy', 'Violet'],
    invitation: 'Water the pots below.',
    welcome: 'Look at those petals! Bean once watered my boots by mistake.',
  },
} as const;

/** A visitor can play with the room in any order. Only the existing clock decides who's home. */
export function createHomeVisit(scene: Phaser.Scene, id: HomeId) {
  const map = getVillageInteriorMap(id);
  const art = furnishHome(scene, id, map);
  const visit = visits[id];
  let selected = 0;
  let used: number | null = null;
  const targets: InteractionTarget[] = [];
  function action(
    key: string,
    label: string,
    verb: string,
    anchor: VillageInteriorAnchorId,
    width: number,
    height: number,
    radius: number,
    perform: () => string,
  ) {
    const { position, approach } = map.anchors[anchor];
    targets.push({
      id: 'interaction:village-interior:' + id + ':' + key,
      label,
      actionLabel: verb,
      actionKind: 'use',
      position,
      approachPosition: approach,
      interactionRadius: radius,
      directArea: { width, height, offsetY: -18 },
      priority: 22,
      result: {
        type: 'callback',
        activate: () => {
          const message = perform();
          getWorldFeedbackPresenter(scene).showReaction(
            message,
            {
              x: position.x + (position.x < 500 ? 245 : position.x > 980 ? -245 : 0),
              y: position.y - 62,
            },
            3600,
          );
        },
      },
    });
  }
  const rose = id === 'rosehip-cottage',
    blue = id === 'bluebell-cottage';
  const [left, spacing] = rose ? [1041, 74] : blue ? [222, 63] : [1094, 70];
  const cabinet = map.anchors.counter;
  for (const [index, name] of visit.choices.entries()) {
    const x = left + index * spacing;
    // The gaps behind the potting bench and chart desk are too narrow to route through.
    // Stand in the open aisle and project each direct zone onto its jar, bell or packet.
    const spot = rose
      ? { x, y: cabinet.approach.y }
      : { x: cabinet.approach.x, y: cabinet.approach.y + 68 * (index - 1) };
    const key = rose ? 'tea-dresser' : blue ? 'bells' : 'seed-shelf';
    targets.push({
      id: 'interaction:village-interior:' + id + ':' + key + (index === 1 ? '' : '-' + index),
      label: name + (rose ? ' tea' : blue ? ' bell' : ' seeds'),
      actionLabel: blue ? 'Ring' : 'Choose',
      actionKind: 'use',
      position: spot,
      approachPosition: spot,
      interactionRadius: 114,
      directArea: {
        width: spacing,
        height: 149,
        offsetX: x - spot.x,
        offsetY: cabinet.position.y - spot.y - 24,
      },
      priority: 18,
      result: {
        type: 'callback',
        activate: () => {
          selected = index;
          art.choose(index);
          getVerticalSliceAudio().playSfx(
            blue ? (['ui', 'collect', 'discovery'] as const)[index] : 'ui',
          );
          getWorldFeedbackPresenter(scene).showReaction(
            name + '! ' + visit.invitation,
            { x: 750, y: cabinet.position.y - 60 },
            3600,
          );
        },
      },
    });
  }
  function use() {
    used = selected;
    art.use(selected);
    getVerticalSliceAudio().playSfx(
      blue ? (['ui', 'collect', 'discovery'] as const)[selected] : 'decoration',
    );
    return visit.choices[selected];
  }
  if (rose) {
    action('journal', 'Garden journal', 'Press flower', 'primary-feature', 190, 145, 188, () => {
      art.display(selected);
      return [
        'A rose for Rosehip’s book. “Best after rain.”',
        'A golden flower. “The bees found this one first!”',
        'A mint sprig. “Bean, please put the watering can down.”',
      ][selected];
    });
    action(
      'tea-table',
      'Tea for two',
      'Pour tea',
      'secondary-feature',
      228,
      176,
      215,
      () => use() + ' tea for two. There’s a jam biscuit for you!',
    );
  } else if (blue) {
    action('sky-desk', 'Sky chart', 'Trace stars', 'primary-feature', 232, 145, 202, () => {
      art.display(selected);
      return [
        'Raindrops in the stars!',
        'A windy kite above the chimes!',
        'A string of stars for Bluebell.',
      ][selected];
    });
    action(
      'chime-table',
      'Wind chimes',
      'Tie ribbon',
      'secondary-feature',
      310,
      185,
      192,
      () => use() + ' ribbons! Try a different bell to change the sound.',
    );
  } else {
    action(
      'potting-bench',
      'Flower pots',
      'Water',
      'primary-feature',
      290,
      178,
      218,
      () => use() + ' petals! Take some to the sunny table.',
    );
    action('sun-table', 'Sunny table', 'Fill vase', 'secondary-feature', 252, 170, 178, () => {
      art.display(used ?? selected);
      return (
        'A ' + visit.choices[used ?? selected].toLowerCase() + ' posy for Sunpetal’s breakfast.'
      );
    });
  }
  const chair = map.anchors['npc-work'];
  const seat: InteractionTarget = {
    id:
      'interaction:village-interior:' +
      id +
      ':' +
      (rose ? 'reading-chair' : blue ? 'window-bench' : 'breakfast-nook'),
    label: chair.label,
    actionLabel: 'Read note',
    actionKind: 'inspect',
    position: chair.position,
    approachPosition: chair.approach,
    interactionRadius: 213,
    directArea: { width: 180, height: 166 },
    result: {
      type: 'callback',
      activate: () =>
        getWorldFeedbackPresenter(scene).showReaction(
          rose
            ? '“Home at sunset. Choose a tea and pour us a cup!” Rosehip'
            : blue
              ? '“Back at sunset. Ring a bell, then try my chimes!” Bluebell'
              : '“Home at sunset. Pick some seeds and water my pots!” Sunpetal',
          { x: chair.position.x, y: chair.position.y - 48 },
          3800,
        ),
    },
  };
  return {
    targets: (occupied: boolean) => {
      art.note.setVisible(!occupied);
      return occupied ? targets : [...targets, seat];
    },
    greeting: () => (used === null ? null : visit.welcome),
  };
}
