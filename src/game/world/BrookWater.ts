import type Phaser from 'phaser';
import type { InteriorBrush as Brush } from './InteriorPainting';
import { scenery, seeds } from './WorldScenery';

// The two ends of the gorge share the same pooled paints and texture keys.
export const ink = '#234559',
  gleam = '#ffffdb',
  deep = '#16535a';
export const bloom = ['#ffe992', '#ffa6cf', '#dfc4ff', '#feffeb'];
export const brookArt = (scene: Phaser.Scene) => scenery(scene, 'brook-art:bank');

export function sedge(p: Brush, x: number, y: number, size: number, blue = false) {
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

export function pebble(p: Brush, x: number, y: number, r: number, light = false) {
  p.oval(x, y + 2, r, r * 0.64, '#19415380');
  p.oval(x, y, r, r * 0.61, light ? '#adbfba' : '#5f8791', ink, 1.8);
  p.oval(x - r * 0.18, y - r * 0.22, r * 0.63, r * 0.28, light ? '#fff2d4' : '#9ecac2');
}

export function tussock(p: Brush, v: number) {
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

export function lily(p: Brush) {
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

// Feather each repeat in the direction of flow, so successive sections blend
// around bends instead of stamping a visible seam across the river.
export function refraction(p: Brush, v: number) {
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
