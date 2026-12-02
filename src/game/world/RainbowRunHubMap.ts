import type { CollisionRectangle, MapPoint, TraversalMapDefinition } from './MapTraversal';

export const RAINBOW_RUN_HUB_LOCATION_ID = 'location:rainbow-run-hub';
export const RAINBOW_RUN_CLUBHOUSE_DATA = 'rainbow-run-clubhouse';

export const RAINBOW_RUN_HUB_LAYOUT = {
  bounds: { width: 2200, height: 1400, margin: 80 },
  centre: { x: 1100, y: 782 },
  meadowExit: {
    position: { x: 1100, y: 1320 },
    approach: { x: 1100, y: 1180 },
    walkThroughPosition: { x: 1100, y: 1240 },
  },
  playerSpawn: { x: 1100, y: 1048 },
  nova: { x: 660, y: 940 },
  clubhouse: {
    position: { x: 1100, y: 744 },
    approach: { x: 1100, y: 960 },
    returnPoint: { x: 1100, y: 1050 },
  },
  cupBoard: {
    position: { x: 1495, y: 840 },
    approach: { x: 1495, y: 947 },
  },
  tutorialGate: {
    position: { x: 525, y: 659 },
    approach: { x: 525, y: 660 },
  },
  raceGate: {
    position: { x: 890, y: 515 },
    approach: { x: 890, y: 516 },
  },
  expandedRaceEntries: {
    petalParade: { x: 1310, y: 516 },
    meadowTrial: { x: 1675, y: 660 },
  },
} as const;

const L = RAINBOW_RUN_HUB_LAYOUT;
export const RAINBOW_RUN_CLUBHOUSE = {
  entrance: { x: 640, y: 622 },
  playerSpawn: { x: 640, y: 520 },
  racers: [
    { x: 340, y: 370 },
    { x: 940, y: 370 },
  ],
  records: { x: 640, y: 350 },
} as const;

export const RAINBOW_RUN_CLUBHOUSE_MAP: TraversalMapDefinition = {
  width: 1280,
  height: 720,
  margin: 76,
  playerSpawn: RAINBOW_RUN_CLUBHOUSE.playerSpawn,
  colliders: [
    { id: 'collision:clubhouse-wall', x: 640, y: 154, width: 1200, height: 166 },
    { id: 'collision:clubhouse-trophy-table', x: 640, y: 286, width: 225, height: 55 },
  ],
};

const playerSpawn: MapPoint = { ...L.playerSpawn };

export function setRainbowRunHubPlayerSpawn(point: MapPoint): void {
  Object.assign(playerSpawn, point);
}

export function resetRainbowRunHubPlayerSpawn(): void {
  setRainbowRunHubPlayerSpawn(L.playerSpawn);
}

const gates = [
  L.tutorialGate.position,
  L.raceGate.position,
  L.expandedRaceEntries.petalParade,
  L.expandedRaceEntries.meadowTrial,
];
const colliders: CollisionRectangle[] = [
  { id: 'collision:race-hub-clubhouse', x: 1100, y: 780, width: 470, height: 240 },
  {
    id: 'collision:race-hub-cup-board',
    x: L.cupBoard.position.x,
    y: L.cupBoard.position.y,
    width: 190,
    height: 74,
  },
  ...gates.flatMap(({ x, y }, index) =>
    [-1, 1].map((side) => ({
      id: `collision:race-hub-gate-${index}-${side}`,
      x: x + side * 76,
      y: y - 24,
      width: 21,
      height: 50,
    })),
  ),
];

export const RAINBOW_RUN_HUB_MAP: TraversalMapDefinition = {
  ...L.bounds,
  playerSpawn,
  colliders,
};
