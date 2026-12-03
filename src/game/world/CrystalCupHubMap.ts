import type { MapPoint, TraversalMapDefinition } from './MapTraversal';

export const CRYSTAL_CUP_HUB_LOCATION_ID = 'location:crystal-cup-hub';
export const CRYSTAL_CUP_CLUBHOUSE_DATA = 'crystal-cup-clubhouse';

export const CRYSTAL_CUP_HUB_LAYOUT = {
  bounds: { width: 1800, height: 1100, margin: 80 },
  brookExit: {
    position: { x: 900, y: 1030 },
    approach: { x: 900, y: 900 },
  },
  playerSpawn: { x: 900, y: 840 },
  clubhouse: {
    position: { x: 900, y: 560 },
    approach: { x: 900, y: 705 },
    returnPoint: { x: 900, y: 760 },
  },
  racers: [
    { x: 635, y: 640 },
    { x: 1140, y: 630 },
  ],
  raceGate: {
    position: { x: 900, y: 120 },
    approach: { x: 900, y: 310 },
  },
  regionalRaceGates: {
    lantern: { x: 1300, y: 755 },
    mooncap: { x: 555, y: 460 },
    shoreline: { x: 1245, y: 460 },
  },
} as const;

export const CRYSTAL_CUP_CLUBHOUSE = {
  exit: { x: 640, y: 626 },
  playerSpawn: { x: 640, y: 511 },
  records: { x: 640, y: 349 },
  racers: [
    { x: 345, y: 371 },
    { x: 935, y: 371 },
  ],
} as const;

export const CRYSTAL_CUP_CLUBHOUSE_MAP: TraversalMapDefinition = {
  width: 1280,
  height: 720,
  margin: 76,
  playerSpawn: CRYSTAL_CUP_CLUBHOUSE.playerSpawn,
  colliders: [
    { id: 'collision:crystal-clubhouse-wall', x: 640, y: 149, width: 1200, height: 145 },
    { id: 'collision:crystal-clubhouse-table', x: 640, y: 277, width: 218, height: 52 },
  ],
};

const DEFAULT_PLAYER_SPAWN: MapPoint = { ...CRYSTAL_CUP_HUB_LAYOUT.playerSpawn };
const playerSpawn: MapPoint = { ...DEFAULT_PLAYER_SPAWN };

export function setCrystalCupHubPlayerSpawn(point: MapPoint): void {
  playerSpawn.x = point.x;
  playerSpawn.y = point.y;
}

export function resetCrystalCupHubPlayerSpawn(): void {
  playerSpawn.x = DEFAULT_PLAYER_SPAWN.x;
  playerSpawn.y = DEFAULT_PLAYER_SPAWN.y;
}

export const CRYSTAL_CUP_HUB_MAP: TraversalMapDefinition = {
  width: CRYSTAL_CUP_HUB_LAYOUT.bounds.width,
  height: CRYSTAL_CUP_HUB_LAYOUT.bounds.height,
  margin: CRYSTAL_CUP_HUB_LAYOUT.bounds.margin,
  playerSpawn,
  colliders: [
    {
      id: 'collision:crystal-raceway-clubhouse',
      ...CRYSTAL_CUP_HUB_LAYOUT.clubhouse.position,
      width: 363,
      height: 161,
    },
  ],
};
