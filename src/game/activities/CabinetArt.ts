import type { ArcadeLayout } from '../minigames/ArcadeLayout';
import {
  type Brush,
  box,
  dot,
  gradient,
  line,
  halo,
  star,
  shell,
  jewel,
  tau,
  night,
} from './ArcadeArt';
export function reef(c: Brush, v: ArcadeLayout) {
  night(c, v, '#145998');
  const { width: w, header, bh } = v;
  for (const side of [-1, 1]) {
    c.save();
    if (side > 0) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.translate(0, header + bh * 0.99);
    const k = Math.min(w / 1000, bh / 540);
    c.scale(k, k);
    for (let i = 0; i < 13; i++) {
      const x = (i * 41) % 233,
        h = 48 + ((i * 77) % 155);
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x - 54, -h * 0.3, x + 40, -h * 0.7, x - 17, -h);
      c.bezierCurveTo(x + 82, -h * 0.61, x - 16, -h * 0.25, x + 42, 0);
      c.fillStyle = gradient(c, -h, h, i % 3 ? '#5be8c5' : '#ff94bb', '#114783', '#101332');
      c.fill();
    }
    for (let i = 0; i < 16; i++) {
      const x = (i * 43) % 204,
        y = -80 - ((i * 97) % 370),
        r = 4 + (i % 9);
      dot(c, x, y, r, '#8bf8ff34');
      dot(c, x - r * 0.4, y - r * 0.4, r * 0.25, '#d4ffff');
    }
    for (let i = 0; i < 3; i++) {
      const y = -230 - i * 84,
        x = 78 + ((i * 63) % 80);
      c.save();
      c.translate(x, y);
      if (i % 2) c.scale(-1, 1);
      const tone = i === 1 ? '#ff7d91' : '#ffc967';
      c.beginPath();
      c.moveTo(-18, 0);
      c.lineTo(-43, -18);
      c.quadraticCurveTo(-36, 0, -43, 18);
      c.fillStyle = tone;
      c.fill();
      c.beginPath();
      c.ellipse(0, 0, 26, 17, 0, 0, tau);
      c.fillStyle = gradient(c, -16, 34, '#fff3bd', tone, '#e14d86');
      c.fill();
      for (const d of [-10, 2]) line(c, d, -14, d - 1, 14, '#fff6dd', 5);
      dot(c, 14, -4, 4, '#121439');
      dot(c, 15, -5, 1.4, 'white');
      c.restore();
    }
    c.restore();
  }
}
export function border(c: Brush, x: number, y: number, w: number, h: number, accent: string) {
  box(c, x - 14, y - 14, w + 28, h + 33, 31, '#120c2c');
  box(
    c,
    x - 11,
    y - 11,
    w + 22,
    h + 22,
    28,
    gradient(c, y - 13, h + 25, '#fff1ae', '#f8b26d', '#a4476e', '#ffd992'),
    '#ffe9ac',
    2,
  );
  box(c, x - 5, y - 5, w + 10, h + 10, 21, '#21133c');
  box(c, x, y, w, h, 18, gradient(c, y, h, '#141635', accent, '#211434'), accent, 3);
  for (const edge of [x - 9, x + w + 9])
    for (let dy = 25; dy <= h - 23; dy += 28) dot(c, edge, y + dy, 2.15, '#fff2c8');
}
export function plush(c: Brush, kind: string, tone: string) {
  c.save();
  c.translate(64, 68);
  c.lineJoin = 'round';
  const fur = gradient(c, -46, 90, 'white', tone, tone, '#6e456f');
  const round = (x: number, y: number, w: number, h: number, fill: string | CanvasGradient) => {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = '#673b61';
    c.lineWidth = 3;
    c.stroke();
  };
  if (kind === 'star') {
    star(c, 0, 0, 57, tone, 5);
    c.strokeStyle = '#67365b';
    c.lineWidth = 4;
    c.stroke();
    dot(c, 0, 0, 29, fur);
  } else {
    const rabbit = kind === 'bunny';
    for (const side of [-1, 1]) {
      round(side * 22, rabbit ? -31 : -23, rabbit ? 11 : 16, rabbit ? 31 : 16, fur);
      dot(c, side * 22, rabbit ? -45 : -23, 8, '#ef93ad');
    }
    round(0, 22, 26, 23, fur);
    round(0, 22, 17, 19, '#fff5e6');
    for (const d of [-1, 1]) round(d * 23, 33, 13, 12, fur);
    round(0, -6, 39, 32, fur);
  }
  for (const side of [-1, 1]) {
    dot(c, 14 * side, -6, 6, '#381e45');
    dot(c, 14 * side - 2, -8, 2.2, 'white');
    dot(c, 21 * side, 4, 5, '#f983a4b0');
  }
  dot(c, 0, -1, 3.7, '#582d50');
  c.beginPath();
  c.arc(0, 0, 7, 0.3, Math.PI - 0.3);
  c.strokeStyle = '#582d50';
  c.lineWidth = 2.5;
  c.stroke();
  if (kind !== 'star') {
    for (const d of [-1, 1]) round(d * 10, 21, 9, 7, '#dc407f');
    dot(c, 0, 21, 6, '#ffda75');
  }
  c.restore();
}
export function reelSymbol(c: Brush, index: number) {
  c.translate(64, 64);
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.strokeStyle = '#fff8d8';
  const colour = ['#ffce51', '#b9adff', '#ff9fb4', '#60f7de'][index];
  halo(c, 0, 0, 64, colour + '88');
  if (index === 0) {
    star(c, 0, 0, 52, '#ffb334', 5);
    c.stroke();
    star(c, 0, -4, 37, '#ffef84', 5);
  }
  if (index === 1) {
    c.beginPath();
    c.arc(0, 0, 43, -1.28, 1.19, true);
    c.bezierCurveTo(-22, 32, -23, -32, 12, -41);
    c.fillStyle = gradient(c, -40, 84, '#fff6d4', '#b7b2ff', '#8561e5');
    c.fill();
    c.stroke();
    star(c, 26, -7, 21, '#fff2a6');
  }
  if (index === 2) {
    shell(c, 0, 30, 78, '#ff83a8');
    jewel(c, 0, 9, 17, 'white', '#fae8d9', '#956bab');
  }
  if (index === 3) {
    box(c, -19, -51, 38, 27, 12, '#224774', '#ffd080', 4);
    box(c, -31, -36, 62, 75, 21, '#267373', '#ffd080', 5);
    box(c, -23, -27, 46, 57, 16, gradient(c, -30, 57, '#15c9cc', '#87ffdc', '#fff4bc'));
    star(c, 0, 0, 21, '#fffced');
    for (const y of [-37, 38]) box(c, -34, y - 5, 68, 10, 5, '#ffe195');
    dot(c, 0, 48, 6, '#ffb84a');
  }
  star(c, -36, -33, 10, '#fff');
}
