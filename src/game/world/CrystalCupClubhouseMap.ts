import type { TraversalMapDefinition } from './MapTraversal';

export const CRYSTAL_CUP_CLUBHOUSE = {
  exit: { x: 640, y: 626 },
  playerSpawn: { x: 640, y: 511 },
  breeze: { x: 935, y: 371 },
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
