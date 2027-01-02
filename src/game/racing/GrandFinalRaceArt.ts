import type Phaser from 'phaser';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { MOONCAP_TRAIL_RACE_ID, PETAL_PARADE_RACE_ID } from '../../content/r65RaceExpansion';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import type { UnicartStyle } from '../economy/ChampionshipVillageShopService';
import { createFrontFacingUnicornPortrait } from '../player/FrontUnicornPortrait';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import {
  BODY_COLOURS,
  colourValue,
  DEFAULT_UNICORN_APPEARANCE,
  EYE_COLOURS,
  HAIR_COLOURS,
  MANE_STYLES,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import type { UnicornAppearancePalette } from '../player/UnicornAppearanceRenderer';
import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import { KIT, type parts, preparePart } from '../visual/VisualTighteningManager';
import {
  GRAND_PRIX_BOOSTS,
  GRAND_PRIX_HAZARDS,
  GRAND_PRIX_LENGTH,
  KART_HORIZON_Y,
  KART_NEAR_Y,
  KART_ROAD_SEGMENT_LENGTH,
  KART_VIEW_DISTANCE,
  type KartMotion,
  kartPuddleWidth,
  projectKartBoostStrip,
  projectKartRoad,
} from './GrandFinalKart';
import {
  GRAND_FINAL_LAND,
  GRAND_FINAL_LAND_LENGTH,
  GRAND_FINAL_SURF,
  GRAND_FINAL_SURF_LENGTH,
  type GrandFinalRacer,
} from './GrandFinalRun';
import {
  blendRaceColour,
  grandFinalThemeBlend,
  LAND_DUCK_GATES,
  sampleGrandFinalLand,
} from './GrandFinalTerrain';
import { RACE_REGIONS, raceSign, raceViewKey } from './RaceInterface';
import { paintStrip } from './RaceTrack';
import { sampleSurfSurface } from './SurfWave';

type Point = { x: number; y: number };

function quad(
  g: Phaser.GameObjects.Graphics,
  colour: number,
  a: Point,
  b: Point,
  c: Point,
  d: Point,
): void {
  g.fillStyle(colour);
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.lineTo(c.x, c.y);
  g.lineTo(d.x, d.y);
  g.closePath();
  g.fillPath();
}

function roadBand(
  g: Phaser.GameObjects.Graphics,
  camera: KartMotion,
  near: number,
  far: number,
  left: number,
  right: number,
  colour: number,
): void {
  const bottom = (lane: number) => {
    const point = projectKartRoad(camera, near, lane);
    if (near >= camera.progress) return point;
    // Continue the paint under the camera. Physics and the projected track
    // both still meet at the rear tyres.
    return {
      x: 640 + ((point.x - 640) * (720 - KART_HORIZON_Y)) / (KART_NEAR_Y - KART_HORIZON_Y),
      y: 721,
    };
  };
  quad(
    g,
    colour,
    bottom(left),
    bottom(right),
    projectKartRoad(camera, far, right),
    projectKartRoad(camera, far, left),
  );
}

const wrap = (value: number, period: number) => ((value % period) + period) % period;

type ThemeBlend = ReturnType<typeof grandFinalThemeBlend>;
const SURF_THEME: ThemeBlend = { from: 3, to: 3, mix: 0 };

function themeColour(colours: readonly number[], theme: ThemeBlend): number {
  return blendRaceColour(colours[theme.from], colours[theme.to], theme.mix);
}

function regionProp(g: Phaser.GameObjects.Graphics, theme: number, x: number, alpha: number): void {
  if (alpha <= 0.01) return;
  if (theme === 1) {
    g.fillStyle(0x8874b7, alpha).fillTriangle(x - 34, 420, x, 305, x + 43, 420);
    g.fillStyle(0xd9d1ff, alpha).fillTriangle(x, 305, x + 43, 420, x + 8, 406);
  } else if (theme === 3) {
    g.fillStyle(0xe9d7a7, alpha).fillEllipse(x, 426, 184, 65);
  } else {
    g.fillStyle(0x8d785d, alpha).fillRoundedRect(x - 8, 325, 16, 93, 5);
    g.fillStyle(theme === 2 ? 0x477965 : 0x73aa80, alpha).fillEllipse(x, 318, 94, 104);
    g.fillStyle(theme === 2 ? 0x87b18a : 0xe6afd0, alpha).fillEllipse(x - 12, 299, 53, 65);
  }
}

const festivalFrames = {
  cherry: [0, 0, 384, 374],
  pines: [384, 0, 384, 374],
  cup: [0, 384, 382, 376],
  fence: [384, 450, 384, 222],
};
type Prop = keyof typeof festivalFrames | keyof typeof parts;
const flora = ['flowers', 'crystals', 'ferns', 'flowers'] as const;

// Blend into the approaching region at the existing terrain boundaries.
// Use two reusable layers with one opaque base, including on retry.
export class GrandFinalScenery {
  private readonly reduceMotion = isReducedMotionEnabled();
  private readonly layers: Phaser.GameObjects.Image[] = [];

  private readonly signs = new Map<string, Phaser.GameObjects.Container>();
  public sign(id: string, action: 'jump' | 'duck' | 'boost', x: number, y: number) {
    let sign = this.signs.get(id);
    if (!sign) {
      sign = raceSign(this.scene, action).setDepth(4);
      this.signs.set(id, sign);
    }
    sign.setPosition(x, y).setVisible(true);
  }
  private readonly props: Phaser.GameObjects.Image[] = [];
  private used = 0;
  private readonly strips: HTMLCanvasElement[] = [];
  private readonly tiles = new Map<
    number,
    { start: number; tile: Phaser.Textures.CanvasTexture; image: Phaser.GameObjects.Image }
  >();

  public constructor(private readonly scene: Phaser.Scene) {
    if (scene.textures.exists('grand-prix')) {
      const texture = scene.textures.get('grand-prix');
      for (const [key, [x, y, w, h]] of Object.entries(festivalFrames))
        if (!texture.has(key)) texture.add(key, 0, x, y, w, h);
    }
  }
  public prop(
    part: Prop,
    x: number,
    y: number,
    w: number,
    h: number,
    z: number,
    flip = false,
    angle = 0,
  ) {
    if (x + w / 2 < 0 || x - w / 2 > 1280) return false;
    const key = part in festivalFrames ? 'grand-prix' : KIT;
    if (!this.scene.textures.exists(key)) return false;
    if (key === KIT) preparePart(this.scene, part as keyof typeof parts);
    const index = this.used++;
    this.props[index] ??= this.scene.add
      .image(x, y, key, part)
      .setOrigin(0.5, 1)
      .setName('grand-final-prop');
    this.props[index]
      .setTexture(key, part)
      .setPosition(x, y)
      .setDisplaySize(w, h)
      .setDepth(z)
      .setFlipX(flip)
      .setRotation(angle)
      .setVisible(true);
    return true;
  }

  // Repaint one tile as it enters view. Four 512px tiles cover every possible
  // camera offset without allocating a texture for the entire 27,000px course.
  public land(scroll: number) {
    if (!this.strips.length) {
      for (const id of [PETAL_PARADE_RACE_ID, CRYSTAL_CASCADE_RACE_ID, MOONCAP_TRAIL_RACE_ID]) {
        const strip = document.createElement('canvas');
        strip.width = 1024;
        strip.height = 320;
        const ctx = strip.getContext('2d');
        if (!ctx) throw new Error('Missing course surface');
        paintStrip(ctx, id);
        this.strips.push(strip);
      }
    }
    for (let start = Math.floor(scroll / 512) * 512; start < scroll + 1280; start += 512) {
      const slot = wrap(start / 512, 4);
      let entry = this.tiles.get(slot);
      if (!entry) {
        const key = 'final-ground-' + slot;
        const painted = createPaintedCanvasTexture(this.scene, key, 512, 480, (ctx) =>
          this.paintLandTile(ctx, start),
        );
        if (!painted) throw new Error('Missing finale surface');
        const tile = painted.texture;
        const image = this.scene.add
          .image(0, 340, key)
          .setOrigin(0)
          .setDepth(-0.5)
          .setName('grand-final-ground');
        this.scene.events.once('shutdown', () => this.scene.textures.remove(key));
        entry = { tile, image, start };
        this.tiles.set(slot, entry);
      }
      entry.image.setVisible(true).setX(Math.round(start - scroll));
      if (entry.start === start) continue;
      entry.start = start;
      this.paintLandTile(entry.tile.getContext(), start);
      entry.tile.refresh();
    }
  }

  private paintLandTile(ctx: CanvasRenderingContext2D, start: number): void {
    ctx.clearRect(0, 0, 512, 480);
    for (let i = 0; i < 512; i++) {
      const p = start + i;
      const y = Math.round(106 - sampleGrandFinalLand(p).height);
      const theme = grandFinalThemeBlend(p, GRAND_FINAL_LAND_LENGTH / 3, 3);
      const column = wrap(p, 1024);
      ctx.globalAlpha = 1;
      ctx.drawImage(this.strips[theme.from], column, 0, 1, 320, i, y, 1, 320);
      if (theme.mix > 0) {
        ctx.globalAlpha = theme.mix;
        ctx.drawImage(this.strips[theme.to], column, 0, 1, 320, i, y, 1, 320);
      }
    }
  }

  public draw(
    g: Phaser.GameObjects.Graphics,
    theme: ThemeBlend,
    progress: number,
    kart = false,
  ): boolean {
    for (const sign of this.signs.values()) sign.setVisible(false);
    for (const { image } of this.tiles.values()) image.setVisible(false);
    for (let i = 0; i < this.used; i++) this.props[i].setVisible(false);
    this.used = 0;
    const keys = [theme.from, theme.to].map((i) => raceViewKey(RACE_REGIONS[i]));
    if (!keys.every((k) => this.scene.textures.exists(k))) {
      for (const layer of this.layers) layer.setVisible(false);
      scenery(g, theme, progress);
      return false;
    }
    g.clear();
    const surf = theme.from === 3;
    const height = kart ? 465 : surf ? 720 : 609;
    const span = kart
      ? GRAND_PRIX_LENGTH
      : surf
        ? GRAND_FINAL_SURF_LENGTH
        : GRAND_FINAL_LAND_LENGTH;
    const pan = this.reduceMotion ? 0 : Math.min(1, progress / span) * 460;
    for (const [i, key] of keys.entries()) {
      const layer =
        this.layers[i] ??
        this.scene.add
          .image(0, 0, key)
          .setOrigin(0)
          .setDepth(i - 3)
          .setName('grand-final-view-' + i);
      this.layers[i] = layer;
      if (layer.texture.key !== key) layer.setTexture(key);
      layer
        .setPosition(-pan, kart ? -206 : 0)
        .setDisplaySize(1740, height)
        .setAlpha(i ? theme.mix : 1)
        .setVisible(!i || theme.mix > 0);
    }
    return true;
  }
}

function scenery(g: Phaser.GameObjects.Graphics, theme: ThemeBlend, progress: number): void {
  const sky = themeColour([0xa9deef, 0xc9d8f2, 0xb5d8c4, 0xb1dbec], theme);
  const hill = themeColour([0x8cbd94, 0x9cadd5, 0x6c9b7e, 0x86bdc4], theme);
  g.clear().fillStyle(sky).fillRect(0, 0, 1280, 720);
  g.fillStyle(0xffe8af).fillCircle(1045, 135, 43);
  for (let i = 0; i < 7; i++) {
    const x = wrap(i * 250 - progress * 0.09, 1750) - 120;
    g.fillStyle(0xffffff, 0.73).fillEllipse(x, 145 + (i % 3) * 25, 140, 32);
    g.fillEllipse(x - 24, 130 + (i % 3) * 25, 74, 40);
    g.fillStyle(hill).fillEllipse(x, 355, 470, 255);
  }
  g.fillStyle(hill).fillRect(0, 350, 1280, 370);
  for (let i = 0; i < 13; i++) {
    const x = wrap(i * 143 - progress * 0.27, 1859) - 80;
    regionProp(g, theme.from, x, 1 - theme.mix);
    if (theme.to !== theme.from) regionProp(g, theme.to, x, theme.mix);
  }
}

const CROWD_COLOURS = ['#f6c3d1', '#b7dbeb', '#e9d49d', '#bccfb5', '#c9ade9', '#f4d7b9'];
const STAND_LAYOUTS = {
  start: { width: 540, height: 270, columns: 8, face: 64 },
  side: { width: 690, height: 365, columns: 7, face: 95 },
  finish: { width: 1520, height: 400, columns: 12, face: 110 },
} as const;

type StandKind = keyof typeof STAND_LAYOUTS;
const standKey = (kind: StandKind) => `grand-final-painted-stand:${kind}`;

/** Compose a varied set of forward-facing spectators once, not every frame. */
function crowdPortraits(scene: Phaser.Scene): HTMLCanvasElement[] {
  const portraits: HTMLCanvasElement[] = [];
  for (let i = 0; i < 8; i++) {
    const portrait = createFrontFacingUnicornPortrait(scene, {
      ...DEFAULT_UNICORN_APPEARANCE,
      bodyColour: BODY_COLOURS[i].id,
      eyeColour: EYE_COLOURS[i % EYE_COLOURS.length].id,
      maneColour: HAIR_COLOURS[(i * 3 + 1) % HAIR_COLOURS.length].id,
      maneStyle: MANE_STYLES[i % MANE_STYLES.length].id,
      accessory: i % 3 === 0 ? 'bow' : i % 3 === 1 ? 'flower' : 'none',
    });
    if (portrait) portraits.push(portrait);
  }
  return portraits;
}

function paintStand(
  scene: Phaser.Scene,
  kind: StandKind,
  portraits: readonly HTMLCanvasElement[],
): void {
  const { width, height, columns, face } = STAND_LAYOUTS[kind];
  createPaintedCanvasTexture(scene, standKey(kind), width, height, (ctx) => {
    ctx.imageSmoothingQuality = 'high';

    const facade = ctx.createLinearGradient(0, 0, 0, height);
    facade.addColorStop(0, '#685179');
    facade.addColorStop(0.45, '#ad93ba');
    facade.addColorStop(1, '#624c74');
    ctx.fillStyle = facade;
    ctx.fillRect(4, 12, width - 8, height - 12);
    const canopy = ctx.createLinearGradient(0, 0, 0, 26);
    canopy.addColorStop(0, '#9c7ab1');
    canopy.addColorStop(0.35, '#74588e');
    canopy.addColorStop(1, '#493854');
    ctx.fillStyle = canopy;
    ctx.fillRect(0, 0, width, 23);
    ctx.fillStyle = '#e5c28b';
    ctx.fillRect(0, 21, width, 4);

    const rowHeight = (height - 56) / 3;
    const bay = (width - 24) / columns;
    for (let row = 0; row < 3; row++) {
      const floor = 26 + (row + 1) * rowHeight;
      ctx.fillStyle = '#574463';
      ctx.fillRect(12, floor - rowHeight + 3, width - 24, rowHeight - 4);
      for (let col = 0; col < columns; col++) {
        const index = row * 5 + col * 3;
        const x = 12 + (col + 0.5) * bay;
        const size = face * (0.94 + ((row + col) % 3) * 0.03);
        const y = floor - size - 5 + ((col + row) % 3) * 2;
        const portrait = portraits[index % portraits.length];
        if (portrait) {
          ctx.save();
          ctx.translate(x, y);
          if ((row + col) % 2 === 0) ctx.scale(-1, 1);
          ctx.drawImage(portrait, -size / 2, 0, size, size);
          ctx.restore();
        } else {
          // The loader normally provides painted art; retain a visible crowd if it fails.
          ctx.fillStyle = CROWD_COLOURS[index % CROWD_COLOURS.length];
          ctx.beginPath();
          ctx.ellipse(x, floor - size * 0.35, size * 0.3, size * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e5c28b';
          ctx.beginPath();
          ctx.moveTo(x - size * 0.08, floor - size * 0.6);
          ctx.lineTo(x + size * 0.08, floor - size * 0.6);
          ctx.lineTo(x, floor - size * 0.94);
          ctx.fill();
        }
      }
      // The front of each tier naturally hides the shoulders below the painted heads.
      const tier = ctx.createLinearGradient(0, floor - 8, 0, floor + 8);
      tier.addColorStop(0, '#c5a9cb');
      tier.addColorStop(0.3, '#94769f');
      tier.addColorStop(1, '#695476');
      ctx.fillStyle = tier;
      ctx.fillRect(8, floor - 8, width - 16, 15);
      ctx.fillStyle = '#e5cfde';
      ctx.fillRect(8, floor - 8, width - 16, 2);
    }
    for (const x of [4, width - 16]) {
      ctx.fillStyle = '#5c476c';
      ctx.fillRect(x, 25, 12, height - 25);
      ctx.fillStyle = '#a389b3';
      ctx.fillRect(x + 2, 25, 3, height - 25);
    }
    ctx.fillStyle = '#51405f';
    ctx.fillRect(0, height - 29, width, 29);
    ctx.fillStyle = '#e9c78f';
    ctx.fillRect(0, height - 29, width, 6);
    for (let i = 0; i < columns; i += 2) {
      const x = 12 + (i + 0.5) * bay;
      ctx.fillStyle = CROWD_COLOURS[i % CROWD_COLOURS.length];
      ctx.beginPath();
      ctx.moveTo(x - 10, 23);
      ctx.lineTo(x + 14, 23);
      ctx.lineTo(x + 2, 40);
      ctx.fill();
    }
  });
}

/** Cached grandstand textures and a bounded pool of projected images. */
export class GrandFinalCrowd {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private used = 0;

  public constructor(private readonly scene: Phaser.Scene) {
    const kinds = Object.keys(STAND_LAYOUTS) as StandKind[];
    const missing = kinds.filter((kind) => !scene.textures.exists(standKey(kind)));
    if (missing.length > 0) {
      const portraits = crowdPortraits(scene);
      for (const kind of missing) paintStand(scene, kind, portraits);
    }
  }

  public begin(): void {
    this.used = 0;
  }

  public put(kind: StandKind, x: number, ground: number, scale: number): void {
    const { width } = STAND_LAYOUTS[kind];
    if (x + (width * scale) / 2 < 0 || x - (width * scale) / 2 > 1280) return;
    const key = standKey(kind);
    if (!this.scene.textures.exists(key)) return;
    const index = this.used++;
    const image =
      this.images[index] ??
      this.scene.add.image(x, ground, key).setOrigin(0.5, 1).setName('grand-final-grandstand');
    this.images[index] = image;
    image
      .setTexture(key)
      .setPosition(x, ground)
      .setScale(scale)
      .setDepth((kind === 'side' ? 3 : kind === 'start' ? -0.75 : 1) + index / 1000)
      .setVisible(true);
  }

  public end(): void {
    for (let i = this.used; i < this.images.length; i++) this.images[i].setVisible(false);
  }
}

function sideStartArena(crowd: GrandFinalCrowd, scroll: number): void {
  for (const centre of [-160, 410, 980, 1550]) {
    const x = centre - scroll;
    if (x > -330 && x < 1610) crowd.put('start', x, 460, 1);
  }
}

function sideStartLine(g: Phaser.GameObjects.Graphics, scroll: number): void {
  const x = -scroll;
  if (x < -160 || x > 1440) return;
  const ground = 530;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 3; col++) {
      g.fillStyle((row + col) % 2 ? 0x4f405f : 0xfff4d6).fillRect(
        x - 18 + col * 12,
        ground - 65 + row * 13.25,
        12,
        13.25,
      );
    }
  }
  g.fillStyle(0x8b715f).fillRoundedRect(x - 103, 310, 21, 149, 6);
  g.fillRoundedRect(x + 82, 310, 21, 149, 6);
  g.fillStyle(0x6a4c7d).fillRoundedRect(x - 112, 273, 224, 50, 12);
  g.lineStyle(3, 0xf2cd89).strokeRoundedRect(x - 108, 277, 216, 42, 10);
}

function transitionArch(
  g: Phaser.GameObjects.Graphics,
  x: number,
  ground: number,
  surf: boolean,
): void {
  const accent = surf ? 0x8766b4 : 0x438c95;
  const top = ground - 226;
  g.fillStyle(0xf3d9a5).fillRoundedRect(x - 180, ground - 20, 360, 47, 10);
  g.fillStyle(0x69576e).fillRoundedRect(x - 144, top + 26, 28, 205, 8);
  g.fillRoundedRect(x + 116, top + 26, 28, 205, 8);
  g.fillStyle(accent).fillRoundedRect(x - 160, top, 320, 63, 16);
  g.lineStyle(4, 0xffe5a7).strokeRoundedRect(x - 154, top + 5, 308, 53, 12);
  for (let i = 0; i < 7; i++) {
    g.fillStyle(i % 2 ? 0xe6aed2 : 0xffdb87).fillTriangle(
      x - 125 + i * 38,
      top + 62,
      x - 95 + i * 38,
      top + 62,
      x - 110 + i * 38,
      top + 87,
    );
  }
  if (surf) {
    g.fillStyle(0x443b59).fillRoundedRect(x - 56, ground - 66, 112, 51, 14);
    g.fillStyle(0xc8a4df).fillRoundedRect(x - 49, ground - 61, 98, 38, 12);
    g.fillStyle(0x303844)
      .fillCircle(x - 44, ground - 13, 14)
      .fillCircle(x + 44, ground - 13, 14);
  } else {
    for (const offset of [-60, -12, 36]) {
      g.fillStyle(offset === -12 ? 0xc8a5dc : 0x83d3d0).fillEllipse(
        x + offset,
        ground - 64,
        28,
        104,
      );
      g.fillStyle(0xffecb9).fillEllipse(x + offset, ground - 65, 8, 77);
    }
  }
}

export function drawGrandFinalSideTrack(
  g: Phaser.GameObjects.Graphics,
  foreground: Phaser.GameObjects.Graphics,
  crowd: GrandFinalCrowd,
  view: GrandFinalScenery,
  player: GrandFinalRacer,
  elapsed: number,
): void {
  const surf = player.discipline === 'surf';
  const progress = player.run.movement.progress;
  const theme = surf ? SURF_THEME : grandFinalThemeBlend(progress, GRAND_FINAL_LAND_LENGTH / 3, 3);
  view.draw(g, theme, progress);
  const ground = 530;
  const scroll = progress - 300;
  if (surf && GRAND_FINAL_SURF.surfTerrain) {
    const profile = GRAND_FINAL_SURF.surfTerrain;
    const samples = Array.from({ length: 161 }, (_, i) => {
      const x = i * 8;
      const p = x + scroll;
      const { height, curvature } = sampleSurfSurface(profile, p, elapsed);
      return { x, y: ground - height, crest: Math.max(0, Math.min(1, -curvature * 360)), p };
    });
    for (const [offset, colour, opacity] of [
      [-23, 0x70d4e3, 0.5],
      [0, 0x71eddf, 0.91],
      [13, 0x24bad0, 0.81],
      [37, 0x1996b8, 0.8],
      [71, 0x227ba6, 0.72],
      [137, 0x275795, 0.73],
      [221, 0x283f83, 0.65],
    ] as const) {
      g.fillStyle(colour, opacity).beginPath().moveTo(0, 725);
      for (const { x, y, p } of samples)
        g.lineTo(
          x,
          y +
            offset +
            Math.sin(p / 55 + elapsed * 2 + offset) * Math.min(19, Math.abs(offset) * 0.24),
        );
      g.lineTo(1280, 725).closePath().fillPath();
    }
    // Foam follows the real crest, so the bright edge marks the take-off point.
    for (let i = 1; i < samples.length; i++) {
      const { x, y, crest, p } = samples[i];
      const previous = samples[i - 1];
      const phase = elapsed * 3 + p / 23;
      g.lineStyle(3 + 6 * crest, 0xfffce7, 0.62 + 0.36 * crest).lineBetween(
        previous.x,
        previous.y,
        x,
        y,
      );
      if (crest > 0.36) {
        g.fillStyle(0xfffdf5, 0.73).fillEllipse(x, y - 3, 9 + 8 * Math.sin(phase), 6 + crest * 7);
        g.fillStyle(0xe2ffff, 0.64).fillCircle(x, y - crest * (13 + 11 * Math.cos(phase * 4)), 2.1);
      }
    }
    for (let r = 0; r < 7; r++) {
      const spacing = 81 + r * 21;
      const drift = scroll + elapsed * (55 + r * 12);
      for (let x = wrap(-drift, spacing); x < 1280; x += spacing) {
        const sample = samples[Math.round(x / 8)];
        const t = 0.5 + 0.5 * Math.sin((x + scroll) / 53 + elapsed * 2);
        const y = sample.y + 20 + r * 37 + t * 11;
        g.fillStyle(r % 3 ? 0xb9ffff : 0xffe8bf, 0.14 + t * 0.36).fillEllipse(
          x,
          y,
          13 + t * 39,
          2 + t * 2,
        );
        g.fillStyle(0xe4ffff, 0.36).fillCircle(x + 23, y - 7, 1 + t * 1.7);
      }
    }
    // The outgoing boardwalk remains visible behind the first surfboard.
    const entry = -scroll;
    if (entry > -300) {
      g.fillStyle(0xc4a07a).fillRoundedRect(entry - 350, ground + 4, 350, 100, 14);
      for (let xx = entry - 335; xx < entry - 8; xx += 36)
        g.fillStyle(0xe8cba0).fillRect(xx, ground + 8, 27, 88);
    }
    const exit = GRAND_FINAL_SURF_LENGTH - scroll;
    if (exit < 1510 && exit > -320) {
      const y = ground - sampleSurfSurface(profile, GRAND_FINAL_SURF_LENGTH, elapsed).height;
      g.fillStyle(0xc4a07a).fillRoundedRect(exit - 230, y + 25, 610, 105, 15);
      for (let xx = exit - 210; xx < exit + 360; xx += 41) {
        g.fillStyle(0xe8cba0).fillRect(xx, y + 29, 32, 91);
      }
      transitionArch(g, exit, y, true);
    }
    return;
  }
  if (progress < 2220) sideStartArena(crowd, scroll);
  view.land(scroll);
  for (let p = Math.floor((scroll - 150) / 147) * 147; p < scroll + 1460; p += 147) {
    const i = Math.abs(p / 147),
      x = p - scroll;
    const { height, slope } = sampleGrandFinalLand(p);
    const y = ground - height,
      angle = -Math.atan(slope);
    const kind = flora[Math.min(2, Math.floor(Math.abs(p) / 9000))];
    const size = 104 + ((i * 29) % 81);
    view.prop(kind, x, y + 126 + (i % 3) * 16, size, size * 0.46, 4, i % 2 === 0, angle);
    if (p < 220 || p > GRAND_FINAL_LAND_LENGTH - 330) continue;
    if (i % 5 === 0) view.prop('flag', x, y - 64, 72, 107, 1.25);
    else if (i % 4 === 2) view.prop('fence', x, y - 65, 159, 69, 1.2, i % 3 === 0, angle);
    view.prop(kind, x, y - 60, size * 0.66, size * 0.3, 1.3, i % 2 === 1, angle);
  }
  foreground.setDepth(2.9);
  sideStartLine(foreground, scroll);
  for (const boost of GRAND_FINAL_LAND.boostZones) {
    const x = boost.startProgress - scroll;
    if (x < boost.startProgress - boost.endProgress || x > 1280) continue;
    const width = boost.endProgress - boost.startProgress;
    const surface = (dx: number) => ground - sampleGrandFinalLand(boost.startProgress + dx).height;
    for (const [thickness, colour] of [
      [49, 0x905a4e],
      [44, 0xfff4bc],
      [38, 0xfabe53],
    ]) {
      g.lineStyle(thickness, colour).beginPath().moveTo(x, surface(0));
      for (let dx = 8; dx < width; dx += 8) g.lineTo(x + dx, surface(dx));
      g.lineTo(x + width, surface(width)).strokePath();
    }
    for (let dx = 17; dx < width - 19; dx += 48) {
      const y = surface(dx);
      g.lineStyle(6, 0x743e73)
        .beginPath()
        .moveTo(x + dx, y - 11)
        .lineTo(x + dx + 16, surface(dx + 16))
        .lineTo(x + dx, y + 11)
        .strokePath();
    }
    view.sign(boost.id, 'boost', x + width / 2, surface(width / 2) - 138);
  }
  for (const obstacle of GRAND_FINAL_LAND.obstacles) {
    const x = obstacle.progress - scroll;
    if (x < -130 || x > 1410) continue;
    const width = obstacle.width;
    const foot = ground - sampleGrandFinalLand(obstacle.progress).height;
    const top = foot - obstacle.clearanceHeight;
    const colour = obstacle.kind === 'crystal-hurdle' ? 0xa58bd3 : 0x9b795d;
    g.fillStyle(0x58455c, 0.18).fillEllipse(x, foot + 4, width + 12, 20);
    const part =
      obstacle.kind === 'log' ? 'log' : obstacle.kind === 'crystal-hurdle' ? 'crystals' : 'rail';
    if (!view.prop(part, x, foot + 4, width + 8, obstacle.clearanceHeight + 5, 2.8)) {
      g.fillStyle(colour).fillRoundedRect(x - width / 2, top, width, obstacle.clearanceHeight, 11);
      g.fillStyle(0xf4deb1).fillRoundedRect(x - width / 2, top + 3, width, 11, 5);
    }
    view.sign(obstacle.id, 'jump', x, top - 47);
  }
  for (const gate of LAND_DUCK_GATES) {
    const x = gate.progress - scroll;
    if (x < -200 || x > 1480) continue;
    const y = ground - sampleGrandFinalLand(gate.progress).height;
    const colour = gate.id.includes('crystal') || gate.id.includes('cave') ? 0x8f78b7 : 0x896747;
    const arch = view.prop('gate', x, y + 4, gate.width + 59, 167, 2.8);
    if (!arch) {
      g.fillStyle(colour).fillRoundedRect(x - gate.width / 2, y - 132, gate.width, 38, 10);
      g.fillStyle(colour).fillRoundedRect(x - gate.width / 2 - 18, y - 120, 14, 122, 6);
      g.fillRoundedRect(x + gate.width / 2 + 4, y - 120, 14, 122, 6);
    }
    view.sign(gate.id, 'duck', x, y - 129);
    g.fillStyle(0xf5d6a0).fillEllipse(x, y + 6, gate.width + 22, 15);
  }
  const exit = GRAND_FINAL_LAND_LENGTH - scroll;
  if (exit < 1510 && exit > -320) {
    g.fillStyle(0x78bbcc).fillRect(exit + 5, 522, 1280, 198);
    g.fillStyle(0xc6a176).fillRoundedRect(exit - 230, 516, 450, 55, 9);
    for (let xx = exit - 214; xx < exit + 200; xx += 32) {
      g.fillStyle(0xe9cfa4).fillRect(xx, 521, 25, 44);
    }
    transitionArch(g, exit, 530, false);
  }
}

export function drawGrandPrixRoad(
  g: Phaser.GameObjects.Graphics,
  foreground: Phaser.GameObjects.Graphics,
  crowd: GrandFinalCrowd,
  view: GrandFinalScenery,
  camera: KartMotion,
): void {
  const section = grandFinalThemeBlend(camera.progress, 7000, 4);
  const backdrop = {
    ...section,
    from: section.from === 3 ? 0 : section.from,
    to: section.to === 3 ? 0 : section.to,
  };
  const painted = view.draw(g, backdrop, camera.progress, true);
  foreground.setDepth(2);
  const grass = themeColour([0x88bb60, 0x5ab1a1, 0x508b68, 0x91b36a], section);
  const shade = themeColour([0x336952, 0x2b736d, 0x275c51, 0x526951], section);
  for (let i = 0; i < 33; i++) {
    const y = 209 + 16 * i;
    g.fillStyle(blendRaceColour(grass, shade, i / 40), Math.min(1, (i + 1) / 3)).fillRect(
      0,
      y,
      1280,
      17,
    );
  }
  // Preserve silhouettes if a view fails to load.
  if (!painted) {
    for (let i = 0; i < 7; i++) {
      const x = wrap(i * 230 - camera.progress * 0.06, 1610) - 100;
      g.fillStyle(themeColour([0x72ad80, 0x9ba7cf, 0x527e69, 0xa193b0], section)).fillEllipse(
        x,
        206,
        380,
        75,
      );
    }
  }
  const step = KART_ROAD_SEGMENT_LENGTH;
  const start = Math.floor(camera.progress / step) * step;
  for (let p = start + Math.ceil(KART_VIEW_DISTANCE / step) * step; p >= start - step; p -= step) {
    const near = Math.max(camera.progress, p),
      far = p + step;
    const stripe = Math.floor(p / step) % 2 === 0;
    const pavement = stripe ? 0x625c77 : 0x665f79;
    const kerb = stripe ? 0xffe1a2 : 0x9c69a7;
    const lo = p === start - step ? camera.progress - step : near;
    const hi = Math.max(camera.progress, far);
    roadBand(g, camera, lo, hi, -1.22, 1.22, 0x524459);
    roadBand(g, camera, lo, hi, -1.19, 1.19, kerb);
    roadBand(g, camera, lo, hi, -1.05, 1.05, 0x463f55);
    roadBand(g, camera, lo, hi, -1.01, 1.01, 0xfff1ca);
    roadBand(g, camera, lo, hi, -0.99, 0.99, pavement);
    for (const side of [-1, 1]) {
      const line = side * 0.34;
      if (stripe) roadBand(g, camera, lo, hi, line - 0.011, line + 0.011, 0xffeac3);
      if (hi <= camera.progress) {
        if (camera.progress < GRAND_PRIX_LENGTH - 1900) {
          const end = projectKartRoad(camera, camera.progress, side * 1.44);
          const x = 640 + (end.x - 640) * 1.4;
          for (const h of [28, 40])
            g.lineStyle(11, 0xffedc1).lineBetween(end.x, end.y - h, x, 808 - h * 1.4);
        }
        continue;
      }
      const a = projectKartRoad(camera, near, side * 1.23),
        b = projectKartRoad(camera, hi, side * 1.23);
      const edge = side === 1 ? 1280 : 0;
      if (stripe)
        quad(
          g,
          blendRaceColour(grass, shade, Math.min(0.8, (a.y - 200) / 650 + 0.04)),
          a,
          { x: edge, y: a.y },
          { x: edge, y: b.y },
          b,
        );
      if (near < GRAND_PRIX_LENGTH - 1900) {
        const rail = (d: number) => projectKartRoad(camera, d, side * 1.44);
        const post = rail(near),
          next = rail(hi);
        const rise = (pt: typeof post, h: number) => ({ x: pt.x, y: pt.y - h * pt.scale });
        for (const [h, colour] of [
          [24, 0x87624d],
          [28, 0xffecbf],
          [40, 0xfff7db],
        ] as const)
          quad(g, colour, rise(post, h), rise(next, h), rise(next, h + 10), rise(post, h + 10));
        if (stripe && p >= camera.progress) {
          g.fillStyle(0xffe2aa).fillRect(
            post.x - 6 * post.scale,
            post.y - 57 * post.scale,
            12 * post.scale,
            57 * post.scale,
          );
          g.fillStyle(0xe7ae5c).fillCircle(post.x, post.y - 57 * post.scale, 8 * post.scale);
        }
      }
      // Fine gravel and tufts are attached to a fixed world station.
      for (let j = 0; j < 4; j++) {
        const d = p + j * 16;
        if (d < camera.progress) continue;
        const seed = Math.sin(d * 11.8 + side * 1.4);
        const rock = projectKartRoad(camera, d, side * (0.51 + 0.46 * seed));
        g.fillStyle(seed > 0 ? 0xffeaca : 0x21182b, 0.18).fillEllipse(
          rock.x,
          rock.y,
          11 * rock.scale,
          3 * rock.scale,
        );
        const tuft = projectKartRoad(camera, d, side * (2.4 + seed * 1.15));
        g.fillStyle(seed > 0 ? 0xffed98 : 0x183f38, 0.4).fillEllipse(
          tuft.x,
          tuft.y,
          31 * tuft.scale,
          7 * tuft.scale,
        );
      }
    }
  }
  for (const strip of GRAND_PRIX_BOOSTS) {
    const projection = projectKartBoostStrip(camera, strip);
    if (!projection) continue;
    const { sections, arrows } = projection;
    // One continuous polygon with curved, sampled boundaries rather than a
    // chord between only the strip's endpoints. Match the real boost lane exactly.
    g.fillStyle(0x62d6ce).beginPath().moveTo(sections[0].left.x, sections[0].left.y);
    for (const { left } of sections.slice(1)) g.lineTo(left.x, left.y);
    for (let i = sections.length - 1; i >= 0; i--) {
      const { right } = sections[i];
      g.lineTo(right.x, right.y);
    }
    g.closePath().fillPath();
    for (const { left, right, tip } of arrows) {
      g.fillStyle(0xf8f0bd).fillTriangle(left.x, left.y, right.x, right.y, tip.x, tip.y);
    }
  }
  for (const hazard of GRAND_PRIX_HAZARDS) {
    if (hazard.end < camera.progress || hazard.start > camera.progress + KART_VIEW_DISTANCE)
      continue;
    const near = Math.max(camera.progress, hazard.start);
    const far = Math.min(hazard.end, camera.progress + KART_VIEW_DISTANCE);
    if (near >= far) continue;
    // Draw the closed, irregular water outline using precisely the same width
    // function as the kart's wet-surface test.
    const distances = Array.from({ length: 25 }, (_, i) => near + ((far - near) * i) / 24);
    for (const [ratio, colour] of [
      [1, 0x435f76],
      [0.9, 0x7eafc8],
      [0.67, 0x9bc9d8],
    ] as const) {
      g.fillStyle(colour);
      g.beginPath();
      for (const [i, p] of distances.entries()) {
        const point = projectKartRoad(camera, p, hazard.lane - kartPuddleWidth(hazard, p) * ratio);
        if (i === 0) g.moveTo(point.x, point.y);
        else g.lineTo(point.x, point.y);
      }
      for (const p of [...distances].reverse()) {
        const point = projectKartRoad(camera, p, hazard.lane + kartPuddleWidth(hazard, p) * ratio);
        g.lineTo(point.x, point.y);
      }
      g.closePath();
      g.fillPath();
    }
    for (let p = hazard.start + 58; p < hazard.end - 45; p += 72) {
      if (p < near || p > far) continue;
      const centre = projectKartRoad(camera, p, hazard.lane);
      const width = kartPuddleWidth(hazard, p) * centre.halfWidth;
      g.lineStyle(Math.max(1, 2.6 * centre.scale), 0xe9ffff, 0.82).strokeEllipse(
        centre.x - width * 0.12,
        centre.y,
        Math.max(1, width * 1.18),
        12 * centre.scale,
      );
      g.fillStyle(0xffffff, 0.68).fillEllipse(
        centre.x - width * 0.42,
        centre.y - 3 * centre.scale,
        width * 0.34,
        3 * centre.scale,
      );
    }
  }
  // Trees, wildflowers and pennants share fixed stations in road space.
  // Pool the images and sort from the horizon to the verge on both sides.
  for (
    let p = Math.floor((camera.progress + KART_VIEW_DISTANCE) / 180) * 180;
    p > camera.progress;
    p -= 180
  ) {
    if (p > GRAND_PRIX_LENGTH - 1900) continue;
    const region = Math.max(0, Math.min(3, Math.floor(p / 7000)));
    for (const side of [-1, 1]) {
      const index = p / 180 + (side === 1 ? 2 : 0);
      const station = (lane: number) => projectKartRoad(camera, p, lane * side);
      const { x, y, scale } = station(1.51);
      if (index % 3 === 0) {
        const tree = station(2.64 + Math.sin(index) * 0.3);
        const size = (420 + Math.cos(index * 3) * 96) * scale;
        view.prop(
          region === 1 || region === 2 ? 'pines' : 'cherry',
          tree.x,
          y,
          size,
          size * 0.98,
          scale,
          side < 0,
        );
      }
      if (index % 4 === 1)
        view.prop('flag', x, y, 102 * scale, 158 * scale, scale + 0.02, side === 1);
      const flowers = station(1.81 + Math.cos(index) * 0.18);
      view.prop(flora[region], flowers.x, y, 224 * scale, 104 * scale, scale + 0.01, side === 1);
    }
  }
  // Build a single stadium around the finish: larger tiers close to the road,
  // a rear grandstand and continuous spectator barriers.
  const arenaStart = GRAND_PRIX_LENGTH - 1900;
  const arenaEnd = GRAND_PRIX_LENGTH + 180;
  if (camera.progress + KART_VIEW_DISTANCE >= arenaStart) {
    for (let p = arenaEnd; p > Math.max(camera.progress, arenaStart); p -= 100) {
      // Continue the spectator barriers to the same near edge as the kerbs.
      const near = Math.max(camera.progress - step, arenaStart, p - 100);
      for (const side of [-1, 1]) {
        const left = Math.min(side * 1.19, side * 1.42);
        const right = Math.max(side * 1.19, side * 1.42);
        roadBand(g, camera, near, p, left, right, 0xc4ad9c);
        roadBand(g, camera, near, p, left, left + 0.035, 0xf4dcae);
        roadBand(g, camera, near, p, right - 0.035, right, 0xf4dcae);
      }
    }
    const rear = projectKartRoad(camera, arenaEnd);
    if (arenaEnd - camera.progress <= KART_VIEW_DISTANCE) {
      crowd.put('finish', rear.x, rear.y, rear.scale);
    }
    for (let p = GRAND_PRIX_LENGTH - 100; p >= arenaStart; p -= 500) {
      const ahead = p - camera.progress;
      if (ahead < 45 || ahead > KART_VIEW_DISTANCE) continue;
      for (const side of [-1, 1]) {
        const point = projectKartRoad(camera, p, side * 1.8);
        crowd.put('side', point.x, point.y, point.scale);
      }
    }
  }
  if (camera.progress < 180) {
    // Kart-only practice also begins on a marked grid.
    for (let i = 0; i < 12; i++) {
      const l = -1 + i / 6;
      roadBand(g, camera, camera.progress, 180, l, l + 1 / 6, i % 2 ? 0x3e3750 : 0xfff5d9);
    }
  }
  if (
    camera.progress < GRAND_PRIX_LENGTH &&
    camera.progress + KART_VIEW_DISTANCE >= GRAND_PRIX_LENGTH
  ) {
    const end = projectKartRoad(camera, GRAND_PRIX_LENGTH);
    const far = GRAND_PRIX_LENGTH + 70;
    for (let i = 0; i < 12; i++) {
      const l = -1 + i / 6;
      roadBand(
        g,
        camera,
        Math.max(camera.progress, GRAND_PRIX_LENGTH),
        far,
        l,
        l + 1 / 6,
        i % 2 ? 0x3e3750 : 0xfff5d9,
      );
    }
    const s = end.scale;
    foreground
      .fillStyle(0x452451)
      .fillRoundedRect(end.x - 510 * s, end.y - 210 * s, 1020 * s, 63 * s, 10 * s);
    foreground
      .lineStyle(Math.max(1, 4 * s), 0xffdf97)
      .strokeRoundedRect(end.x - 504 * s, end.y - 205 * s, 1008 * s, 53 * s, 9 * s);
    for (const side of [-1, 1])
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++) {
          foreground
            .fillStyle((i + j) % 2 ? 0xfff5d9 : 0x30233d)
            .fillRect(
              end.x + side * (229 + i * 21) * s,
              end.y + (-199 + j * 21) * s,
              21 * s,
              21 * s,
            );
        }
    foreground.fillStyle(0xe9bd77).fillRect(end.x - 486 * s, end.y - 151 * s, 26 * s, 151 * s);
    foreground.fillRect(end.x + 460 * s, end.y - 151 * s, 26 * s, 151 * s);
    for (let i = 0; i < 11; i++) {
      foreground
        .fillStyle(i % 2 ? 0xffe6a1 : 0xecabd0)
        .fillTriangle(
          end.x - 440 * s + i * 80 * s,
          end.y - 151 * s,
          end.x - 380 * s + i * 80 * s,
          end.y - 151 * s,
          end.x - 410 * s + i * 80 * s,
          end.y - 121 * s,
        );
    }
  }
}

export const GRAND_PRIX_KART_ORIGIN_Y = 184 / 208;

function kartShade(colour: number, target: number, amount: number): string {
  const channel = (shift: number) =>
    Math.round(((colour >> shift) & 255) * (1 - amount) + ((target >> shift) & 255) * amount);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

/** A complete, cached vehicle sprite. The driver is composited from the exact same
 * painted rear body, horn, mane and accessory layers as the rider-trail renderer. */
export function createGrandPrixKartTexture(
  scene: Phaser.Scene,
  key: string,
  appearance: UnicornAppearance,
  tint: number,
  palette?: UnicornAppearancePalette,
  style?: UnicartStyle,
): string {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const painted = createPaintedCanvasTexture(scene, key, 192, 208, (ctx) => {
    const body = style?.body ?? tint;
    ctx.imageSmoothingQuality = 'high';
    const rounded = (
      x: number,
      y: number,
      w: number,
      h: number,
      radius: number,
      colour: string | CanvasGradient,
    ) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = colour;
      ctx.fill();
    };
    ctx.fillStyle = 'rgba(44, 35, 57, 0.25)';
    ctx.beginPath();
    ctx.ellipse(96, 184, 80, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const x of [14, 142]) {
      const tyre = ctx.createLinearGradient(x, 0, x + 36, 0);
      tyre.addColorStop(0, '#262c3b');
      tyre.addColorStop(0.48, '#51596a');
      tyre.addColorStop(1, '#303545');
      rounded(x, 121, 36, 63, 10, tyre);
      for (let y = 131; y <= 174; y += 10) {
        rounded(x + 5, y, 26, 3, 1, '#343a48');
      }
    }
    rounded(31, 90, 130, 94, 24, '#473b58');
    const shell = ctx.createLinearGradient(40, 90, 145, 184);
    shell.addColorStop(0, kartShade(body, 0xfff8df, 0.58));
    shell.addColorStop(0.48, kartShade(body, 0xffffff, 0.09));
    shell.addColorStop(1, kartShade(body, 0x594361, 0.35));
    rounded(36, 95, 120, 83, 20, shell);
    rounded(53, 76, 86, 62, 21, '#594560');
    rounded(58, 79, 76, 53, 19, '#42364c');

    const painter = getPaintedUnicornArt(scene);
    if (painter) {
      const rearKey = `${key}:rear`;
      const maneKey = `${key}:mane`;
      painter.paintUnicornTexture(scene, rearKey, appearance, 'rear', 1, palette);
      painter.paintUnicornTexture(scene, maneKey, appearance, 'rear-mane', 1, palette);
      for (const layer of [rearKey, maneKey]) {
        const source = scene.textures.get(layer).getSourceImage();
        if (source instanceof HTMLCanvasElement || source instanceof HTMLImageElement) {
          ctx.drawImage(source, 44, 0, 156, 178, 48, 4, 96, 110);
        }
        scene.textures.remove(layer);
      }
    } else {
      // Degraded loader fallback only; the normal path always uses painted art.
      const coat = palette?.body ?? colourValue(BODY_COLOURS, appearance.bodyColour);
      const mane = palette?.mane ?? colourValue(HAIR_COLOURS, appearance.maneColour);
      rounded(71, 31, 50, 79, 23, kartShade(coat, 0xffffff, 0.1));
      rounded(78, 38, 36, 67, 17, kartShade(mane, 0x49304d, 0.1));
      ctx.fillStyle = '#f2cc79';
      ctx.beginPath();
      ctx.moveTo(87, 36);
      ctx.lineTo(105, 36);
      ctx.lineTo(96, 4);
      ctx.closePath();
      ctx.fill();
    }

    // The seat lip and bodywork cover the lower shoulders so the unicorn sits in,
    // rather than floats above, the kart. Shiny trim and lights remain personalised.
    rounded(39, 112, 114, 64, 19, shell);
    rounded(47, 116, 98, 7, 3, 'rgba(255, 255, 255, 0.48)');
    rounded(67, 137, 58, 27, 10, '#6b526e');
    rounded(74, 141, 44, 19, 7, '#fff1ca');
    if (style?.decal === 'stripe') {
      const colour = kartShade(style.trim, 0xffffff, 0.2);
      rounded(60, 114, 5, 48, 2, colour);
      rounded(127, 114, 5, 48, 2, colour);
    } else if (style?.decal === 'star') {
      ctx.beginPath();
      for (let index = 0; index < 10; index++) {
        const angle = (index * Math.PI) / 5 - Math.PI / 2;
        const radius = index % 2 ? 4 : 9;
        ctx.lineTo(96 + Math.cos(angle) * radius, 151 + Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.fillStyle = kartShade(style.trim, 0x80592d, 0.35);
      ctx.fill();
    }
    for (const x of [51, 141]) {
      rounded(x - 9, 142, 18, 13, 6, '#985d71');
      rounded(x - 7, 144, 14, 8, 4, '#ffd5bd');
    }
    const bumper = ctx.createLinearGradient(0, 163, 0, 179);
    bumper.addColorStop(0, '#fff0b9');
    bumper.addColorStop(0.55, '#e9bf74');
    bumper.addColorStop(1, '#ab805c');
    const trim = style && style.decal !== 'none' ? kartShade(style.trim, 0x6d4760, 0.15) : bumper;
    rounded(25, 163, 142, 16, 7, trim);
  });
  if (!painted) throw new Error('Could not create Grand Prix kart texture');
  return key;
}

/** Only dynamic surface effects are drawn each frame. The complete vehicle is a sprite. */
export function drawGrandPrixKartEffects(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  scale: number,
  boosting: boolean,
  slippery = false,
): void {
  const s = Math.max(0.08, scale);
  if (slippery) {
    for (const side of [-1, 1]) {
      g.fillStyle(0xc5eef1, 0.9).fillEllipse(x + side * 76 * s, y - 2 * s, 30 * s, 9 * s);
      g.fillEllipse(x + side * 89 * s, y - 13 * s, 12 * s, 7 * s);
      g.fillCircle(x + side * 98 * s, y - 23 * s, 3 * s);
    }
  }
  if (boosting) {
    g.fillStyle(0xffd876).fillTriangle(
      x - 31 * s,
      y - 8 * s,
      x - 9 * s,
      y - 8 * s,
      x - 20 * s,
      y + 31 * s,
    );
    g.fillTriangle(x + 9 * s, y - 8 * s, x + 31 * s, y - 8 * s, x + 20 * s, y + 31 * s);
  }
}
