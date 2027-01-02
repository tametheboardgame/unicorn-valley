import { REEL_CABINETS } from '../minigames/StarlightReelsRules';
import type { SaveGame } from '../save/saveSchema';
import type { CollisionRectangle, MapPoint, TraversalMapDefinition } from './MapTraversal';

export type ArcadeFloor = 'ground' | 'upper';

export const STARLIGHT_ARCADE_UPPER_FLOOR_FLAG = 'flag:starlight-arcade-last-floor-upper';

export function rememberedArcadeFloor(save: SaveGame): ArcadeFloor {
  return save.world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG] ? 'upper' : 'ground';
}

/** A new/old adventure starts downstairs; only an actual stair transition changes the memory. */
export function withRememberedArcadeFloor(save: SaveGame, floor: ArcadeFloor): SaveGame {
  if (rememberedArcadeFloor(save) === floor) return save;
  const flags = { ...save.world.flags };
  if (floor === 'upper') flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG] = true;
  else delete flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG];
  return { ...save, world: { ...save.world, flags } };
}

export interface ArcadeBay extends MapPoint {
  id: string;
  title: string;
  width: number;
  height: number;
  opensTo: 'east' | 'west';
  colour: number;
}

const BUILDING = { width: 2720, height: 1660, margin: 42 };
const CENTRE = BUILDING.width / 2;
const PARTITION = 28;
const GOLF_BAY_LEFT = { left: 215, right: 1655 };
const GOLF_BAY_WIDTH = 850;
const GOLF_BAY_HEIGHT = 330;

export const STARLIGHT_GOLF_HOLES = (
  [
    {
      id: 'practice-green',
      title: 'Practice Green',
      kind: 'straight',
      side: 'left',
      y: 1190,
      colour: 0xa1bba0,
    },
    { id: 'shell-bend', title: 'Shell Bend', kind: 'bank', side: 'left', y: 790, colour: 0xc0bb8c },
    { id: 'tide-gate', title: 'Tide Gate', kind: 'gate', side: 'left', y: 390, colour: 0xa3bfc0 },
    {
      id: 'driftwood-run',
      title: 'Driftwood Run',
      kind: 'bumpers',
      side: 'right',
      y: 390,
      colour: 0xbaadca,
    },
    {
      id: 'star-bridge',
      title: 'Star Bridge',
      kind: 'bridge',
      side: 'right',
      y: 790,
      colour: 0x9db9ca,
    },
    {
      id: 'moonbeam-finish',
      title: 'Moonbeam Finish',
      kind: 'moon',
      side: 'right',
      y: 1190,
      colour: 0xc4aab9,
    },
  ] as const
).map((hole, index) => ({
  ...hole,
  number: index + 1,
  x: hole.side === 'left' ? 624 : 2096,
  width: 552,
  height: 168,
}));

export const STARLIGHT_ARCADE_BAYS = {
  ground: [
    {
      id: 'skill',
      title: 'Skill Alley',
      x: 208,
      y: 948,
      width: 780,
      height: 436,
      opensTo: 'east',
      colour: 0x665e87,
    },
    {
      id: 'rhythm',
      title: 'Rhythm & Darts',
      x: 208,
      y: 612,
      width: 780,
      height: 262,
      opensTo: 'east',
      colour: 0x845e7d,
    },
    {
      id: 'maze',
      title: 'Maze Nook',
      x: 208,
      y: 222,
      width: 780,
      height: 310,
      opensTo: 'east',
      colour: 0x585b83,
    },
    {
      id: 'tables',
      title: 'Table Games',
      x: 1732,
      y: 948,
      width: 780,
      height: 436,
      opensTo: 'west',
      colour: 0x50786e,
    },
    {
      id: 'reels',
      title: 'Reel Gallery',
      x: 1732,
      y: 566,
      width: 780,
      height: 318,
      opensTo: 'west',
      colour: 0x4a6e85,
    },
    {
      id: 'golf-lobby',
      title: 'Upstairs to Mini Golf',
      x: 1732,
      y: 222,
      width: 780,
      height: 274,
      opensTo: 'west',
      colour: 0x7d6a91,
    },
  ],
  upper: STARLIGHT_GOLF_HOLES.map(
    ({ id, title, side, y, colour }): ArcadeBay => ({
      id,
      title,
      x: GOLF_BAY_LEFT[side],
      y: y - GOLF_BAY_HEIGHT / 2,
      width: GOLF_BAY_WIDTH,
      height: GOLF_BAY_HEIGHT,
      opensTo: side === 'left' ? 'east' : 'west',
      colour,
    }),
  ),
} as const satisfies Record<ArcadeFloor, readonly ArcadeBay[]>;

export function arcadeBayEntrance(bay: ArcadeBay): MapPoint {
  return { x: bay.opensTo === 'east' ? bay.x + bay.width : bay.x, y: bay.y + bay.height / 2 };
}

export function arcadeBayWalls(bay: ArcadeBay): CollisionRectangle[] {
  const { x, y, width, height } = bay;
  const entrance = arcadeBayEntrance(bay);
  const farX = entrance.x === x ? x + width : x;
  const cap = Math.max(38, (height - 304) / 2);
  return [
    { id: `${bay.id}-back`, x: x + width / 2, y, width, height: PARTITION },
    { id: `${bay.id}-front`, x: x + width / 2, y: y + height, width, height: PARTITION },
    { id: `${bay.id}-end`, x: farX, y: y + height / 2, width: PARTITION, height },
    { id: `${bay.id}-opening-north`, x: entrance.x, y: y + cap / 2, width: PARTITION, height: cap },
    {
      id: `${bay.id}-opening-south`,
      x: entrance.x,
      y: y + height - cap / 2,
      width: PARTITION,
      height: cap,
    },
  ];
}

export const STARLIGHT_ARCADE_STAIRS = {
  ground: { x: 2122, y: 350 },
  upper: { x: CENTRE, y: 1490 },
} as const satisfies Record<ArcadeFloor, MapPoint>;

export function arcadeLanding(floor: ArcadeFloor): MapPoint {
  const stairs = STARLIGHT_ARCADE_STAIRS[floor];
  return { x: stairs.x, y: stairs.y + (floor === 'upper' ? -104 : 82) };
}

export const STARLIGHT_ARCADE_EXIT = { x: CENTRE, y: 1546 };
export const CLOUD_CLAW_CABINET = {
  id: 'cloud-claw',
  title: 'Cloud Claw',
  display: { x: 438, y: 1096, width: 202, height: 162 },
  approach: { x: 438, y: 1236 },
} as const;
export const PEARL_PITCH_CABINET = {
  id: 'pearl-pitch',
  title: 'Pearl Pitch',
  display: { x: 759, y: 1096, width: 202, height: 162 },
  approach: { x: 759, y: 1236 },
} as const;
export const STARLIGHT_REELS_CABINETS = REEL_CABINETS.map((cabinet, index) => {
  const x = 1960 + 210 * index;
  return {
    ...cabinet,
    gameId: 'starlight-reels',
    title: `Starlight Reels · ${cabinet.level}`,
    display: { x, y: 678, width: 202, height: 162 },
    approach: { x, y: 816 },
  } as const;
});
export const STARLIGHT_REELS_CABINET = STARLIGHT_REELS_CABINETS[0];
const ARCADE_TABLE_SIZE = { width: 148, height: 226 };
export const PIER_PUCK_CABINET = {
  id: 'pier-puck',
  title: 'Pier Puck',
  display: { x: 1974, y: 1120, ...ARCADE_TABLE_SIZE },
  approach: { x: 1974, y: 1295 },
} as const;
export const STARLIGHT_PRIZE_COUNTER = {
  id: 'prize-counter',
  title: 'Prize Counter',
  display: { x: CENTRE, y: 382, width: 344, height: 96 },
  approach: { x: CENTRE, y: 496 },
  attendant: { x: CENTRE, y: 310 },
} as const;
export const STARLIGHT_ARCADE_VISITORS = [
  {
    id: 'resident:poppy',
    x: 622,
    y: 1329,
    approach: { x: 718, y: 1329 },
    line: 'I like watching the pearl go splash when I miss.',
  },
  {
    id: 'resident:milo',
    x: 1832,
    y: 644,
    approach: { x: 1736, y: 644 },
    line: 'I saw three matching moons on the reels!',
  },
  {
    id: 'resident:sandy',
    x: 2428,
    y: 1166,
    approach: { x: 2428, y: 1262 },
    line: 'Try bouncing your puck off the side rail to get around the Harbour Keeper!',
  },
] as const;
export const STARLIGHT_ARCADE_BENCHES = [
  { id: 'skill-seat', x: 354, y: 1306, width: 178, height: 61 },
  { id: 'maze-seat', x: 410, y: 492, width: 152, height: 59 },
  { id: 'foyer-seat', x: 2260, y: 1490, width: 212, height: 61 },
] as const;

export const STARLIGHT_ARCADE_VENDING = [
  {
    id: 'pier-fizz',
    title: 'Pier Fizz',
    x: 1930,
    y: 284,
    width: 112,
    height: 100,
    colour: 0x538c9b,
  },
  {
    id: 'moon-munchies',
    title: 'Moon Snacks',
    x: 2362,
    y: 284,
    width: 112,
    height: 100,
    colour: 0xaa6d93,
  },
] as const;

export function arcadeVendingApproach(
  machine: (typeof STARLIGHT_ARCADE_VENDING)[number],
): MapPoint {
  return { x: machine.x, y: machine.y + machine.height / 2 + 40 };
}

export const STARLIGHT_ARCADE_GAME_BAYS = [
  {
    id: 'pier-pulse',
    name: 'Pier Pulse',
    kind: 'dance',
    x: 455,
    y: 696,
    width: 194,
    height: 95,
    approachY: 801,
  },
  {
    id: 'lantern-darts',
    approachY: 801,
    name: 'Lantern Darts',
    kind: 'darts',
    x: 751,
    y: 696,
    width: 164,
    height: 82,
  },
  {
    id: 'moonlight-maze',
    approachY: 438,
    name: 'Moonlight Maze',
    kind: 'maze',
    x: 710,
    y: 333,
    width: 206,
    height: 97,
  },
  {
    id: 'tidepool-billiards',
    name: 'Tidepool Billiards',
    kind: 'pool',
    x: 2254,
    y: 1120,
    ...ARCADE_TABLE_SIZE,
    approachY: 1295,
  },
] as const;

export const CROSSING_CABINET = {
  id: 'critter-crossing',
  title: 'Critter Crossing',
  // The former decorative Moon Map stood here in the Maze Nook. The cabinet
  // fills that bay, not the central circulation aisle; its foot stays below the wall.
  display: { x: 400, y: 320, width: 190, height: 112 },
  approach: { x: 400, y: 420 },
} as const;
export const STARLIGHT_ARCADE_CABINETS = [
  CROSSING_CABINET,
  CLOUD_CLAW_CABINET,
  PEARL_PITCH_CABINET,
  ...STARLIGHT_REELS_CABINETS,
  PIER_PUCK_CABINET,
  ...STARLIGHT_ARCADE_GAME_BAYS.map(({ id, name, x, y, width, height, approachY }) => ({
    id,
    title: name,
    display: { x, y, width, height },
    approach: { x, y: approachY },
  })),
] as const;

const OUTER_WALLS: CollisionRectangle[] = [
  { id: 'back-wall', x: CENTRE, y: 125, width: 2552, height: 134 },
  { id: 'left-wall', x: 82, y: 886, width: 44, height: 1432 },
  { id: 'right-wall', x: BUILDING.width - 82, y: 886, width: 44, height: 1432 },
];

export const STARLIGHT_ARCADE_MAP: TraversalMapDefinition = {
  ...BUILDING,
  playerSpawn: { x: CENTRE, y: 1426 },
  colliders: [
    ...OUTER_WALLS,
    { id: 'front-left-wall', x: 672, y: 1594, width: 1140, height: 66 },
    { id: 'front-right-wall', x: 2048, y: 1594, width: 1140, height: 66 },
    { id: 'west-counter-wall', x: CENTRE - 200, y: 284, width: 55, height: 186 },
    { id: 'east-counter-wall', x: CENTRE + 200, y: 284, width: 55, height: 186 },
    ...STARLIGHT_ARCADE_BAYS.ground.flatMap(arcadeBayWalls),
    {
      id: 'lower-stairwell',
      x: STARLIGHT_ARCADE_STAIRS.ground.x,
      // The painted lower stair shell is 264px wide. Fill its entire back
      // against the wall, not just the old narrower central tread.
      y: 245,
      width: 264,
      height: 110,
    },
    // Both painted rails block side approaches, while the centre remains an
    // open walk-through threshold reached from the lobby in front.
    ...[-1, 1].map((side) => ({
      id: `lower-stair-rail:${side}`,
      x: STARLIGHT_ARCADE_STAIRS.ground.x + side * 118,
      y: 325,
      width: 28,
      height: 58,
    })),
    ...STARLIGHT_ARCADE_CABINETS.map(({ id, display }) => ({ id, ...display })),
    ...STARLIGHT_ARCADE_BENCHES,
    ...STARLIGHT_ARCADE_VENDING,
    { id: STARLIGHT_PRIZE_COUNTER.id, ...STARLIGHT_PRIZE_COUNTER.display },
  ],
};

// Exclusive upstairs visitors stand in the central aisle between the tee
// approaches. Their dedicated clear standing spots remain away from the stairs.
export const STARLIGHT_GOLF_VISITORS = [
  { id: 'resident:birdie', x: 1190, y: 580, approach: { x: 1286, y: 580 } },
  { id: 'resident:dimple', x: 1530, y: 960, approach: { x: 1434, y: 960 } },
  { id: 'resident:caddie', x: 1530, y: 250, approach: { x: 1434, y: 250 } },
] as const;

export const STARLIGHT_ARCADE_UPPER_MAP: TraversalMapDefinition = {
  ...BUILDING,
  playerSpawn: arcadeLanding('upper'),
  colliders: [
    ...OUTER_WALLS,
    { id: 'front-wall', x: CENTRE, y: 1594, width: 2516, height: 66 },
    ...STARLIGHT_ARCADE_BAYS.upper.flatMap(arcadeBayWalls),
    { id: 'upper-stairwell', x: STARLIGHT_ARCADE_STAIRS.upper.x, y: 1556, width: 246, height: 52 },
    ...[-1, 1].map((side) => ({
      id: `upper-stair-rail:${side}`,
      x: STARLIGHT_ARCADE_STAIRS.upper.x + side * 110,
      y: 1510,
      width: 26,
      height: 56,
    })),
    ...STARLIGHT_GOLF_HOLES,
    ...STARLIGHT_GOLF_VISITORS.map(({ id, x, y }) => ({
      id: `golf-visitor:${id}`,
      x,
      y,
      width: 70,
      height: 52,
    })),
  ],
};
