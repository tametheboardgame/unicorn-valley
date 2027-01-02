import type Phaser from 'phaser';
import { DEFAULT_UNICORN_APPEARANCE, HORN_STYLES } from '../player/UnicornAppearance';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { type InteriorBrush, cream, honey } from './InteriorPainting';
import { seeds } from './WorldScenery';

const ink = '#2a172e';
const copper = '#b85c3b';
const gems = ['#fb4785', '#64ece2', '#b47aff', '#ffc459'];

function stud(p: InteriorBrush, x: number, y: number, r: number, colour = honey) {
  p.oval(x, y, r, r, colour, ink, 1.8);
  p.oval(x - r * 0.27, y - r * 0.34, r * 0.36, r * 0.28, cream);
}

function walnut(p: InteriorBrush, x: number, y: number, w: number, h: number) {
  p.box(
    x,
    y,
    w,
    h,
    Math.min(7, h / 3),
    p.gradient(y, y + h, '#ffbc69', '#9f4930', '#592336'),
    ink,
    3,
  );
  p.line('#ffd479', 1.6, x + 5, y + 3, x + w - 5, y + 3);
  for (let j = 8; j < h - 4; j += 6) {
    p.line(
      '#58212f69',
      1.4,
      x + 5,
      y + j,
      x + w * 0.39,
      y + j + 2,
      x + w * 0.61,
      y + j - 1,
      x + w - 6,
      y + j,
    );
  }
}

function showroom(p: InteriorBrush, scene: Phaser.Scene) {
  p.box(328, 57, 624, 261, 48, p.gradient(68, 305, '#472446', '#b76343', '#592238'), ink, 8);
  p.box(343, 71, 594, 210, 42, p.gradient(75, 264, ink, '#3d1d43', '#702548'), honey, 3);
  const art = getPaintedUnicornArt(scene);
  // Six physical samples, one for each shape in the fitting mirror.
  const finishes = ['012', '214', '321', '000', '133', '412'];
  HORN_STYLES.forEach(({ id }, i) => {
    const x = 405 + i * 94;
    p.box(
      x - 43,
      104,
      86,
      151,
      42,
      p.gradient(104, 250, '#1b1636', '#512445', '#1e1937'),
      '#ad654d',
      2,
    );
    p.glow(x, 152, 73, gems[i % 4] + '69');
    for (const side of [-1, 1]) {
      p.star(x + side * 26, 163 + side * 20, 4);
      p.star(x + side * 16, 135 - side * 11, 2.5);
    }
    p.oval(x, 243, 35, 9, ink, honey, 2);
    p.box(x - 24, 227, 48, 15, 6, p.gradient(227, 242, honey, '#5e2532'), ink, 2);
    const horn = art?.workshopHorn(scene, {
      ...DEFAULT_UNICORN_APPEARANCE,
      hornStyle: id,
      hornWork: finishes[i],
    });
    if (horn) {
      const h = id === 'short' ? 58 : 89,
        w = (h * horn.width) / horn.height;
      p.c.drawImage(horn, x - w * 0.46, 230 - h, w, h);
    }
    p.oval(x, 229, 24, 5, '#cf8049', honey, 2);
    stud(p, x, 234, 5, gems[i % 4]);
    p.star(x, 120, 7, honey);
  });
  walnut(p, 310, 265, 660, 88);
  for (let j = 0; j < 5; j++) {
    const x = 322 + j * 128;
    walnut(p, x, 281, 122, 60);
    p.box(x + 6, 288, 110, 46, 7, '#703037', '#c26d41', 2);
    for (const d of [-42, 42]) p.star(x + 61 + d, 311, 6, '#f0a157');
    p.oval(x + 61, 317, 13, 10, 'transparent', ink, 6);
    p.oval(x + 61, 316, 13, 10, 'transparent', honey, 3);
    stud(p, x + 61, 307, 7);
  }
  walnut(p, 301, 253, 678, 22);
  for (const x of [337, 943]) {
    walnut(p, x - 11, 76, 22, 190);
    for (const y of [106, 212, 242]) p.box(x - 17, y, 34, 13, 4, honey, copper, 3);
  }
}

function hearth(p: InteriorBrush) {
  const rand = seeds(7342);
  p.path('M87 0H261V67L303 143H45L87 67Z', p.gradient(15, 147, ink, '#803139', '#de7842'), ink, 6);
  for (let i = -3; i <= 3; i++)
    p.line('#ffcf6959', 4, 174 + i * 24, 0, 174 + i * 24, 66, 174 + i * 38, 143);
  p.box(48, 137, 251, 218, 15, p.gradient(137, 361, '#3b2544', '#844244', '#4c243b'), ink, 5);
  walnut(p, 34, 134, 278, 22);
  const arch = 'M92 335V259A82 82 0 0 1 256 259V335Z';
  p.path(arch, p.gradient(177, 335, '#280f27', '#a12125', '#ff9b2d'), ink, 9);
  for (let j = -5; j <= 5; j++) {
    p.c.save();
    p.c.translate(174, 259);
    p.c.rotate((j * Math.PI) / 11);
    p.box(-13, -111, 26, 29, 4, p.gradient(-111, -82, '#734053', '#ff9c57'), ink, 2);
    p.c.restore();
  }
  for (const x of [75, 273])
    for (const y of [252, 279, 306]) p.box(x - 17, y, 34, 26, 4, '#8b4a4a', ink, 2);
  p.glow(174, 287, 178, '#ff642990');
  for (const d of [-1, 1, 0]) {
    p.c.save();
    p.c.translate(174 + d * 41, 326);
    p.c.scale(d === -1 ? -1 : 1, d === 0 ? 1 : 0.72);
    p.path(
      'M-27 0C-49 -49 -17 -52 -27 -93 Q-10 -83 -9 -63 C14 -80 -14 -101 26 -126 C12 -89 40 -87 20 -55 Q31 -57 36 -72 Q48 -30 29 0Z',
      p.gradient(-125, 0, '#ff5627', '#ffac16', '#fff280'),
    );
    p.path('M-18 0Q-34 -42 -3 -78 Q-5 -44 10 -38L16 -56Q31 -19 16 0Z', cream);
    p.c.restore();
  }
  for (let j = 0; j < 50; j++) {
    p.oval(
      105 + rand() * 137,
      320 + rand() * 12,
      3 + rand() * 7,
      5,
      j % 3 ? '#79313b' : honey,
      ink,
      1,
    );
    p.star(109 + rand() * 125, 207 + rand() * 106, rand() * 3 + 1);
  }
  walnut(p, 44, 330, 256, 22);
  p.glow(170, 323, 129, '#ffb9459d');
}

function workbench(p: InteriorBrush) {
  walnut(p, 974, 90, 310, 17);
  for (let i = 0; i < 5; i++) {
    const x = 1004 + i * 56;
    p.oval(x, 114, 6, 10, 'transparent', honey, 2);
    p.c.save();
    p.c.translate(x, 122);
    p.c.rotate((i - 2) * 0.07);
    if (i % 2) {
      for (const d of [-1, 1]) {
        p.line('#a4c5de', 5, 9 * d, 0, 14 * d, 13, -14 * d, 66);
        p.line(copper, 7, -6 * d, 51, -14 * d, 66);
      }
      stud(p, 0, 39, 5);
    } else {
      walnut(p, -5, 0, 10, 69);
      p.box(-21, 51, 42, 23, 4, p.gradient(51, 74, '#ffffeb', '#9eb2d9', '#635880'), ink);
      p.box(-6, 49, 12, 27, 4, honey, copper, 2);
    }
    p.c.restore();
  }
  walnut(p, 975, 268, 310, 86);
  walnut(p, 966, 252, 324, 22);
  for (let i = 0; i < 4; i++) {
    const x = 1005 + i * 75;
    p.box(x - 26, 282, 52, 60, 6, '#41223d', ink);
    p.box(x - 7, 289, 14, 14, 2, copper, honey, 1.5);
    p.oval(x, 318, 16, 18, gems[i] + 'aa', '#ffe5c3', 2);
    p.star(x - 4, 313, 7);
    p.line(cream, 2, x - 10, 325, x + 6, 325);
  }
  // Anvil and a tiny tray of loose stones, all behind the counter.
  p.path(
    'M985 207H1111V218Q1072 220 1085 238L1102 250H1008L1028 226Q1007 226 985 207Z',
    p.gradient(207, 250, '#dff7ff', '#47466a', '#918ca7'),
    ink,
    3,
  );
  p.line(cream, 2, 996, 210, 1105, 210);
  for (let j = 0; j < 7; j++) stud(p, 1146 + j * 14, 237 - (j % 3) * 6, 9, gems[j % 4]);
  walnut(p, 1123, 240, 140, 13);
}

function carpet(p: InteriorBrush) {
  p.oval(640, 474, 420, 117, '#23153165');
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48;
    p.line(
      '#efaf6c',
      4,
      404 * Math.cos(a) + 640,
      107 * Math.sin(a) + 469,
      427 * Math.cos(a) + 640,
      118 * Math.sin(a) + 469,
    );
  }
  for (const [w, h, fill] of [
    [410, 111, '#763750'],
    [391, 103, '#204463'],
    [326, 83, '#245774'],
  ] as const) {
    p.oval(640, 469, w, h, fill, honey, 2.5);
  }
  for (let i = 0; i < 54; i++) {
    const a = (i * Math.PI) / 27;
    p.star(
      640 + 357 * Math.cos(a),
      469 + 93 * Math.sin(a),
      i % 3 === 0 ? 9 : 4,
      i % 3 === 0 ? cream : '#80dccf',
    );
  }
  for (const d of [-1, 1]) {
    const x = 640 + 218 * d;
    p.oval(x, 469, 53, 42, '#1a3857', '#4b99ad', 2);
    for (const j of [-1, 1]) {
      p.c.save();
      p.c.translate(x, 469);
      p.c.rotate(0.8 * j);
      p.box(-3, -21, 6, 53, 3, '#ffa859');
      p.box(-17, -25, 34, 14, 3, '#ffd282', copper, 2);
      p.c.restore();
    }
    stud(p, x, 469, 6, '#68ebe2');
  }
}

export function paintWorkshop(scene: Phaser.Scene, p: InteriorBrush) {
  const rand = seeds(1337);
  p.box(
    0,
    0,
    1280,
    720,
    0,
    p.gradient(0, 720, '#221831', '#653344', '#271c3d', '#754853', '#261834'),
  );
  for (let i = 0; i < 18; i++) {
    const y = i * 40;
    for (let x = -100 * (i % 2); x < 1280; x += 100) {
      p.box(x, y, 97, 38, 5, rand() < 0.5 ? '#e3897029' : '#60447d47', ink + '55', 1.5);
      p.line('#f7baa032', 1.5, x + 9, y + 3, x + 88, y + 3);
      p.oval(x + rand() * 72 + 14, y + 19, 8, 2, '#1f143526');
    }
  }
  p.glow(1131, 212, 228, '#ff9c547a');
  p.oval(640, 345, 788, 40, '#180b2a70');
  p.glow(183, 357, 268, '#ff9932da');
  for (let j = 0; j < 58; j++)
    p.oval(170 + (rand() - 0.5) * 171, 344 + rand() * 159, rand() * 33, 2, '#ffd69433');
  hearth(p);
  showroom(p, scene);
  workbench(p);
  for (const x of [324, 957]) {
    p.line(honey, 4, x, 0, x, 123);
    p.oval(x, 132, 20, 33, p.gradient(99, 165, '#ff761e', '#fffad5', '#ffab39'), ink, 4);
    for (const y of [101, 155]) p.box(x - 20, y, 40, 9, 4, honey, copper, 2);
    p.glow(x, 132, 107, '#ffb92ad3');
    p.star(x, 132, 16, '#fff');
    p.star(x, 176, 9, honey);
  }
  carpet(p);
  walnut(p, 559, 585, 162, 53);
  p.box(566, 592, 148, 38, 8, '#62253b', honey, 2);
  for (const x of [580, 700]) p.star(x, 610, 8);
  p.line(cream, 6, 622, 604, 640, 617, 658, 604);
}
