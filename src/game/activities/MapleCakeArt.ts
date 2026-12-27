import type Phaser from 'phaser';
import type {
  BakeryCakeTheme,
  BakeryFinish,
  BakeryTopping,
} from '../../content/r65RepeatableActivities';

type Pen = Phaser.GameObjects.Graphics;
export const BAKING_TABLE = 'maple-baking-worktop';
const icing = {
  sunshine: [0xffb336, 0xffda54, 0xffec92],
  moonflower: [0x8a72cc, 0xb698ed, 0xdbcaff],
  rainbow: [0x6dd6d2, 0xffcd60, 0xff86b8],
};
// Keep the same outlines and layers on the tray, in the oven and on the plate.
export function paintSponge(
  g: Pen,
  x: number,
  y: number,
  w: number,
  theme: BakeryCakeTheme,
  i: number,
) {
  const left = x - w / 2;
  const edge = 0x934535;
  g.fillStyle(edge).fillRoundedRect(left, y - 30, w, 67, 18);
  g.fillStyle(0xe19b55).fillRoundedRect(left + 3, y - 27, w - 6, 60, 16);
  g.fillStyle(0xffce7c).fillRoundedRect(left + 5, y - 19, w - 10, 46, 13);
  g.fillStyle(0x9f4158).fillRoundedRect(left + 3, y + 10, w - 6, 9, 4);
  g.fillStyle(0xfff2cf).fillRoundedRect(left + 2, y + 6, w - 4, 8, 4);
  g.fillStyle(0xbd7335, 0.7);
  for (let k = 1; k < 22; k++)
    g.fillCircle(
      left + 8 + (k * (w - 16)) / 23,
      y + (k % 3 === 0 ? 22 : -4 + (k % 8)),
      1.5 + (k % 2),
    );
  const glaze = icing[theme][i];
  g.fillStyle(0x793a5c, 0.4).fillRoundedRect(left, y - 20, w, 15, 8);
  g.fillStyle(glaze).fillRoundedRect(left, y - 29, w, 20, 9);
  for (let k = 0; k < 7; k++) {
    const size = k % 2 === 0 ? 14 : 8;
    g.fillRoundedRect(left + 10 + (k * (w - 36)) / 6, y - 19, 16, 10 + size, 8);
  }
  g.fillStyle(0xfff2df).fillEllipse(x, y - 28, w - 2, 20);
  g.fillStyle(glaze).fillEllipse(x, y - 29, w - 12, 15);
  g.fillStyle(0xffffff, 0.8).fillEllipse(x - w * 0.22, y - 31, w * 0.29, 4);
}
function topper(g: Pen, kind: BakeryTopping, x: number, y: number) {
  if (kind === 'berries') {
    g.fillStyle(0x9f2246).fillCircle(x, y, 16);
    g.fillStyle(0xf74565).fillCircle(x, y - 2, 14);
    g.fillStyle(0xfff6c7);
    for (const a of [-6, 0, 6]) g.fillEllipse(x + a, y + (a ? 1 : 7), 3, 4);
    g.fillStyle(0x41925f)
      .fillTriangle(x - 15, y - 16, x + 14, y - 16, x, y - 7)
      .fillEllipse(x + 2, y - 17, 7, 12);
    g.fillStyle(0xffbcb7).fillEllipse(x - 6, y - 7, 6, 4);
  } else if (kind === 'clouds') {
    for (const [dx, dy, r] of [
      [-11, 1, 10],
      [11, 1, 10],
      [0, -5, 14],
    ]) {
      g.fillStyle(0x81bfdd).fillCircle(x + dx, y + dy + 3, r + 1);
      g.fillStyle(0xfffefd).fillCircle(x + dx, y + dy, r);
    }
  } else {
    for (const [r, c] of [
      [20, 0xd88532],
      [16, 0xffe449],
    ]) {
      g.fillStyle(c).beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (Math.PI * k) / 5 - Math.PI / 2;
        const dx = x + Math.cos(a) * (k % 2 ? r / 2 : r),
          dy = y + Math.sin(a) * (k % 2 ? r / 2 : r);
        if (k === 0) g.moveTo(dx, dy);
        else g.lineTo(dx, dy);
      }
      g.closePath().fillPath();
    }
    g.fillStyle(0xfff6c7).fillCircle(x - 3, y - 3, 3);
  }
}
function flourish(g: Pen, kind: BakeryFinish, x: number, y: number) {
  if (kind === 'ribbon') {
    g.fillStyle(0xbb3765).fillRoundedRect(x - 112, y - 9, 224, 19, 7);
    g.fillStyle(0xff81a1).fillRoundedRect(x - 111, y - 7, 222, 8, 4);
    for (const d of [-1, 1]) {
      g.fillStyle(0xb7215a).fillTriangle(x, y, x + d * 23, y + 25, x + d * 5, y + 18);
      g.fillStyle(0xe34171)
        .fillTriangle(x, y, x + d * 27, y - 15, x + d * 27, y + 15)
        .fillEllipse(x + d * 25, y, 22, 31);
      g.fillStyle(0xff92a2).fillEllipse(x + d * 25, y - 6, 13, 8);
    }
    g.fillStyle(0xffb342).fillCircle(x, y, 10);
  } else if (kind === 'swirl') {
    for (let i = 0; i < 5; i++) {
      g.fillStyle(0x448996).fillEllipse(x + Math.sin(i) * 5, y - i * 9, 62 - i * 10, 16);
      g.fillStyle(0xc4fff1).fillEllipse(x + Math.sin(i) * 5, y - 3 - i * 9, 61 - i * 10, 12);
    }
  } else {
    for (let n = 0; n < 25; n++) {
      const a = x - 85 + ((n * 31) % 166),
        b = y - 7 + ((n * 7) % 17);
      g.lineStyle(4, [0xf74d75, 0x7b4cad, 0xffec66, 0x428cab][n % 4]).lineBetween(
        a,
        b,
        a + 4,
        b + (n % 2 ? 5 : -5),
      );
    }
  }
}
export function paintCake(
  g: Pen,
  theme: BakeryCakeTheme,
  offsets: number[],
  topping: BakeryTopping | null,
  finish: BakeryFinish | null,
) {
  g.fillStyle(0x79354a, 0.25).fillEllipse(4, 79, 343, 42);
  g.fillStyle(0x785388).fillEllipse(0, 74, 336, 44);
  g.fillStyle(0xfdf2d6).fillEllipse(0, 68, 336, 43);
  g.lineStyle(4, 0xe3ae43).strokeEllipse(0, 68, 316, 36);
  [230, 205, 180].forEach((w, i) => {
    paintSponge(g, offsets[i], 37 - 60 * i, w, theme, i);
  });
  const top = offsets[2];
  if (topping) for (const dx of [-58, 0, 58]) topper(g, topping, top + dx, -127);
  if (finish === 'ribbon') flourish(g, finish, offsets[0], 45);
  if (finish === 'swirl') flourish(g, finish, top, -139);
  if (finish === 'sprinkles')
    for (let i = 0; i < 3; i++) flourish(g, finish, offsets[i], 20 - i * 60);
  return g;
}
export function paintChoice(g: Pen, name: string) {
  const key = name.split(':')[1];
  if (name.includes('recipe:'))
    paintCake(
      g,
      key as BakeryCakeTheme,
      [-10, 12, 0],
      key === 'sunshine' ? 'stars' : key === 'rainbow' ? 'berries' : 'clouds',
      null,
    ).setScale(0.47);
  else if (name.includes('topping:')) topper(g, key as BakeryTopping, 0, 0);
  else flourish(g, key as BakeryFinish, 0, key === 'swirl' ? 16 : 0);
  return g;
}
