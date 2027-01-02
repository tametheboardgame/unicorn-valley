import { scenery, seeds } from './WorldScenery';
export { seeds } from './WorldScenery';
import type Phaser from 'phaser';
import { cream, honey, type InteriorBrush as Brush } from './InteriorPainting';
import { worldDepthForY } from './WorldDepth';

const ink = '#183f42',
  bark = '#472b34',
  mint = '#c4faca',
  light = '#fff5af';
const leaves = ['#1b5952', '#267663', '#489559', '#8aba57', '#b7d960'];
const berries = ['#fda893', '#97def9', '#f8c5fc', '#fff2a1'];

// Repeated leaves, trees and mushroom clusters reuse textures within one scene.
// Rebuilding the quest decorations replaces their images, never the shared source.
export function woodPiece(
  scene: Phaser.Scene,
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  draw: (p: Brush) => void,
  depth = 3.3,
) {
  return scenery(scene, 'woodland:' + scene.scene.key)(id, x, y, w, h, draw, depth);
}
export function sprig(p: Brush, x: number, y: number, r: number, angle: number = 0, colour = mint) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r / 45, r / 45);
  p.path('M0 2 Q-1 -26 14 -46', 'transparent', ink, 4);
  p.path('M0 2 Q-1 -26 14 -46', 'transparent', colour, 1.8);
  for (let i = 0; i < 5; i++) {
    const a = i * i * 0.55,
      b = -7 - i * 8;
    for (const d of [-1, 1]) {
      p.oval(
        a + d * (10 - i),
        b,
        13 - i * 1.3,
        4 - i * 0.29,
        d === 1 ? colour : '#71bf7c',
        ink,
        1.2,
        -d * 0.55,
      );
    }
  }
  p.oval(15, -47, 4, 9, colour, ink, 1.3, 0.46);
  c.restore();
}
export function mushroom(p: Brush, x: number, y: number, s: number, variant = 0) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const [a, b] = [
    ['#8f77ef', '#acf7ff'],
    ['#3656b7', '#7ef3ec'],
    ['#d4557a', '#ffb07f'],
    ['#8b56ba', '#ffc4f6'],
  ][variant % 4];
  p.oval(3, 1, 31, 7, '#0c303c55');
  p.glow(0, -34, 62, b + '73');
  p.path(
    'M-7 -31 Q-4 -17 -11 -5 Q-11 4 4 1 Q16 0 10 -8 Q4 -22 9 -30Z',
    p.gradient(-30, 0, '#96b3d4', cream, '#f5d99e'),
    ink,
    2.5,
  );
  p.oval(0, -26, 32, 9, cream, ink, 3);
  for (let i = -2; i < 3; i++) p.line('#c08d8f', 1.6, i * 6, -30, i * 11, -22);
  p.path(
    'M-33 -27 Q-24 -55 -7 -56 Q13 -63 34 -28 Q36 -18 5 -23 Q-31 -20 -33 -27Z',
    p.gradient(-57, -20, b, a),
    ink,
    3,
  );
  p.path('M-26 -30 Q-12 -33 27 -28', 'transparent', b, 3);
  for (const [u, v, r] of [
    [-12, -44, 5],
    [8, -49, 3],
    [17, -36, 4],
    [-21, -34, 2],
    [0, -38, 2],
  ])
    p.oval(u, v, r, r * 0.8, '#ffffed');
  c.restore();
}
export function lamp(p: Brush, x: number, y: number, size: number) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  p.glow(0, 0, 79, '#ffdd687a');
  p.glow(0, 0, 38, '#ffdb5a');
  p.oval(0, -28, 6, 8, 'transparent', bark, 3);
  p.path(
    'M-17 -14 L-13 15 L0 25 L13 15 L17 -14Z',
    p.gradient(-14, 23, '#ffe779', '#fffacc', '#ff9e39'),
    bark,
    3,
  );
  p.path('M-23 -12 Q-9 -21 -6 -27 H6 Q9 -21 23 -12Z M-14 17 H14 L0 30Z', '#a95a38', bark, 3);
  p.line(honey, 3, -15, -16, 15, -16);
  p.line('#c87a32', 2, -8, -12, -5, 17, 5, 17, 8, -12);
  p.star(0, 1, 9, '#fff');
  c.restore();
}
function canopy(p: Brush, x: number, y: number, r: number, accent: boolean, seed: number) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.scale(r / 90, r / 90);
  const colours = accent ? ['#174955', '#176461', '#25877a', '#59af84', '#99d782'] : leaves;
  const rnd = seeds(seed);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7;
    p.oval(Math.cos(a) * 62, Math.sin(a) * 42, 33, 29, colours[0], ink, 4);
  }
  p.oval(0, -4, 88, 60, colours[0]);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      d = Math.sqrt(i / 24) * 0.93;
    const u = Math.cos(a) * 70 * d,
      v = Math.sin(a) * 48 * d;
    p.oval(u, v - 12, 25 + rnd() * 6, 23, colours[1 + (v < 8 ? 1 : 0)]);
    p.oval(u - 4, v - 23, 18, 11, colours[v < 0 ? 3 : 2], undefined, 0, -0.38);
  }
  for (let i = 0; i < 36; i++) {
    const x = rnd() * 137 - 68,
      y = rnd() * 69 - 61;
    p.oval(
      x,
      y,
      4 + rnd() * 6,
      3.6,
      colours[i % 3 === 0 ? 4 : 3],
      undefined,
      0,
      i % 2 ? -0.7 : 0.7,
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = rnd() * 118 - 59,
      b = rnd() * 60 - 36;
    p.oval(a, b, 4, 4, accent ? '#9deff1' : '#ffe289');
    p.oval(a - 1, b - 1, 1.5, 1.5, cream);
  }
  c.restore();
}
function treeArt(p: Brush, v: number) {
  p.oval(213, 328, 122, 23, '#102b3d70');
  p.oval(206, 326, 92, 16, '#315348');
  p.path(
    'M108 328 Q164 300 162 238 Q158 199 89 163 Q78 136 105 135 Q173 170 184 194 L198 87 L247 87 L228 211 Q292 182 300 135 L334 143 Q331 220 244 240 Q234 312 293 325 Q264 336 232 323 Q246 349 226 343 L202 328 L165 342 Q156 337 171 318 Q135 338 108 328Z',
    p.gradient(150, 350, '#382539', '#8f4e3c', '#a56840'),
    bark,
    5,
  );
  for (const d of [
    'M145 321 Q193 297 179 212 L125 166',
    'M181 329 Q218 286 190 259 Q180 243 201 190',
    'M246 321 Q211 291 225 235 Q289 207 307 172',
    'M218 328 Q191 319 214 280',
  ])
    p.path(d, 'transparent', '#5d3440', 5);
  p.path(
    'M154 308 Q178 286 172 244 M231 313 Q215 290 232 251 M206 227 Q197 216 206 195',
    'transparent',
    '#d09156',
    5,
  );
  p.oval(205, 265, 18, 25, '#60353d', '#cd8752', 4, 0.21);
  p.oval(204, 265, 10, 17, '#442835', '#3e2831', 3, 0.25);
  if (v % 2 === 1) {
    p.line(bark, 3, 299, 167, 299, 215);
    lamp(p, 299, 237, 0.84);
  } else {
    for (const [x, y] of [
      [165, 273],
      [153, 287],
      [238, 292],
    ]) {
      p.oval(x, y, 15, 6, cream, bark, 2);
      p.oval(x, y - 4, 16, 6, '#ee9756', bark, 2);
    }
  }
  canopy(p, 112, 166, 91, !!(v % 2), v + 12);
  canopy(p, 296, 149, 96, !(v % 2), v + 18);
  canopy(p, 193, 111, 116, !!(v % 2), v + 61);
  canopy(p, 218, 172, 78, v === 2, v + 5);
  for (const [x, y] of [
    [132, 330],
    [249, 331],
  ]) {
    sprig(p, x, y, 34, -0.92);
    sprig(p, x + 13, y, 24, 0.62);
    p.flower(x + 6, y - 7, 10, berries[v % 4]);
  }
  mushroom(p, 267, 340, 0.52, 2);
  mushroom(p, 280, 337, 0.33, v);
}
// Keep the player and small discoveries readable beneath the high crowns.
const trees = new WeakMap<Phaser.Scene, Phaser.GameObjects.Image[]>();
export function revealUnderstory(scene: Phaser.Scene, player: { x: number; y: number }) {
  for (const tree of trees.get(scene) ?? []) {
    const s = tree.scaleX,
      dy = tree.y - player.y;
    const behind =
      dy > -16 &&
      dy < 331 * s + 22 &&
      Math.abs(tree.x - player.x) < (dy < 97 * s ? 111 : 206) * s + 24;
    // The ring lies under the south crown. Let it show through on approach.
    const ring = tree.x === 2140 && Math.hypot(player.x - 2150, player.y - 1580) < 443;
    tree.setAlpha(behind || ring ? 0.11 : 1);
  }
}
export function woodTree(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale: number,
  name = 'woods:canopy-tree',
) {
  const v = Math.floor(x / 10 + y / 5) % 4;
  const tree = woodPiece(
    scene,
    'tree-' + v,
    x,
    y,
    414,
    360,
    (p) => treeArt(p, v),
    worldDepthForY(y, 0.3),
  )
    .setName(name)
    .setOrigin(0.5, 330 / 360)
    .setScale(scale)
    .setFlipX(x % 30 === 0);
  if (!trees.has(scene)) {
    trees.set(scene, []);
    scene.events.once('shutdown', () => trees.delete(scene));
  }
  trees.get(scene)?.push(tree);
  return tree;
}
export function woodPatch(scene: Phaser.Scene, x: number, y: number, v: number) {
  return woodPiece(
    scene,
    'patch-' + v,
    x,
    y,
    170,
    118,
    (p) => {
      p.oval(86, 87, 74, 17, '#0e3b4c44');
      for (let i = 0; i < 5; i++) {
        const u = 39 + i * 22;
        sprig(p, u, 87, 28 + 14 * Math.sin(i + 1), i * 0.27 - 1, i % 2 ? '#a8d878' : '#75d6a1');
      }
      if (v % 2) {
        mushroom(p, 78, 80, 1.03, v);
        mushroom(p, 49, 95, 0.6, v + 1);
        mushroom(p, 116, 93, 0.48, v);
      } else
        for (let j = 0; j < 6; j++)
          p.flower(
            32 + j * 19,
            82 + Math.sin(j * 17) * 11,
            8 + (j % 3),
            berries[(v / 2 + (j % 2)) % 4],
          );
    },
    3.1,
  );
}
export function woodTrail(scene: Phaser.Scene, x: number, y: number) {
  return woodPiece(
    scene,
    'green-light',
    x,
    y,
    84,
    80,
    (p) => {
      p.glow(42, 38, 39, '#c2ff79af');
      p.oval(42, 39, 8, 8, '#cff989');
      p.star(42, 38, 13, '#ffffe0');
      p.star(57, 24, 5, '#e6ff9e');
    },
    3.8,
  );
}

// Leaf litter and low plants are passable. Only the eighteen authored trunks block a walk.
export function woodFloor(scene: Phaser.Scene) {
  const rnd = seeds(883);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const tile = woodPiece(
        scene,
        'grass-' + ((i + 3 * j) % 3),
        275 + 550 * i,
        275 + 550 * j,
        550,
        550,
        (p) => {
          for (let k = 0; k < 155; k++) {
            const x = 18 + rnd() * 514,
              y = 16 + rnd() * 518;
            p.oval(
              x,
              y,
              8 + rnd() * 24,
              3 + rnd() * 8,
              k % 2 ? '#a5e57f13' : '#0039421a',
              undefined,
              0,
              rnd() * 0.6 - 0.3,
            );
            if (k % 4 === 0) {
              const h = rnd() * 9 + 5;
              p.line('#1b504c80', 3, x - 7, y - h * 0.4, x, y, x + 6, y - h);
              p.line('#b5db7999', 2, x, y - 2, x - 2, y - h);
              if (k % 12 === 0) p.flower(x - 8, y - h, 4, berries[(k % 5) % 4]);
            }
          }
          for (const [x, y] of [
            [127, 203],
            [375, 387],
            [301, 119],
          ])
            p.glow(x, y, 112, '#eff57b1c');
        },
        1.9,
      );
      tile.setFlip(i % 2 === 0, j % 2 === 0);
    }
  // Broad islands of flowers frame the open spaces between the paths.
  for (const [i, [x, y]] of [
    [514, 716],
    [1524, 436],
    [390, 1507],
    [1250, 1397],
    [1970, 516],
    [2570, 615],
    [2873, 1290],
    [1703, 1866],
    [940, 2050],
    [2499, 1921],
    [3175, 448],
  ].entries()) {
    woodPiece(
      scene,
      'bed-' + (i % 3),
      x,
      y,
      406,
      185,
      (p) => {
        const rand = seeds(126 + (i % 3));
        p.oval(204, 121, 185, 38, '#0d383e57');
        for (let j = 0; j < 14; j++) {
          const u = 53 + j * 23,
            v = 106 + Math.sin(j * 4) * 17 + rand() * 22;
          p.oval(u, v + 7, 34, 16, j % 2 ? '#204e49' : '#275756');
          sprig(p, u, v, 35 + rand() * 38, rand() * 0.83 - 0.66, j % 2 ? '#539e6f' : '#89c276');
          if (j % 4 === 1) mushroom(p, u, v + 11, 0.46 + rand() * 0.46, i % 3);
          else p.flower(u, v, 9 + rand() * 8, berries[(j + (i % 3)) % 4]);
          p.flower(u + 9, v + 14, 7, cream);
        }
      },
      3,
    )
      .setScale(0.76 + rnd() * 0.32)
      .setFlipX(i % 2 === 1);
  }
  // Preserve breathing room around the discovery points and gateways.
  for (const [i, [x, y]] of [
    [235, 735],
    [457, 812],
    [622, 713],
    [854, 606],
    [672, 915],
    [915, 884],
    [1490, 531],
    [1902, 610],
    [2180, 670],
    [2532, 530],
    [2870, 629],
    [2985, 1010],
    [347, 1389],
    [608, 1378],
    [679, 1523],
    [954, 1595],
    [1360, 1480],
    [1590, 1320],
    [1870, 1412],
    [2274, 1740],
    [2462, 1532],
    [2800, 1350],
    [2900, 1269],
    [195, 1790],
    [306, 453],
    [955, 1950],
    [1762, 1930],
    [2388, 2030],
    [3060, 1950],
  ].entries())
    woodPatch(scene, x, y, i % 6)
      .setScale(0.86 + rnd() * 0.4)
      .setFlipX(i % 3 === 0);
}
export function trailDetails(
  scene: Phaser.Scene,
  points: readonly { x: number; y: number }[],
  width: number,
) {
  const rnd = seeds(width * 342);
  for (let j = 1; j < points.length; j++) {
    const a = points[j - 1],
      b = points[j],
      angle = Math.atan2(b.y - a.y, b.x - a.x);
    const cs = Math.cos(angle),
      sn = Math.sin(angle),
      length = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 45; d < length; d += 95) {
      const xx = a.x + d * cs,
        yy = a.y + d * sn;
      const side = rnd() > 0.5 ? 1 : -1;
      const s = (width / 2 + 19) * side;
      if (
        d > 66 &&
        d < length - 58 &&
        width > 90 &&
        Math.abs(xx - 1180) > 105 &&
        Math.abs(xx - 2170) > 77
      ) {
        woodPatch(scene, xx - sn * s, yy + cs * s, Math.floor(rnd() * 6)).setScale(
          0.52 + rnd() * 0.22,
        );
      }
      if (d > 46 && d < length - 57) {
        woodPiece(
          scene,
          'border',
          xx - sn * side * (width / 2 + 7),
          yy + cs * side * (width / 2 + 7),
          106,
          56,
          (p) => {
            for (let i = 0; i < 10; i++) {
              const x = 9 + i * 9,
                y = 32 + Math.cos(i * 2) * 5;
              p.oval(x, y, 10, 5, i % 2 ? '#498460' : '#659557', undefined, 0, -0.4);
              p.line('#9dc864', 2, x - 4, y - 7, x, y, x + 3, y - 5);
              if (i % 4 === 0) p.flower(x, y - 3, 4, cream);
            }
          },
          2.75,
        )
          .setRotation(angle)
          .setFlipY(side < 0);
      }
      woodPiece(
        scene,
        'gravel',
        xx,
        yy,
        100,
        48,
        (p) => {
          for (const [x, y, r] of [
            [22, 31, 7],
            [36, 26, 3],
            [72, 10, 10],
            [58, 17, 4],
            [83, 32, 2],
          ]) {
            p.oval(x, y + 2, r, r * 0.49, '#774b3d7d');
            p.oval(x, y, r, r * 0.49, '#ffe0959e');
          }
        },
        2.74,
      )
        .setRotation(angle)
        .setFlipX(side < 0)
        .setScale(0.55 + rnd() * 0.45);
    }
  }
}
export function groveArch(p: Brush, open: boolean) {
  p.oval(164, 259, 149, 20, '#192f37a6');
  p.path(
    'M54 250 Q15 41 165 27 Q308 43 274 250Z',
    p.gradient(54, 252, '#092243', open ? '#95e899' : '#21515a'),
    ink,
    6,
  );
  p.path(
    'M8 263 Q49 224 37 134 Q45 52 145 8 L170 38 Q69 75 89 201 L115 267 Q70 246 8 263Z M309 265 Q260 224 283 130 Q266 41 165 12 L146 52 Q259 83 222 213 L207 265 Q264 249 309 265Z',
    '#844931',
    bark,
    5,
  );
  for (const d of [-1, 1]) {
    const c = p.c;
    c.save();
    c.translate(165, 0);
    c.scale(d, 1);
    p.path(
      'M97 251 Q68 201 98 124 Q85 65 21 35 M77 210 Q114 170 110 132',
      'transparent',
      '#cc8646',
      6,
    );
    for (let i = 0; i < 5; i++) {
      sprig(p, 19 + i * 24, 60 + i * i * 4, 37, 0.9);
      p.flower(28 + i * 22, 52 + i * i * 4, 12, i % 2 ? '#ffbfa0' : '#ffe178');
    }
    p.line(bark, 4, 90, 90, 90, 135);
    lamp(p, 90, 152, 0.71);
    sprig(p, 80, 265, 57, 0.9);
    sprig(p, 120, 263, 41, -0.2);
    mushroom(p, 116, 269, 0.58, 1);
    c.restore();
  }
  for (let i = 0; i < 3; i++)
    p.oval(165, 227 + 15 * i, 54 + i * 8, 9, open ? '#93bc83' : '#47635a', ink, 3);
  if (!open)
    for (let j = 0; j < 4; j++) {
      p.path(
        'M93 ' + (124 + j * 24) + ' q60 ' + (j % 2 ? 45 : -50) + ' 133 27',
        'transparent',
        '#57a560',
        7,
      );
      p.oval(127 + 23 * j, 133 + 25 * j, 16, 6, '#9ac55f', ink, 2, j % 2 ? 0.5 : -0.5);
    }
  else
    for (let i = 0; i < 10; i++)
      p.star(120 + i * 10, 200 - Math.sin(i * 1.72) * 24 - i * 8, 6, light);
  p.glow(164, 60, 56, '#fffabd85');
  p.star(164, 60, 28, light);
}
export function fernArch(p: Brush) {
  for (const sign of [-1, 1]) {
    const c = p.c;
    c.save();
    c.translate(180, 0);
    c.scale(sign, 1);
    p.oval(124, 250, 51, 13, '#16354277');
    p.path(
      'M70 248 Q118 203 99 134 Q87 69 0 63 L0 23 Q133 27 136 159 Q121 228 164 244 L121 237 L110 254Z',
      '#7c493a',
      bark,
      5,
    );
    p.path(
      'M112 233 Q138 212 112 146 Q130 86 24 43 M124 176 Q99 141 113 122',
      'transparent',
      '#ba733d',
      6,
    );
    for (let i = 0; i < 7; i++) {
      const a = i * 0.25;
      const x = 118 * Math.sin(a),
        y = 155 - 104 * Math.cos(a);
      sprig(p, x, y, 35, a + 0.28, i % 2 ? '#abef77' : '#61edc5');
      p.flower(x, y, 9, i % 2 ? cream : '#fdaac3');
    }
    p.line('#603727', 3, 78, 69, 78, 108);
    lamp(p, 78, 129, 0.72);
    sprig(p, 112, 250, 43, -0.6);
    sprig(p, 106, 252, 54, 0.59);
    mushroom(p, 136, 247, 0.69, 1);
    c.restore();
  }
  p.oval(180, 54, 28, 29, '#117267', '#ffcf7c', 5);
  p.glow(180, 54, 44, '#98ffafaf');
  sprig(p, 179, 70, 27, -0.38);
}
export function woodsHub(p: Brush) {
  p.oval(186, 248, 150, 19, '#15373e7a');
  p.path('M52 230 Q81 151 65 88 L306 94 Q299 196 328 231Z', '#b67949', bark, 5);
  for (let j = 0; j < 8; j++) p.line('#865238', 4, 86 + j * 29, 99, 78 + j * 31, 222);
  p.path(
    'M23 114 Q82 7 183 14 Q295 9 352 114 Q257 143 23 114Z',
    p.gradient(17, 126, '#9cf3ee', '#6470d3', '#3b4599'),
    ink,
    6,
  );
  for (let i = 0; i < 7; i++) p.oval(61 + 42 * i, 102 - Math.sin(i * 0.54) * 43, 11, 6, cream);
  p.box(110, 105, 152, 144, 63, '#855039', bark, 5);
  p.box(126, 119, 120, 123, 52, '#174c58', honey, 4);
  p.line('#072f3e', 4, 186, 120, 186, 235);
  for (const d of [-1, 1]) {
    const x = 186 + d * 98;
    p.line(bark, 3, x, 120, x, 151);
    lamp(p, x, 178, 0.88);
    p.oval(186 + d * 12, 206, 6, 6, honey, bark);
    sprig(p, x, 238, 54, d * 0.7);
    mushroom(p, x + d * 17, 245, 0.95, 3);
    mushroom(p, x + d * 47, 242, 0.62, 1);
  }
  for (let i = 0; i < 3; i++)
    p.box(111 - i * 12, 227 + 9 * i, 150 + 24 * i, 13, 6, '#d1985b', bark, 3);
  p.glow(186, 151, 36, '#ffd66885');
  p.star(186, 152, 21, light);
}

export function willowCrown(p: Brush, blue: boolean) {
  const r = seeds(blue ? 46 : 123);
  for (const [x, y, rx, ry] of [
    [111, 93, 103, 53],
    [62, 78, 58, 54],
    [160, 80, 59, 53],
    [113, 57, 70, 54],
  ]) {
    p.oval(x, y, rx, ry, '#144c51', ink, 4);
    p.oval(x, y - 6, rx - 4, ry - 7, blue ? '#2c8473' : '#378258');
  }
  for (let i = 0; i < 48; i++) {
    const x = 20 + r() * 182,
      y = 21 + Math.abs(110 - x) * 0.46 + r() * 43;
    p.oval(x, y, 16, 11, i % 2 ? '#5ea571' : '#62b37a');
    p.oval(x - 4, y - 4, 8, 3, blue ? '#95dfb2' : '#b9dd70');
  }
  for (let i = 0; i < 15; i++) {
    const x = 16 + i * 14,
      y = 80 + Math.abs(i - 7) * 2 + r() * 18;
    const h = r() * 32 + 18;
    p.line(ink, 3, x, y, x - 4, y + h);
    for (let j = 0; j < 6; j++) {
      const u = x + (j % 2 ? -5 : 2),
        v = y + (j * h) / 6;
      p.oval(
        u,
        v,
        8 - j * 0.5,
        4,
        j < 2 ? '#91cf68' : blue ? '#c3b2ff' : '#fee59c',
        j < 2 ? '#16535a' : '#5a4f78',
        1.5,
        j % 2 ? 0.9 : -1,
      );
    }
  }
}
