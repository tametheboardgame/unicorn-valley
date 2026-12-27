import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { RACE_REGIONS, raceViewKey } from './RaceInterface';
import type Phaser from 'phaser';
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
import {
  GRAND_PRIX_BOOSTS,
  GRAND_PRIX_LENGTH,
  GRAND_PRIX_HAZARDS,
  type KartMotion,
  KART_VIEW_DISTANCE,
  kartPuddleWidth,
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
  quad(
    g,
    colour,
    projectKartRoad(camera, near, left),
    projectKartRoad(camera, near, right),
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

// Blend into the approaching region at the existing terrain boundaries.
// Use two reusable layers with one opaque base, including on retry.
export class GrandFinalScenery {
  private readonly reduceMotion = isReducedMotionEnabled();
  private readonly layers: Phaser.GameObjects.Image[] = [];

  public constructor(private readonly scene: Phaser.Scene) {}

  public draw(
    g: Phaser.GameObjects.Graphics,
    theme: ThemeBlend,
    progress: number,
    kart = false,
  ): boolean {
    const keys = [theme.from, theme.to].map((i) => raceViewKey(RACE_REGIONS[i]));
    if (!keys.every((k) => this.scene.textures.exists(k))) {
      for (const layer of this.layers) layer.setVisible(false);
      scenery(g, theme, progress);
      return false;
    }
    g.clear();
    const surf = theme.from === 3;
    const height = kart ? 380 : surf ? 608 : 578;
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
        .setPosition(-pan, kart ? -134 : 0)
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
  const texture = scene.textures.createCanvas(standKey(kind), width, height);
  if (!texture) return;
  const ctx = texture.getContext();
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
  texture.refresh();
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
      .setDepth(1 + index / 1000)
      .setVisible(true);
  }

  public end(): void {
    for (let i = this.used; i < this.images.length; i++) this.images[i].setVisible(false);
  }
}

function sideStartArena(crowd: GrandFinalCrowd, scroll: number): void {
  for (const centre of [-160, 410, 980, 1550]) {
    const x = centre - scroll;
    if (x > -330 && x < 1610) crowd.put('start', x, 440, 1);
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

function terrainBand(
  g: Phaser.GameObjects.Graphics,
  scroll: number,
  colour: number,
  offset: number,
  thickness: number,
): void {
  g.fillStyle(colour);
  g.beginPath();
  for (let x = 0; x <= 1280; x += 8) {
    const y = 530 - sampleGrandFinalLand(x + scroll).height + offset;
    if (x === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  for (let x = 1280; x >= 0; x -= 8) {
    g.lineTo(x, 530 - sampleGrandFinalLand(x + scroll).height + offset + thickness);
  }
  g.closePath();
  g.fillPath();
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
    for (const [offset, colour] of [
      [-26, 0x85cbd3],
      [0, 0x4aa4bc],
      [42, 0x328ba9],
    ] as const) {
      g.fillStyle(colour);
      g.beginPath();
      g.moveTo(0, 720);
      for (let x = 0; x <= 1280; x += 8) {
        const water = sampleSurfSurface(profile, x + scroll, elapsed);
        g.lineTo(x, ground - water.height + offset);
      }
      g.lineTo(1280, 720);
      g.closePath();
      g.fillPath();
    }
    for (let x = wrap(-elapsed * 90, 110) - 110; x < 1280; x += 110) {
      const water = sampleSurfSurface(profile, x + scroll, elapsed);
      g.fillStyle(0xe4fbf9, 0.8).fillEllipse(x, ground - water.height + 3, 48, 6);
      g.fillStyle(0xade1e3, 0.55).fillEllipse(x + 34, ground - water.height + 62, 70, 4);
    }
    // The outgoing boardwalk remains visible behind the first surfboard.
    const entry = -scroll;
    if (entry > -300) {
      g.fillStyle(0xc4a07a).fillRoundedRect(entry - 350, ground + 4, 350, 100, 14);
      for (let xx = entry - 335; xx < entry - 8; xx += 36)
        g.fillStyle(0xe8cba0).fillRect(xx, ground + 8, 27, 88);
    }
    // Distant rocky islands, channel markers and the approach to the paddock.
    for (let i = 0; i < 15; i++) {
      const p = 1500 + i * 1710;
      const x = p - scroll;
      if (x < -200 || x > 1480) continue;
      if (i % 3 === 0) {
        g.fillStyle(0xe6d2b0).fillEllipse(x, 376, 220, 36);
        g.fillStyle(0x759c9a).fillEllipse(x - 25, 363, 125, 56);
        g.fillStyle(0xb8dfd2).fillEllipse(x - 45, 347, 80, 30);
      } else {
        const y = ground - sampleSurfSurface(profile, p, elapsed).height;
        g.fillStyle(0xffefbb).fillEllipse(x, y - 8, 24, 23);
        g.fillStyle(i % 2 ? 0xe7a4c5 : 0x89d4d1).fillRoundedRect(x - 6, y - 45, 12, 37, 5);
      }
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
  const trackColour = themeColour([0xc9a77b, 0xa7a5c9, 0xc6ab8a], theme);
  if (progress < 2220) sideStartArena(crowd, scroll);
  terrainBand(g, scroll, themeColour([0x7c9e73, 0x94a8b1, 0x709477], theme), -75, 400);
  terrainBand(g, scroll, 0xe2d0ac, -75, 130);
  terrainBand(g, scroll, trackColour, -65, 106);
  terrainBand(g, scroll, 0xfff1c7, -65, 4);
  terrainBand(g, scroll, 0xfff1c7, 41, 4);
  sideStartLine(foreground, scroll);
  for (const boost of GRAND_FINAL_LAND.boostZones) {
    const x = boost.startProgress - scroll;
    if (x < -450 || x > 1280) continue;
    const width = boost.endProgress - boost.startProgress;
    for (let offset = 0; offset < width; offset += 12) {
      const y = ground - sampleGrandFinalLand(boost.startProgress + offset).height;
      g.fillStyle(0x78cabd).fillRect(x + offset, y - 45, Math.min(13, width - offset), 75);
    }
    for (let xx = x + 20; xx < x + width - 10; xx += 65) {
      const y = ground - sampleGrandFinalLand(xx + scroll).height;
      g.fillStyle(0xfff4c8).fillTriangle(xx, y - 25, xx + 29, y - 8, xx, y + 9);
    }
  }
  for (const obstacle of GRAND_FINAL_LAND.obstacles) {
    const x = obstacle.progress - scroll;
    if (x < -130 || x > 1410) continue;
    const width = obstacle.width;
    const foot = ground - sampleGrandFinalLand(obstacle.progress).height;
    const top = foot - obstacle.clearanceHeight;
    const colour = obstacle.kind === 'crystal-hurdle' ? 0xa58bd3 : 0x9b795d;
    g.fillStyle(0x58455c, 0.18).fillEllipse(x, foot + 4, width + 12, 20);
    g.fillStyle(colour).fillRoundedRect(x - width / 2, top, width, obstacle.clearanceHeight, 11);
    g.fillStyle(0xf4deb1).fillRoundedRect(x - width / 2, top + 3, width, 11, 5);
    g.fillStyle(0xfff1d6).fillTriangle(x - 13, top - 20, x + 13, top - 20, x, top - 37);
  }
  for (const gate of LAND_DUCK_GATES) {
    const x = gate.progress - scroll;
    if (x < -200 || x > 1480) continue;
    const y = ground - sampleGrandFinalLand(gate.progress).height;
    const colour = gate.id.includes('crystal') || gate.id.includes('cave') ? 0x8f78b7 : 0x896747;
    g.fillStyle(colour).fillRoundedRect(x - gate.width / 2, y - 132, gate.width, 38, 10);
    g.fillStyle(colour).fillRoundedRect(x - gate.width / 2 - 18, y - 120, 14, 122, 6);
    g.fillRoundedRect(x + gate.width / 2 + 4, y - 120, 14, 122, 6);
    g.fillStyle(0xffd47a).fillRoundedRect(x - 30, y - 170, 60, 36, 8);
    g.fillStyle(0x583d67).fillTriangle(x - 13, y - 161, x + 13, y - 161, x, y - 143);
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
  g.fillStyle(themeColour([0x8fc28a, 0x83b6be, 0x749e80, 0xbba68e], section)).fillRect(
    0,
    200,
    1280,
    520,
  );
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
  const step = 100;
  const start = Math.floor(camera.progress / step) * step;
  for (let p = start + KART_VIEW_DISTANCE; p >= start; p -= step) {
    const near = Math.max(camera.progress, p);
    const far = p + step;
    if (far <= camera.progress) continue;
    const stripe = Math.floor(p / step) % 2 === 0;
    const colour = stripe ? 0x68677e : 0x727184;
    roadBand(g, camera, near, far, -1.17, 1.17, stripe ? 0xead6b6 : 0x9a79b2);
    roadBand(g, camera, near, far, -1, 1, colour);
    if (stripe) {
      for (const line of [-0.34, 0.34]) {
        roadBand(g, camera, near, far, line - 0.012, line + 0.012, 0xf9e8c7);
      }
    }
  }
  for (const strip of GRAND_PRIX_BOOSTS) {
    if (strip.end < camera.progress || strip.start > camera.progress + KART_VIEW_DISTANCE) continue;
    const near = Math.max(camera.progress, strip.start);
    const far = strip.end;
    roadBand(
      g,
      camera,
      near,
      far,
      strip.lane - strip.halfWidth,
      strip.lane + strip.halfWidth,
      0x62d6ce,
    );
    for (let p = strip.start; p < strip.end - 35; p += 72) {
      if (p < camera.progress) continue;
      const a = projectKartRoad(camera, p, strip.lane - 0.15);
      const b = projectKartRoad(camera, p, strip.lane + 0.15);
      const tip = projectKartRoad(camera, p + 52, strip.lane);
      g.fillStyle(0xf8f0bd).fillTriangle(a.x, a.y, b.x, b.y, tip.x, tip.y);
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
  // Roadside flags and stands recede using the road projection, not a flat backdrop.
  for (let p = start + 3000; p > camera.progress + 100; p -= 300) {
    if (p > GRAND_PRIX_LENGTH - 1950) continue;
    for (const side of [-1, 1]) {
      const { x, y, scale } = projectKartRoad(camera, p, side * 1.48);
      const h = 95 * scale;
      const region = Math.min(3, Math.floor(p / 7000));
      if (Math.floor(p / 300) % 3 === 0) {
        const outer = projectKartRoad(camera, p, side * 1.85);
        if (region === 1) {
          g.fillStyle(0x9c8bc9).fillTriangle(
            outer.x - 65 * scale,
            y,
            outer.x,
            y - 180 * scale,
            outer.x + 70 * scale,
            y,
          );
          g.fillStyle(0xd4eff3).fillTriangle(
            outer.x,
            y - 180 * scale,
            outer.x + 70 * scale,
            y,
            outer.x + 5 * scale,
            y - 12 * scale,
          );
        } else if (region === 3) {
          g.fillStyle(0x79658d).fillRoundedRect(
            outer.x - 75 * scale,
            y - 135 * scale,
            150 * scale,
            130 * scale,
            8 * scale,
          );
          for (let j = 0; j < 3; j++) {
            g.fillStyle(0xe4d3be).fillRect(
              outer.x - 68 * scale,
              y - (113 - j * 34) * scale,
              136 * scale,
              21 * scale,
            );
            for (let k = 0; k < 5; k++)
              g.fillStyle(k % 2 ? 0xe9a4c4 : 0x8ccecc).fillCircle(
                outer.x + (-55 + k * 27) * scale,
                y - (119 - j * 34) * scale,
                9 * scale,
              );
          }
        } else {
          g.fillStyle(0x806d55).fillRoundedRect(
            outer.x - 12 * scale,
            y - 114 * scale,
            24 * scale,
            113 * scale,
            6 * scale,
          );
          g.fillStyle(region === 2 ? 0x3f765f : 0x8bbb82).fillEllipse(
            outer.x,
            y - 133 * scale,
            152 * scale,
            161 * scale,
          );
          g.fillStyle(region === 2 ? 0x7eb58b : 0xd8afd1).fillEllipse(
            outer.x - 18 * scale,
            y - 155 * scale,
            76 * scale,
            88 * scale,
          );
        }
      }
      g.fillStyle(0x79637b).fillRect(x - 3 * scale, y - h, 6 * scale, h);
      g.fillStyle(side === -1 ? 0xe7acd0 : 0xf0ca77);
      g.fillTriangle(x, y - h, x + side * 47 * scale, y - h * 0.83, x, y - h * 0.64);
    }
  }
  // Build a single stadium around the finish: larger tiers close to the road,
  // a rear grandstand and continuous spectator barriers.
  const arenaStart = GRAND_PRIX_LENGTH - 1900;
  const arenaEnd = GRAND_PRIX_LENGTH + 180;
  if (camera.progress + KART_VIEW_DISTANCE >= arenaStart) {
    for (let p = arenaEnd; p > Math.max(camera.progress, arenaStart); p -= 100) {
      const near = Math.max(camera.progress, arenaStart, p - 100);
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
      .fillStyle(0x614b7a)
      .fillRoundedRect(end.x - 510 * s, end.y - 210 * s, 1020 * s, 63 * s, 10 * s);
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
  const texture = scene.textures.createCanvas(key, 192, 208);
  if (!texture) throw new Error('Could not create Grand Prix kart texture');
  const ctx = texture.getContext();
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
  texture.refresh();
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
