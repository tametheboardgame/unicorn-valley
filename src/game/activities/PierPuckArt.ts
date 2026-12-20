import type { PierPuckLayout } from '../minigames/PierPuckLayout';
import { PIER_PUCK_TABLE } from '../minigames/PierPuckRules';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const pink = '#ff73be';
const ice = '#6cfaff';
const gold = '#ffdd87';

function gradient(c: Brush, y: number, h: number, ...colours: string[]) {
  const fill = c.createLinearGradient(0, y, 0, y + h);
  for (const [i, colour] of colours.entries()) fill.addColorStop(i / (colours.length - 1), colour);
  return fill;
}
function box(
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
function dot(c: Brush, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = fill;
  c.fill();
}
function halo(c: Brush, x: number, y: number, r: number, colour: string) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, colour);
  glow.addColorStop(1, `${colour.slice(0, 7)}00`);
  dot(c, x, y, r, glow);
}
function line(c: Brush, x: number, y: number, u: number, v: number, colour: string, size: number) {
  c.strokeStyle = colour;
  c.lineWidth = size;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function star(c: Brush, x: number, y: number, r: number, colour: string, points = 4) {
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

/** Distant fairground on the water. Draw once for each viewport, never once per frame. */
function harbour(c: Brush, layout: PierPuckLayout) {
  const { width: w, height: h, rink, tall } = layout;
  const horizon = tall ? rink.y - 8 : h * 0.57;
  const sky = gradient(c, 0, horizon, '#110e38', '#302067', '#82419c', '#ff9388');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, horizon);
  c.fillStyle = gradient(c, horizon, h - horizon, '#5356a5', '#282459', '#100f32');
  c.fillRect(0, horizon, w, h - horizon);
  let seed = 81;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < 210; i++) {
    const x = random() * w,
      y = random() * horizon;
    if (i % 10 === 0) star(c, x, y, 2 + random() * 5, '#ffefbb');
    else dot(c, x, y, 0.5 + random() * 1.45, '#fff8e2be');
  }
  const edge = tall ? Math.min(w * 0.18, 133) : Math.max(72, rink.x * 0.52);
  const r = tall ? Math.min(84, horizon * 0.28) : Math.min(108, edge * 0.96);
  const cy = horizon - 1.38 * r;
  c.save();
  c.translate(edge, cy);
  halo(c, 0, 0, r * 1.45, '#ff94a9b0');
  for (const side of [-1, 1]) line(c, 0, 0, side * r * 0.56, 1.4 * r, '#30204c', 8);
  for (const radius of [r * 0.84, r]) {
    c.beginPath();
    c.arc(0, 0, radius, 0, tau);
    c.strokeStyle = '#5a2b70';
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = '#ffc78d';
    c.lineWidth = 1.8;
    c.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const x = Math.cos((tau * i) / 16) * r,
      y = Math.sin((tau * i) / 16) * r;
    line(c, 0, 0, x, y, '#ffc6ab99', 1.6);
    box(c, x - 7, y, 14, 11, 4, i % 2 ? '#f45e9d' : '#3ab8dc', '#401c5a', 2);
    box(c, x - 5, y + 1, 10, 4, 1, '#fff4ac');
    halo(c, x, y, 11, '#ffb648bb');
    dot(c, x, y, 2, '#fffbdc');
  }
  dot(c, 0, 0, 14, '#733567');
  star(c, 0, 0, 12, gold, 5);
  c.restore();
  const beacon = w - edge * 0.9;
  c.save();
  c.translate(beacon, horizon);
  c.scale(r / 100, r / 100);
  c.beginPath();
  c.moveTo(0, -184);
  c.lineTo(-190, -244);
  c.lineTo(-190, -180);
  c.fillStyle = '#fff4bc42';
  c.fill();
  c.beginPath();
  c.moveTo(-16, -160);
  c.lineTo(16, -160);
  c.lineTo(30, 0);
  c.lineTo(-30, 0);
  c.closePath();
  c.fillStyle = '#fcd9c3';
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 3; i++) line(c, -34, -105 + 54 * i, 34, -147 + 54 * i, '#d84e80', 27);
  c.fillStyle = '#32194b50';
  c.fillRect(5, -160, 40, 170);
  c.restore();
  box(c, -23, -200, 46, 42, 4, '#322254');
  box(c, -16, -193, 32, 24, 3, '#fff8b4');
  box(c, -31, -165, 62, 9, 3, '#251948');
  c.beginPath();
  c.moveTo(-33, -201);
  c.lineTo(0, -226);
  c.lineTo(33, -201);
  c.fillStyle = '#fb6485';
  c.fill();
  dot(c, 0, -227, 4, gold);
  halo(c, 0, -182, 67, '#ffdc7dcc');
  dot(c, 0, -182, 7, '#fffdeb');
  c.restore();
  for (let x = 0; x < w; x += 26) {
    const top = horizon - 4 - random() * 32;
    box(c, x, top, 27, horizon - top + 2, 4, '#382150');
    for (let k = 0; k < 3; k++) dot(c, x + 5 + k * 8, top + 6, 2, random() > 0.4 ? gold : pink);
    line(c, x, horizon, x, horizon + 29, '#2d1b4c', 6);
  }
  for (let i = 0; i < 650; i++) {
    const x = random() * w,
      dy = random() * (h - horizon);
    const lit = Math.min(Math.abs(x - edge), Math.abs(x - beacon)) < r * random();
    line(
      c,
      x,
      horizon + dy,
      x + 6 + random() * 30,
      horizon + dy,
      lit ? '#ffc69977' : '#8edef733',
      1 + random() * 2,
    );
  }
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    const span = tall ? w * 0.52 : Math.max(260, rink.x * 1.5);
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        x = span * t,
        y = 70 + 53 * Math.sin(t * Math.PI) - 32 * t;
      if (i)
        line(
          c,
          span * (t - 1 / 12),
          70 + 53 * Math.sin((t - 1 / 12) * Math.PI) - 32 * (t - 1 / 12),
          x,
          y,
          '#20133b',
          3,
        );
      halo(c, x, y + 6, 17, '#ffbf7d99');
      dot(c, x, y + 6, 4, i % 3 ? gold : '#fffad9');
    }
    c.restore();
  }
}

function rinkArt(c: Brush) {
  const { width: w, height: h } = PIER_PUCK_TABLE;
  c.save();
  c.lineCap = 'round';
  box(c, -15, -12, w + 30, h + 33, 26, '#0c0b2a99');
  box(
    c,
    -13,
    -13,
    w + 26,
    h + 29,
    22,
    gradient(c, -12, h, '#abefff', '#5a8af7', '#7550bd', '#ca54be', '#ff9ba2'),
    '#21133d',
    3,
  );
  box(c, -9, -9, w + 18, h + 18, 19, '#131435', '#fff3cf', 1.4);
  box(
    c,
    -2,
    -2,
    w + 4,
    h + 4,
    13,
    gradient(c, 0, h, '#184d79', '#133b68', '#1c2954', '#372862', '#622e66'),
  );
  c.save();
  c.beginPath();
  c.roundRect(0, 0, w, h, 12);
  c.clip();
  for (const [y, col] of [
    [0, ice],
    [h, pink],
  ] as const) {
    c.save();
    c.translate(0, y);
    if (y) c.scale(1, -1);
    halo(c, w / 2, 0, 205, `${col}4d`);
    for (const side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      halo(c, 0, 0, 175, `${col}35`);
      for (let i = 0; i < 3; i++) {
        const dx = 44 + i * 15;
        line(c, dx, 0, 0, dx, `${col}38`, 6);
      }
      for (let i = 0; i < 3; i++) {
        const x = 58 + i * 15;
        line(c, x, 98, x + 7, 91, `${col}5a`, 3);
        line(c, x + 7, 91, x + 14, 98, `${col}5a`, 3);
      }
      c.restore();
    }
    c.beginPath();
    c.arc(w / 2, 0, 85, 0, Math.PI);
    c.fillStyle = `${col}16`;
    c.fill();
    c.strokeStyle = `${col}ae`;
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }
  for (let y = 6; y < h; y += 10) for (let x = 5; x < w; x += 10) dot(c, x, y, 0.94, '#08163065');
  for (const x of [103, 529]) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + 88, 0);
    c.lineTo(x - 78, h);
    c.lineTo(x - 166, h);
    c.fillStyle = '#9edfff08';
    c.fill();
  }
  line(c, 0, h / 2, w, h / 2, '#bcf6ff83', 2);
  c.translate(w / 2, h / 2);
  dot(c, 0, 0, 69, '#1c345f');
  for (const r of [69, 61, 45]) {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.strokeStyle = '#b3f4ff88';
    c.lineWidth = r === 69 ? 2.5 : 1.1;
    c.stroke();
  }
  for (let i = 0; i < 32; i++) {
    c.rotate(tau / 32);
    line(c, 0, 55, 0, i % 4 === 0 ? 48 : 52, '#8cd9ec99', 1.6);
  }
  star(c, 0, 0, 48, '#74cee54d', 8);
  star(c, 0, 0, 52, '#b7f9ff8c');
  star(c, 0, 0, 34, '#213960');
  for (const side of [-1, 1]) {
    for (const d of [84, 101]) star(c, side * d, 0, d === 84 ? 7 : 4, '#c6ecf9ad');
    for (const dy of [-1, 1]) {
      const x = side * 208,
        y = dy * 90;
      c.beginPath();
      c.arc(x, y, 30, 0, tau);
      c.strokeStyle = '#bce2ff48';
      c.lineWidth = 1.5;
      c.stroke();
      star(c, x, y, 12, '#bdffff4a');
    }
  }
  c.restore();
  for (const top of [true, false]) {
    const colour = top ? ice : pink;
    const goal = top ? PIER_PUCK_TABLE.keeperGoalWidth : PIER_PUCK_TABLE.playerGoalWidth;
    c.save();
    if (!top) {
      c.translate(w, h);
      c.rotate(Math.PI);
    }
    c.shadowColor = colour;
    c.shadowBlur = 11;
    c.beginPath();
    c.moveTo(0, h / 2);
    c.arcTo(0, 0, 12, 0, 12);
    c.lineTo(w - 12, 0);
    c.arcTo(w, 0, w, 12, 12);
    c.lineTo(w, h / 2);
    c.lineWidth = 3.8;
    c.strokeStyle = colour;
    c.stroke();
    c.lineWidth = 1.3;
    c.strokeStyle = '#fff';
    c.stroke();
    c.shadowBlur = 0;
    box(c, (w - goal) / 2, -11, goal, 17, 6, '#080f28', colour, 1.8);
    for (let i = 0; i < 17; i++)
      line(
        c,
        w / 2 + ((i - 8) * goal) / 19 - 3,
        1,
        w / 2 + ((i - 8) * goal) / 19 + 2,
        -6,
        `${colour}66`,
        2,
      );
    for (const sign of [-1, 1]) {
      const px = w / 2 + (sign * goal) / 2;
      dot(c, px, 0, 6, colour);
      dot(c, px, 0, 3.6, '#fff');
      for (let j = 0; j < 9; j++)
        dot(c, w / 2 + sign * (goal / 2 + 18 + j * 24), -5.2, 1.6, '#ffe9bb');
    }
    c.restore();
  }
  c.restore();
}

/** The player is a star, the keeper a crescent. Both cues survive loss of colour. */
export function paintPuckPiece(c: Brush, kind: 'player' | 'keeper' | 'disc') {
  const player = kind === 'player',
    disc = kind === 'disc';
  const rim = disc ? '#ffce69' : player ? pink : ice;
  const mid = disc ? '#ffae27' : player ? '#fa388d' : '#12c4ef';
  const dark = disc ? '#8a3f19' : player ? '#822964' : '#135486';
  c.translate(80, 80);
  halo(c, 0, 0, 80, `${rim}78`);
  dot(c, 0, 6, 51, '#080a338a');
  dot(c, 0, 0, 50, dark);
  dot(c, 0, -3, 49, gradient(c, -51, 96, '#fffbe6', rim, mid));
  dot(c, 0, -4, 43, gradient(c, -46, 89, mid, dark));
  dot(c, 0, -3, 38, gradient(c, -40, 78, rim, mid));
  dot(c, 0, -3, 31, dark);
  dot(c, 0, -7, 30, gradient(c, -37, 60, '#fff', rim, mid));
  dot(c, 0, -6, 26, gradient(c, -33, 56, mid, dark));
  if (player || disc) star(c, 0, -6, disc ? 22 : 20, '#fff7d5', 5);
  else {
    c.beginPath();
    c.arc(0, -6, 17, -1.44, 0.54, true);
    c.arc(11, -12, 15, 1.34, 4.07);
    c.fillStyle = '#e8ffff';
    c.fill();
    star(c, 10, -13, 7, '#fff');
  }
  c.beginPath();
  c.arc(0, -3, 45, 3.7, 4.53);
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.strokeStyle = '#ffffffbc';
  c.stroke();
}

export function paintPier(c: Brush, layout: PierPuckLayout) {
  const { width: w, rink, scale, pad, tall, header } = layout;
  harbour(c, layout);
  c.save();
  c.translate(rink.x, rink.y);
  c.scale(scale, scale);
  rinkArt(c);
  c.restore();
  if (pad) {
    box(c, pad.x, pad.y, pad.width, pad.height, 36, '#211748dc', '#cb92e3', 3);
    box(c, pad.x + 9, pad.y + 9, pad.width - 18, pad.height - 18, 30, '#68367540', '#ffc1e555', 2);
    for (let y = pad.y + 32; y < pad.y + pad.height - 18; y += 24)
      for (let x = pad.x + 32; x < pad.x + pad.width - 18; x += 24) dot(c, x, y, 1.7, '#dfc4ff43');
  }
  c.save();
  c.translate(w / 2, tall ? header * 0.3 : header / 2);
  const size = Math.min(tall ? 65 : 48, tall ? (w - 250 * layout.unit) * 0.17 : 48 * layout.ratio);
  c.font = `italic 1000 ${Math.max(size, 23)}px ${UI_DESIGN_TOKENS.typography.family}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const word = 'PIER PUCK';
  const maxWidth = tall
    ? Math.max(82, Math.min(w - 380, w - 275 * layout.unit))
    : 270 * layout.ratio;
  c.lineWidth = 9;
  c.strokeStyle = '#1a133c';
  c.strokeText(word, 0, 2, maxWidth);
  c.lineWidth = 4;
  c.strokeStyle = '#ad4484';
  c.strokeText(word, 0, 2, maxWidth);
  c.fillStyle = gradient(c, -size * 0.45, size, '#fffdeb', '#ffedaf', '#ffb446');
  c.fillText(word, 0, -1, maxWidth);
  const edge = Math.min(c.measureText(word).width, maxWidth) / 2;
  if (!tall || (w > 750 && w - maxWidth > 315 * layout.unit))
    for (const s of [-1, 1]) star(c, s * (edge + 17 * layout.ratio), 0, 10 * layout.ratio, gold);
  c.restore();
}
