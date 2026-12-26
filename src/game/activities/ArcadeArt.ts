export type Brush = CanvasRenderingContext2D;
export const tau = Math.PI * 2;

export function gradient(c: Brush, y: number, h: number, ...colours: string[]) {
  const fill = c.createLinearGradient(0, y, 0, y + h);
  for (const [i, colour] of colours.entries()) fill.addColorStop(i / (colours.length - 1), colour);
  return fill;
}
export function box(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  stroke?: string,
  line = 1,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = line;
    c.stroke();
  }
}
export function dot(c: Brush, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = fill;
  c.fill();
}
export function halo(c: Brush, x: number, y: number, r: number, colour: string) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, colour);
  glow.addColorStop(1, `${colour.slice(0, 7)}00`);
  dot(c, x, y, r, glow);
}
export function line(
  c: Brush,
  x: number,
  y: number,
  u: number,
  v: number,
  colour: string,
  size: number,
) {
  c.strokeStyle = colour;
  c.lineWidth = size;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
export function star(c: Brush, x: number, y: number, r: number, colour: string, points = 4) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points;
    const d = i % 2 ? r * (points === 4 ? 0.28 : 0.5) : r;
    c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  c.closePath();
  c.fillStyle = colour;
  c.fill();
}

import type { ArcadeLayout } from '../minigames/ArcadeLayout';
export function jewel(
  c: Brush,
  x: number,
  y: number,
  r: number,
  light: string,
  body: string,
  shade: string,
) {
  const g = c.createRadialGradient(x - r * 0.32, y - r * 0.5, 1, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(0.65, body);
  g.addColorStop(1, shade);
  dot(c, x, y, r, g);
  dot(c, x - r * 0.32, y - r * 0.43, r * 0.16, '#ffffffdb');
}
export function shell(c: Brush, x: number, y: number, r: number, col: string) {
  c.save();
  c.translate(x, y);
  for (let i = -3; i <= 3; i++) {
    c.save();
    c.rotate(i * 0.32);
    c.beginPath();
    c.ellipse(0, -r * 0.43, r * 0.24, r * 0.56, 0, 0, tau);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = '#fff6c480';
    c.lineWidth = r * 0.036;
    c.stroke();
    c.restore();
  }
  box(c, -r * 0.29, -r * 0.06, r * 0.58, r * 0.23, r * 0.07, col);
  c.restore();
}
export function lights(
  c: Brush,
  x: number,
  y: number,
  end: number,
  dip: number,
  n: number,
  col: string,
) {
  let last = x,
    prev = y;
  for (let i = 0; i <= n; i++) {
    const u = x + ((end - x) * i) / n,
      v = y + dip * Math.sin((i * Math.PI) / n);
    if (i) line(c, last, prev, u, v, '#150f34', 4);
    last = u;
    prev = v;
    halo(c, u, v + 6, 19, col + '66');
    dot(c, u, v + 6, 4, i % 2 ? col : '#fff8cb');
  }
}
export function night(c: Brush, view: ArcadeLayout, accent: string) {
  const { width: w, height: h, header, footer } = view;
  c.fillStyle = gradient(c, 0, h, '#100d32', '#36215f', accent, '#271a50', '#0c1230');
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) {
    const x = (i * 1523.76) % w,
      y = (i * i * 3.215) % h;
    if (i % 9 === 0) star(c, x, y, 3 + (i % 6), '#ffefbc');
    else dot(c, x, y, 0.7 + (i % 3) * 0.5, '#fffcddaa');
  }
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    lights(c, 0, header * 0.43, w * 0.26, header * 0.5, 10, '#ffc172');
    for (let i = 0; i < 6; i++) {
      const x = i * 41,
        y = h * 0.6 + Math.cos(i) * 23;
      box(c, x, y, 42, h * 0.4 + 40, 4, '#241742');
      for (let j = 0; j < 3; j++)
        box(c, x + 6 + j * 11, y + 9, 5, 9, 2, j % 2 ? '#ffbe97' : '#a877bd');
    }
    c.restore();
  }
  c.fillStyle = gradient(c, h - footer - 50, footer + 50, '#130f3300', '#120e2afc', '#0b1028');
  c.fillRect(0, h - footer - 50, w, footer + 50);
}

export function dartBoard(
  c: Brush,
  view: ArcadeLayout,
  layout: {
    x: number;
    y: number;
    r: number;
    meterX: number;
    mid: number;
    meterWidth: number;
    gap: number;
  },
  bull: number,
) {
  const { x, y, r, meterX, mid, meterWidth, gap } = layout;
  night(c, view, '#963863');
  c.save();
  c.translate(x, y);
  c.scale(r / 176, r / 176);
  halo(c, 0, 0, 227, '#ff935783');
  dot(c, 0, 0, 200, '#210e32');
  dot(c, 0, 0, 195, gradient(c, -195, 390, '#fff4bb', '#ed9c47', '#9d3b46', '#ffd26b'));
  dot(c, 0, 0, 190, '#481e43');
  for (let i = 0; i < 48; i++)
    dot(
      c,
      184 * Math.cos((i * tau) / 48),
      184 * Math.sin((i * tau) / 48),
      2.8,
      i % 2 ? '#fff3ba' : '#ff9c93',
    );
  for (const [size, a, b] of [
    [176, '#26526e', '#497b8e'],
    [137, '#852c68', '#b74477'],
    [119, '#482462', '#744286'],
    [80, '#21556d', '#378786'],
    [61, '#922b5a', '#d34f72'],
  ] as const) {
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, size, ((i - 0.5) * tau) / 16, ((i + 0.5) * tau) / 16);
      c.closePath();
      c.fillStyle = i % 2 ? a : b;
      c.fill();
      c.strokeStyle = '#ffdda77a';
      c.lineWidth = 1.4;
      c.stroke();
    }
  }
  for (let i = 0; i < 16; i++)
    star(
      c,
      155 * Math.cos((i * tau) / 16),
      155 * Math.sin((i * tau) / 16),
      i % 2 ? 7 : 11,
      '#fff7ba',
    );
  dot(c, 0, 0, bull, '#ffdd81');
  dot(c, 0, 0, 21, '#f25159');
  star(c, 0, 0, 17, '#fff49f', 5);
  c.restore();
  for (const side of [-1, 1]) {
    const my = mid + (side * gap) / 2;
    box(
      c,
      meterX - meterWidth / 2 - 18,
      my - gap * 0.46,
      meterWidth + 36,
      gap * 0.92,
      20,
      '#160e33f2',
      '#cf80a8',
      2,
    );
    const my2 = my + gap * 0.16;
    box(
      c,
      meterX - meterWidth / 2,
      my2 - 11,
      meterWidth,
      22,
      11,
      gradient(c, my2 - 11, 22, '#a84a69', '#562444'),
    );
  }
}
