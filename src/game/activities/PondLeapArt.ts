import type Phaser from 'phaser';
import type { PondLeapPoint } from './PondLeapRules';

export const POND_ART = 'rainbow-pond-water';

export function paintPond(scene: Phaser.Scene, width: number, height: number, reflection: boolean) {
  scene.cameras.main.setBackgroundColor('#146e77');
  if (scene.textures.exists(POND_ART)) {
    const art = scene.add.image(width / 2, height / 2, POND_ART);
    art.setScale(Math.max(width / art.width, height / art.height));
  }
  if (reflection) {
    const arc = scene.add.graphics().setName('pond-leap:rainbow-reflection');
    [0xff8aae, 0xffbe63, 0xffeb7d, 0x9ef188, 0x8deafa, 0xd199f9].forEach((colour, i) => {
      arc
        .lineStyle(7, colour, 0.38)
        .strokeEllipse(width / 2, height * 0.44, width * 0.82 - i * 13, height * 0.26 - i * 9);
    });
  }
}

// A floating leaf has a waterline, a cut edge and veins. The landing ring is
// a separate layer so it always remains visible around the next pad.
export function paintLeaf(
  scene: Phaser.Scene,
  point: PondLeapPoint,
  size: number,
  index: number,
  accent: number,
) {
  const g = scene.add
    .graphics()
    .setName('pond-leap:pad:' + index)
    .setPosition(point.x, point.y)
    .setScale(size);
  g.fillStyle(0x083b46, 0.46).fillEllipse(1, 10, 154, 59);
  g.lineStyle(2, 0xb6f9ef, 0.48).strokeEllipse(0, 9, 165, 66);
  function leaf(y: number, colour: number) {
    g.fillStyle(colour).beginPath().moveTo(-6, y);
    for (let i = 0; i <= 36; i++) {
      const t = 2.72 + (i * 5.86) / 36;
      g.lineTo(Math.cos(t) * 72, y + Math.sin(t) * 34);
    }
    g.closePath().fillPath();
  }
  leaf(7, 0x226447);
  leaf(3, 0x3f9146);
  leaf(0, 0x98d758);
  g.lineStyle(2, 0x5aa44f, 0.74);
  for (let i = 0; i < 8; i++) {
    const t = 0.12 + i * 0.78;
    g.lineBetween(0, 0, Math.cos(t) * 65, Math.sin(t) * 29);
  }
  g.fillStyle(0xd8f990, 0.86).fillEllipse(-26, -21, 36, 6);
  g.fillStyle(0xf6ffdc, 0.9).fillCircle(-44, -11, 3).fillCircle(-34, -8, 2);
  if (index % 2 === 1 || index === 0) {
    for (let i = 0; i < 7; i++) {
      const t = (i * 2 * Math.PI) / 7;
      g.fillStyle(i % 2 ? 0xfff5ea : accent).fillCircle(
        42 + 9 * Math.cos(t),
        -17 + 7 * Math.sin(t),
        7,
      );
    }
    g.fillStyle(0xcb683d).fillCircle(42, -16, 7);
    g.fillStyle(0xffdf60).fillCircle(42, -18, 6);
  }
  return g;
}

export function paintFrog(scene: Phaser.Scene, size: number) {
  const g = scene.add.graphics().setName('pond-leap:frog').setDepth(3).setScale(size);
  const ink = 0x224442;
  function oval(x: number, y: number, w: number, h: number, c: number) {
    g.fillStyle(c).fillEllipse(x, y, w, h);
    g.lineStyle(3, ink).strokeEllipse(x, y, w, h);
  }
  oval(0, -22, 62, 45, 0x6bb63e);
  g.fillStyle(0xffea9c).fillEllipse(1, -18, 42, 34);
  for (const d of [-1, 1]) {
    oval(d * 30, -13, 24, 23, 0x64b64c);
    oval(d * 20, -4, 25, 12, 0xabe658);
  }
  oval(0, -46, 88, 54, 0x91d74b);
  for (const d of [-1, 1]) {
    oval(24 * d, -69, 34, 34, 0x91d74b);
    g.fillStyle(0xfffce4).fillCircle(24 * d, -68, 13);
    g.fillStyle(0x242234).fillCircle(24 * d + 2, -67, 9);
    g.fillStyle(0xffffff).fillCircle(24 * d, -71, 3.5);
    g.fillStyle(0xff947a).fillEllipse(28 * d, -43, 14, 8);
    g.fillStyle(0x3c7134).fillCircle(5 * d, -50, 2);
  }
  g.fillStyle(0xe1f58b).fillEllipse(0, -35, 41, 22);
  g.lineStyle(3, ink)
    .beginPath()
    .arc(0, -48, 13, 0.43, Math.PI - 0.43, false)
    .strokePath();
  return g;
}
