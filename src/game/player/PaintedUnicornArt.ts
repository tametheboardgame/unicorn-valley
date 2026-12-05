import type Phaser from 'phaser';
import {
  BODY_COLOURS,
  EYE_COLOURS,
  HAIR_COLOURS,
  colourValue,
  type UnicornAppearance,
} from './UnicornAppearance';
import { PAINTED_UNICORN_ATLAS_KEY } from './PaintedUnicornLoader';
import atlas from './PaintedUnicornAtlas.json';
import { getUnicornProductionTextureKey, UNICORN_PRODUCTION_POSES } from './UnicornProductionArt';

type Part = keyof typeof atlas;
type SidePose = 'idle' | 'walk-a' | 'walk-b' | 'gallop-a' | 'gallop-b' | 'jump';
type View = SidePose | 'rear';
type Point = readonly [number, number];

const WIDTH = 244;
const HEIGHT = 202;

// Placement on the output canvas, shared by all looks.
const SIDE = {
  idle: { x: 75, y: 35, eye: [167, 66], tail: [88, 100], flank: [98, 115] },
  'walk-a': { x: 66, y: 35, eye: [171, 66], tail: [95, 98], flank: [108, 115] },
  'walk-b': { x: 62, y: 35, eye: [168, 66], tail: [94, 99], flank: [106, 116] },
  'gallop-a': { x: 32, y: 43, eye: [163, 72], tail: [69, 103], flank: [82, 113] },
  'gallop-b': { x: 71, y: 39, eye: [167, 68], tail: [82, 92], flank: [97, 107] },
  jump: { x: 75, y: 33, eye: [163, 64], tail: [86, 95], flank: [105, 112] },
} satisfies Record<SidePose, { x: number; y: number; eye: Point; tail: Point; flank: Point }>;

// Frame tile sizes are in source pixels. Their transforms are stable across appearances.
const BODY_SCALE = 0.485;
const MANES = {
  soft: { part: 'waves', width: 70, height: 87 },
  fluffy: { part: 'puff', width: 68, height: 73 },
  swept: { part: 'sweep', width: 72, height: 60 },
  braid: { part: 'braid', width: 56, height: 94 },
  crest: { part: 'sweep', width: 67, height: 47 },
  cascade: { part: 'silk', width: 62, height: 103 },
} as const;
const TAILS = {
  swish: { part: 'waves', width: 78, height: 76 },
  curl: { part: 'curl', width: 71, height: 75 },
  ribbon: { part: 'silk', width: 68, height: 83 },
  braid: { part: 'braid', width: 63, height: 87 },
  puff: { part: 'puff', width: 68, height: 58 },
  plume: { part: 'sweep', width: 81, height: 64 },
} as const;
const HORN_HEIGHT = { classic: 43, star: 46, spiral: 40, short: 22, crystal: 44, moon: 42 };
const MARKS = {
  star: 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z',
  heart: 'M0 6 C-17 -5 -6 -13 0 -5 C6 -13 17 -5 0 6 Z',
  moon: 'M4 -7 C-13 -7 -9 12 5 6 C-3 5 -4 -4 4 -7 Z',
  freckles: 'M-5 1 a2 2 0 1 0 .01 0 M1 -4 a2 2 0 1 0 .01 0 M5 2 a2 2 0 1 0 .01 0',
  sparkles:
    'M-4 -7 L-2 -2 L3 -1 L-2 1 L-4 6 L-6 1 L-11 -1 L-6 -2 Z M6 -2 L7 1 L10 2 L7 3 L6 6 L5 3 L2 2 L5 1 Z',
} as const;

const tinted = new WeakMap<HTMLImageElement | HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

function rect(part: Part): [number, number, number, number] {
  const [x, y, w, h] = atlas[part];
  return [x, y, w, h];
}

function rgb(colour: number): [number, number, number] {
  return [(colour >>> 16) & 255, (colour >>> 8) & 255, colour & 255];
}

function createTintedPart(
  source: HTMLImageElement | HTMLCanvasElement,
  part: Part,
  layer: 'body' | 'hair',
  colour: number,
  eyeColour?: number,
): HTMLCanvasElement {
  let cache = tinted.get(source);
  if (!cache) {
    cache = new Map();
    tinted.set(source, cache);
  }
  const key = `${part}:${colour}:${eyeColour ?? ''}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const [x, y, width, height] = rect(part);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(source, x, y, width, height, 0, 0, width, height);
  const image = ctx.getImageData(0, 0, width, height);
  const pixels = image.data;
  const colourChannels = rgb(colour);
  const irisChannels = eyeColour === undefined ? null : rgb(eyeColour);
  const bodyDelta = colourChannels.map(
    (channel, index) => (channel - [255, 244, 223][index]) * 0.89,
  );
  const side = part in SIDE ? SIDE[part as SidePose] : null;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (!pixels[offset + 3]) continue;
    const r = pixels[offset];
    const g = pixels[offset + 1];
    const b = pixels[offset + 2];
    if (layer === 'hair') {
      const light = (r * 0.32 + g * 0.52 + b * 0.16) / 255;
      for (let channel = 0; channel < 3; channel += 1) {
        const base = colourChannels[channel];
        pixels[offset + channel] =
          light < 0.52 ? base * (0.3 + light * 1.34) : base + (255 - base) * (light - 0.52) * 1.42;
      }
      continue;
    }
    const px = (offset / 4) % width;
    const py = Math.floor(offset / 4 / width);
    const nearEye =
      side &&
      Math.abs(side.x + px * BODY_SCALE - side.eye[0]) < 9 &&
      Math.abs(side.y + py * BODY_SCALE - side.eye[1]) < 10;
    if (nearEye && r > g + 9 && b > g + 13) {
      if (irisChannels) {
        const illumination = Math.max(0.38, Math.min(1.65, (r + g + b) / 248));
        for (let channel = 0; channel < 3; channel += 1) {
          pixels[offset + channel] = irisChannels[channel] * illumination;
        }
      }
      continue;
    }
    // Gold hooves belong to the painting. Keep their colour as fur is recoloured.
    if (side && py > height * 0.8 && r > g * 1.28 && g > b * 1.37) continue;
    const strength = r > 246 && g > 229 ? 0.78 : 1;
    for (let channel = 0; channel < 3; channel += 1) {
      pixels[offset + channel] += bodyDelta[channel] * strength;
    }
  }
  ctx.putImageData(image, 0, 0);
  cache.set(key, canvas);
  // Randomise and repeated edits should never keep every possible combination in memory.
  if (cache.size > 90) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  return canvas;
}

function paintMark(
  ctx: CanvasRenderingContext2D,
  marking: UnicornAppearance['marking'],
  point: Point,
): void {
  if (marking === 'none') return;
  ctx.save();
  ctx.translate(...point);
  ctx.fillStyle = '#fff3bd';
  ctx.strokeStyle = '#91676d';
  ctx.lineWidth = 0.65;
  const shape = new Path2D(MARKS[marking]);
  ctx.stroke(shape);
  ctx.fill(shape);
  ctx.restore();
}

function paint(
  scene: Phaser.Scene,
  ctx: CanvasRenderingContext2D,
  appearance: UnicornAppearance,
  view: View,
  scale: number,
): void {
  const source = scene.textures.get(PAINTED_UNICORN_ATLAS_KEY).getSourceImage();
  if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) return;
  const coat = colourValue(BODY_COLOURS, appearance.bodyColour);
  const iris = colourValue(EYE_COLOURS, appearance.eyeColour);
  const maneColour = colourValue(HAIR_COLOURS, appearance.maneColour);
  const tailColour = colourValue(HAIR_COLOURS, appearance.tailColour);
  const mane = MANES[appearance.maneStyle];
  const tail = TAILS[appearance.tailStyle];
  const horn = appearance.hornStyle;
  const accessory = appearance.accessory;
  const hornHeight = HORN_HEIGHT[horn];
  const hornWidth = (rect(horn)[2] * hornHeight) / rect(horn)[3];

  function part(key: Part, x: number, y: number, w: number, h: number): void {
    ctx.drawImage(source as HTMLCanvasElement, ...rect(key), x, y, w, h);
  }

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (view === 'rear') {
    const body = createTintedPart(source, 'rear', 'body', coat);
    const hair = createTintedPart(source, mane.part, 'hair', maneColour);
    part(horn, 110 - hornWidth * 0.35, 66 - hornHeight, hornWidth, hornHeight);
    ctx.drawImage(body, 61, 30, 122, 159);
    ctx.drawImage(hair, 127 - mane.width * 0.87, 61, mane.width * 1.12, mane.height * 1.18);
    if (accessory === 'flower' || accessory === 'bow') part(accessory, 119, 63, 26, 21);
    if (accessory === 'crown') part('crown', 105, 55, 36, 21);
    if (accessory === 'scarf' || accessory === 'ribbon' || accessory === 'bell') {
      paintNeckwear(ctx, part, accessory, 110, 129, true);
    }
    ctx.restore();
    return;
  }

  const body = createTintedPart(source, view, 'body', coat, iris);
  const maneArt = createTintedPart(source, mane.part, 'hair', maneColour);
  const tailArt = createTintedPart(source, tail.part, 'hair', tailColour);
  const { x, y, eye, tail: root, flank } = SIDE[view];
  const lift = view === 'gallop-a' ? -11 : view === 'gallop-b' ? -6 : view === 'jump' ? -5 : 0;
  const tailWidth = Math.min(tail.width, root[0] + 5);
  ctx.drawImage(
    tailArt,
    root[0] - tailWidth * 0.91,
    root[1] + lift - 12,
    tailWidth,
    tail.height - lift * 0.5,
  );
  part(horn, eye[0] - hornWidth * 0.49, eye[1] - 11 - hornHeight, hornWidth, hornHeight);
  ctx.drawImage(body, x, y, body.width * BODY_SCALE, body.height * BODY_SCALE);
  const maneX = eye[0] - 3 - mane.width * 0.9;
  const maneY = eye[1] - 22 + lift * 0.2;
  paintMark(ctx, appearance.marking, flank);
  ctx.drawImage(maneArt, maneX, maneY, mane.width, mane.height);

  if (accessory === 'flower' || accessory === 'bow')
    part(accessory, eye[0] - 32, eye[1] - 15, 24, 19);
  if (accessory === 'crown') part('crown', eye[0] - 26, eye[1] - 33, 34, 20);
  if (accessory === 'glasses') part('glasses', eye[0] - 11, eye[1] - 8, 31, 14);
  if (accessory === 'scarf' || accessory === 'ribbon' || accessory === 'bell') {
    paintNeckwear(ctx, part, accessory, eye[0] - 8, eye[1] + 22, false);
  }
  ctx.restore();
}

function paintNeckwear(
  ctx: CanvasRenderingContext2D,
  part: (key: Part, x: number, y: number, w: number, h: number) => void,
  accessory: 'bell' | 'scarf' | 'ribbon',
  x: number,
  y: number,
  rear: boolean,
): void {
  if (accessory === 'scarf') {
    const fabric = ctx.createLinearGradient(x, y - 2, x, y + 10);
    fabric.addColorStop(0, '#a9e0e6');
    fabric.addColorStop(0.52, '#5a9eae');
    fabric.addColorStop(1, '#366b87');
    ctx.fillStyle = fabric;
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 2, rear ? 44 : 28, 9, 4);
    ctx.fill();
  }
  part(accessory === 'bell' ? 'bell' : 'ribbon', x, y, accessory === 'scarf' ? 28 : 21, 25);
}

export function paintUnicornTexture(
  scene: Phaser.Scene,
  key: string,
  appearance: UnicornAppearance,
  view: View = 'idle',
  scale = 1,
): void {
  const existing = scene.textures.exists(key) ? scene.textures.get(key) : null;
  const texture = existing ?? scene.textures.createCanvas(key, WIDTH * scale, HEIGHT * scale);
  const context = (texture as Phaser.Textures.CanvasTexture | null)?.getContext();
  if (!context) return;
  paint(scene, context, appearance, view, scale);
  (texture as Phaser.Textures.CanvasTexture).refresh();
}

export function createPaintedUnicornFrames(
  scene: Phaser.Scene,
  key: string,
  appearance: UnicornAppearance,
): void {
  for (const pose of UNICORN_PRODUCTION_POSES) {
    const frame = getUnicornProductionTextureKey(key, pose);
    if (scene.textures.exists(frame)) scene.textures.remove(frame);
    paintUnicornTexture(scene, frame, appearance, pose === 'celebrate' ? 'jump' : pose);
  }
}
