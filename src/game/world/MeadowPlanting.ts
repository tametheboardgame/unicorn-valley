import type Phaser from 'phaser';
import type { InteriorBrush } from './InteriorPainting';
import { scenery, seeds } from './WorldScenery';
import { worldDepthForY } from './WorldDepth';

const leaf = '#285d51';
const petals = [
  ['#d8c4ee', '#92cfe1', '#f7f0d0'],
  ['#a9d8ea', '#e5c7ef', '#f4d58a'],
  ['#f0d7e8', '#9bcfbd', '#c8b4e8'],
];

function spray(p: InteriorBrush, x: number, y: number, size: number, shade: string) {
  p.c.save();
  p.c.translate(x, y);
  p.c.scale(size, size);
  p.path('M0 4Q-10 4 -12 -6Q-1 -7 0 4Q0 -7 10 -11Q13 1 0 4', shade, leaf, 1.4);
  p.line('#e4ef9c', 1.2, -7, -3, 0, 3, 6, -6);
  p.c.restore();
}

function hedge(p: InteriorBrush, variant: number) {
  p.c.translate(0, 9);
  p.oval(41, 39, 28, 36, '#397556', leaf, 2.4);
  p.oval(41, 52, 35, 11, '#26474a48');
  p.path(
    'M7 44Q-1 30 10 22Q8 9 23 12Q36 -3 51 9Q68 8 71 23Q85 32 74 44Q69 60 51 58Q38 66 25 58Q8 61 7 44Z',
    p.gradient(6, 57, '#b0d96f', variant ? '#69ae62' : '#599e62', '#31705a'),
    leaf,
    2.7,
  );
  for (const [x, y] of [
    [16, 35],
    [35, 49],
    [60, 37],
    [40, 26],
    [23, 19],
  ]) {
    p.oval(x - 3, y + 2, 11, 6, '#1b685938');
    spray(p, x, y, 0.68 + ((x + variant) % 4) * 0.09, y < 30 ? '#acd971' : '#72b961');
  }
  if (variant > 1) {
    const colour = variant === 2 ? '#ffd47e' : '#ffa6c8';
    p.flower(55, 17, 8, colour);
    p.flower(64, 25, 5, colour);
  }
}

export function meadowHedges(scene: Phaser.Scene) {
  const place = scenery(scene, 'meadow-art');
  return (x: number, y: number, index: number) => {
    const v = index % 3 === 1 ? 2 + (index % 2) : index % 3 === 0 ? 0 : 1;
    return place('hedge-' + v, x, y, 82, 86, (p) => hedge(p, v), worldDepthForY(y, 0.12)).setFlipX(
      index % 4 < 2,
    );
  };
}

// The same five flowers, three palettes and root positions as the individual shapes.
function wildflowers(p: InteriorBrush, v: number) {
  p.c.scale(2, 2);
  p.c.translate(46, 43);
  p.oval(0, 19, 35, 7, '#2859543b');
  const blooms = [
    [-24, 2, 0.86],
    [-8, -12, 1],
    [10, 4, 0.78],
    [26, -7, 0.9],
    [2, -29, 0.68],
  ];
  for (const [x, y] of blooms) {
    p.line(leaf, 3, x * 0.88, 19, x, y);
    spray(p, x * 0.94, y * 0.4 + 12, 0.84, '#85bb61');
  }
  blooms.forEach(([x, y, size], i) => {
    const kind = (v + i) % 3;
    const colour = petals[v][kind];
    p.c.save();
    p.c.translate(x, y);
    p.c.scale(size, size);
    if (kind === 0) {
      p.flower(0, 1, 12, '#65537c', '#ffc350', 5);
      p.flower(0, 0, 10, colour, '#f2bf48', 5);
    } else if (kind === 1) {
      p.c.rotate(i % 2 ? 0.16 : -0.14);
      p.path('M-8 -7Q0 -13 8 -7L6 4Q2 12 0 6Q-5 12 -7 4Z', colour, '#474d76', 1.8);
      p.oval(0, -6, 3, 2, '#fff1ae');
    } else {
      p.path('M0 -11L3 -4L11 -3L5 2L6 10L0 6L-7 10L-5 2L-11 -3L-3 -4Z', colour, '#705481', 1.7);
      p.oval(0, 0, 3, 3, '#fff4ae');
    }
    p.oval(-2, -3, 1.8, 1.2, '#fffef1');
    p.c.restore();
  });
}

export function meadowFlowers(scene: Phaser.Scene, x: number, y: number, index: number) {
  const v = index % 3;
  return scenery(scene, 'meadow-art')(
    'wildflowers-' + v,
    x,
    y,
    184,
    148,
    (p) => wildflowers(p, v),
    worldDepthForY(y, -0.2),
  )
    .setOrigin(0.5, 43 / 74)
    .setScale(0.5)
    .setName('rainbow-meadow:wildflower-clump:' + index);
}

function tree(p: InteriorBrush, variant: number) {
  const r = seeds(213 + variant);
  p.oval(133, 256, 81, 15, '#264a4c42');
  p.oval(130, 257, 43, 9, '#22474361');
  p.path(
    'M90 259Q119 246 112 194L73 137L121 161L160 143L151 202Q142 239 165 260L137 255L126 263L117 255Z',
    p.gradient(158, 257, '#573745', '#99503a', '#cc8242'),
    '#542f3a',
    4,
  );
  p.path('M109 254Q119 246 121 209Q129 234 120 247Z', '#f2ad62');
  p.line('#6b3c36', 3, 144, 250, 136, 237, 138, 219);
  for (const [x, y, w, h] of [
    [91, 138, 68, 68],
    [171, 144, 76, 76],
    [132, 90, 82, 82],
  ]) {
    p.c.save();
    p.c.translate(x, y);
    p.c.scale(w / 80, h / 80);
    const canopy =
      'M-64 -30 Q-66 -59 -35 -63 C-23 -87 20 -83 33 -64 Q67 -64 68 -27 Q89 -6 71 22 Q70 55 40 57 Q14 87 -15 66 Q-54 80 -62 45 Q-86 34 -73 6 Q-88 -13 -64 -30Z';
    p.path(
      canopy,
      p.gradient(-80, 72, variant ? '#cde971' : '#dded8d', '#7bc35e', '#348557', '#20584d'),
      leaf,
      3.5,
    );
    p.path(
      'M-62 -22 Q-61 -49 -34 -50 Q-10 -81 18 -58 Q44 -59 53 -32 Q40 -22 23 -27 Q10 -6 -14 -21 Q-43 4 -62 -22Z',
      '#fcf68040',
    );
    p.path(
      'M-56 23Q-34 37 -14 11 Q12 33 38 12 Q58 13 64 5 Q58 42 34 38 Q15 59 -6 43 Q-39 59 -56 23Z',
      '#1253454d',
    );
    const phase = r() * Math.PI;
    for (let i = 0; i < 16; i++) {
      const a = 2.4 * i + phase,
        d = Math.sqrt((i + 1) / 18);
      const u = Math.sin(a) * 64 * d,
        b = Math.cos(a) * 59 * d;
      p.c.save();
      p.c.translate(u, b);
      p.c.rotate(r() * 1.6 - 0.8);
      if (i % 3 === 1) {
        spray(p, 0, 0, 0.65 + r() * 0.6, b < 0 ? '#b0de67' : '#74c66d');
        if (i % 2) {
          p.flower(5, -4, 8 + r() * 2, variant ? '#ffcd87' : '#ffa6c9');
          p.flower(-6, -1, 5, '#fffadd');
        }
      } else {
        p.oval(0, 0, 8, 3.5, b < 0 ? '#e3f9829c' : '#98da7696');
        p.oval(9, -6, 4, 2, '#fdffa8bb');
      }
      p.c.restore();
    }
    p.c.restore();
  }
  spray(p, 98, 254, 1.2, '#a9cb69');
  spray(p, 159, 255, 1, '#93bc55');
}

export function meadowTree(
  scene: Phaser.Scene,
  id: string,
  x: number,
  y: number,
  scale: number,
  variant: number,
) {
  scenery(scene, 'meadow-art')(
    'tree-' + variant,
    x,
    y,
    258,
    276,
    (p) => tree(p, variant),
    worldDepthForY(y, 0.25),
  )
    .setName('rainbow-meadow:tree:' + id)
    .setOrigin(0.5, 254 / 276)
    .setScale(scale);
}
