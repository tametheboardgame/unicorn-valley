import type { MapPoint, TraversalMapDefinition } from './MapTraversal';

export const CRYSTAL_CUP_HUB_LOCATION_ID = 'location:crystal-cup-hub';
export const CRYSTAL_CUP_CLUBHOUSE_DATA = 'crystal-cup-clubhouse';
export const CRYSTAL_CUP_RECORDS_POSITION = { x: 640, y: 349 } as const;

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
    // The threshold reaches the solid face (not just the old talk approach),
    // so a guarded arrival cannot overrun it and reenter while backing away.
    walkThrough: { x: 900, y: 681 },
    returnPoint: { x: 900, y: 760 },
  },
  host: { x: 635, y: 640 },
  raceGate: {
    position: { x: 900, y: 120 },
    approach: { x: 900, y: 310 },
  },
  regionalRaceGates: {
    lantern: { x: 1300, y: 755 },
    bridge: { x: 555, y: 460 },
    grotto: { x: 1245, y: 460 },
  },
} as const;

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
