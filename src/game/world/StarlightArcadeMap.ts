import type { TraversalMapDefinition } from './MapTraversal';

export const STARLIGHT_ARCADE_EXIT = { x: 950, y: 952 };
export const CLOUD_CLAW_CABINET = {
  id: 'cloud-claw',
  title: 'Cloud Claw',
  display: { x: 360, y: 460, width: 202, height: 162 },
  approach: { x: 360, y: 600 },
} as const;
export const PEARL_PITCH_CABINET = {
  id: 'pearl-pitch',
  title: 'Pearl Pitch',
  display: { x: 610, y: 460, width: 202, height: 162 },
  approach: { x: 610, y: 600 },
} as const;
export const STARLIGHT_REELS_CABINET = {
  id: 'starlight-reels',
  title: 'Starlight Reels',
  display: { x: 1300, y: 460, width: 202, height: 162 },
  approach: { x: 1300, y: 600 },
} as const;
export const STARLIGHT_PRIZE_COUNTER = {
  id: 'prize-counter',
  title: 'Prize Counter',
  display: { x: 950, y: 351, width: 344, height: 96 },
  approach: { x: 950, y: 465 },
  attendant: { x: 950, y: 280 },
  sign: { x: 950, y: 594 },
} as const;
export const STARLIGHT_ARCADE_VISITORS = [
  {
    id: 'resident:poppy',
    x: 470,
    y: 737,
    line: 'I like watching the pearl go splash when I miss.',
  },
  { id: 'resident:milo', x: 1455, y: 696, line: 'I saw three matching moons on the reels!' },
  {
    id: 'resident:sandy',
    x: 1540,
    y: 778,
    line: 'I am sketching a game with a puck that can bounce off both walls.',
  },
] as const;
export const STARLIGHT_ARCADE_BENCHES = [
  { id: 'west-bench', x: 258, y: 742, width: 190, height: 70 },
  { id: 'east-bench', x: 1610, y: 622, width: 190, height: 70 },
] as const;

export const STARLIGHT_ARCADE_CABINETS = [
  CLOUD_CLAW_CABINET,
  PEARL_PITCH_CABINET,
  STARLIGHT_REELS_CABINET,
] as const;

export const STARLIGHT_ARCADE_MAP: TraversalMapDefinition = {
  width: 1900,
  height: 1040,
  margin: 42,
  playerSpawn: { x: 950, y: 845 },
  colliders: [
    { id: 'back-wall', x: 950, y: 127, width: 1790, height: 150 },
    { id: 'left-wall', x: 85, y: 577, width: 44, height: 795 },
    { id: 'right-wall', x: 1815, y: 577, width: 44, height: 795 },
    { id: 'front-left-wall', x: 478, y: 972, width: 784, height: 66 },
    { id: 'front-right-wall', x: 1422, y: 972, width: 784, height: 66 },
    { id: 'west-counter-wall', x: 751, y: 277, width: 55, height: 158 },
    { id: 'east-counter-wall', x: 1149, y: 277, width: 55, height: 158 },
    ...STARLIGHT_ARCADE_CABINETS.map(({ id, display }) => ({ id, ...display })),
    ...STARLIGHT_ARCADE_BENCHES,
    { id: STARLIGHT_PRIZE_COUNTER.id, ...STARLIGHT_PRIZE_COUNTER.display },
  ],
};
