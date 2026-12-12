import type { MapPoint, TraversalMapDefinition } from './MapTraversal';

export type ArcadeFloor = 'ground' | 'upper';
export type ArcadePassage = 'stairs' | 'lift';

export const STARLIGHT_ARCADE_PASSAGES = {
  ground: { stairs: { x: 1500, y: 298 }, lift: { x: 1690, y: 298 } },
  upper: { stairs: { x: 1040, y: 898 }, lift: { x: 1240, y: 898 } },
} as const satisfies Record<ArcadeFloor, Record<ArcadePassage, MapPoint>>;

export function arcadeLanding(floor: ArcadeFloor, passage: ArcadePassage): MapPoint {
  const portal = STARLIGHT_ARCADE_PASSAGES[floor][passage];
  return { x: portal.x, y: portal.y + (floor === 'upper' ? -96 : 96) };
}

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
    x: 468,
    y: 692,
    line: 'I like watching the pearl go splash when I miss.',
  },
  { id: 'resident:milo', x: 1455, y: 555, line: 'I saw three matching moons on the reels!' },
  {
    id: 'resident:sandy',
    x: 1728,
    y: 879,
    line: 'I am sketching a game with a puck that can bounce off both walls.',
  },
] as const;
export const STARLIGHT_ARCADE_BENCHES = [
  { id: 'west-bench', x: 228, y: 852, width: 178, height: 61 },
  { id: 'east-bench', x: 1680, y: 500, width: 178, height: 61 },
] as const;

export const STARLIGHT_ARCADE_GAME_BAYS = [
  { id: 'pier-pulse', name: 'Pier Pulse', kind: 'dance', x: 277, y: 704, width: 194, height: 95 },
  {
    id: 'lantern-darts',
    name: 'Lantern Darts',
    kind: 'darts',
    x: 552,
    y: 795,
    width: 164,
    height: 82,
  },
  {
    id: 'moonlight-maze',
    name: 'Moonlight Maze',
    kind: 'maze',
    x: 550,
    y: 265,
    width: 206,
    height: 97,
  },
  { id: 'pier-puck', name: 'Pier Puck', kind: 'hockey', x: 1370, y: 733, width: 284, height: 114 },
  {
    id: 'tidepool-billiards',
    name: 'Tidepool Billiards',
    kind: 'pool',
    x: 1512,
    y: 874,
    width: 288,
    height: 106,
  },
] as const;

export const STARLIGHT_GOLF_HOLES = [
  {
    id: 'practice-green',
    title: '1 · Practice Green',
    kind: 'straight',
    x: 430,
    y: 479,
    width: 474,
    height: 176,
  },
  {
    id: 'shell-bend',
    title: '2 · Shell Bend',
    kind: 'bank',
    x: 1070,
    y: 355,
    width: 492,
    height: 181,
  },
  {
    id: 'tide-gate',
    title: '3 · Tide Gate',
    kind: 'gate',
    x: 1405,
    y: 655,
    width: 534,
    height: 188,
  },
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
    ...STARLIGHT_ARCADE_GAME_BAYS,
    { id: STARLIGHT_PRIZE_COUNTER.id, ...STARLIGHT_PRIZE_COUNTER.display },
  ],
};

export const STARLIGHT_ARCADE_UPPER_MAP: TraversalMapDefinition = {
  width: 1900,
  height: 1040,
  margin: 42,
  playerSpawn: arcadeLanding('upper', 'stairs'),
  colliders: [
    { id: 'back-wall', x: 950, y: 127, width: 1790, height: 150 },
    { id: 'left-wall', x: 85, y: 577, width: 44, height: 795 },
    { id: 'right-wall', x: 1815, y: 577, width: 44, height: 795 },
    { id: 'front-wall', x: 950, y: 977, width: 1728, height: 66 },
    ...STARLIGHT_GOLF_HOLES,
  ],
};
