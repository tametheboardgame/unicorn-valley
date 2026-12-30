import { worldDepthForY } from './WorldDepth';
import type Phaser from 'phaser';
import type { InteriorBrush as Brush } from './InteriorPainting';
import { seeds } from './WorldScenery';
import {
  brookArt,
  bloom,
  deep,
  gleam,
  ink,
  lily,
  pebble,
  refraction,
  sedge,
  tussock,
} from './BrookWater';
export { brookArt } from './BrookWater';
import type { CrystalBrookWatercoursePoint, CrystalBrookBridgeDefinition } from './CrystalBrookMap';
import {
  CRYSTAL_BROOK_ICE_BRIDGES,
  CRYSTAL_BROOK_RIPPLE_OVERLOOK,
  CRYSTAL_BROOK_SHALLOW_STREAM_HINT,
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
  const ripple = CRYSTAL_BROOK_RIPPLE_OVERLOOK;
  place('overlook', ripple.x, ripple.y, 236, 124, overlookBank, 3.16);
  const shallows = CRYSTAL_BROOK_SHALLOW_STREAM_HINT;
  place('shallows', shallows.x, shallows.y, 194, 152, shallowStones, 3.17).setName(
    'region-world-guidance',
  );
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
    [1908, 733],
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

// Leave the middle of the shelf open, with wet shingle on the stream side
// and a higher bank of flowers behind the resident.
function overlookBank(p: Brush) {
  p.glow(116, 63, 61, '#e8ffad84');
  p.path('M31 46Q72 73 115 57Q151 42 195 60Q172 68 192 78Q162 76 144 89Q80 101 31 46', '#468d7344');
  p.path('M38 45Q82 67 102 57T184 57Q142 60 166 73Q94 101 38 45', '#cce69e8c');
  p.path('M50 56Q61 76 158 80Q99 106 50 56', '#ffe6ac91');
  for (const [x, y, r] of [
    [42, 43, 14],
    [56, 60, 11],
    [66, 74, 7],
    [76, 81, 5],
    [93, 87, 8],
    [122, 92, 4],
    [159, 80, 6],
    [182, 69, 11],
    [205, 66, 14],
  ]) {
    pebble(p, x, y, r, y % 2 === 0);
  }
  sedge(p, 31, 40, 0.72, true);
  sedge(p, 191, 63, 0.74);
  sedge(p, 210, 61, 0.51, true);
  for (const [x, y, r] of [
    [22, 39, 6],
    [38, 42, 5],
    [172, 65, 5],
    [193, 54, 8],
    [204, 60, 6],
    [143, 84, 3],
  ]) {
    p.flower(x, y, r, y % 2 === 0 ? '#fffbd6' : '#ffa3cd');
  }
}

// A submerged trail curving towards the shell. The water stays walkable.
function shallowStones(p: Brush) {
  for (const [x, y, r] of [
    [24, 74, 8],
    [50, 55, 13],
    [76, 40, 9],
    [110, 38, 15],
    [142, 53, 12],
    [162, 74, 7],
  ]) {
    p.oval(x, y + 4, r * 1.38, r * 0.75, '#11598083');
    p.oval(x, y, r, r * 0.6, '#73cccd', '#346d8a', 1.7);
    p.oval(x - 1, y - 2, r * 0.89, r * 0.43, '#d7fbe2');
    p.oval(x - 2, y - 3, r * 0.46, r * 0.19, gleam);
    p.oval(x, y + 2, r * 1.53, r * 0.79, '#86efff36', '#deffffbb', 1.6);
    p.line('#e6ffff', 1.5, x + r * 0.32, y + 2, x + r * 1.78, y + 3);
  }
  p.star(61, 47, 5);
  p.star(120, 29, 6);
  p.star(172, 70, 4);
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
    // Keep fast-water textures out of the slow eddy at the hairpin.
    if (y < 715 && Math.abs(x - CRYSTAL_BROOK_UPPER_POOL.x) < 210) continue;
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
    if (x < 250 || x > 3230 || (x > 2440 && x < 2610) || (x > 1180 && x < 1550 && y < 800))
      continue;
    const bankX = x + dx * r,
      bankY = y + dy * r - 18;
    const overlook = CRYSTAL_BROOK_RIPPLE_OVERLOOK;
    if (Math.hypot(bankX - overlook.x, bankY - overlook.y) > 105) {
      place('bloom-' + v, bankX, bankY, 196, 102, (p) => tussock(p, v), 3.14).setScale(
        0.52 + (i % 3) * 0.08,
      );
    }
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
  // The gap between the last fast riffle and the eddy is wider here
  // than the regular texture spacing. Feather the current into the bend.
  place('prism-1', upper.x + 85, upper.y + 181, 216, 144, (p) => refraction(p, 1), 3.09)
    .setRotation(1.23)
    .setScale(1.32, 1.35);
  place('spring', upper.x, upper.y, 436, 300, spring, 3.1);
  // Continue the reflections through the channel below the stepping stones.
  const tributary = CRYSTAL_BROOK_REFLECTION_FEEDER.points;
  for (let i = 1; i < tributary.length; i++) {
    const a = tributary[i - 1],
      b = tributary[i];
    place('prism-1', (a.x + b.x) / 2, (a.y + b.y) / 2, 216, 144, (p) => refraction(p, 1), 3.085)
      .setRotation(Math.atan2(b.y - a.y, b.x - a.x))
      .setScale(
        Math.hypot(b.x - a.x, b.y - a.y) / 128,
        i <= 2 || i === tributary.length - 1 ? 0.47 : 0.31,
      );
  }
  place('rill', 2512, 1410, 242, 146, rill, 3.105);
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

function rill(p: Brush) {
  // Broken caustics lead away from the main current into the little fork.
  const rand = seeds(740);
  for (let i = 0; i < 14; i++) {
    p.c.save();
    p.c.translate(rand() * 21 - 8, rand() * 15 - 10);
    p.path(
      'M222 8 C162 15 174 63 102 78 Q65 90 21 101',
      'transparent',
      i % 3 ? '#effffd48' : '#1582a53d',
      1 + rand() * 2,
    );
    p.c.restore();
  }
  for (const [x, y] of [
    [55, 65],
    [79, 61],
    [178, 92],
    [193, 86],
  ]) {
    pebble(p, x, y, 9, true);
    pebble(p, x + 10, y + 4, 6);
  }
  sedge(p, 190, 97, 0.85, true);
  sedge(p, 54, 67, 0.83);
  p.star(128, 69, 6);
  p.star(86, 96, 4);
}

function mirror(p: Brush) {
  // Fade through the inlet. A complete dark ellipse here used to dam the stream.
  const c = p.c;
  c.save();
  c.translate(159, 87);
  c.scale(1, 0.48);
  const sky = c.createRadialGradient(-28, -21, 8, 0, 0, 144);
  sky.addColorStop(0, '#5eaecb');
  sky.addColorStop(0.42, '#328bb9');
  sky.addColorStop(0.78, '#54c8df');
  sky.addColorStop(1, '#52d6ce00');
  p.oval(0, 0, 144, 144, sky);
  c.restore();
  p.glow(139, 70, 53, '#fff7a37e');
  p.oval(139, 70, 28, 19, '#fff5b680');
  for (let i = 0; i < 9; i++) {
    const x = 78 + i * 17,
      y = 37 + Math.abs(i - 4) * 4;
    p.path('M' + x + ' ' + y + 'l13 2l-4 ' + (18 + 11 * Math.cos(i)) + 'Z', '#17356251');
  }
  const rand = seeds(142);
  for (let i = 0; i < 28; i++) {
    const x = 64 + rand() * 154,
      y = 47 + rand() * 75;
    p.line('#f0fff598', 1 + rand(), x, y, x + 8, y - 1, x + 14 + rand() * 18, y + 1);
  }
  for (const [x, y, r] of [
    [56, 42, 13],
    [69, 37, 10],
    [86, 30, 6],
    [132, 15, 9],
    [181, 12, 15],
    [202, 14, 10],
    [277, 127, 12],
    [259, 143, 14],
    [232, 154, 7],
    [88, 147, 8],
    [55, 135, 12],
    [40, 127, 6],
  ])
    pebble(p, x, y, r);
  pebble(p, 268, 23, 14, true);
  pebble(p, 283, 19, 9);
  sedge(p, 260, 25, 0.71, true);
  sedge(p, 62, 51, 0.86);
  sedge(p, 268, 142, 1, true);
  sedge(p, 79, 145, 0.75);
  p.flower(254, 137, 9, bloom[1]);
  p.flower(73, 45, 7, bloom[0]);
  p.path(
    'M294 30Q259 61 217 69M283 56Q269 67 242 71M87 121Q137 145 204 132',
    'transparent',
    '#c3ffffba',
    2.5,
  );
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
  const c = p.c;
  c.save();
  c.translate(218, 145);
  c.scale(1, 0.72);
  const g = c.createRadialGradient(0, 0, 6, 0, 0, 194);
  g.addColorStop(0, '#205097');
  g.addColorStop(0.44, '#237fb8');
  g.addColorStop(0.76, '#3cc4d1');
  g.addColorStop(1, '#7effde00');
  p.oval(0, 0, 194, 194, g);
  c.restore();
  const rand = seeds(890);
  for (let i = 0; i < 7; i++) {
    const r = 164 - i * 19;
    c.beginPath();
    c.ellipse(215, 145, r, r * 0.54, -0.055, 0.48 + rand() * 0.4, 4.75 + rand() * 1.8);
    c.strokeStyle = i % 2 ? '#cbfffa59' : '#9efaff3a';
    c.lineWidth = 2.5;
    c.stroke();
  }
  for (let i = 0; i < 9; i++) {
    c.save();
    c.translate(rand() * 32, rand() * 16);
    p.path(
      'M325 266 C309 197 251 207 207 206 S101 197 57 254',
      'transparent',
      i % 3 ? '#e2fffa44' : '#1e98ab75',
      1.8,
    );
    c.restore();
  }
  for (const [x, y, r] of [
    [53, 94, 14],
    [70, 72, 10],
    [201, 24, 12],
    [225, 18, 19],
    [249, 24, 11],
    [375, 90, 17],
    [386, 109, 10],
    [167, 294, 12],
    [193, 290, 14],
    [210, 293, 10],
  ])
    pebble(p, x, y, r, true);
  sedge(p, 64, 90, 0.92);
  sedge(p, 369, 92, 0.92, true);
  sedge(p, 180, 290, 1);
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
