import type Phaser from 'phaser';
import {
  BEACH_COAST,
  BEACH_CUP_DOOR,
  BEACH_PERIMETER,
  BEACH_PIER_RAILS,
  BEACH_STATION,
  BEACH_STATION_COLLIDERS,
  BEACH_TRANSPORT,
  STARLIGHT_BEACH_MAP,
} from './StarlightBeachMap';
import type { MapPoint } from './MapTraversal';
import { worldDepthForY } from './WorldDepth';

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

export function createBeachCoastalArt(scene: Phaser.Scene): void {
  const { width, height } = STARLIGHT_BEACH_MAP;
  const coast = BEACH_COAST;
  const sand = scene.add.graphics().setDepth(0).setName('beach-coastal-ground');
  sand.fillStyle(0xf3d9a1).fillRect(0, 0, width, height);
  for (let i = 0; i < 440; i += 1) {
    const x = (i * 179 + 37) % width;
    const y = (i * 127 + 91) % 1840;
    sand.fillStyle(i % 3 === 0 ? 0xffefca : 0xd7b47e, 0.28);
    sand.fillEllipse(x, y, 3 + (i % 5) * 2, 2 + (i % 3));
  }
  sand.fillStyle(0xeac68c).fillRect(0, 1850, width, 120);
  sand.fillStyle(0x83d4d5).fillRect(0, coast.waterY - 75, width, height - coast.waterY + 75);
  sand.fillStyle(0x55b4c6).fillRect(0, coast.waterY, width, height - coast.waterY);
  sand.fillStyle(0x4197b5).fillRect(0, 2170, width, height - 2170);
  for (let x = -60; x < width; x += 120) {
    const ripple = (x % 480) / 16;
    sand.fillStyle(0xe0c295, 0.6).fillEllipse(x + 60, coast.waterY - 96 + ripple, 146, 20);
    sand.fillStyle(0xe9f7df, 0.92).fillEllipse(x + 60, coast.waterY - 68 + ripple, 136, 15);
    sand.fillStyle(0xc4e8df, 0.6).fillEllipse(x + 32, coast.waterY + 12 + ripple, 104, 7);
    sand.fillStyle(0x9bd9e1, 0.4).fillEllipse(x + 21, coast.waterY + 160 + ripple, 90, 6);
    sand.fillStyle(0x8ed4db, 0.27).fillEllipse(x + 67, coast.waterY + 430 - ripple, 112, 7);
    sand.fillStyle(0x7dbfd2, 0.3).fillEllipse(x + 28, coast.waterY + 680 + ripple, 87, 6);
  }
  const dunes = scene.add.graphics().setDepth(2).setName('beach-natural-perimeter');
  for (const edge of BEACH_PERIMETER) {
    const left = edge.x - edge.width / 2;
    const top = edge.y - edge.height / 2;
    const rock = edge.id === 'headland-east';
    dunes.fillStyle(rock ? 0x8f8584 : 0xd5b071).fillRect(left, top, edge.width, edge.height);
    const horizontal = edge.width > edge.height;
    const length = horizontal ? edge.width : edge.height;
    for (let offset = 0; offset < length; offset += 105) {
      const variation = Math.sin(offset * 0.021) * 18;
      const x = horizontal ? left + offset + 60 : edge.x + variation;
      const y = horizontal ? edge.y + variation : top + offset + 60;
      const w = horizontal ? 190 + Math.abs(variation) * 2 : edge.width + 16;
      const h = horizontal ? edge.height + 22 : 175 + Math.abs(variation);
      dunes.fillStyle(rock ? 0xa9a49a : 0xe5c288).fillEllipse(x, y, w, h);
      dunes.fillStyle(rock ? 0x807d79 : 0xc89e64, 0.68);
      dunes.fillEllipse(x + 10, y + 24, w * 0.84, h * 0.64);
      dunes.fillStyle(rock ? 0xc7beb0 : 0xf5d6a0);
      dunes.fillEllipse(x - 14, y - 22, w * 0.68, h * 0.48);
      if (rock) {
        dunes.lineStyle(3, 0x746b70, 0.5).lineBetween(x - 42, y - 12, x + 25, y + 9);
        dunes.lineBetween(x + 25, y + 9, x + 17, y + 40);
      } else {
        for (const dx of [-22, -9, 8, 21]) {
          dunes.lineStyle(3, dx < 0 ? 0x798759 : 0x9a9e64);
          dunes.lineBetween(x, y - 13, x + dx, y - 40 - Math.abs(dx) / 2);
        }
      }
    }
  }
  for (const x of [48, 152]) {
    for (const y of [820, 1420]) {
      dunes.fillStyle(0x877a60).fillRoundedRect(x - 8, y - 48, 16, 73, 5);
      dunes.fillStyle(0x698f73).fillEllipse(x, y - 60, 100, 128);
      dunes.fillStyle(0x95ad81).fillEllipse(x - 15, y - 80, 62, 85);
    }
  }
}

/** One authored path network drives both rendered timber and the surface-speed contract. */
interface BoardwalkSegment {
  from: MapPoint;
  to: MapPoint;
  width: number;
}

function boardwalkSegments(): BoardwalkSegment[] {
  return BEACH_BOARDWALKS.flatMap(({ points, width }) =>
    points.slice(1).map((to, index) => ({ from: points[index], to, width })),
  );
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

export function createBeachBoardwalkArt(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(3.1).setName('beach-boardwalk-network');
  const segments = boardwalkSegments();
  for (const [extra, colour] of [
    [14, 0xa78b6a],
    [0, 0xc9a581],
  ] as const) {
    for (const { from, to, width } of segments) {
      const size = width + extra;
      g.lineStyle(size, colour);
      g.fillStyle(colour);
      g.lineBetween(from.x, from.y, to.x, to.y);
      g.fillCircle(from.x, from.y, size / 2);
      g.fillCircle(to.x, to.y, size / 2);
    }
  }

  // A whole path owns its bends; only a distinct, earlier path can mask its planks.
  const earlier: BoardwalkSegment[] = [];
  for (const { points, width } of BEACH_BOARDWALKS) {
    for (const { from, to, direction } of buildBoardwalkPlankSeams(points, width)) {
      for (const seam of clipBoardwalkSeam(from, to, earlier)) {
        const dx = seam.to.x - seam.from.x;
        const dy = seam.to.y - seam.from.y;
        const length = Math.hypot(dx, dy);
        // Very short remnants at junctions read as stray marks, not timber planks.
        if (length < 18) continue;
        g.lineStyle(2, 0x9d7c64, 0.72).lineBetween(seam.from.x, seam.from.y, seam.to.x, seam.to.y);
        g.lineStyle(2, 0xf1d1a4, 0.65).lineBetween(
          seam.from.x + direction.x * 3,
          seam.from.y + direction.y * 3,
          seam.to.x + direction.x * 3,
          seam.to.y + direction.y * 3,
        );
        if (length >= 42) {
          for (const t of [8 / length, 1 - 8 / length]) {
            g.fillStyle(0x8c7462, 0.7).fillCircle(seam.from.x + dx * t, seam.from.y + dy * t, 2);
          }
        }
      }
    }
    earlier.push(...points.slice(1).map((to, index) => ({ from: points[index], to, width })));
  }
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

function drawRailEmblem(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number): void {
  const s = size / 2;
  g.fillStyle(0xf8e4b3).fillRoundedRect(x - s, y - s, size, size, 9);
  g.fillStyle(0x315e65).fillRoundedRect(x - s + 3, y - s + 3, size - 6, size - 6, 7);
  // Original horn-and-track mark, not a replica of an existing railway operator.
  g.lineStyle(3, 0xf8e4b3);
  g.lineBetween(x - s * 0.62, y + s * 0.57, x - s * 0.2, y - s * 0.14);
  g.lineBetween(x + s * 0.62, y + s * 0.57, x + s * 0.2, y - s * 0.14);
  for (const offset of [0.18, 0.46]) {
    const w = s * (0.2 + offset * 0.72);
    g.lineBetween(x - w, y + s * offset, x + w, y + s * offset);
  }
  g.fillStyle(0xffd37b).fillTriangle(
    x - s * 0.24,
    y - s * 0.05,
    x + s * 0.18,
    y - s * 0.72,
    x + s * 0.31,
    y - s * 0.05,
  );
  g.lineStyle(2, 0xf5f2d8);
  g.lineBetween(x + s * 0.42, y - s * 0.55, x + s * 0.7, y - s * 0.55);
  g.lineBetween(x + s * 0.56, y - s * 0.69, x + s * 0.56, y - s * 0.41);
}

interface SignOptions {
  colour?: number;
  mount?: 'post' | 'fascia';
  frontY?: number;
  fontSize?: string;
  rail?: boolean;
  subtitle?: string;
}

function sign(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  options: SignOptions = {},
): void {
  const {
    colour = 0x365a67,
    mount = 'fascia',
    frontY = y,
    fontSize = '19px',
    rail = false,
    subtitle,
  } = options;
  const text = scene.add
    .text(x, y - (subtitle ? 10 : 0), label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize,
      fontStyle: 'bold',
      color: '#fff5db',
      align: 'center',
    })
    .setOrigin(0.5)
    .setName(`beach-landmark:${label}`)
    .setDepth(worldDepthForY(frontY, 2.1));
  const height = Math.max(35, text.height + (subtitle ? 31 : 15));
  const emblemSpace = rail ? 50 : 0;
  const width = Math.max(text.width + 34 + emblemSpace, 104);
  const left = x - width / 2;
  const top = y - height / 2;
  const board = scene.add.graphics().setDepth(worldDepthForY(frontY, 2));
  board.setName(`beach-sign:${label}`);
  if (mount === 'post') {
    const foot = Math.max(frontY, y + height / 2 + 24);
    for (const px of [left + 17, left + width - 17]) {
      board.fillStyle(0x695b50, 0.18).fillEllipse(px + 4, foot + 2, 25, 10);
      board.fillStyle(0x725b49).fillRoundedRect(px - 5, y, 10, foot - y, 3);
      board.fillStyle(0xc6a17a).fillRect(px - 2, y, 3, foot - y);
    }
  }
  board.fillStyle(0x413f45, 0.26).fillRoundedRect(left + 3, top + 4, width, height, 7);
  board.fillStyle(0xe9cfa1).fillRoundedRect(left, top, width, height, 7);
  board.fillStyle(colour).fillRoundedRect(left + 3, top + 3, width - 6, height - 6, 5);
  board
    .lineStyle(1, 0xffefd1, 0.75)
    .strokeRoundedRect(left + 6, top + 6, width - 12, height - 12, 4);
  for (const px of [left + 10, left + width - 10]) {
    board.fillStyle(0xd8cdb4).fillCircle(px, y, 2.5);
  }
  if (rail) {
    drawRailEmblem(board, left + 30, y, Math.min(height - 10, 42));
    text.setX(x + emblemSpace / 2);
  }
  if (subtitle) {
    scene.add
      .text(text.x, y + 13, subtitle, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        color: '#f8e4b3',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(text.depth);
  }
}

export function createBeachLandmarkSigns(scene: Phaser.Scene): void {
  const feet = [
    { x: 820, y: 630 },
    { x: 1390, y: 1035 },
    { x: 1870, y: 1475 },
    { x: 2480, y: 680 },
    { x: 3150, y: 1300 },
  ];
  for (const [index, landmark] of STARLIGHT_BEACH_MAP.landmarks.entries()) {
    const foot = feet[index];
    sign(scene, foot.x, foot.y - 53, landmark.label, {
      mount: 'post',
      frontY: foot.y,
      colour: 0x876647,
    });
  }
}

function createStation(scene: Phaser.Scene, grandFinalReady: boolean): Phaser.GameObjects.Graphics {
  const s = BEACH_STATION;
  const track = scene.add.graphics().setDepth(3).setName('beach-railway-through-line');
  // The cutting crosses the whole map, beyond both ends of the camera bounds.
  track.fillStyle(0x9e9382).fillRect(-150, 105, STARLIGHT_BEACH_MAP.width + 300, 137);
  track.fillStyle(0xbab0a0).fillRect(-150, 115, STARLIGHT_BEACH_MAP.width + 300, 112);
  for (let x = -144; x < STARLIGHT_BEACH_MAP.width + 144; x += 34) {
    track.fillStyle(0x806b58).fillRoundedRect(x, 121, 16, 99, 3);
    track.fillStyle(0xb09776).fillRoundedRect(x + 2, 124, 12, 90, 2);
    for (const y of [143, 197]) {
      track.fillStyle(0x6c6664).fillRect(x - 3, y - 5, 22, 15);
    }
  }
  for (const y of [149, 201]) {
    track.lineStyle(10, 0x625b59).lineBetween(-150, y + 4, STARLIGHT_BEACH_MAP.width + 150, y + 4);
    track.lineStyle(5, 0xddd9ce).lineBetween(-150, y, STARLIGHT_BEACH_MAP.width + 150, y);
  }

  const floor = scene.add.graphics().setDepth(4).setName('beach-station-platform');
  floor.fillStyle(0x8d9694).fillRect(s.left, s.back, s.right - s.left, s.platformFront - s.back);
  floor
    .fillStyle(0xd5cec1)
    .fillRect(s.left + 8, s.back + 8, s.right - s.left - 16, s.platformFront - s.back - 8);
  floor.fillStyle(0xf7e4a7).fillRect(s.left + 10, s.back + 28, s.right - s.left - 20, 7);
  for (let x = s.left + 34; x < s.right - 20; x += 47) {
    floor.lineStyle(2, 0xb8b4ad, 0.7).lineBetween(x, s.back + 48, x, s.platformFront);
  }
  for (let y = s.back + 72; y < s.platformFront; y += 41) {
    floor.lineStyle(2, 0xb8b4ad, 0.7).lineBetween(s.left + 10, y, s.right - 10, y);
  }
  floor
    .fillStyle(0xd5cec1)
    .fillRect(
      s.doorLeft,
      s.platformFront,
      s.doorRight - s.doorLeft,
      s.buildingFront - s.platformFront,
    );
  for (let y = s.platformFront + 28; y < s.buildingFront; y += 28) {
    floor.lineStyle(2, 0xb49c81).lineBetween(s.doorLeft, y, s.doorRight, y);
  }
  floor
    .fillStyle(0xe8d6b5)
    .fillRoundedRect(
      s.buildingLeft - 45,
      s.buildingFront,
      s.buildingRight - s.buildingLeft + 90,
      60,
      12,
    );
  floor
    .lineStyle(5, 0x9d8971)
    .lineBetween(
      s.buildingLeft - 20,
      s.buildingFront + 56,
      s.buildingRight + 20,
      s.buildingFront + 56,
    );

  for (const fence of BEACH_STATION_COLLIDERS.filter(({ id }) => id.includes('fence'))) {
    const g = scene.add.graphics().setDepth(worldDepthForY(fence.y, 0.8));
    const vertical = fence.height > fence.width;
    const length = vertical ? fence.height : fence.width;
    const x0 = vertical ? fence.x : fence.x - length / 2;
    const y0 = vertical ? fence.y - length / 2 : fence.y;
    const x1 = vertical ? fence.x : fence.x + length / 2;
    const y1 = vertical ? fence.y + length / 2 : fence.y;
    g.lineStyle(8, 0x547a72).lineBetween(x0, y0, x1, y1);
    g.lineStyle(3, 0xb5cdb3).lineBetween(x0, y0 - 5, x1, y1 - 5);
    for (let d = 10; d < length; d += 35) {
      const x = vertical ? x0 : x0 + d;
      const y = vertical ? y0 + d : y0;
      g.fillStyle(0x416965).fillRoundedRect(x - 4, y - 21, 8, 26, 3);
      g.fillStyle(0xe3d7af).fillCircle(x, y - 22, 5);
    }
  }
  // Keep the signs and station approach unobstructed at unicorn scale.
  const lamps = scene.add.graphics().setDepth(worldDepthForY(300, 0.8));
  for (const x of [1220, 1940]) {
    lamps.lineStyle(5, 0x58746e).lineBetween(x, 300, x, 264);
    lamps.fillStyle(0xffe4ad).fillCircle(x, 263, 9);
  }
  sign(scene, 1370, 290, 'Platform 1', {
    mount: 'post',
    colour: 0x3f756f,
    frontY: 332,
    fontSize: '17px',
    rail: true,
  });
  const notice = BEACH_TRANSPORT.station.position;
  const departures = scene.add.graphics().setName('beach-departures-board');
  departures.setDepth(worldDepthForY(notice.y, 1));
  const left = notice.x - 100;
  const top = notice.y - 96;
  for (const x of [left + 12, left + 188]) {
    departures.fillStyle(0x42665f).fillRoundedRect(x - 5, top + 35, 10, 61, 3);
  }
  departures.fillStyle(0xe1c99d).fillRoundedRect(left, top, 200, 83, 8);
  departures.fillStyle(0x315e65).fillRoundedRect(left + 4, top + 4, 192, 75, 6);
  departures.fillStyle(0x293d44).fillRoundedRect(left + 8, top + 35, 184, 39, 4);
  drawRailEmblem(departures, left + 24, top + 20, 24);
  scene.add
    .text(notice.x + 10, top + 20, 'Departures', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#fff5db',
    })
    .setOrigin(0.5)
    .setName('beach-landmark:Departures')
    .setDepth(departures.depth + 0.1);
  scene.add
    .text(
      notice.x,
      top + 54,
      grandFinalReady ? 'GRAND FINAL EXPRESS\nPLATFORM 1' : 'NO SERVICES YET',
      {
        fontFamily: 'monospace',
        align: 'center',
        fontSize: grandFinalReady ? '12px' : '15px',
        fontStyle: 'bold',
        color: '#ffdda1',
      },
    )
    .setOrigin(0.5)
    .setName('beach-departures-service')
    .setDepth(departures.depth + 0.1);

  const walls = scene.add.graphics().setDepth(worldDepthForY(s.buildingFront));
  for (const [left, right] of [
    [s.buildingLeft, s.doorLeft],
    [s.doorRight, s.buildingRight],
  ]) {
    walls
      .fillStyle(0x8c7066)
      .fillRoundedRect(left - 4, s.platformFront - 6, right - left + 8, 200, 7);
    walls.fillStyle(0xf2dfb7).fillRect(left + 5, s.platformFront + 4, right - left - 10, 177);
    walls.fillStyle(0xad766a).fillRect(left + 5, s.buildingFront - 37, right - left - 10, 33);
    for (let y = s.platformFront + 14; y < s.buildingFront - 42; y += 22) {
      walls.lineStyle(1, 0xcbb798, 0.7).lineBetween(left + 7, y, right - 7, y);
    }
    const x = (left + right) / 2;
    walls.fillStyle(0x477970).fillRoundedRect(x - 49, 548, 98, 79, 12);
    walls.fillStyle(0xa8cfcc).fillRoundedRect(x - 42, 554, 84, 65, 7);
    walls.lineStyle(4, 0x477970).lineBetween(x, 554, x, 619);
    walls.lineBetween(x - 42, 584, x + 42, 584);
    walls.fillStyle(0x557e72).fillRect(left, s.buildingFront - 13, right - left, 13);
  }
  for (const x of [s.doorLeft - 6, s.doorRight - 6]) {
    walls.fillStyle(0x52786e).fillRoundedRect(x, 524, 12, s.buildingFront - 524, 3);
    walls.fillStyle(0xf8e8bf).fillRect(x - 4, s.buildingFront - 13, 20, 10);
  }

  const roof = scene.add
    .graphics()
    .setName('beach-station-roof')
    .setDepth(worldDepthForY(s.buildingFront, 0.6));
  roof
    .fillStyle(0x345c60)
    .fillRoundedRect(s.buildingLeft - 32, 418, s.buildingRight - s.buildingLeft + 64, 142, 11);
  roof
    .fillStyle(0x507e7e)
    .fillRoundedRect(s.buildingLeft - 25, 425, s.buildingRight - s.buildingLeft + 50, 111, 9);
  for (let x = s.buildingLeft - 15; x < s.buildingRight + 15; x += 33) {
    roof.lineStyle(3, 0x355f66, 0.75).lineBetween(x, 430, x, 530);
  }
  roof
    .fillStyle(0x90b0a1)
    .fillRect(s.buildingLeft - 25, 433, s.buildingRight - s.buildingLeft + 50, 6);
  roof.fillStyle(0x4a716c).fillTriangle(s.centreX - 144, 523, s.centreX, 391, s.centreX + 144, 523);
  roof.lineStyle(6, 0xe8d5ad).lineBetween(s.centreX - 144, 523, s.centreX, 391);
  roof.lineBetween(s.centreX, 391, s.centreX + 144, 523);
  roof.fillStyle(0x41696a).fillCircle(s.centreX, 458, 30);
  roof.fillStyle(0xf7e8c8).fillCircle(s.centreX, 458, 24);
  roof.lineStyle(3, 0x536e67).lineBetween(s.centreX, 458, s.centreX, 443);
  roof.lineBetween(s.centreX, 458, s.centreX + 12, 462);
  roof
    .fillStyle(0x355b61)
    .fillRoundedRect(s.buildingLeft - 25, 527, s.buildingRight - s.buildingLeft + 50, 24, 6);
  sign(scene, s.centreX, 527, 'Starlight Station', {
    colour: 0x355b61,
    frontY: s.buildingFront,
    fontSize: '25px',
    rail: true,
    subtitle: 'UNICORN LAND RAIL',
  });
  return roof;
}

function createPier(scene: Phaser.Scene): void {
  const { pier } = BEACH_TRANSPORT;
  const c = BEACH_COAST;
  const deck = scene.add.graphics().setDepth(4).setName('beach-pleasure-pier');
  for (const [left, top, right, bottom] of [
    [c.pierLeft, c.deckStart, c.pierRight, c.deckJoin],
    [c.deckLeft, c.deckJoin, c.deckRight, c.deckEnd],
    [c.deckRight, c.jettyTop, c.jettyRight, c.jettyBottom],
  ] as const) {
    deck
      .fillStyle(0x2f708b, 0.36)
      .fillRoundedRect(left + 12, top + 14, right - left + 12, bottom - top + 16, 11);
    deck
      .fillStyle(0x82674e)
      .fillRoundedRect(left - 8, top - 5, right - left + 16, bottom - top + 10, 8);
    deck.fillStyle(0xc9a681).fillRect(left, top, right - left, bottom - top);
    for (let y = top + 17; y < bottom; y += 23) {
      deck.lineStyle(2, 0x9a7b68, 0.7).lineBetween(left, y, right, y);
      deck.lineStyle(1, 0xf0cfa1, 0.7).lineBetween(left, y + 3, right, y + 3);
      for (let x = left + 12; x < right; x += 130) {
        deck.fillStyle(0x947b68, 0.6).fillCircle(x, y + 7, 2);
      }
    }
  }
  for (const rail of BEACH_PIER_RAILS) {
    const vertical = rail.height > rail.width;
    const length = vertical ? rail.height : rail.width;
    deck
      .fillStyle(0xffdfaa)
      .fillRoundedRect(
        rail.x - rail.width / 2,
        rail.y - rail.height / 2,
        rail.width,
        rail.height,
        5,
      );
    deck.lineStyle(3, 0x9c7868);
    if (vertical)
      deck.lineBetween(rail.x + 6, rail.y - length / 2, rail.x + 6, rail.y + length / 2);
    else deck.lineBetween(rail.x - length / 2, rail.y + 6, rail.x + length / 2, rail.y + 6);
    for (let d = 25; d < length; d += 79) {
      const x = vertical ? rail.x : rail.x - length / 2 + d;
      const y = vertical ? rail.y - length / 2 + d : rail.y;
      deck.fillStyle(0x795c69).fillCircle(x, y, 10);
      deck.fillStyle(0xf7e2aa).fillCircle(x, y - 4, 6);
    }
  }
  for (const [x, y] of [
    [c.pierLeft + 10, 1900],
    [c.pierRight - 10, 2050],
    [c.deckLeft + 10, 2220],
    [c.deckRight - 10, 2230],
    [c.deckLeft + 10, 2680],
    [c.deckRight - 10, 2690],
  ] as const) {
    const lamp = scene.add.graphics().setDepth(worldDepthForY(y, 0.8));
    lamp.fillStyle(0x604d60, 0.24).fillEllipse(x + 15, y + 9, 44, 20);
    lamp.fillStyle(0x536f74).fillRoundedRect(x - 5, y - 61, 10, 66, 4);
    lamp.fillStyle(0xffedbd).fillRoundedRect(x - 13, y - 83, 26, 27, 7);
    lamp.fillStyle(0x456972).fillTriangle(x - 18, y - 79, x, y - 99, x + 18, y - 79);
    lamp.fillStyle(0xe4c98e).fillCircle(x, y - 91, 4);
  }
  sign(scene, c.pierX + 155, c.deckStart - 80, pier.label, {
    mount: 'post',
    frontY: c.deckStart,
    colour: 0x416a76,
  });
  const chart = scene.add.graphics().setDepth(worldDepthForY(pier.position.y));
  chart.fillStyle(0x85654f).fillRoundedRect(pier.position.x - 58, pier.position.y - 58, 116, 52, 8);
  chart.fillStyle(0xf5e3ae).fillRoundedRect(pier.position.x - 52, pier.position.y - 52, 104, 39, 5);
  chart.fillStyle(0x80b4b2).fillEllipse(pier.position.x - 15, pier.position.y - 32, 29, 16);
  chart.fillEllipse(pier.position.x + 22, pier.position.y - 33, 24, 13);
  chart
    .lineStyle(2, 0x99805f, 0.7)
    .lineBetween(
      pier.position.x - 17,
      pier.position.y - 31,
      pier.position.x + 21,
      pier.position.y - 31,
    );
  sign(scene, pier.position.x, pier.position.y - 76, 'Island chart', {
    frontY: pier.position.y,
    colour: 0x416a76,
  });
}

function createFerry(scene: Phaser.Scene): void {
  const c = BEACH_COAST;
  const boat = scene.add.graphics().setDepth(5).setName('beach-ferry');
  boat.fillStyle(0x285f83, 0.34).fillEllipse(2405, 2580, 470, 183);
  // Hull, pointed bow, raised cabin and side trim.
  boat.fillStyle(0x675477).fillRoundedRect(2230, 2480, 330, 119, 32);
  boat.fillTriangle(2510, 2480, 2640, 2538, 2510, 2599);
  boat.fillStyle(0x406e84).fillRoundedRect(2237, 2468, 318, 83, 27);
  boat.fillTriangle(2512, 2468, 2632, 2538, 2512, 2552);
  boat.fillStyle(0xf1e1bd).fillRoundedRect(2245, 2461, 300, 45, 20);
  boat.fillTriangle(2500, 2461, 2611, 2506, 2500, 2506);
  boat.fillStyle(0xead4a0).fillRoundedRect(2292, 2386, 196, 91, 17);
  boat.fillStyle(0x447d84).fillRoundedRect(2277, 2365, 228, 35, 12);
  boat.fillStyle(0x81b5b7).fillRoundedRect(2285, 2372, 212, 11, 6);
  for (let x = 2308; x < 2460; x += 47) {
    boat.fillStyle(0x4b747f).fillRoundedRect(x, 2412, 37, 39, 8);
    boat.fillStyle(0xb9dedb).fillRoundedRect(x + 5, 2417, 27, 28, 5);
    boat.lineStyle(2, 0xe7f2d3, 0.8).lineBetween(x + 8, 2428, x + 22, 2420);
  }
  for (const x of [2270, 2320, 2370, 2420, 2470, 2520]) {
    boat.fillStyle(0xe7c489).fillCircle(x, 2548, 13);
    boat.fillStyle(0x446b81).fillCircle(x, 2548, 9);
    boat.fillStyle(0xb0d4d8).fillCircle(x - 3, 2545, 4);
    boat.fillStyle(0xf1dbb1).fillRoundedRect(x - 3, 2468, 6, 19, 2);
  }
  boat.lineStyle(4, 0xe4c89e).lineBetween(2250, 2470, 2545, 2470);
  boat.fillStyle(0x87627b).fillRoundedRect(2390, 2329, 48, 42, 6);
  boat.fillStyle(0xe7c89a).fillRoundedRect(2385, 2327, 58, 14, 4);
  boat.lineStyle(5, 0x6c777a).lineBetween(2540, 2472, 2540, 2325);
  boat.fillStyle(0xf4c69c).fillTriangle(2540, 2325, 2598, 2343, 2540, 2361);
  // The gangway and mooring ropes are visible, but the gate stops actual boarding.
  boat.fillStyle(0x8d7465).fillRoundedRect(c.gateX + 7, 2492, 125, 76, 6);
  boat.fillStyle(0xe0ba8c).fillRoundedRect(c.gateX + 15, 2500, 111, 60, 4);
  for (let x = c.gateX + 22; x < 2290; x += 18) {
    boat.lineStyle(2, 0xa1856a).lineBetween(x, 2500, x, 2560);
  }
  for (const [y, bx, by] of [
    [2445, 2280, 2490],
    [2610, 2280, 2570],
  ]) {
    boat.fillStyle(0x647379).fillCircle(c.jettyRight - 23, y, 11);
    boat.fillStyle(0xc1aa8d).fillCircle(c.jettyRight - 23, y, 6);
    boat.lineStyle(5, 0xf1d4a0).lineBetween(c.jettyRight - 23, y, bx, by);
    boat.lineStyle(2, 0x9e826a).lineBetween(c.jettyRight - 23, y + 4, bx, by + 4);
    boat.fillStyle(0x5c717c).fillCircle(bx, by, 7);
  }
  sign(scene, 2430, 2522, 'Starlight Ferry', { frontY: 2599, colour: 0x416a76, fontSize: '17px' });
  const gate = scene.add
    .graphics()
    .setName('beach-ferry-closed-gate')
    .setDepth(worldDepthForY(2530, 1));
  gate
    .fillStyle(0x52737b)
    .fillRoundedRect(c.gateX - 15, c.jettyTop, 30, c.jettyBottom - c.jettyTop, 6);
  for (let y = c.jettyTop + 15; y < c.jettyBottom - 4; y += 25) {
    gate.fillStyle(0xf4dbad).fillRoundedRect(c.gateX - 19, y, 38, 9, 3);
  }
  gate.lineStyle(7, 0x4d7076).lineBetween(c.gateX - 13, c.jettyTop, c.gateX - 13, c.jettyBottom);
  gate.fillStyle(0xffd193).fillCircle(c.gateX - 5, 2530, 10);
  sign(scene, c.gateX - 38, c.jettyTop - 24, 'Ferry closed', {
    mount: 'post',
    frontY: c.jettyTop + 14,
    colour: 0x52737b,
    fontSize: '17px',
  });
}

function createArcade(scene: Phaser.Scene): void {
  const { arcade } = BEACH_TRANSPORT;
  const g = scene.add.graphics().setName('beach-starlight-arcade').setDepth(worldDepthForY(2480));
  g.fillStyle(0x69536b, 0.24).fillEllipse(980, 2488, 590, 80);
  g.fillStyle(0x8c517e).fillRoundedRect(700, 2290, 560, 190, 14);
  g.fillStyle(0xf9cfbd).fillRoundedRect(711, 2301, 538, 168, 11);
  g.fillStyle(0x80588a).fillRoundedRect(680, 2210, 600, 111, 24);
  g.fillStyle(0xa65d96).fillRoundedRect(690, 2218, 580, 82, 19);
  g.lineStyle(4, 0xd4a5b8).strokeRoundedRect(704, 2228, 552, 62, 14);
  g.fillStyle(0x526c8f).fillRoundedRect(795, 2228, 370, 61, 14);
  // A seaside amusement arcade marquee with a border of gold bulbs.
  for (let x = 710; x <= 1250; x += 24) {
    for (const y of [2225, 2292]) {
      g.fillStyle(0xf8dfa3).fillCircle(x, y, 6);
      g.fillStyle(0xffffd8).fillCircle(x - 1, y - 1, 3);
    }
  }
  for (let x = 716; x < 1245; x += 38) {
    g.fillStyle(Math.round((x - 716) / 38) % 2 === 0 ? 0xffefcb : 0xec9eb9);
    g.fillRoundedRect(x, 2300, 38, 29, 4);
  }
  for (const x of [733, 875, 1086, 1227]) {
    g.fillStyle(0x99628d).fillRoundedRect(x - 7, 2327, 14, 140, 4);
    g.fillStyle(0xf9e2b3).fillRect(x - 8, 2330, 16, 8);
  }
  for (const x of [751, 1118]) {
    g.fillStyle(0x526b84).fillRoundedRect(x, 2340, 90, 96, 12);
    g.fillStyle(0x85c3c8).fillRoundedRect(x + 6, 2346, 78, 84, 8);
    g.fillStyle(0x56788e).fillRoundedRect(x + 13, 2378, 34, 42, 4);
    g.fillStyle(0xd3dfb7).fillRoundedRect(x + 18, 2384, 24, 15, 3);
    g.fillStyle(0xf4d493).fillCircle(x + 34, 2407, 3);
    g.fillStyle(0xf6b3b8).fillCircle(x + 62, 2371, 11);
    g.lineStyle(3, 0xd7ece1, 0.7).lineBetween(x + 10, 2370, x + 50, 2349);
  }
  g.fillStyle(0x725477).fillRoundedRect(906, 2336, 148, 140, 12);
  g.fillStyle(0xffe5a6).fillRoundedRect(915, 2344, 130, 132, 9);
  g.fillStyle(0x503853).fillTriangle(919, 2350, 1033, 2474, 919, 2474);
  g.fillStyle(0xe3b46e).fillRect(907, 2471, 146, 12);
  g.fillStyle(0xffe7a3, 0.45).fillTriangle(925, 2478, 1034, 2478, 980, 2534);
  for (const x of [714, 1246]) {
    g.fillStyle(0xf6ce8f).fillCircle(x, 2390, 9);
    g.fillStyle(0xf6ce8f).fillTriangle(x - 16, 2390, x, 2364, x + 16, 2390);
    g.fillTriangle(x - 16, 2390, x, 2416, x + 16, 2390);
  }
  sign(scene, arcade.position.x, 2257, 'Starlight Arcade', {
    frontY: 2480,
    colour: 0x526c8f,
    fontSize: '29px',
  });
  sign(scene, arcade.position.x, 2350, 'FREE PLAY', {
    frontY: 2480,
    colour: 0x975d90,
    fontSize: '15px',
  });
}

export function createBeachTransportArt(
  scene: Phaser.Scene,
  grandFinalReady = false,
): Phaser.GameObjects.Graphics {
  const roof = createStation(scene, grandFinalReady);
  createPier(scene);
  createFerry(scene);
  createArcade(scene);
  // A life-sized sandcastle clubhouse, using the same doorway and collision footprint.
  const club = scene.add.graphics().setName('beach-cup-sandcastle').setDepth(worldDepthForY(700));
  club.fillStyle(0x9e7951, 0.24).fillEllipse(3130, 699, 390, 48);
  club.fillStyle(0xb58a55).fillRoundedRect(2940, 550, 380, 150, 15);
  club.fillStyle(0xe2b978).fillRoundedRect(2950, 557, 360, 136, 12);
  club.fillStyle(0xf0ce91).fillRoundedRect(3010, 482, 240, 208, 15);
  club.fillStyle(0xd4a365).fillRoundedRect(3010, 484, 240, 25, 7);
  for (const x of [3020, 3072, 3124, 3176, 3228]) {
    club.fillStyle(0xeed095).fillRoundedRect(x - 10, 456, 29, 44, 5);
  }
  for (const x of [2940, 3234]) {
    club.fillStyle(0xb58a55).fillRoundedRect(x, 515, 86, 185, 12);
    club.fillStyle(0xe4b978).fillRoundedRect(x + 7, 522, 72, 168, 9);
    club.fillStyle(0xf5d7a0).fillRoundedRect(x - 3, 504, 92, 29, 6);
    for (const dx of [0, 34, 68]) {
      club.fillStyle(0xf1cb8b).fillRoundedRect(x + dx - 2, 477, 21, 41, 4);
    }
    club.fillStyle(0xb58b60).fillRoundedRect(x + 33, 551, 22, 40, 10);
    club.fillStyle(0x8b715e).fillRoundedRect(x + 38, 555, 12, 34, 6);
    club.lineStyle(4, 0x99744b).lineBetween(x + 43, 478, x + 43, 425);
    club.fillStyle(0x4f9199).fillTriangle(x + 43, 425, x + 87, 439, x + 43, 452);
  }
  for (const y of [578, 642]) {
    club.lineStyle(2, 0xc29460, 0.65).lineBetween(3030, y, 3072, y);
    club.lineStyle(2, 0xc29460, 0.65).lineBetween(3188, y, 3230, y);
  }
  club.fillStyle(0xb68a59).fillRoundedRect(3077, 579, 106, 121, 40);
  club.fillStyle(0x786859).fillRoundedRect(3086, 590, 88, 110, 36);
  club.fillStyle(0x786859).fillRect(3086, 642, 88, 58);
  club.lineStyle(3, 0xf7d99b).strokeRoundedRect(3077, 579, 106, 121, 40);
  for (const x of [3050, 3210]) {
    club.fillStyle(0xffe5ba).fillCircle(x, 611, 13);
    club.lineStyle(2, 0xb88c66);
    for (const dx of [-7, 0, 7]) {
      club.lineBetween(x, 620, x + dx, 604);
    }
  }
  sign(scene, BEACH_CUP_DOOR.position.x, 539, 'Starlight Beach Cup', {
    frontY: 700,
    colour: 0x416a76,
    fontSize: '23px',
  });
  return roof;
}
