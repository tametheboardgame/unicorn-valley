import type { TraversalMapDefinition } from './MapTraversal';

export const STARLIGHT_ARCADE_EXIT = { x: 640, y: 631 };
export const PEARL_PITCH_CABINET = {
  id: 'pearl-pitch',
  title: 'Pearl Pitch',
  display: { x: 300, y: 304, width: 202, height: 156 },
  approach: { x: 300, y: 448 },
} as const;
export const STARLIGHT_REELS_CABINET = {
  id: 'starlight-reels',
  title: 'Starlight Reels',
  display: { x: 640, y: 304, width: 202, height: 156 },
  approach: { x: 640, y: 448 },
} as const;
export const STARLIGHT_PRIZE_COUNTER = {
  id: 'prize-counter',
  title: 'Prize Counter',
  display: { x: 980, y: 304, width: 254, height: 156 },
  approach: { x: 980, y: 448 },
} as const;

export const STARLIGHT_ARCADE_CABINETS = [PEARL_PITCH_CABINET, STARLIGHT_REELS_CABINET] as const;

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
    { id: STARLIGHT_PRIZE_COUNTER.id, ...STARLIGHT_PRIZE_COUNTER.display },
  ],
};
