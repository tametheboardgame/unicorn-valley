import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import type { TraversalMapDefinition } from './MapTraversal';

export const STARLIGHT_ARCADE_EXIT = { x: 640, y: 631 };
export const STARLIGHT_ARCADE_CABINETS = [
  {
    id: 'lily-pad-leap',
    title: 'Lily Pad Leap',
    gameId: MINI_GAME_IDS.pondLeap,
    display: { x: 390, y: 304, width: 192, height: 156 },
    approach: { x: 390, y: 448 },
    colour: 0x508d81,
    light: 0xa6d892,
  },
  {
    id: 'firefly-endless',
    title: 'Firefly Lantern Endless',
    gameId: MINI_GAME_IDS.fireflyLantern,
    variantId: 'endless',
    display: { x: 890, y: 304, width: 192, height: 156 },
    approach: { x: 890, y: 448 },
    colour: 0x785aa1,
    light: 0xe7b4dc,
  },
] as const;

export type ArcadeCabinet = (typeof STARLIGHT_ARCADE_CABINETS)[number];

export const STARLIGHT_ARCADE_MAP: TraversalMapDefinition = {
  width: 1280,
  height: 720,
  margin: 42,
  playerSpawn: { x: 640, y: 542 },
  colliders: [
    { id: 'back-wall', x: 640, y: 113, width: 1180, height: 163 },
    { id: 'left-wall', x: 98, y: 415, width: 60, height: 458 },
    { id: 'right-wall', x: 1182, y: 415, width: 60, height: 458 },
    { id: 'front-left-wall', x: 344, y: 643, width: 426, height: 92 },
    { id: 'front-right-wall', x: 936, y: 643, width: 426, height: 92 },
    ...STARLIGHT_ARCADE_CABINETS.map(({ id, display }) => ({ id, ...display })),
  ],
};
