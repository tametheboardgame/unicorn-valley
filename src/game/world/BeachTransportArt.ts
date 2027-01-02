import { BEACH_COAST, BEACH_STATION } from './StarlightBeachMap';
import type { MapPoint } from './MapTraversal';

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
  for (const { points, width } of BEACH_BOARDWALKS) {
    for (let i = 1; i < points.length; i += 1) {
      if (distanceToSegment(point, points[i - 1], points[i]) <= width / 2) return 1;
    }
  }
  return SAND_SPEED;
}

export function isInBeachStationPassage(point: MapPoint): boolean {
  const s = BEACH_STATION;
  return inRect(
    point,
    s.doorLeft - 12,
    s.platformFront - 48,
    s.doorRight + 12,
    s.buildingFront + 18,
  );
}

/** One authored path network drives both rendered timber and the surface-speed contract. */
interface BoardwalkSegment {
  from: MapPoint;
  to: MapPoint;
  width: number;
}

/**
 * Main route first. A later segment may join it, but cannot paint transverse
 * plank seams or nails on timber already belonging to the earlier segment.
 */
export function clipBoardwalkSeam(
  from: MapPoint,
  to: MapPoint,
  earlier: readonly BoardwalkSegment[],
): { from: MapPoint; to: MapPoint }[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(length / 2));
  const visible: { from: MapPoint; to: MapPoint }[] = [];
  let runStart: MapPoint | undefined;
  let last: MapPoint | undefined;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const point = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    const covered = earlier.some(
      (segment) => distanceToSegment(point, segment.from, segment.to) <= segment.width / 2 + 2,
    );
    if (!covered) {
      runStart ??= point;
      last = point;
    } else if (runStart && last) {
      if (Math.hypot(last.x - runStart.x, last.y - runStart.y) > 3) {
        visible.push({ from: runStart, to: last });
      }
      runStart = undefined;
      last = undefined;
    }
  }
  if (runStart && last && Math.hypot(last.x - runStart.x, last.y - runStart.y) > 3) {
    visible.push({ from: runStart, to: last });
  }
  return visible;
}

interface BoardwalkPlankSeam {
  from: MapPoint;
  to: MapPoint;
  direction: MapPoint;
}

/** Interpolate cross-sections through a bend instead of masking its timber with a circular cap. */
export function buildBoardwalkPlankSeams(
  points: readonly MapPoint[],
  width: number,
): BoardwalkPlankSeam[] {
  const segments = points.slice(1).map((to, index) => {
    const from = points[index];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const direction = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
    return { from, to, length, direction, normal: { x: -direction.y, y: direction.x } };
  });
  const seams: BoardwalkPlankSeam[] = [];
  const half = width / 2 - 7;
  const bisect = (a: MapPoint, b: MapPoint): MapPoint => {
    const x = a.x + b.x;
    const y = a.y + b.y;
    const length = Math.hypot(x, y);
    return length > 0 ? { x: x / length, y: y / length } : b;
  };
  const add = (centre: MapPoint, normal: MapPoint, radius: number, direction: MapPoint) => {
    seams.push({
      from: { x: centre.x - normal.x * radius, y: centre.y - normal.y * radius },
      to: { x: centre.x + normal.x * radius, y: centre.y + normal.y * radius },
      direction,
    });
  };
  for (const [index, segment] of segments.entries()) {
    const { from, to, length, direction, normal } = segment;
    const first = index === 0;
    const last = index === segments.length - 1;
    const startNormal = first ? normal : bisect(segments[index - 1].normal, normal);
    const endNormal = last ? normal : bisect(normal, segments[index + 1].normal);
    const count = Math.max(1, Math.round(length / 25));
    for (let step = 0; step < count; step += 1) {
      const t = (step + 0.5) / count;
      const bendNormal = {
        x: startNormal.x * (1 - t) + endNormal.x * t,
        y: startNormal.y * (1 - t) + endNormal.y * t,
      };
      add(
        { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t },
        bendNormal,
        half,
        direction,
      );
    }
    // Plank the rounded terminal ends as well; bends do not get separate caps.
    for (const [end, sign] of [
      ...(first ? [[from, -1] as const] : []),
      ...(last ? [[to, 1] as const] : []),
    ]) {
      for (let d = 13; d < half - 5; d += 25) {
        add(
          { x: end.x + direction.x * d * sign, y: end.y + direction.y * d * sign },
          normal,
          Math.sqrt(half * half - d * d),
          direction,
        );
      }
    }
  }
  return seams;
}
