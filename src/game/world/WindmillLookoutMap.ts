import type { TraversalMapDefinition } from './MapTraversal';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';

export const LOOKOUT_RETURN = RAINBOW_MEADOW_LAYOUT.hubFeatures.windmillLookout.approach;

export const LOOKOUT_MAP: TraversalMapDefinition = {
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  margin: 64,
  playerSpawn: { x: 640, y: 524 },
  colliders: [
    { id: 'rail', x: 640, y: 190, width: 1280, height: 380 },
    { id: 'west', x: 80, y: 510, width: 160, height: 280 },
    { id: 'east', x: 1200, y: 510, width: 160, height: 280 },
    { id: 'sill', x: 640, y: 668, width: 1280, height: 104 },
    { id: 'spyglass', x: 921, y: 390, width: 86, height: 40 },
  ],
};

export const LOOKOUT_STOPS = [
  {
    id: 'lookout-exit',
    label: 'Rainbow Meadow',
    actionLabel: 'Go down',
    position: { x: 640, y: 610 },
    approachPosition: { x: 640, y: 561 },
    interactionRadius: 112,
    directArea: { width: 254, height: 106 },
  },
  {
    id: 'sky-glint',
    label: 'Meadow glint',
    actionLabel: 'Look closely',
    position: { x: 921, y: 343 },
    approachPosition: { x: 921, y: 466 },
    interactionRadius: 160,
    directArea: { width: 218, height: 192, offsetY: -37 },
  },
  {
    id: 'view',
    label: 'Lookout rail',
    actionLabel: 'Look out',
    position: { x: 640, y: 349 },
    approachPosition: { x: 640, y: 425 },
    interactionRadius: 129,
    directArea: { width: 284, height: 125, offsetY: -25 },
  },
  {
    id: 'chimes',
    label: 'Wind chimes',
    actionLabel: 'Listen',
    position: { x: 325, y: 304 },
    approachPosition: { x: 325, y: 430 },
    interactionRadius: 164,
    directArea: { width: 164, height: 188, offsetY: -31 },
  },
] as const;
