import { reef } from './CabinetArt';
import { BILLIARD_POCKETS } from '../minigames/TidepoolBilliardsRules';
import { billiardLayout, type ArcadeLayout } from '../minigames/ArcadeLayout';
import { type Brush, box, gradient, halo, line, shell, star, dot, tau, jewel } from './ArcadeArt';

export function tidepool(c: Brush, v: ArcadeLayout) {
  reef(c, v);
  const { scale, cx, middle, slider } = billiardLayout(v);
  c.save();
  c.translate(cx, middle);
  if (v.tall) c.rotate(-Math.PI / 2);
  c.scale(scale, scale);
  c.translate(-384, -168);
  // Varnished rail and gilded inlays.
  box(c, -34, -33, 836, 406, 42, '#140f2b');
  box(
    c,
    -32,
    -32,
    832,
    400,
    39,
    gradient(c, -32, 400, '#ffedae', '#e08740', '#91472f', '#ffc36f'),
    '#4e2040',
    3,
  );
  box(
    c,
    -27,
    -27,
    822,
    390,
    36,
    gradient(c, -27, 390, '#b3684c', '#5c2943', '#653342', '#9f5642'),
    '#fff8c1',
    2,
  );
  box(c, -14, -14, 796, 364, 24, '#123952', '#ffc46f', 2);
  box(c, -9, -9, 786, 354, 20, '#42dcc6', '#001f46', 2);
  box(c, 0, 0, 768, 336, 14, gradient(c, 0, 336, '#044863', '#067d82', '#005474'), '#06394b', 3);
  c.save();
  c.beginPath();
  c.roundRect(0, 0, 768, 336, 12);
  c.clip();
  halo(c, 343, 126, 345, '#38edbf4d');
  for (let i = 0; i < 2200; i++)
    dot(c, (i * 83.29) % 768, (i * i * 1.723) % 336, 0.62, '#f2ffff1a');
  box(c, 12, 12, 744, 312, 14, '#ffffff00', '#aef5dc49', 1);
  c.globalAlpha = 0.16;
  for (const r of [75, 69, 49]) {
    c.beginPath();
    c.arc(384, 168, r, 0, tau);
    c.strokeStyle = '#c4fdea';
    c.lineWidth = 2;
    c.stroke();
  }
  shell(c, 384, 190, 44, '#afffea');
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) star(c, 384 + side * (76 + i * 16), 168, 10 - i * 2, '#ddffee');
  }
  c.restore();
  for (const y of [-21, 357]) for (let i = 1; i < 8; i++) star(c, 96 * i, y, 6, '#ffe2a4');
  for (const x of [-21, 789]) for (let i = 1; i <= 3; i++) star(c, x, 84 * i, 6, '#ffe2a4');
  for (const { x, y } of BILLIARD_POCKETS) {
    dot(c, x, y, 31, '#3a2139');
    dot(c, x, y, 29.5, gradient(c, y - 28, 56, '#fff8bf', '#e49846', '#ffd483'));
    dot(c, x, y, 27, gradient(c, y - 27, 54, '#030725', '#08263c', '#207687'));
    dot(c, x, y - 2, 23, '#050e25');
    for (let i = 0; i < 6; i++)
      dot(c, x + Math.cos((i * tau) / 6) * 28, y + Math.sin((i * tau) / 6) * 28, 1, '#fffbd0');
  }
  c.restore();
  c.save();
  c.translate(slider.x, slider.y);
  if (slider.vertical) c.rotate(-Math.PI / 2);
  box(c, -slider.length / 2 - 20, -14, slider.length + 40, 28, 14, '#110f2c', '#b58ed4', 2);
  for (let i = 0; i <= 20; i++) {
    const x = (i / 20 - 0.5) * slider.length;
    line(c, x, -6, x, 6, i % 5 ? '#705588' : '#ebc7e2', 2);
  }
  c.restore();
}
export function poolBall(c: Brush, i: number) {
  const colours = [
    ['#fffcda', '#a0adbd'],
    ['#ff535c', '#a61648'],
    ['#ffbb36', '#b34e07'],
    ['#b182fc', '#542da2'],
  ][i];
  dot(c, 49, 54, 39, '#061a39a8');
  jewel(c, 46, 46, 38, '#fff', ...(colours as [string, string]));
  if (i) {
    dot(c, 46, 46, 20, '#fff4d7');
    c.font = 'bold 29px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#361b43';
    c.fillText(String(i), 46, 47);
  }
}
