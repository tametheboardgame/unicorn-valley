import type Phaser from 'phaser';
import { getPaintedUnicornArt } from './PaintedUnicornRuntime';
import {
  BODY_COLOURS,
  colourValue,
  EYE_COLOURS,
  HAIR_COLOURS,
  type UnicornAppearance,
} from './UnicornAppearance';

export const FRONT_UNICORN_PORTRAIT_SIZE = 192;

function shade(colour: number, target: number, amount: number): string {
  const channel = (shift: number) =>
    Math.round(((colour >> shift) & 255) * (1 - amount) + ((target >> shift) & 255) * amount);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function oval(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A forward-facing bust, using the normal appearance palette and painted mane/accessories.
 * Render once into a transparent canvas; no new gameplay pose or per-frame drawing. */
export function createFrontFacingUnicornPortrait(
  scene: Phaser.Scene,
  appearance: UnicornAppearance,
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = FRONT_UNICORN_PORTRAIT_SIZE;
  canvas.height = FRONT_UNICORN_PORTRAIT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(FRONT_UNICORN_PORTRAIT_SIZE / 160, FRONT_UNICORN_PORTRAIT_SIZE / 160);
  ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const coat = colourValue(BODY_COLOURS, appearance.bodyColour);
  const hair = colourValue(HAIR_COLOURS, appearance.maneColour);
  const eye = colourValue(EYE_COLOURS, appearance.eyeColour);
  const outline = shade(coat, 0x49304d, 0.57);
  const coatLight = shade(coat, 0xfff9ed, 0.48);
  const coatShade = shade(coat, 0x6e4d7c, 0.38);
  const hairShade = shade(hair, 0x49304d, 0.42);
  const hairLight = shade(hair, 0xfff5df, 0.37);
  const painter = getPaintedUnicornArt(scene);
  const mane = painter?.createPaintedComponent(
    scene,
    'maneStyle',
    appearance.maneStyle,
    appearance.maneColour,
  );

  // Flowing mane behind both ears and shoulders.
  const hairGradient = ctx.createLinearGradient(25, 36, 126, 143);
  hairGradient.addColorStop(0, hairLight);
  hairGradient.addColorStop(0.4, shade(hair, 0xffffff, 0.08));
  hairGradient.addColorStop(1, hairShade);
  oval(ctx, 49, 100, 30, 55, hairGradient);
  oval(ctx, 112, 100, 30, 55, hairGradient);
  if (mane) {
    ctx.drawImage(mane, -2, 24, 107, 133);
    ctx.save();
    ctx.translate(160, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(mane, -2, 24, 107, 133);
    ctx.restore();
  }

  // Chest and neck are partially hidden by the front of the seating tier.
  const neck = ctx.createLinearGradient(46, 103, 116, 158);
  neck.addColorStop(0, coatLight);
  neck.addColorStop(0.65, shade(coat, 0xffffff, 0.08));
  neck.addColorStop(1, coatShade);
  ctx.beginPath();
  ctx.moveTo(58, 102);
  ctx.bezierCurveTo(52, 126, 51, 133, 33, 157);
  ctx.quadraticCurveTo(80, 168, 127, 157);
  ctx.bezierCurveTo(109, 133, 108, 126, 102, 102);
  ctx.closePath();
  ctx.fillStyle = neck;
  ctx.fill();

  // Two clearly visible ears, with warm shaded interiors.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(80, 0);
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(25, 64);
    ctx.bezierCurveTo(25, 46, 34, 22, 43, 22);
    ctx.bezierCurveTo(51, 30, 51, 52, 42, 70);
    ctx.closePath();
    ctx.fillStyle = coatShade;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, 56);
    ctx.quadraticCurveTo(34, 36, 42, 30);
    ctx.quadraticCurveTo(46, 44, 40, 58);
    ctx.closePath();
    ctx.fillStyle = shade(coat, 0xd58aaf, 0.6);
    ctx.fill();
    ctx.restore();
  }

  // Rounded horse forehead, tapered cheeks and a forward-facing muzzle.
  const face = ctx.createRadialGradient(65, 66, 5, 80, 86, 61);
  face.addColorStop(0, coatLight);
  face.addColorStop(0.63, shade(coat, 0xffffff, 0.1));
  face.addColorStop(1, coatShade);
  ctx.beginPath();
  ctx.moveTo(80, 39);
  ctx.bezierCurveTo(46, 39, 35, 62, 38, 87);
  ctx.bezierCurveTo(40, 106, 48, 116, 54, 130);
  ctx.quadraticCurveTo(80, 147, 106, 130);
  ctx.bezierCurveTo(112, 116, 120, 106, 122, 87);
  ctx.bezierCurveTo(125, 62, 114, 39, 80, 39);
  ctx.closePath();
  ctx.fillStyle = face;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Shaded, central golden horn, rather than a mirrored side silhouette.
  const horn = ctx.createLinearGradient(71, 0, 92, 47);
  horn.addColorStop(0, '#fff1b9');
  horn.addColorStop(0.47, '#e5b963');
  horn.addColorStop(0.74, '#ffe6a0');
  horn.addColorStop(1, '#ac7944');
  ctx.beginPath();
  ctx.moveTo(70, 49);
  ctx.quadraticCurveTo(77, 15, 81, 4);
  ctx.quadraticCurveTo(87, 19, 92, 49);
  ctx.quadraticCurveTo(80, 54, 70, 49);
  ctx.closePath();
  ctx.fillStyle = horn;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = '#ae7944';
  ctx.lineWidth = 1.9;
  for (let y = 15; y < 51; y += 8) {
    ctx.beginPath();
    ctx.moveTo(68, y + 6);
    ctx.quadraticCurveTo(81, y + 3, 95, y - 3);
    ctx.stroke();
  }
  ctx.restore();

  // Forelock, lit strands and the existing painted accessory artwork.
  ctx.beginPath();
  ctx.moveTo(42, 69);
  ctx.bezierCurveTo(35, 43, 58, 35, 79, 46);
  ctx.bezierCurveTo(99, 32, 125, 43, 121, 65);
  ctx.bezierCurveTo(108, 53, 101, 59, 91, 67);
  ctx.quadraticCurveTo(79, 76, 69, 61);
  ctx.quadraticCurveTo(53, 56, 42, 69);
  ctx.closePath();
  ctx.fillStyle = hairGradient;
  ctx.fill();
  ctx.strokeStyle = hairShade;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = hairLight;
  ctx.lineWidth = 2;
  for (let offset = 0; offset < 3; offset++) {
    ctx.beginPath();
    ctx.moveTo(47 + offset * 7, 55);
    ctx.quadraticCurveTo(58 + offset * 8, 43, 73 + offset * 8, 55 + offset * 2);
    ctx.stroke();
  }
  if (appearance.accessory !== 'none') {
    const accessory = painter?.createPaintedComponent(
      scene,
      'accessory',
      appearance.accessory,
      undefined,
    );
    if (accessory) ctx.drawImage(accessory, 29, 40, 32, 32);
  }

  // Matched eyes face the course; pupils and highlights remain readable at crowd scale.
  for (const side of [-1, 1]) {
    const x = 80 + side * 22;
    ctx.beginPath();
    ctx.ellipse(x, 84, 13, 15, side * -0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#fff9f3';
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.stroke();
    const iris = ctx.createRadialGradient(x - 2, 80, 1, x, 86, 10);
    iris.addColorStop(0, shade(eye, 0xffffff, 0.5));
    iris.addColorStop(1, shade(eye, 0x291f3b, 0.33));
    oval(ctx, x - side * 2, 85, 8.5, 11, iris);
    oval(ctx, x - side * 2, 85, 4.3, 7.8, '#33283e');
    oval(ctx, x - side * 2 - 3, 80, 2.5, 3.3, '#ffffff');
    oval(ctx, x - side * 2 + 3, 90, 1.2, 1.2, '#fff4db');
    oval(ctx, 80 + side * 31, 104, 7, 3.6, shade(coat, 0xe49eb8, 0.44));
  }

  const muzzle = ctx.createRadialGradient(73, 111, 3, 80, 120, 31);
  muzzle.addColorStop(0, shade(coat, 0xfff6e8, 0.72));
  muzzle.addColorStop(1, shade(coat, 0xc484a0, 0.35));
  oval(ctx, 80, 119, 28, 19, muzzle);
  oval(ctx, 67, 116, 3.7, 2.5, outline);
  oval(ctx, 93, 116, 3.7, 2.5, outline);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(72, 127);
  ctx.quadraticCurveTo(80, 132, 88, 127);
  ctx.stroke();

  return canvas;
}
