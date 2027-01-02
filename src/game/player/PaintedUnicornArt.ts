import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import { ornateHorn } from './OrnateHorn';
import type Phaser from 'phaser';
import {
  BODY_COLOURS,
  EYE_COLOURS,
  HAIR_COLOURS,
  MARKING_COLOURS,
  colourValue,
  type UnicornAppearance,
} from './UnicornAppearance';
import { PAINTED_PROFILE_ATLAS_KEY, PAINTED_UNICORN_ATLAS_KEY } from './PaintedUnicornRuntime';
import atlas from './PaintedUnicornAtlas.json';
import type { UnicornAppearancePalette, UnicornComponent } from './UnicornAppearanceRenderer';
import {
  getUnicornProductionTextureKey,
  type UnicornProductionPose,
  UNICORN_PRODUCTION_POSES,
} from './UnicornProductionArt';

type Part = keyof typeof atlas;
type SidePose = 'idle' | 'walk-a' | 'walk-b' | 'gallop-a' | 'gallop-b' | 'jump';
type View = SidePose | 'rear' | 'rear-mane';
type ProfileDetail = 'glasses' | 'crown';
type Point = readonly [number, number];
type PaintedRole = 'baker' | 'monocle';
interface PaintedDetails {
  palette?: UnicornAppearancePalette;
  role?: PaintedRole;
}

const WIDTH = 244;
const HEIGHT = 202;
const TRAIL_HEIGHT = 240;
const TRAIL_BODY_PIVOT = 107;
const TRAIL_MANE_PIVOT = 66;
export const PAINTED_TRAIL_BODY_ORIGIN = TRAIL_BODY_PIVOT / TRAIL_HEIGHT;
export const PAINTED_TRAIL_MANE_ORIGIN = TRAIL_MANE_PIVOT / TRAIL_HEIGHT;
export const PAINTED_TRAIL_MANE_OFFSET = TRAIL_MANE_PIVOT - TRAIL_BODY_PIVOT;
const PROFILE_DETAILS = { glasses: [2, 2, 194, 69], crown: [200, 2, 128, 72] } as const;
const LENS_CENTRES = {
  idle: [164.6, 65.1],
  'walk-a': [171.1, 65.2],
  'walk-b': [167.5, 65.3],
  'gallop-a': [159.1, 71.4],
  'gallop-b': [159.2, 68.6],
  jump: [163.9, 61.8],
} satisfies Record<SidePose, Point>;

// Placement on the output canvas, shared by all looks.
const SIDE = {
  idle: { x: 75, y: 35, eye: [167, 66], tail: [88, 100], flank: [99, 100] },
  'walk-a': { x: 66, y: 35, eye: [171, 66], tail: [95, 98], flank: [109, 101] },
  'walk-b': { x: 62, y: 35, eye: [168, 66], tail: [94, 99], flank: [107, 101] },
  'gallop-a': { x: 32, y: 43, eye: [163, 72], tail: [69, 103], flank: [84, 101] },
  'gallop-b': { x: 71, y: 39, eye: [167, 68], tail: [82, 92], flank: [98, 96] },
  jump: { x: 75, y: 33, eye: [163, 64], tail: [86, 95], flank: [105, 98] },
} satisfies Record<SidePose, { x: number; y: number; eye: Point; tail: Point; flank: Point }>;

// Frame tile sizes are in source pixels. Their transforms are stable across appearances.
const BODY_SCALE = 0.485;
export const PAINTED_UNICORN_IDLE_HOOF_ORIGIN = (SIDE.idle.y + atlas.idle[3] * BODY_SCALE) / HEIGHT;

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
const HAIR_LIFT: Partial<Record<SidePose, number>> = { 'gallop-a': -11, 'gallop-b': -6, jump: -5 };
const TAIL_HOOF_CLEARANCE = 6;
const MANE_SETBACK = { soft: 6, fluffy: 5, swept: 6, braid: 10, crest: 5, cascade: 9 };
const ACCESSORY_SIZE = {
  flower: [24, 19],
  bow: [24, 19],
  bell: [15, 19],
  crown: [34, 20],
  ribbon: [20, 24],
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

const paintedHornAnchors = new WeakMap<Phaser.Textures.Texture, Point | null>();
const frameAppearances = new WeakMap<Phaser.Textures.Texture, string>();

interface AtlasTintCache {
  pixels: Map<Part, ImageData>;
  tinted: Map<string, HTMLCanvasElement>;
}

const atlasTints = new WeakMap<HTMLImageElement | HTMLCanvasElement, AtlasTintCache>();

function rect(part: Part): [number, number, number, number] {
  const [x, y, w, h] = atlas[part];
  return [x, y, w, h];
}

// The painted horn tiles have a low-alpha rectangular matte. Remove it at the shared
// compositing boundary, before resizing, so both poses and creator thumbnails use the cut-out.
const hornCutouts = new WeakMap<
  HTMLImageElement | HTMLCanvasElement,
  Map<Part, HTMLCanvasElement>
>();

function getHornCutout(
  source: HTMLImageElement | HTMLCanvasElement,
  horn: Part,
): HTMLCanvasElement {
  let cutouts = hornCutouts.get(source);
  if (!cutouts) {
    cutouts = new Map();
    hornCutouts.set(source, cutouts);
  }
  const cached = cutouts.get(horn);
  if (cached) return cached;
  const [x, y, width, height] = rect(horn);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.drawImage(source, x, y, width, height, 0, 0, width, height);
    const image = ctx.getImageData(0, 0, width, height);
    for (let i = 3; i < image.data.length; i += 4) {
      image.data[i] = Math.max(0, ((image.data[i] - 96) * 255) / (252 - 96));
    }
    ctx.putImageData(image, 0, 0);
  }
  cutouts.set(horn, canvas);
  return canvas;
}

function paintedTailLayout(style: UnicornAppearance['tailStyle'], pose: SidePose) {
  const tail = TAILS[style];
  const {
    y: bodyY,
    tail: [rootX, rootY],
  } = SIDE[pose];
  const lift = HAIR_LIFT[pose] ?? 0;
  const width = Math.min(tail.width, rootX + 5);
  const y = rootY + lift - 12;
  // Each body tile is trimmed to its silhouette. Its bottom is the lowest hoof.
  const hoofY = bodyY + atlas[pose][3] * BODY_SCALE;
  return {
    part: tail.part,
    x: rootX - width * 0.91,
    y,
    width,
    height: Math.min(tail.height - lift * 0.5, hoofY - y - TAIL_HOOF_CLEARANCE),
  };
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
  let cache = atlasTints.get(source);
  if (!cache) {
    cache = { pixels: new Map(), tinted: new Map() };
    atlasTints.set(source, cache);
  }
  const key = `${part}:${layer}:${colour}:${eyeColour ?? ''}`;
  const cached = cache.tinted.get(key);
  if (cached) return cached;

  const [x, y, width, height] = rect(part);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  let sourcePixels = cache.pixels.get(part);
  if (!sourcePixels) {
    ctx.drawImage(source, x, y, width, height, 0, 0, width, height);
    sourcePixels = ctx.getImageData(0, 0, width, height);
    cache.pixels.set(part, sourcePixels);
  }
  // Recolour a copy so each atlas part needs only one canvas read.
  const image = ctx.createImageData(width, height);
  image.data.set(sourcePixels.data);
  const pixels = image.data;
  const colourChannels = rgb(colour);
  const irisChannels = eyeColour === undefined ? null : rgb(eyeColour);
  const bodyDelta = colourChannels.map(
    (channel, index) => (channel - [255, 244, 223][index]) * 0.89,
  );
  const side = part in SIDE ? SIDE[part as SidePose] : null;
  const darkCoat = layer === 'body' && colourChannels.every((channel) => channel < 100);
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
    if (darkCoat) {
      // Keep neutral eye catchlights and pupils distinct from the dark fur.
      if (nearEye && Math.min(r, g, b) > 220 && Math.max(r, g, b) - Math.min(r, g, b) < 20)
        continue;
      // The additive cream-to-pastel tint clips a dark coat's painted shadows.
      // Remap the original luminance instead, retaining outline and fur texture.
      const light = (r * 0.32 + g * 0.52 + b * 0.16) / 255;
      const sheen = Math.max(0, light - 0.82) * 110;
      for (let channel = 0; channel < 3; channel += 1) {
        pixels[offset + channel] =
          Math.max(12, colourChannels[channel]) * (0.22 + light * 0.95) + sheen;
      }
      continue;
    }
    const strength = r > 246 && g > 229 ? 0.78 : 1;
    for (let channel = 0; channel < 3; channel += 1) {
      pixels[offset + channel] += bodyDelta[channel] * strength;
    }
  }
  ctx.putImageData(image, 0, 0);
  cache.tinted.set(key, canvas);
  // Randomise and repeated edits should never keep every possible combination in memory.
  if (cache.tinted.size > 90) {
    const oldest = cache.tinted.keys().next();
    if (!oldest.done) cache.tinted.delete(oldest.value);
  }
  return canvas;
}

function paintMark(
  ctx: CanvasRenderingContext2D,
  marking: UnicornAppearance['marking'],
  colour: string | undefined,
  point: Point,
): void {
  if (marking === 'none') return;
  ctx.save();
  ctx.translate(...point);
  ctx.fillStyle = `#${colourValue(MARKING_COLOURS, colour).toString(16).padStart(6, '0')}`;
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
  { palette, role }: PaintedDetails,
): Point | null {
  const source = getAtlasSource(scene);
  if (!source) return null;
  const coat = palette?.body ?? colourValue(BODY_COLOURS, appearance.bodyColour);
  const iris = palette?.eye ?? colourValue(EYE_COLOURS, appearance.eyeColour);
  const maneColour = palette?.mane ?? colourValue(HAIR_COLOURS, appearance.maneColour);
  const tailColour = palette?.tail ?? colourValue(HAIR_COLOURS, appearance.tailColour);
  const mane = MANES[appearance.maneStyle];
  const horn = appearance.hornStyle;
  const accessory = appearance.accessory;
  const hornHeight = HORN_HEIGHT[horn];
  const hornWidth = (rect(horn)[2] * hornHeight) / rect(horn)[3];

  const part = (key: Part, x: number, y: number, w: number, h: number): void => {
    if (key in HORN_HEIGHT) {
      ctx.drawImage(ornateHorn(getHornCutout(source, key), appearance), x, y, w, h);
    } else ctx.drawImage(source, ...rect(key), x, y, w, h);
  };

  const left = (ctx.canvas.width - WIDTH * scale) / 2;
  const trail = view === 'rear' || view === 'rear-mane';
  const height = trail ? TRAIL_HEIGHT : HEIGHT;
  const top = (ctx.canvas.height - height * scale) / 2;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, left, top);
  ctx.clearRect(0, 0, WIDTH, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (view === 'rear') {
    const body = createTintedPart(source, 'rear', 'body', coat);
    part(horn, 112 - hornWidth * 0.25, 66 - hornHeight, hornWidth, hornHeight);
    // Keep the head and neck at their original proportions. Extend the shoulder
    // artwork beyond the camera edge, including at the peak of a jump.
    const shoulderY = 230;
    const neckHeight = Math.round((159 * shoulderY) / body.height);
    const shoulderTop = 30 + neckHeight;
    ctx.drawImage(body, 0, 0, body.width, shoulderY, 61, 30, 122, neckHeight);
    ctx.drawImage(
      body,
      0,
      shoulderY,
      body.width,
      body.height - shoulderY,
      61,
      shoulderTop,
      122,
      TRAIL_HEIGHT - shoulderTop,
    );
    if (accessory === 'scarf' || accessory === 'ribbon' || accessory === 'bell') {
      paintNeckband(ctx, accessory, 102, 135, 39);
    }
    ctx.restore();
    return null;
  }

  if (view === 'rear-mane') {
    const hair = createTintedPart(source, mane.part, 'hair', maneColour);
    ctx.drawImage(hair, 127 - mane.width * 0.87, 61, mane.width * 1.12, mane.height * 1.18);
    if (accessory === 'flower' || accessory === 'bow') part(accessory, 119, 63, 26, 21);
    if (accessory === 'crown') part('crown', 103, 53, 36, 21);
    ctx.restore();
    return null;
  }

  const body = createTintedPart(source, view, 'body', coat, iris);
  const maneArt = createTintedPart(source, mane.part, 'hair', maneColour);
  const tail = paintedTailLayout(appearance.tailStyle, view);
  const tailArt = createTintedPart(source, tail.part, 'hair', tailColour);
  const { x, y, eye, flank } = SIDE[view];
  ctx.drawImage(tailArt, tail.x, tail.y, tail.width, tail.height);
  ctx.drawImage(body, x, y, body.width * BODY_SCALE, body.height * BODY_SCALE);
  // The horn grows from the brow in front of the far ear. The forelock covers its base.
  const hornRoot = eye[0] - (horn === 'short' ? 13 : 9);
  const hornX = hornRoot - hornWidth * 0.25;
  const hornY = eye[1] - 13 - hornHeight;
  part(horn, hornX, hornY, hornWidth, hornHeight);
  const maneX = eye[0] - 3 - mane.width * 0.9 - MANE_SETBACK[appearance.maneStyle];
  const maneY = eye[1] - 22 + (HAIR_LIFT[view] ?? 0) * 0.2;
  const markingSpot: Point = appearance.marking === 'heart' ? [flank[0], flank[1] + 3] : flank;
  paintMark(ctx, appearance.marking, appearance.markingColour, markingSpot);
  if (role === 'baker') paintApron(ctx, eye[0] - 32, eye[1] + 33);
  if (accessory === 'scarf' || accessory === 'ribbon' || accessory === 'bell') {
    paintNeckwear(ctx, part, accessory, eye[0] - 28, eye[1] + 15);
  }
  if (accessory === 'glasses' && role !== 'monocle') {
    const profile = getAtlasSource(scene, PAINTED_PROFILE_ATLAS_KEY);
    const [lensX, eyeCentreY] = LENS_CENTRES[view];
    const lensY = eyeCentreY - 2;
    if (profile) {
      const frame = PROFILE_DETAILS.glasses;
      const height = 16;
      const width = (height * frame[2]) / frame[3];
      // The open star sits over the iris while the arm disappears beneath the mane.
      ctx.drawImage(profile, ...frame, lensX - width * 0.82, lensY - height * 0.51, width, height);
    } else {
      const [sx, sy, sw, sh] = rect('glasses');
      ctx.drawImage(source, sx, sy, sw * 0.57, sh, lensX - 16, lensY - 7, 24, 13);
    }
  }
  ctx.drawImage(maneArt, maneX, maneY, mane.width, mane.height);
  if (role === 'monocle') paintMonocle(ctx, ...LENS_CENTRES[view]);
  // The first painted mane pixels sit below the tile's transparent top edge.
  // Seat the hat band onto the hair, still behind the horn, rather than floating
  // above that transparent edge. Its anchor follows each pose's eye as before.
  if (role === 'baker') paintChefHat(ctx, eye[0] - 24, eye[1] - 10);

  if (accessory === 'flower' || accessory === 'bow')
    part(accessory, eye[0] - 36, eye[1] - 15, ...ACCESSORY_SIZE[accessory]);
  if (accessory === 'crown') {
    const profile = getAtlasSource(scene, PAINTED_PROFILE_ATLAS_KEY);
    if (profile) {
      paintProfileCrown(ctx, profile, eye[0] - 28, eye[1] - 28, 32, 18);
    } else {
      part('crown', eye[0] - 28, eye[1] - 30, ...ACCESSORY_SIZE.crown);
    }
  }
  ctx.restore();
  // Leave room for the ring to sit around the upper part of the horn.
  return [left + (hornX + hornWidth * 0.68) * scale, top + (hornY + hornHeight * 0.22) * scale];
}

function paintApron(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  const linen = ctx.createLinearGradient(0, -11, 12, 27);
  linen.addColorStop(0, '#fffaf0');
  linen.addColorStop(1, '#dbc5aa');
  ctx.fillStyle = linen;
  ctx.strokeStyle = '#a88270';
  ctx.lineWidth = 1.2;
  const shape = new Path2D(
    'M6 -10 Q15 -8 19 -16 L21 -3 Q22 9 14 25 Q4 28 -6 21 L-3 5 Q2 2 6 -10 Z',
  );
  ctx.fill(shape);
  ctx.stroke(shape);
  ctx.fillStyle = '#c88994';
  ctx.beginPath();
  ctx.roundRect(3, 10, 10, 7, 2);
  ctx.fill();
  ctx.restore();
}

function paintChefHat(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  const linen = ctx.createLinearGradient(0, -23, 4, 3);
  linen.addColorStop(0, '#fffcf4');
  linen.addColorStop(1, '#e0ccbd');
  ctx.fillStyle = linen;
  ctx.strokeStyle = '#ad9188';
  ctx.lineWidth = 1;
  const hat = new Path2D(
    'M-11 -3 L-12 -10 C-21 -14 -16 -23 -10 -21 C-7 -28 1 -28 5 -22 C13 -23 17 -15 12 -10 L10 0 Q1 -2 -11 -3 Z',
  );
  ctx.fill(hat);
  ctx.stroke(hat);
  ctx.stroke(new Path2D('M-11 -7 Q0 -7 11 -4'));
  ctx.restore();
}

function paintMonocle(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#896028';
  ctx.lineWidth = 1.1;
  ctx.stroke(new Path2D('M5 3 Q12 13 3 26'));
  ctx.beginPath();
  ctx.ellipse(0.8, 0, 6.5, 7, -0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#f6d787';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.restore();
}

function paintProfileCrown(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLCanvasElement,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const [sx, sy, sw, sh] = PROFILE_DETAILS.crown;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / sw, height / sh);
  // Follow the visible rim so the far side of the ring can disappear into the mane.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(sw, 0);
  ctx.lineTo(sw, 63);
  ctx.bezierCurveTo(104, 54, 50, 54, 0, 64);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  ctx.restore();
}

type Neckwear = 'bell' | 'scarf' | 'ribbon';

function getAtlasSource(
  scene: Phaser.Scene,
  key = PAINTED_UNICORN_ATLAS_KEY,
): HTMLImageElement | HTMLCanvasElement | null {
  if (!scene.textures.exists(key)) return null;
  const source = scene.textures.get(key).getSourceImage();
  return source instanceof HTMLImageElement || source instanceof HTMLCanvasElement ? source : null;
}

function paintNeckband(
  ctx: CanvasRenderingContext2D,
  accessory: Neckwear,
  x: number,
  y: number,
  width: number,
): void {
  const thickness = accessory === 'scarf' ? 8 : 3;
  const fabric = ctx.createLinearGradient(x, y, x, y + 13);
  const colours = accessory === 'bell' ? ['#e3ae65', '#855632'] : ['#ace1ec', '#386880'];
  fabric.addColorStop(0, colours[0]);
  fabric.addColorStop(1, colours[1]);
  ctx.save();
  ctx.strokeStyle = fabric;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + width * 0.52, y + 11, x + width, y + 5);
  ctx.stroke();
  ctx.restore();
}

function paintNeckwear(
  ctx: CanvasRenderingContext2D,
  part: (key: Part, x: number, y: number, w: number, h: number) => void,
  accessory: Neckwear,
  x: number,
  y: number,
): void {
  paintNeckband(ctx, accessory, x, y, 18);
  if (accessory === 'scarf') {
    part('ribbon', x + 4, y + 5, 20, 23);
  } else {
    const [width, height] = ACCESSORY_SIZE[accessory];
    part(accessory, x + 5, y + 3, width, height);
  }
}

const COMPONENT_CANVAS_SIZE = 112;

export function createPaintedComponent(
  scene: Phaser.Scene,
  component: UnicornComponent,
  id: string,
  colour: string | undefined,
): HTMLCanvasElement | null {
  const source = getAtlasSource(scene);
  if (!source) return null;
  const canvas = document.createElement('canvas');
  canvas.width = COMPONENT_CANVAS_SIZE;
  canvas.height = COMPONENT_CANVAS_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingQuality = 'high';
  const centre = COMPONENT_CANVAS_SIZE / 2;
  if (id === 'none') {
    ctx.fillStyle = '#8b7698';
    ctx.fillRect(centre - 17, centre - 2, 34, 4);
  } else if (component === 'marking') {
    ctx.translate(centre, centre);
    ctx.scale(4, 4);
    paintMark(ctx, id as UnicornAppearance['marking'], colour, [0, 0]);
  } else if (component === 'accessory' && id === 'scarf') {
    ctx.translate(19, 19);
    ctx.scale(3, 3);
    paintNeckwear(
      ctx,
      (key, x, y, w, h) => {
        ctx.drawImage(source, ...rect(key), x, y, w, h);
      },
      'scarf',
      2,
      2,
    );
  } else {
    const hair =
      component === 'maneStyle'
        ? MANES[id as UnicornAppearance['maneStyle']]
        : component === 'tailStyle'
          ? paintedTailLayout(id as UnicornAppearance['tailStyle'], 'idle')
          : null;
    const part = hair?.part ?? (id as Part);
    const profile =
      component === 'accessory' && (id === 'glasses' || id === 'crown')
        ? getAtlasSource(scene, PAINTED_PROFILE_ATLAS_KEY)
        : null;
    const [x, y, w, h] = profile ? PROFILE_DETAILS[id as ProfileDetail] : rect(part);
    const fitted =
      component === 'hornStyle' ? HORN_HEIGHT[id as UnicornAppearance['hornStyle']] * 2 : 90;
    const width = hair?.width ?? w;
    const height = hair?.height ?? h;
    const scale = fitted / Math.max(width, height);
    const dw = width * scale;
    const dh = height * scale;
    const dx = centre - dw / 2;
    const dy = centre - dh / 2;
    if (component === 'hornStyle') {
      ctx.drawImage(getHornCutout(source, part), dx, dy, dw, dh);
    } else if (hair) {
      const tintedHair = createTintedPart(source, part, 'hair', colourValue(HAIR_COLOURS, colour));
      ctx.drawImage(tintedHair, dx, dy, dw, dh);
    } else if (profile && id === 'crown') {
      paintProfileCrown(ctx, profile, dx, dy, dw, dh);
    } else {
      ctx.drawImage(profile ?? source, x, y, w, h, dx, dy, dw, dh);
    }
  }
  return canvas;
}

export function addPaintedComponent(
  scene: Phaser.Scene,
  component: UnicornComponent,
  appearance: UnicornAppearance,
  x: number,
  y: number,
): Phaser.GameObjects.Image | null {
  const id = appearance[component];
  const colours = {
    marking: appearance.markingColour,
    maneStyle: appearance.maneColour,
    tailStyle: appearance.tailColour,
  };
  const colour = component === 'hornStyle' || component === 'accessory' ? '' : colours[component];
  const artwork = createPaintedComponent(scene, component, id, colour);
  if (!artwork) return null;
  const key = `painted-creator-choice:${component}:${id}`;
  if (!scene.textures.addCanvas(key, artwork)) return null;
  const accessory = component === 'accessory';
  const size = accessory ? 48 : 58;
  const image = scene.add.image(x, y - (accessory ? 13 : 12), key).setDisplaySize(size, size);
  image.once('destroy', () => scene.textures.remove(key));
  return image;
}

// Both views use the same cut-out and finishes as the equipped horn. Neither the
// showcase nor the fitting mirror needs a separate Phaser texture.
export function workshopHorn(scene: Phaser.Scene, look: UnicornAppearance & { hornWork?: string }) {
  const source = getAtlasSource(scene);
  return source ? ornateHorn(getHornCutout(source, look.hornStyle), look) : null;
}

export function paintWorkshopMirror(
  scene: Phaser.Scene,
  canvas: HTMLCanvasElement,
  look: UnicornAppearance,
) {
  const scale = 2;
  canvas.width = WIDTH * scale;
  canvas.height = HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  paint(scene, ctx, look, 'idle', scale, {});
  const horn = workshopHorn(scene, look);
  if (!horn) return;
  ctx.translate(102, 101);
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.fillStyle = '#352345';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffd87c';
  ctx.stroke();
  const fit = Math.min(134 / horn.height, 110 / horn.width);
  ctx.drawImage(
    horn,
    (-horn.width * fit) / 2,
    (-horn.height * fit) / 2,
    horn.width * fit,
    horn.height * fit,
  );
  ctx.resetTransform();
}

export function paintUnicornTexture(
  scene: Phaser.Scene,
  key: string,
  appearance: UnicornAppearance,
  view: View = 'idle',
  scale = 1,
  palette?: UnicornAppearancePalette,
): void {
  const existing = scene.textures.exists(key) ? scene.textures.get(key) : null;
  const height = view === 'rear' || view === 'rear-mane' ? TRAIL_HEIGHT : HEIGHT;
  if (existing) {
    refreshPaintedTexture(
      scene,
      existing as Phaser.Textures.CanvasTexture,
      appearance,
      view,
      scale,
      { palette },
    );
  } else {
    createUnicornCanvas(scene, key, WIDTH * scale, height * scale, appearance, view, scale, {
      palette,
    });
  }
}

function createUnicornCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  appearance: UnicornAppearance,
  view: View,
  scale: number,
  details: PaintedDetails,
): boolean {
  const created = createPaintedCanvasTexture(scene, key, width, height, (context) =>
    paint(scene, context, appearance, view, scale, details),
  );
  if (!created) return false;
  paintedHornAnchors.set(created.texture, created.painted);
  return true;
}

function refreshPaintedTexture(
  scene: Phaser.Scene,
  texture: Phaser.Textures.CanvasTexture,
  appearance: UnicornAppearance,
  view: View,
  scale: number,
  details: PaintedDetails,
): void {
  const anchor = paint(scene, texture.getContext(), appearance, view, scale, details);
  texture.refresh();
  paintedHornAnchors.set(texture, anchor);
  frameAppearances.delete(texture);
}

export function isPaintedUnicornTexture(texture: Phaser.Textures.Texture): boolean {
  return paintedHornAnchors.has(texture);
}

export function getPaintedUnicornHeadBounds(
  texture: Phaser.Textures.Texture,
): { x: number; y: number; size: number } | null {
  const horn = paintedHornAnchors.get(texture);
  if (!horn) return null;

  const { width, height } = texture.getSourceImage();
  const scale = Math.min(width / WIDTH, height / HEIGHT);
  const top = (height - HEIGHT * scale) / 2;
  // Bring short-horned faces higher in the frame while leaving room for tall horns.
  const cropTop = Math.min(16, Math.max(-4, (horn[1] - top) / scale - 17));
  return {
    x: (width - WIDTH * scale) / 2 + 102 * scale,
    y: top + cropTop * scale,
    size: 104 * scale,
  };
}

export function getPaintedUnicornHornAnchor(texture: Phaser.Textures.Texture): Point | null {
  return paintedHornAnchors.get(texture) ?? null;
}

export function ensurePaintedUnicornPose(
  scene: Phaser.Scene,
  key: string,
  appearance: UnicornAppearance,
  pose: UnicornProductionPose,
  details: PaintedDetails & { textureWidth: number; textureHeight: number },
): boolean {
  if (scene.textures.exists(key)) return isPaintedUnicornTexture(scene.textures.get(key));
  const { textureWidth, textureHeight } = details;
  return createUnicornCanvas(
    scene,
    key,
    textureWidth,
    textureHeight,
    appearance,
    pose === 'celebrate' ? 'jump' : pose,
    Math.min(textureWidth / WIDTH, textureHeight / HEIGHT),
    details,
  );
}

export function createPaintedUnicornFrames(
  scene: Phaser.Scene,
  key: string,
  appearance: UnicornAppearance,
  palette?: UnicornAppearancePalette,
): void {
  const signature = JSON.stringify([appearance, palette]);
  for (const pose of UNICORN_PRODUCTION_POSES) {
    const frame = getUnicornProductionTextureKey(key, pose);
    if (scene.textures.exists(frame)) {
      if (frameAppearances.get(scene.textures.get(frame)) === signature) continue;
      scene.textures.remove(frame);
    }
    if (
      ensurePaintedUnicornPose(scene, frame, appearance, pose, {
        textureWidth: WIDTH,
        textureHeight: HEIGHT,
        palette,
      })
    ) {
      frameAppearances.set(scene.textures.get(frame), signature);
    }
  }
}
