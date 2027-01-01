import type { MapPoint } from './MapTraversal';
import { BEACH_COAST, BEACH_STATION } from './StarlightBeachMap';

export const BEACH_BOARDWALKS: readonly {
  width: number;
  points: readonly MapPoint[];
}[] = [
  {
    width: 144,
    points: [
      { x: -140, y: 1140 },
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

export function inRect(
  point: MapPoint,
  left: number,
  top: number,
  right: number,
  bottom: number,
): boolean {
  return point.x >= left && point.x <= right && point.y >= top && point.y <= bottom;
}

export function distanceToSegment(point: MapPoint, from: MapPoint, to: MapPoint): number {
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
  for (const { points, width } of BEACH_BOARDWALKS) {
    for (let i = 1; i < points.length; i += 1) {
      if (distanceToSegment(point, points[i - 1], points[i]) <= width / 2) return 1;
    }
  }
  return SAND_SPEED;
}
