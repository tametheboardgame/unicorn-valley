import type { MapPoint } from './MapTraversal';

// Lightweight location metadata for Continue, gateways and race returns.
// The full coastal collision map is loaded by the Beach scene, not by startup.
export const STARLIGHT_BEACH_LOCATION_ID = 'location:starlight-beach';
export const STARLIGHT_PLAYER_TEXTURE_KEY = 'player-unicorn-starlight-beach';
export const STARLIGHT_BEACH_ENTRANCE = {
  id: 'whispering-woods',
  label: 'Whispering Woods',
  position: { x: 120, y: 1140 },
  approach: { x: 350, y: 1140 },
  direction: 'west',
} as const;

// Same timber frame, mirrored on the two approaches. The hanging face
// overhangs a clear path between the lamps.
export function beachGatewayPosts(point: MapPoint, side: 1 | -1) {
  return [-1, 1].flatMap((end) => [
    {
      id: 'collision:beach-sign:' + end,
      x: point.x + side * 112 + end * 82,
      y: point.y - 94,
      width: 16,
      height: 34,
    },
    {
      id: 'collision:beach-lantern:' + end,
      x: point.x,
      y: point.y + end * 102 - 9,
      width: 28,
      height: 30,
    },
  ]);
}

const DEFAULT_PLAYER_SPAWN = STARLIGHT_BEACH_ENTRANCE.approach;
export const STARLIGHT_BEACH_PLAYER_SPAWN: MapPoint = { ...DEFAULT_PLAYER_SPAWN };

export function setStarlightBeachPlayerSpawn(point: MapPoint): void {
  STARLIGHT_BEACH_PLAYER_SPAWN.x = point.x;
  STARLIGHT_BEACH_PLAYER_SPAWN.y = point.y;
}

export function resetStarlightBeachPlayerSpawn(): void {
  setStarlightBeachPlayerSpawn(DEFAULT_PLAYER_SPAWN);
}

export const BEACH_CUP_DOOR = {
  position: { x: 3130, y: 700 },
  walkThrough: { x: 3130, y: 741 },
  approach: { x: 3130, y: 765 },
  returnPoint: { x: 3130, y: 825 },
} as const;

export const BEACH_CUP_HUB_LOCATION_ID = 'location:beach-cup-hub';
export const BEACH_CUP_HUB_TITLE = 'Starlight Beach Cup';
export const BEACH_CUP_LAYOUT = {
  shoreline: { x: 220, y: 292 },
  dunes: { x: 500, y: 292 },
  tidePool: { x: 780, y: 292 },
  moonlit: { x: 1060, y: 292 },
  board: { x: 245, y: 520 },
  boardApproach: { x: 245, y: 580 },
  host: { x: 970, y: 505 },
  plinth: { x: 640, y: 465, width: 190, height: 100 },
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
