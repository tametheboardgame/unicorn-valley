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
  deckLeft: 760,
  deckRight: 1690,
  deckEnd: 2740,
} as const;

export const BEACH_TRANSPORT = {
  station: { position: { x: 1580, y: 663 }, label: 'Starlight Station' },
  pier: { position: { x: 1490, y: 2540 }, label: 'Starlight Pier' },
  arcade: { position: { x: 1000, y: 2495 }, label: 'Starlight Arcade' },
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
    { id: 'collision:beach-station-wall', x: 1580, y: 562, width: 380, height: 110 },
    { id: 'collision:railway-fence', x: 1580, y: 382, width: 820, height: 74 },
    { id: 'collision:beach-cup-building', x: 3130, y: 625, width: 380, height: 150 },
    { id: 'collision:arcade-building', x: 1000, y: 2370, width: 300, height: 150 },
    // The water is blocked everywhere except the two connected parts of the deck.
    {
      id: 'collision:sea-neck-west',
      x: coast.pierLeft / 2,
      y: 2070,
      width: coast.pierLeft,
      height: 200,
    },
    {
      id: 'collision:sea-neck-east',
      x: (coast.pierRight + 3600) / 2,
      y: 2070,
      width: 3600 - coast.pierRight,
      height: 200,
    },
    {
      id: 'collision:sea-deck-west',
      x: coast.deckLeft / 2,
      y: 2515,
      width: coast.deckLeft,
      height: 690,
    },
    {
      id: 'collision:sea-deck-east',
      x: (coast.deckRight + 3600) / 2,
      y: 2515,
      width: 3600 - coast.deckRight,
      height: 690,
    },
    { id: 'collision:sea-beyond-deck', x: 1800, y: 2800, width: 3600, height: 120 },
    { id: 'collision:pier-west-rail', x: coast.pierLeft, y: 1990, width: 24, height: 360 },
    { id: 'collision:pier-east-rail', x: coast.pierRight, y: 1990, width: 24, height: 360 },
    {
      id: 'collision:pier-left-wing',
      x: (coast.deckLeft + coast.pierLeft) / 2,
      y: coast.deckJoin,
      width: coast.pierLeft - coast.deckLeft,
      height: 24,
    },
    {
      id: 'collision:pier-right-wing',
      x: (coast.pierRight + coast.deckRight) / 2,
      y: coast.deckJoin,
      width: coast.deckRight - coast.pierRight,
      height: 24,
    },
    { id: 'collision:pier-deck-west-rail', x: coast.deckLeft, y: 2455, width: 24, height: 570 },
    { id: 'collision:pier-deck-east-rail', x: coast.deckRight, y: 2455, width: 24, height: 570 },
    { id: 'collision:pier-end-rail', x: 1225, y: coast.deckEnd, width: 930, height: 24 },
  ] satisfies readonly CollisionRectangle[],
} as const;

export type StarlightBeachMap = typeof STARLIGHT_BEACH_MAP;
