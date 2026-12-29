import { worldDepthForY } from './WorldDepth';
import type Phaser from 'phaser';
import type { InteriorBrush as Brush } from './InteriorPainting';
import { scenery, seeds } from './WorldScenery';
import type { CrystalBrookWatercoursePoint, CrystalBrookBridgeDefinition } from './CrystalBrookMap';
import {
  CRYSTAL_BROOK_ICE_BRIDGES,
  CRYSTAL_BROOK_UPPER_POOL,
  CRYSTAL_BROOK_REFLECTION_POOL,
  CRYSTAL_BROOK_WATERFALL_PRESENTATION,
  CRYSTAL_BROOK_PEBBLE_STACK,
  CRYSTAL_BROOK_SINGING_CRYSTALS,
  CRYSTAL_BROOK_REFLECTION_FEEDER,
  CRYSTAL_BROOK_CRYSTALARIUM_NURSERY,
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
  CRYSTAL_BROOK_SHELL_SPARKLE,
} from './CrystalBrookMap';

const ink = '#234559',
  gleam = '#ffffdb',
  deep = '#16535a';
const bloom = ['#ffe992', '#ffa6cf', '#dfc4ff', '#feffeb'];
export const brookArt = (scene: Phaser.Scene) => scenery(scene, 'brook-art:bank');

function sedge(p: Brush, x: number, y: number, size: number, blue = false) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  for (let i = -2; i <= 2; i++) {
    c.save();
    c.rotate(i * 0.55);
    c.scale(1, 1 - 0.11 * Math.abs(i));
    p.path('M0 2 Q-15 -11 -3 -34 Q10 -19 0 2', blue ? '#25989a' : '#569c64', deep, 2.5);
    p.path('M-1 -2 Q-6 -12 -3 -31 Q7 -21 -1 -2', blue ? '#71dec0' : '#badd71');
    p.line('#edfeb2', 1.3, -2, -8, -3, -23);
    c.restore();
  }
  c.restore();
}

function pebble(p: Brush, x: number, y: number, r: number, light = false) {
  p.oval(x, y + 2, r, r * 0.64, '#19415380');
  p.oval(x, y, r, r * 0.61, light ? '#adbfba' : '#5f8791', ink, 1.8);
  p.oval(x - r * 0.18, y - r * 0.22, r * 0.63, r * 0.28, light ? '#fff2d4' : '#9ecac2');
}

function tussock(p: Brush, v: number) {
  const rand = seeds(437 + v);
  p.oval(98, 76, 95, 22, '#18485844');
  for (let i = 0; i < 9; i++) {
    const x = 23 + i * 19,
      y = 76 - Math.sin(i * 0.45) * 20;
    p.oval(x, y, 21, 16, i % 2 ? '#367f61' : '#266961');
  }
  for (let i = 0; i < 7; i++) {
    const x = 28 + i * 23,
      y = 75 + rand() * 9;
    sedge(p, x, y, 0.56 + rand() * 0.63, v % 2 === 0);
    if (v === 0 || v === 3) {
      const t = 13 + rand() * 28;
      p.line(deep, 3, x + 2, y - 15, x, y - t - 22);
      p.oval(x, y - t - 24, 4, 10, '#934745', ink, 2);
      p.line('#ffbd68', 2, x - 1, y - t - 30, x - 1, y - t - 25);
    }
    if (i % 2 === 0) pebble(p, x + 6, y, 7 + rand() * 6, i % 4 === 0);
    else p.flower(x, y - 23, 9 + rand() * 4, bloom[v]);
    p.flower(x - 8, y - 9, 5, bloom[(v + 1) % 4]);
  }
}

function lily(p: Brush) {
  for (const [x, y, r] of [
    [29, 49, 18],
    [92, 29, 23],
    [55, 54, 28],
  ]) {
    p.oval(x, y + 3, r + 4, r * 0.56, '#15658899');
    p.oval(x, y + 1, r, r * 0.52, '#2f8e74', deep, 2);
    p.oval(x, y - 2, r * 0.92, r * 0.45, '#8ccf76');
    p.line('#c3e982', 2, x - r * 0.8, y - 3, x, y, x + r * 0.52, y - 7);
  }
  for (let i = -3; i <= 3; i++) {
    p.oval(55 + i * 5, 36 + Math.abs(i) * 2, 6, 16, '#ffacd4', '#a44c86', 1.8, i * 0.39);
    p.oval(55 + i * 5, 34 + Math.abs(i) * 3, 4, 11, '#ffe6ed', undefined, 0, i * 0.39);
  }
  p.oval(55, 49, 10, 5, '#ffd66c', '#df7c68', 2);
  p.line('#e1ffff', 2, 13, 64, 32, 65, 43, 64);
  p.line('#e1ffff', 2, 90, 55, 104, 55);
}

function ground(p: Brush, v: number) {
  const rand = seeds(2379 + v);
  for (let i = 0; i < 120; i++) {
    const x = 16 + rand() * 368,
      y = 11 + rand() * 378;
    p.oval(
      x,
      y,
      rand() * 14 + 2,
      2 + rand() * 6,
      i % 2 ? '#073d5424' : '#e0ff8a22',
      undefined,
      0,
      rand() - 0.5,
    );
    if (i % 4 === 0) {
      p.line('#245f5470', 2, x - 6, y - 3, x, y + 2, x + 3, y - 5);
      p.line('#e5ff98aa', 1.8, x, y + 1, x - 3, y - 7);
    }
    if (i % 9 === 0) p.flower(x - 6, y - 4, 3.8, bloom[i % 4]);
  }
  p.glow(198, 180, 165, '#f6ff9f2a');
}

export function brookBanks(scene: Phaser.Scene) {
  const place = brookArt(scene);
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 9; i++) {
      const v = (i + j) % 2;
      place(
        'clover-' + v,
        200 + 400 * i,
        200 + 400 * j,
        400,
        400,
        (p) => ground(p, v),
        1.86,
      ).setFlip(i % 3 === 1, j % 3 === 2);
    }
  const bed = CRYSTAL_BROOK_CRYSTALARIUM_NURSERY,
    door = CRYSTAL_BROOK_GROTTO_THRESHOLD.position;
  place('nursery', bed.x, bed.y - 16, 300, 164, nursery, 3.3);
  place('keystone', door.x, door.y - 189, 342, 150, grottoCrown, worldDepthForY(door.y, -0.61));
  const shell = CRYSTAL_BROOK_SHELL_SPARKLE;
  place(
    'pearls',
    shell.x,
    shell.y - 6,
    104,
    66,
    (p) => {
      p.oval(54, 47, 48, 13, '#20577177');
      sedge(p, 29, 45, 0.86, true);
      for (let j = -3; j <= 3; j++)
        p.oval(55 + j * 5, 34 + Math.abs(j) * 2.4, 6, 17, '#edaa9a', ink, 1.6, j * 0.34);
      p.oval(55, 46, 18, 7, '#ffdda8', ink, 2);
      p.oval(55, 40, 8, 8, '#fffaed', '#835a88', 2);
      pebble(p, 79, 48, 13);
      pebble(p, 33, 48, 10, true);
    },
    3.25,
  );
  const cairn = CRYSTAL_BROOK_PEBBLE_STACK,
    song = CRYSTAL_BROOK_SINGING_CRYSTALS;
  place(
    'cairn',
    cairn.x,
    cairn.y - 18,
    92,
    80,
    (p) => {
      p.oval(46, 64, 42, 11, '#58434260');
      pebble(p, 43, 56, 24, true);
      pebble(p, 47, 38, 19);
      pebble(p, 45, 21, 13, true);
      p.star(63, 20, 6);
    },
    3.25,
  );
  place(
    'chimes',
    song.x + 33,
    song.y - 24,
    94,
    90,
    (p) => {
      for (let i = 0; i < 3; i++) {
        facets(p, 25 + i * 23, 74, i === 1 ? 69 : 48, (i - 1) * 0.23, i);
        pebble(p, 24 + i * 23, 75, 12);
      }
    },
    3.26,
  );
  // Low, passable banks. Keep the activity pockets, collectibles and approaches clear.
  for (const [i, [x, y]] of [
    [338, 1260],
    [593, 1304],
    [840, 1435],
    [1060, 1625],
    [432, 1587],
    [290, 1840],
    [635, 1920],
    [887, 1804],
    [1210, 1950],
    [1390, 1704],
    [1554, 1876],
    [1435, 1530],
    [1120, 1194],
    [1290, 1015],
    [1450, 1111],
    [1720, 1210],
    [1910, 1280],
    [2135, 1305],
    [1612, 1580],
    [1980, 1980],
    [2230, 1550],
    [2510, 1500],
    [2546, 1700],
    [2770, 1830],
    [3000, 2010],
    [3220, 1900],
    [3020, 1640],
    [2970, 1480],
    [3020, 1230],
    [3270, 1080],
    [2550, 495],
    [2380, 704],
    [2310, 910],
    [2000, 927],
    [1825, 770],
    [1510, 385],
    [2180, 426],
    [1920, 354],
    [770, 472],
    [440, 417],
    [315, 745],
    [802, 840],
    [982, 732],
    [2985, 397],
    [3120, 508],
    [2150, 630],
  ].entries()) {
    const v = i % 4;
    place('bloom-' + v, x, y, 196, 102, (p) => tussock(p, v), 2.45)
      .setFlipX(i % 3 === 0)
      .setScale(0.59 + ((i * 7) % 9) * 0.065);
  }
}

function current(p: Brush, v: number) {
  const rand = seeds(176 + v);
  for (let i = 0; i < 17; i++) {
    const x = 5 + rand() * 82,
      y = 5 + rand() * 45;
    p.line(
      i % 3 ? '#c8fffc6e' : '#0e669881',
      2 + rand() * 2,
      x,
      y,
      x + 11,
      y + rand() * 4 - 2,
      x + 22 + rand() * 25,
      y - 1,
    );
  }
  p.line('#dafff7', 2, 27, 21, 47, 23, 56, 19, 70, 20);
  p.oval(93, 35, 4, 3, '#35c7d0', '#cbfff4', 1.8);
  p.star(76, 17, 5);
}

export function brookCurrent(scene: Phaser.Scene, points: readonly CrystalBrookWatercoursePoint[]) {
  const place = brookArt(scene);
  // Follow the actual channel normals. No second map and no update-loop draws.
  for (let i = 3; i < points.length - 2; i += 5) {
    const { x, y, outerWidth } = points[i],
      next = points[i + 1];
    const angle = Math.atan2(next.y - y, next.x - x);
    place('prism-' + (i % 3), x, y, 216, 144, (p) => refraction(p, i % 3), 3.09)
      .setRotation(angle)
      .setScale(1.08, outerWidth / 147);
    place('foam-' + (i % 2), x, y, 160, 60, (p) => current(p, i % 2), 3.13).setRotation(angle);
    if (CRYSTAL_BROOK_ICE_BRIDGES.some((b) => Math.hypot(b.centre.x - x, b.centre.y - y) < 131))
      continue;
    const side = i % 2 ? 1 : -1;
    const dx = -Math.sin(angle) * side,
      dy = Math.cos(angle) * side;
    const r = outerWidth / 2;
    const v = i % 4;
    if (x < 250 || x > 3230) continue;
    place('bloom-' + v, x + dx * r, y + dy * r - 18, 196, 102, (p) => tussock(p, v), 3.14).setScale(
      0.52 + (i % 3) * 0.08,
    );
    if (i % 3 === 0)
      place('lotus', x - dx * r * 0.56, y - dy * r * 0.56 - 7, 120, 76, lily, 3.15).setScale(
        0.65 + (i % 4) * 0.08,
      );
    place(
      'shingle',
      x - dx * r,
      y - dy * r,
      122,
      52,
      (p) => {
        for (let k = 0; k < 7; k++)
          pebble(p, 12 + 16 * k, 27 + Math.sin(k * 2) * 9, 6 + (k % 4) * 2, k % 2 === 0);
        sedge(p, 54, 33, 0.65, true);
      },
      3.14,
    )
      .setScale(0.78)
      .setFlipX(side > 0);
  }
  const upper = CRYSTAL_BROOK_UPPER_POOL;
  place('spring', upper.x, upper.y, 436, 300, spring, 3.1);
  // Continue the reflections through the channel below the stepping stones.
  const tributary = CRYSTAL_BROOK_REFLECTION_FEEDER.points;
  for (let i = 2; i < tributary.length; i++) {
    const a = tributary[i - 1],
      b = tributary[i];
    place('prism-1', (a.x + b.x) / 2, (a.y + b.y) / 2, 216, 144, (p) => refraction(p, 1), 2.995)
      .setRotation(Math.atan2(b.y - a.y, b.x - a.x))
      .setScale(Math.hypot(b.x - a.x, b.y - a.y) / 138, 0.31);
  }
  const pool = CRYSTAL_BROOK_REFLECTION_POOL,
    falls = CRYSTAL_BROOK_WATERFALL_PRESENTATION;
  place('sky-mirror', pool.x, pool.y, 338, 174, mirror, 3.11);
  place('falls', falls.x, falls.y, 286, 242, cascade, 3.24).setName(
    'crystal-brook:upstream-cascade',
  );
  for (const [x, y] of [
    [1280, 555],
    [1460, 600],
    [2830, 1220],
    [1690, 1660],
    [1856, 1700],
  ])
    place('lotus', x, y, 120, 76, lily, 3.16).setScale(0.88);
}

export function iceBridge(scene: Phaser.Scene, b: CrystalBrookBridgeDefinition) {
  const length = b.length,
    w = length + 52,
    h = b.deckWidth + 74;
  return brookArt(scene)(
    'ice-' + b.id,
    b.centre.x,
    b.centre.y,
    w,
    h,
    (p) => {
      const cy = h / 2;
      p.box(14, 36, length + 24, 110, 37, '#14385255');
      p.box(17, 27, length + 18, 111, 33, '#407888', ink, 5);
      for (let i = 0; i < 9; i++) {
        const x = 23 + (i * (length + 6)) / 9;
        p.box(
          x,
          35,
          (length + 6) / 9,
          95,
          8,
          p.gradient(35, 130, '#e4ffff', '#74e2ed', '#87c4ed', '#e4ffff'),
          '#417c9f',
          2.6,
        );
        p.line('#fffde6b0', 2, x + 9, 92, x + 25, 65);
        p.line('#ffffffa8', 2, x + 8, 110, x + 24, 83);
      }
      for (const y of [36, cy + 47]) {
        p.box(20, y - 6, length + 12, 12, 6, '#eebc6b', ink, 3);
        p.line(gleam, 2, 23, y - 2, length + 26, y - 2);
        for (let k = 0; k <= 6; k++) {
          const x = 26 + (k * length) / 6;
          p.oval(x, y + 2, 14, 9, '#ae784a', ink, 2.6);
          p.oval(x, y - 1, 13, 7, '#ffda77', ink, 2);
          p.c.save();
          p.c.translate(x, y - 1);
          p.c.scale(1, y < cy ? 1 : -1);
          p.path('M-10 -10 L0 -28 L10 -10 L7 0 L-6 0Z', k % 2 ? '#bd9cee' : '#74e5f0', ink, 2.6);
          p.path('M-8 -10 L0 -25 L-2 -4Z', gleam);
          p.c.restore();
        }
      }
      p.oval(w / 2, cy, 22, 22, '#347eab', '#fff5bd', 4);
      p.star(w / 2, cy, 15, gleam);
    },
    3.5,
  )
    .setAngle(b.angle)
    .setName('crystal-brook:ice-bridge:' + b.id);
}

function facets(p: Brush, x: number, y: number, h: number, angle: number, v: number) {
  const c = p.c;
  const [shade, face, light] = [
    ['#315fa2', '#42cbe3', '#96fff1'],
    ['#674aa7', '#a395ff', '#ffd9fc'],
    ['#216582', '#43d8be', '#cbffd2'],
    ['#8e4997', '#f38ee5', '#fce4ff'],
    ['#296795', '#7aefbd', '#ffffbf'],
  ][v];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(h / 132, h / 132);
  p.path(
    'M-22 0 L-28 -93 L-4 -132 L25 -99 L20 0Z',
    p.gradient(-132, 0, light, face, shade),
    ink,
    4,
  );
  p.path('M-25 -92 L-11 -80 L-3 -127Z', gleam);
  p.path('M-11 -80 L6 -93 L-3 -127 L23 -98 L7 -81Z', light);
  p.path('M8 -85 L22 -97 L18 -3 L8 -2Z', shade);
  p.path('M-23 -89 L-11 -80 L-12 -8Z', light);
  p.line('#ffffece0', 2.4, -23, -92, -10, -80, 7, -87, 19, -99);
  p.line('#ffffece0', 2, -10, -79, -10, -39);
  p.path('M-8 -37 L5 -65 L4 -45 L-8 -22Z', '#ffffff70');
  p.star(-10, -81, 6, gleam);
  c.restore();
}

export function jewelGarden(p: Brush, v: number) {
  p.glow(130, 122, 119, ['#90fcff78', '#d2bbff78', '#8dffda78', '#ffb2ff78', '#ffffc078'][v]);
  p.oval(132, 193, 117, 23, '#10345265');
  p.path('M23 188 L45 162 L101 155 L201 162 L239 191 L207 204 L55 202Z', '#446579', ink, 4);
  p.path('M25 186 L45 162 L101 155 L201 162 L226 180 L162 189 L99 182Z', '#819f99');
  sedge(p, 50, 179, 1.26);
  sedge(p, 204, 176, 1.14, true);
  facets(p, 150, 174, 158 + v * 4, 0.14, v);
  facets(p, 95, 177, 111, -0.36, v);
  facets(p, 174, 183, 82, 0.47, v);
  facets(p, 119, 184, 117, -0.08, (v + 2) % 5);
  for (let k = 0; k < 9; k++)
    pebble(p, 62 + 17 * k, 191 - Math.cos(k * 0.8) * 6, 9 + (k % 4), k % 3 === 0);
  sedge(p, 72, 189, 0.8, true);
  sedge(p, 151, 198, 0.63);
  sedge(p, 206, 191, 0.9);
  for (let i = 0; i < 7; i++)
    p.flower(53 + 25 * i, 187 + Math.sin(i * 3.4) * 8, i % 2 ? 5 : 8, bloom[(i + v) % 4]);
  p.star(80, 73, 9);
  p.star(192, 43, 6);
}

// Feather each repeat in the direction of flow, so successive sections blend
// around bends instead of stamping a visible seam across the river.
function refraction(p: Brush, v: number) {
  const c = p.c,
    r = seeds(400 + v);
  p.box(
    0,
    0,
    216,
    144,
    0,
    p.gradient(
      0,
      144,
      '#337b8000',
      '#a3ffe3',
      '#55efe5',
      '#289ec6',
      '#1e73b5',
      '#40dae2',
      '#9cffe8',
      '#37a9bc00',
    ),
  );
  for (let j = 0; j < 5; j++) {
    for (let i = -1; i < 6; i++) {
      const x = i * 41 + r() * 17,
        y = 13 + j * 22 + r() * 15;
      p.path(
        'M' + x + ' ' + y + ' l22 -7 l19 8 l-12 11 l-21 2Z',
        j % 2 ? '#7affef33' : '#e3fff026',
        '#c2ffff35',
        1.8,
      );
    }
  }
  for (let i = 0; i < 53; i++) {
    const x = r() * 214,
      y = 5 + r() * 134;
    p.oval(
      x,
      y,
      5 + r() * 18,
      1 + r() * 3,
      i % 3 ? '#c9fff452' : '#14689933',
      undefined,
      0,
      r() * 0.38 - 0.19,
    );
  }
  for (const y of [19, 122]) {
    for (let i = 0; i < 10; i++) {
      const x = 23 + r() * 160;
      p.oval(x, y + r() * 10 - 5, 1 + r() * 2.4, 1 + r() * 2, '#edffea');
    }
  }
  c.globalCompositeOperation = 'destination-in';
  const fade = c.createLinearGradient(0, 0, 216, 0);
  for (const [i, a] of [0, 0.45, 0.89, 1, 0.89, 0.45, 0].entries())
    fade.addColorStop(i / 6, 'rgba(0,0,0,' + a + ')');
  c.fillStyle = fade;
  c.fillRect(0, 0, 216, 144);
}

function mirror(p: Brush) {
  p.oval(169, 87, 166, 79, '#165465');
  p.oval(169, 85, 159, 74, p.gradient(12, 161, '#185b87', '#2c95c3', '#59e4db', '#b4ffed'));
  p.oval(149, 71, 54, 34, '#cfffea40');
  p.oval(149, 70, 38, 26, '#fffacc59');
  for (let i = 0; i < 9; i++) {
    const x = 75 + i * 22;
    p.path('M' + x + ' 38 l14 -6 l-3 39Z', '#17356243');
  }
  for (let i = 0; i < 21; i++) {
    const x = 50 + ((i * 27) % 184),
      y = 36 + ((i * 17) % 93);
    p.line('#f0fff598', 2, x, y, x + 23, y - 1, x + 43, y + 1);
  }
  p.star(145, 75, 9);
  p.star(197, 53, 6);
}

function cascade(p: Brush) {
  p.oval(144, 193, 124, 39, '#2d8999');
  for (let i = 0; i < 6; i++) {
    const x = 56 + i * 35,
      y = 145 + Math.cos(i * 1.2) * 24;
    p.box(x - 27, y - 97, 58, 133, 23, p.gradient(40, 185, '#548888', '#2c4860'), ink, 4);
    sedge(p, x, y - 80, 1.1, i % 2 === 1);
  }
  for (const x of [54, 222]) facets(p, x, 148, 92, x < 100 ? -0.24 : 0.21, 0);
  p.path(
    'M80 78 Q149 55 200 75 Q193 162 230 185 Q147 224 57 185 Q98 137 80 78Z',
    p.gradient(72, 196, '#c9fff7', '#51e4fa', '#4c9ad9', '#a3fff5'),
    deep,
    4,
  );
  for (let i = 0; i < 10; i++) {
    const x = 89 + i * 11;
    p.line(
      i % 3 ? '#eaffff9c' : '#238ecf9c',
      i % 3 ? 4 : 8,
      x,
      77,
      x,
      109,
      x + (x - 138) * 0.31,
      178 - (i % 3) * 18,
    );
  }
  p.oval(141, 73, 60, 8, '#bcfcf7');
  p.line('#f0fff5', 3, 94, 73, 152, 70, 186, 74);
  for (let i = 0; i < 17; i++) {
    p.oval(
      61 + i * 10,
      186 + Math.sin(i * 1.2) * 10,
      13,
      10 + (i % 6),
      i % 2 ? '#f4fffe' : '#bdfff1',
    );
  }
  for (const x of [42, 234]) {
    pebble(p, x, 185, 22);
    sedge(p, x, 186, 1.1);
    p.flower(x, 164, 10, bloom[3]);
  }
  for (let i = 0; i < 8; i++) p.star(50 + i * 26, 107 + Math.sin(i * 1.71) * 40, 5 + (i % 4));
  p.line('#e6fff1', 3, 90, 212, 144, 215, 205, 210);
}

function spring(p: Brush) {
  p.oval(218, 150, 211, 142, p.gradient(8, 289, '#235671', '#50d7ca', '#48bace', '#2f92b500'));
  for (let j = 0; j < 6; j++) {
    p.oval(218, 140, 190 - j * 23, 107 - j * 12, j % 2 ? '#2679b63f' : '#aeffff1c', '#b4ffff49', 2);
  }
  p.oval(222, 154, 110, 43, '#165ca460');
  for (let i = 0; i < 26; i++) {
    const x = 99 + ((i * 43) % 216),
      y = 75 + ((i * 25) % 119);
    p.line('#d2fff79e', 2, x, y, x + 12, y + 1, x + 32, y - 2);
  }
  for (const [x, y, r] of [
    [102, 58, 22],
    [134, 40, 25],
    [165, 37, 15],
    [286, 40, 24],
    [309, 52, 18],
    [330, 58, 13],
  ])
    pebble(p, x, y, r);
  for (const x of [122, 318]) {
    sedge(p, x, 56, 1.2);
    p.flower(x, 43, 11, bloom[1]);
  }
  p.star(184, 104, 11);
  p.star(231, 86, 6);
}

function roadside(p: Brush, v: number) {
  const r = seeds(13 + v);
  for (let i = 0; i < 17; i++) {
    const x = 7 + r() * 114,
      y = 6 + r() * 25;
    p.oval(x, y, 2 + r() * 6, 2, i % 3 ? '#a66b495a' : '#ffe6af');
  }
  for (let j = 0; j < 4; j++) {
    const x = 16 + j * 30,
      y = 41 + r() * 7;
    p.oval(x, y, 14, 7, '#376e53');
    p.oval(x - 3, y - 3, 10, 5, '#86b846');
    if (j === v) p.flower(x, y - 3, 7, bloom[v]);
  }
}

export function pathShoulder(
  scene: Phaser.Scene,
  x: number,
  y: number,
  angle: number,
  width: number,
  index: number,
) {
  if (Math.hypot(x - 2490, y - 1060) < 86 || Math.hypot(x - 2070, y - 1380) < 80) return;
  const side = index % 2 ? 1 : -1,
    offset = side * (width * 0.5 - 2);
  const v = index % 4;
  brookArt(scene)(
    'verge-' + v,
    x - Math.sin(angle) * offset,
    y + Math.cos(angle) * offset,
    132,
    58,
    (p) => roadside(p, v),
    2.89,
  )
    .setRotation(angle)
    .setFlipY(side < 0)
    .setScale(0.79);
}

function nursery(p: Brush) {
  // The five sockets line up with the existing saved restoration stages.
  p.oval(150, 121, 141, 38, '#194d5466');
  p.oval(150, 102, 124, 45, '#497590', ink, 4);
  p.oval(150, 96, 118, 42, '#80e4da', ink, 3);
  p.oval(150, 95, 98, 30, '#357f9a', '#fff5c4', 3);
  for (const x of [54, 246]) {
    p.box(x - 11, 34, 22, 67, 6, '#457290', ink, 4);
    p.box(x - 17, 43, 34, 11, 5, '#efaf5e', ink, 3);
    facets(p, x, 43, 38, 0, 2);
    p.foliage(x, 116, 34, '#ffd6da');
  }
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI) / 4;
    p.oval(150 - Math.cos(angle) * 52, 84 - Math.sin(angle) * 32, 16, 9, '#284163', '#ffdd75', 3);
  }
  p.oval(150, 114, 23, 13, '#38609a', gleam, 3);
  p.star(150, 114, 11);
  for (const x of [92, 208]) p.star(x, 89, 7);
}

function grottoCrown(p: Brush) {
  for (let i = 0; i < 15; i++) {
    const x = 22 + i * 20,
      y = 81 - Math.sin((i * Math.PI) / 14) * 46;
    const length = ((i * 23) % 39) + 16;
    p.line('#355272', 3, x, y, x, y + length);
    p.oval(x, y + length, 4, 7, '#8ce9ed', ink, 2);
    p.oval(x - 1, y + length - 2, 2, 3, '#ebffea');
    p.foliage(x, y, 19, i % 3 ? '#daacff' : '#ffdfa6');
  }
  p.path('M115 51 L170 19 L216 51 L170 97Z', '#65478e', ink, 5);
  p.path('M126 51 L170 26 L206 51 L170 87Z', '#265573', '#ffdf94', 4);
  p.star(170, 55, 21, '#7dfeff');
  p.star(170, 55, 11, gleam);
}
