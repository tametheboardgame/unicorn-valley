import type Phaser from 'phaser';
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

export function practiceStrip(view: ArcadeLayout) {
  return Math.max(view.touch, 52) + 12;
}

// These are local round settings, never catalogue variants or paid receipts.
export function practiceChoices<T extends string>(
  group: Phaser.GameObjects.Container,
  view: ArcadeLayout,
  options: readonly T[],
  selected: T,
  choose: (mode: T) => void,
  button: (
    x: number,
    y: number,
    name: string,
    label: string,
    press: () => void,
    variant: 'primary' | 'secondary',
    depth: number,
    width: number,
    height: number,
  ) => { objects: Phaser.GameObjects.GameObject[] },
  rowY = view.header + practiceStrip(view) / 2,
) {
  const span = Math.min(view.bw / options.length, Math.max(235, view.touch * 4));
  group.removeAll(true);
  options.forEach((mode, index) => {
    const x = view.cx + span * (index - (options.length - 1) / 2);
    const { objects } = button(
      x,
      rowY,
      'mode-' + index,
      mode,
      () => choose(mode),
      mode === selected ? 'primary' : 'secondary',
      0,
      span - 10,
      practiceStrip(view) - 12,
    );
    group.add(objects);
  });
}

type Layer = Phaser.GameObjects.Graphics;
export function drawClaw(
  hardware: Layer,
  jaws: Layer,
  gx: number,
  gy: number,
  rx: number,
  ry: number,
  sx: number,
  closed: boolean,
) {
  hardware
    .clear()
    .lineStyle(6 * sx, 0x312445)
    .lineBetween(rx, ry, gx, gy)
    .lineStyle(2 * sx, 0xbce4ff)
    .lineBetween(rx, ry, gx, gy)
    .fillStyle(0x402155)
    .fillRoundedRect(rx - 28 * sx, ry - 11 * sx, 56 * sx, 23 * sx, 6)
    .fillStyle(0xffbc65)
    .fillRoundedRect(rx - 23 * sx, ry - 8 * sx, 46 * sx, 15 * sx, 6);
  const grip = jaws.clear().setPosition(gx, gy).setScale(sx),
    jaw = closed ? 13 : 29;
  for (const side of [-1, 1])
    for (const [width, col] of [
      [10, 0x301b40],
      [6, 0xffd997],
    ]) {
      grip
        .lineStyle(width, col)
        .lineBetween(0, 0, jaw * side, 19)
        .lineBetween(jaw * side, 19, 12 * side, 35);
    }
  grip
    .fillStyle(0x46235a)
    .fillRoundedRect(-21, -18, 42, 35, 9)
    .fillStyle(0xf2619b)
    .fillRoundedRect(-18, -15, 36, 28, 8)
    .fillStyle(0xffeb9f)
    .fillCircle(0, -1, 7);
}

export function drawLever(lever: Layer, cx: number, leverY: number, handle: number, r: number) {
  lever
    .clear()
    .lineStyle(10, 0xffbe6c)
    .lineBetween(cx, leverY + 12, handle, leverY)
    .fillStyle(0x261733)
    .fillCircle(handle, leverY + 3, r + 3)
    .fillStyle(0xd94189)
    .fillCircle(handle, leverY, r)
    .fillStyle(0xff7aab)
    .fillCircle(handle, leverY - r * 0.15, r * 0.82)
    .fillStyle(0xffefd5)
    .fillCircle(handle - r * 0.25, leverY - r * 0.5, r * 0.23);
}

export function dropMarker(art: Layer, x: number, y: number, size: number) {
  art
    .fillStyle(0x2b143f)
    .fillTriangle(x - 14 * size, y - 19 * size, x + 14 * size, y - 19 * size, x, y + 4 * size)
    .fillStyle(0xffe673)
    .fillTriangle(x - 8 * size, y - 16 * size, x + 8 * size, y - 16 * size, x, y - size);
}

export function highlightReelRows(
  a: Layer,
  rows: readonly number[],
  left: number,
  top: number,
  span: number,
  cw: number,
  ch: number,
) {
  for (const row of rows) {
    const y = top + row * ch;
    a.lineStyle(5, 0xffec94).strokeRoundedRect(left + 10, y + 5, cw * span - 20, ch - 10, 14);
    a.fillStyle(0xffec94).fillTriangle(
      left + 10,
      y + ch / 2 - 12,
      left + 10,
      y + ch / 2 + 12,
      left + 26,
      y + ch / 2,
    );
  }
}

export function pearlBackdrop(
  c: Brush,
  v: ArcadeLayout,
  frame: { cy: number; width: number; height: number; s: number; ringY: number; base: number },
) {
  reef(c, v);
  const { width: w, height: h, s, ringY, base } = frame;
  const left = v.cx - w / 2,
    top = frame.cy - h / 2;
  border(c, left, top, w, h, '#197eab');
  c.save();
  c.beginPath();
  c.roundRect(left, top, w, h, 18);
  c.clip();
  c.fillStyle = gradient(c, top, h, '#084888', '#1096ac', '#4acfbe', '#176195');
  c.fillRect(left, top, w, h);
  for (let i = 0; i < 18; i++) {
    const x = left + (w * i) / 17;
    line(c, x, top, x - 86 * s, top + h, '#94fff214', 27 * s);
  }
  for (let i = 0; i < 140; i++) {
    const x = left + ((i * 103.6) % w),
      y = top + ((i * i * 5.4) % h);
    line(c, x, y, x + 29 * s, y - 1, '#cbffff50', 2 * s);
    if (i % 4 === 0) {
      dot(c, x, y, 6 * s, '#9ef9ff52');
      dot(c, x - 2 * s, y - 2 * s, 2 * s, '#ffffffaa');
    }
  }
  for (const d of [-1, 1]) {
    const x = v.cx + d * w * 0.43;
    c.save();
    c.translate(x, top + h * 0.72);
    c.scale(-d * s, s);
    c.globalAlpha = 0.68;
    for (let j = 0; j < 5; j++) {
      const xj = 7 * j - 21,
        peak = 38 + ((j * 37) % 64);
      c.beginPath();
      c.moveTo(xj, 9);
      c.bezierCurveTo(xj - 32, -24, xj + 21, -peak * 0.7, xj, -peak);
      c.quadraticCurveTo(xj - 5, -peak * 0.43, xj + 23, 8);
      c.fillStyle = gradient(c, -peak, peak, '#79ffd9', '#12659c');
      c.fill();
    }
    shell(c, 28, 10, 54, '#e69ccf');
    jewel(c, 28, -6, 13, '#fff6cf', '#f9e7f9', '#7a71c2');
    shell(c, 91, 6, 35, '#ffc09e');
    star(c, 127, -17, 22, '#ffc95f', 5);
    star(c, 127, -17, 13, '#fff1a9', 5);
    for (let j = 0; j < 5; j++) {
      const r = 6 + (j % 3) * 3,
        xj = 33 + Math.sin(j * 3.9) * 12,
        yj = -42 - j * 19;
      dot(c, xj, yj, r, '#ffffff44');
      dot(c, xj - 2, yj - 2, 2.7, '#fffbea');
    }
    c.restore();
  }
  c.restore();
  box(c, v.cx - w * 0.46, ringY - 25 * s, w * 0.92, 50 * s, 23 * s, '#102b6580', '#a8ffff69', 2);
  box(c, v.cx - w * 0.47, base - 12 * s, w * 0.94, 24 * s, 12 * s, '#0d2755', '#ffd09a', 3);
  for (let i = 0; i < 20; i++) dot(c, v.cx + (i - 9.5) * 43 * s, base, 2.5 * s, '#ffe8a7');
}

export function clawBackdrop(
  c: Brush,
  v: ArcadeLayout,
  frame: {
    x: (u: number) => number;
    y: (v: number) => number;
    sx: number;
    sy: number;
    leverY: number;
    lh: number;
    travel: number;
  },
) {
  night(c, v, '#a74895');
  const { x, y, sx, sy, leverY, lh, travel } = frame;
  border(c, x(222), y(189), 836 * sx, 332 * sy, '#a74da0');
  c.save();
  c.translate(x(0), y(0));
  c.scale(sx, sy);
  box(c, 233, 199, 814, 310, 13, gradient(c, 200, 310, '#404187', '#c18ad7', '#ffceca'));
  for (let i = 0; i < 42; i++)
    star(c, 260 + ((i * 132) % 765), 238 + ((i * 83) % 155), i % 3 ? 3 : 7, '#fff2b1');
  for (const [a, b] of [
    [305, 345],
    [593, 315],
    [879, 351],
  ]) {
    c.save();
    c.translate(a, b);
    c.scale(1, sx / sy);
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const r = [17, 24, 29, 21, 15][i];
      c.moveTo(i * 21 + r, 0);
      c.arc(i * 21, -r + 17, r, 0, 2 * Math.PI);
    }
    c.fillStyle = gradient(c, -37, 60, '#fff5e5bb', '#e7c7ff72');
    c.fill();
    c.restore();
  }
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 25; i++)
      dot(
        c,
        250 + 29 * i,
        418 + row * 34 + 9 * Math.sin(i),
        22,
        ['#7863ac', '#8d72c0', '#a481ce'][row],
      );
  box(c, 238, 205, 801, 18, 8, '#341b53');
  line(c, 250, 210, 1020, 210, '#d4f9ff', 4);
  box(c, 960, 416, 80, 85, 12, '#381a51', '#ffcf7e', 4);
  box(c, 967, 449, 66, 45, 7, '#0f1334');
  for (const d of [-1, 1]) line(c, 1000, 439, 1000 + d * 12, 427, '#9dfff1', 5);
  for (const offset of [0, 30]) line(c, 269 + offset, 312, 318 + offset, 241, '#fffaff40', 9);
  c.restore();
  box(
    c,
    v.cx - travel - 66,
    leverY - lh * 0.38,
    2 * travel + 132,
    lh * 0.76,
    lh * 0.36,
    '#211438',
    '#ffb7b3',
    3,
  );
  box(c, v.cx - travel - 8, leverY - 6, travel * 2 + 16, 12, 6, '#a971bd');
  for (const d of [-1, 1])
    for (const e of [-1, 1])
      line(
        c,
        v.cx + d * (travel + 48),
        leverY,
        v.cx + d * (travel + 33),
        leverY + e * 12,
        '#fff1c3',
        5,
      );
}
