import type { DiscoveryId, ItemId } from '../../content/contentTypes';
import {
  MOONLIT_POINT_DISCOVERY_ID,
  MOON_SPECKLE_SHELL_DISCOVERY_ID,
  MOON_SPECKLE_SHELL_ITEM_ID,
  SHELL_COVE_DISCOVERY_ID,
  STAR_DUNES_DISCOVERY_ID,
  SUNRISE_SPIRAL_SHELL_DISCOVERY_ID,
  SUNRISE_SPIRAL_SHELL_ITEM_ID,
  TIDE_POOLS_DISCOVERY_ID,
  WAVE_FAN_SHELL_DISCOVERY_ID,
  WAVE_FAN_SHELL_ITEM_ID,
} from '../../content/r65StarlightBeach';
import type { CollisionRectangle, MapPoint } from './MapTraversal';

export const STARLIGHT_BEACH_LOCATION_ID = 'location:starlight-beach';

export interface BeachEntrance {
  id: string;
  label: string;
  position: MapPoint;
  approach: MapPoint;
  direction: 'west';
}

export interface BeachLandmark {
  id: string;
  label: string;
  icon: string;
  position: MapPoint;
}

export interface BeachDiscoverySpot {
  id: string;
  discoveryId: DiscoveryId;
  label: string;
  icon: string;
  position: MapPoint;
  collectionRadius: number;
  itemId?: ItemId;
}

// Shared geometry for art, physics, click navigation and resident safety.
export const BEACH_COAST = {
  waterY: 1970,
  pierX: 1180,
  pierLeft: 1010,
  pierRight: 1350,
  deckStart: 1810,
  deckJoin: 2170,
  deckLeft: 650,
  deckRight: 1870,
  deckEnd: 2740,
  jettyRight: 2210,
  jettyTop: 2420,
  jettyBottom: 2640,
  gateX: 2170,
} as const;

export const BEACH_STATION = {
  left: 1180,
  right: 1980,
  back: 250,
  platformFront: 478,
  buildingLeft: 1320,
  buildingRight: 1840,
  buildingFront: 670,
  doorLeft: 1480,
  doorRight: 1680,
  centreX: 1580,
} as const;

export const BEACH_BOARDWALKS: readonly {
  width: number;
  points: readonly MapPoint[];
}[] = [
  {
    width: 144,
    points: [
      { x: 100, y: 1140 },
      { x: 650, y: 1120 },
      { x: 1120, y: 1080 },
      { x: 1510, y: 1190 },
      { x: 1900, y: 1330 },
      { x: 2370, y: 1180 },
      { x: 2830, y: 1320 },
      { x: 3130, y: 1510 },
    ],
  },
  {
    width: 126,
    points: [
      { x: 650, y: 1120 },
      { x: 780, y: 960 },
      { x: 820, y: 760 },
    ],
  },
  {
    width: 126,
    points: [
      { x: 2370, y: 1180 },
      { x: 2480, y: 760 },
    ],
  },
  {
    width: 144,
    points: [
      { x: 1510, y: 1190 },
      { x: 1580, y: 970 },
      { x: 1580, y: 670 },
      { x: 1580, y: 365 },
    ],
  },
  {
    width: 150,
    points: [
      { x: 1420, y: 1165 },
      { x: 1180, y: 1510 },
      { x: 1180, y: BEACH_COAST.deckStart + 12 },
    ],
  },
  {
    width: 132,
    points: [
      { x: 2830, y: 1320 },
      { x: 3010, y: 1100 },
      { x: 3130, y: 765 },
    ],
  },
];

const SAND_SPEED = 0.9;

function inRect(
  point: MapPoint,
  left: number,
  top: number,
  right: number,
  bottom: number,
): boolean {
  return point.x >= left && point.x <= right && point.y >= top && point.y <= bottom;
}

function distanceToSegment(point: MapPoint, from: MapPoint, to: MapPoint): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - from.x, point.y - from.y);
  const t = Math.max(
    0,
    Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared),
  );
  return Math.hypot(point.x - from.x - dx * t, point.y - from.y - dy * t);
}

/** Sand is gently slower; the existing normal speed is preserved on timber and platform. */
export function beachSurfaceSpeedAt(point: MapPoint): number {
  const c = BEACH_COAST;
  const s = BEACH_STATION;
  if (
    inRect(point, c.pierLeft, c.deckStart, c.pierRight, c.deckJoin) ||
    inRect(point, c.deckLeft, c.deckJoin, c.deckRight, c.deckEnd) ||
    inRect(point, c.deckRight, c.jettyTop, c.jettyRight, c.jettyBottom) ||
    inRect(point, s.left, s.back, s.right, s.platformFront) ||
    inRect(point, s.doorLeft, s.platformFront, s.doorRight, s.buildingFront)
  ) {
    return 1;
  }
  return BEACH_BOARDWALKS.some(({ points, width }) =>
    points.slice(1).some((to, i) => distanceToSegment(point, points[i], to) <= width / 2),
  )
    ? 1
    : SAND_SPEED;
}

export function isInBeachStationPassage(point: MapPoint): boolean {
  const s = BEACH_STATION;
  return inRect(point, s.doorLeft - 12, s.platformFront - 48, s.doorRight + 12, s.buildingFront + 18);
}

export const BEACH_FERRY_GATE = {
  position: { x: BEACH_COAST.gateX - 72, y: 2530 },
  label: 'Ferry boarding gate',
} as const;

export const BEACH_TRANSPORT = {
  station: { position: { x: 1770, y: 365 }, label: 'Starlight Station' },
  pier: { position: { x: 1500, y: 2570 }, label: 'Starlight Pier' },
  arcade: { position: { x: 980, y: 2540 }, label: 'Starlight Arcade' },
} as const;

export const BEACH_CUP_DOOR = {
  position: { x: 3130, y: 700 },
  approach: { x: 3130, y: 765 },
  returnPoint: { x: 3130, y: 825 },
} as const;

export const BEACH_CUP_HUB_LOCATION_ID = 'location:beach-cup-hub';
export const BEACH_CUP_HUB_TITLE = 'Starlight Beach Cup';
export const BEACH_CUP_LAYOUT = {
  shoreline: { x: 220, y: 292 },
  exit: { x: 640, y: 640 },
} as const;

const defaultHubSpawn = { x: 640, y: 560 };
const hubSpawn = { ...defaultHubSpawn };

export function setBeachCupHubPlayerSpawn(point: MapPoint): void {
  Object.assign(hubSpawn, point);
}

export function consumeBeachCupHubPlayerSpawn(): MapPoint {
  const point = { ...hubSpawn };
  setBeachCupHubPlayerSpawn(defaultHubSpawn);
  return point;
}

export const BEACH_PERIMETER = [
  { id: 'dune-north', x: 1800, y: 125, width: 3600, height: 250 },
  { id: 'dune-west-north', x: 90, y: 560, width: 180, height: 790 },
  { id: 'dune-west-south', x: 90, y: 1650, width: 180, height: 770 },
  { id: 'headland-east', x: 3530, y: 1100, width: 140, height: 1750 },
] as const satisfies readonly CollisionRectangle[];

const coast = BEACH_COAST;
const station = BEACH_STATION;

function rect(
  id: string,
  left: number,
  top: number,
  right: number,
  bottom: number,
): CollisionRectangle {
  return {
    id,
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    width: right - left,
    height: bottom - top,
  };
}

// The only connection from public sand to the fenced platform is the station hall.
export const BEACH_STATION_COLLIDERS = [
  rect('collision:station-west-wall', station.buildingLeft, station.platformFront, station.doorLeft, station.buildingFront),
  rect('collision:station-east-wall', station.doorRight, station.platformFront, station.buildingRight, station.buildingFront),
  rect('collision:station-fence-west', station.left - 12, station.back - 8, station.left + 12, station.platformFront + 12),
  rect('collision:station-fence-east', station.right - 12, station.back - 8, station.right + 12, station.platformFront + 12),
  rect('collision:station-fence-front-west', station.left, station.platformFront - 12, station.buildingLeft + 12, station.platformFront + 12),
  rect('collision:station-fence-front-east', station.buildingRight - 12, station.platformFront - 12, station.right, station.platformFront + 12),
  rect('collision:station-fence-track', station.left, station.back - 12, station.right, station.back + 12),
] as const;

export const BEACH_PIER_RAILS = [
  rect('collision:pier-west-rail', coast.pierLeft - 12, coast.deckStart, coast.pierLeft + 12, coast.deckJoin + 12),
  rect('collision:pier-east-rail', coast.pierRight - 12, coast.deckStart, coast.pierRight + 12, coast.deckJoin + 12),
  rect('collision:pier-left-wing', coast.deckLeft, coast.deckJoin - 12, coast.pierLeft, coast.deckJoin + 12),
  rect('collision:pier-right-wing', coast.pierRight, coast.deckJoin - 12, coast.deckRight, coast.deckJoin + 12),
  rect('collision:pier-deck-west-rail', coast.deckLeft - 12, coast.deckJoin, coast.deckLeft + 12, coast.deckEnd),
  rect('collision:pier-deck-east-north-rail', coast.deckRight - 12, coast.deckJoin, coast.deckRight + 12, coast.jettyTop),
  rect('collision:pier-deck-east-south-rail', coast.deckRight - 12, coast.jettyBottom, coast.deckRight + 12, coast.deckEnd),
  rect('collision:pier-end-rail', coast.deckLeft, coast.deckEnd - 12, coast.deckRight, coast.deckEnd + 12),
  rect('collision:pier-jetty-north-rail', coast.deckRight - 12, coast.jettyTop - 12, coast.jettyRight, coast.jettyTop + 12),
  rect('collision:pier-jetty-south-rail', coast.deckRight - 12, coast.jettyBottom - 12, coast.jettyRight, coast.jettyBottom + 12),
] as const;

const beachWaterColliders = [
  rect('collision:sea-neck-west', 0, coast.waterY, coast.pierLeft, coast.deckJoin),
  rect('collision:sea-neck-east', coast.pierRight, coast.waterY, 3600, coast.deckJoin),
  rect('collision:sea-deck-west', 0, coast.deckJoin, coast.deckLeft, 2860),
  rect('collision:sea-deck-east-north', coast.deckRight, coast.deckJoin, 3600, coast.jettyTop),
  rect('collision:sea-jetty-east', coast.jettyRight, coast.jettyTop, 3600, coast.jettyBottom),
  rect('collision:sea-deck-east-south', coast.deckRight, coast.jettyBottom, 3600, 2860),
  rect('collision:sea-beyond-deck', 0, coast.deckEnd, 3600, 2860),
] as const;

const DEFAULT_PLAYER_SPAWN = { x: 350, y: 1140 } as const;
const playerSpawn: MapPoint = { ...DEFAULT_PLAYER_SPAWN };

export function setStarlightBeachPlayerSpawn(point: MapPoint): void {
  playerSpawn.x = point.x;
  playerSpawn.y = point.y;
}

export function resetStarlightBeachPlayerSpawn(): void {
  setStarlightBeachPlayerSpawn(DEFAULT_PLAYER_SPAWN);
}

export const STARLIGHT_BEACH_MAP = {
  width: 3600,
  height: 2860,
  margin: 90,
  playerSpawn,
  entrances: [
    {
      id: 'whispering-woods',
      label: 'Whispering Woods',
      position: { x: 120, y: 1140 },
      approach: { x: 350, y: 1140 },
      direction: 'west',
    },
  ] satisfies readonly BeachEntrance[],
  landmarks: [
    { id: 'shell-cove', label: 'Shell Cove', icon: '🐚', position: { x: 820, y: 760 } },
    {
      id: 'driftwood-walk',
      label: 'Driftwood Walk',
      icon: '🪵',
      position: { x: 1420, y: 1120 },
    },
    {
      id: 'tide-pools',
      label: 'Tide Pools',
      icon: '🫧',
      position: { x: 1900, y: 1630 },
    },
    { id: 'star-dunes', label: 'Star Dunes', icon: '⛱️', position: { x: 2480, y: 760 } },
    {
      id: 'moonlit-point',
      label: 'Moonlit Point',
      icon: '🌙',
      position: { x: 3130, y: 1510 },
    },
  ] satisfies readonly BeachLandmark[],
  discoverySpots: [
    {
      id: 'shell-cove',
      discoveryId: SHELL_COVE_DISCOVERY_ID,
      label: 'Shell Cove',
      icon: '🐚',
      position: { x: 820, y: 760 },
      collectionRadius: 120,
    },
    {
      id: 'tide-pools',
      discoveryId: TIDE_POOLS_DISCOVERY_ID,
      label: 'Starlight Tide Pools',
      icon: '🫧',
      position: { x: 1900, y: 1630 },
      collectionRadius: 120,
    },
    {
      id: 'star-dunes',
      discoveryId: STAR_DUNES_DISCOVERY_ID,
      label: 'Star Dunes',
      icon: '⛱️',
      position: { x: 2480, y: 760 },
      collectionRadius: 130,
    },
    {
      id: 'moonlit-point',
      discoveryId: MOONLIT_POINT_DISCOVERY_ID,
      label: 'Moonlit Point',
      icon: '🌙',
      position: { x: 3130, y: 1510 },
      collectionRadius: 125,
    },
    {
      id: 'sunrise-spiral-shell',
      discoveryId: SUNRISE_SPIRAL_SHELL_DISCOVERY_ID,
      label: 'Sunrise Spiral Shell',
      icon: '🐚',
      position: { x: 1030, y: 900 },
      collectionRadius: 95,
      itemId: SUNRISE_SPIRAL_SHELL_ITEM_ID,
    },
    {
      id: 'moon-speckle-shell',
      discoveryId: MOON_SPECKLE_SHELL_DISCOVERY_ID,
      label: 'Moon-speckle Shell',
      icon: '🌙',
      position: { x: 2080, y: 1710 },
      collectionRadius: 95,
      itemId: MOON_SPECKLE_SHELL_ITEM_ID,
    },
    {
      id: 'wave-fan-shell',
      discoveryId: WAVE_FAN_SHELL_DISCOVERY_ID,
      label: 'Wave-fan Shell',
      icon: '🌊',
      position: { x: 2970, y: 1640 },
      collectionRadius: 95,
      itemId: WAVE_FAN_SHELL_ITEM_ID,
    },
  ] satisfies readonly BeachDiscoverySpot[],
  colliders: [
    // Shell Cove rocks: collide with the visible rock feet, not empty sand above them.
    { id: 'collision:shell-cove-rock-west', x: 520, y: 610, width: 120, height: 70 },
    { id: 'collision:shell-cove-rock-middle', x: 650, y: 560, width: 120, height: 70 },
    { id: 'collision:shell-cove-rock-east', x: 1080, y: 590, width: 120, height: 70 },
    // Block only the central water of each visible tide pool so their banks and discoveries remain reachable.
    { id: 'collision:tide-pool-west', x: 1740, y: 1580, width: 110, height: 48 },
    { id: 'collision:tide-pool-middle', x: 2000, y: 1650, width: 105, height: 48 },
    { id: 'collision:tide-pool-east', x: 2210, y: 1510, width: 90, height: 42 },
    { id: 'collision:moonlit-rock-west', x: 3010, y: 1390, width: 120, height: 70 },
    { id: 'collision:moonlit-rock-middle', x: 3260, y: 1450, width: 140, height: 80 },
    { id: 'collision:moonlit-rock-east', x: 3360, y: 1600, width: 105, height: 65 },
    ...BEACH_PERIMETER,
    ...BEACH_STATION_COLLIDERS,
    { id: 'collision:beach-cup-building', x: 3130, y: 625, width: 380, height: 150 },
    { id: 'collision:arcade-building', x: 980, y: 2390, width: 560, height: 180 },
    ...beachWaterColliders,
    ...BEACH_PIER_RAILS,
    rect('collision:ferry-closed-gate', coast.gateX - 14, coast.jettyTop, coast.gateX + 14, coast.jettyBottom),
  ] satisfies readonly CollisionRectangle[],
} as const;

export type StarlightBeachMap = typeof STARLIGHT_BEACH_MAP;
