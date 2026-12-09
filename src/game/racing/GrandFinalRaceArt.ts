import type Phaser from 'phaser';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import {
  BODY_COLOURS,
  DEFAULT_UNICORN_APPEARANCE,
  EYE_COLOURS,
  HAIR_COLOURS,
  MANE_STYLES,
} from '../player/UnicornAppearance';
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
  start: { width: 540, height: 250, columns: 9, face: 54 },
  side: { width: 720, height: 330, columns: 8, face: 82 },
  finish: { width: 1480, height: 360, columns: 15, face: 85 },
} as const;

type StandKind = keyof typeof STAND_LAYOUTS;
const standKey = (kind: StandKind) => `grand-final-painted-stand:${kind}`;

type CrowdPortrait = {
  source: HTMLCanvasElement | HTMLImageElement;
  x: number;
  y: number;
  size: number;
};

/** Compose the real painted head art once, not on every racing frame. */
function crowdPortraits(scene: Phaser.Scene): CrowdPortrait[] {
  const painter = getPaintedUnicornArt(scene);
  if (!painter) return [];
  const portraits: CrowdPortrait[] = [];
  for (let i = 0; i < 8; i++) {
    const key = `grand-final-spectator:${i}`;
    if (!scene.textures.exists(key)) {
      painter.paintUnicornTexture(
        scene,
        key,
        {
          ...DEFAULT_UNICORN_APPEARANCE,
          bodyColour: BODY_COLOURS[i].id,
          eyeColour: EYE_COLOURS[i % EYE_COLOURS.length].id,
          maneColour: HAIR_COLOURS[(i * 3 + 1) % HAIR_COLOURS.length].id,
          maneStyle: MANE_STYLES[i % MANE_STYLES.length].id,
          accessory: i % 3 === 0 ? 'bow' : i % 3 === 1 ? 'flower' : 'none',
        },
        'idle',
        1.5,
      );
    }
    const texture = scene.textures.get(key);
    const bounds = painter.getPaintedUnicornHeadBounds(texture);
    const source = texture.getSourceImage();
    if (bounds && (source instanceof HTMLCanvasElement || source instanceof HTMLImageElement)) {
      portraits.push({ source, ...bounds });
    }
  }
  return portraits;
}

function paintStand(
  scene: Phaser.Scene,
  kind: StandKind,
  portraits: readonly CrowdPortrait[],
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
  ctx.fillStyle = '#493854';
  ctx.fillRect(0, 0, width, 18);
  ctx.fillStyle = '#e5c28b';
  ctx.fillRect(0, 18, width, 5);

  const rowHeight = (height - 56) / 3;
  const bay = (width - 24) / columns;
  for (let row = 0; row < 3; row++) {
    const floor = 26 + (row + 1) * rowHeight;
    ctx.fillStyle = '#574463';
    ctx.fillRect(12, floor - rowHeight + 3, width - 24, rowHeight - 4);
    for (let col = 0; col < columns; col++) {
      const index = row * 5 + col * 3;
      const x = 12 + (col + 0.5) * bay;
      const size = face * (0.94 + (index % 3) * 0.03);
      const y = floor - size - 5 + ((col + row) % 3) * 2;
      const portrait = portraits[index % portraits.length];
      if (portrait) {
        ctx.save();
        ctx.translate(x, y);
        if ((row + col) % 2 === 0) ctx.scale(-1, 1);
        ctx.drawImage(
          portrait.source,
          portrait.x,
          portrait.y,
          portrait.size,
          portrait.size,
          -size / 2,
          0,
          size,
          size,
        );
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
    ctx.fillStyle = '#92769e';
    ctx.fillRect(8, floor - 8, width - 16, 13);
    ctx.fillStyle = '#d6bbd9';
    ctx.fillRect(8, floor - 8, width - 16, 3);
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
  player: GrandFinalRacer,
  elapsed: number,
): void {
  const surf = player.discipline === 'surf';
  const progress = player.run.movement.progress;
  const theme = surf ? SURF_THEME : grandFinalThemeBlend(progress, GRAND_FINAL_LAND_LENGTH / 3, 3);
  scenery(g, theme, progress);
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
  camera: KartMotion,
): void {
  const section = grandFinalThemeBlend(camera.progress, 7000, 4);
  const backdrop = {
    ...section,
    from: section.from === 3 ? 0 : section.from,
    to: section.to === 3 ? 0 : section.to,
  };
  scenery(g, backdrop, camera.progress);
  g.fillStyle(themeColour([0x8fc28a, 0x83b6be, 0x749e80, 0xbba68e], section)).fillRect(
    0,
    200,
    1280,
    520,
  );
  // Long silhouettes give the road a distinct setting without occluding traffic.
  for (let i = 0; i < 7; i++) {
    const x = wrap(i * 230 - camera.progress * 0.06, 1610) - 100;
    g.fillStyle(themeColour([0x72ad80, 0x9ba7cf, 0x527e69, 0xa193b0], section)).fillEllipse(
      x,
      206,
      380,
      75,
    );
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
        const point = projectKartRoad(camera, p, side * 1.96);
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

export function drawGrandPrixKart(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  scale: number,
  tint: number,
  boosting: boolean,
  slippery = false,
): void {
  const s = Math.max(0.08, scale);
  g.fillStyle(0x3c3851, 0.24).fillEllipse(x, y - 3 * s, 154 * s, 29 * s);
  for (const side of [-1, 1]) {
    g.fillStyle(0x2e3445).fillRoundedRect(
      x + side * 63 * s - 18 * s,
      y - 57 * s,
      36 * s,
      55 * s,
      10 * s,
    );
    g.fillStyle(0x4a5260).fillRoundedRect(
      x + side * 63 * s - 12 * s,
      y - 52 * s,
      24 * s,
      36 * s,
      7 * s,
    );
  }
  g.fillStyle(0x473b58).fillRoundedRect(x - 65 * s, y - 91 * s, 130 * s, 89 * s, 27 * s);
  g.fillStyle(tint).fillRoundedRect(x - 59 * s, y - 86 * s, 118 * s, 78 * s, 23 * s);
  g.fillStyle(0xfff2d0, 0.42).fillRoundedRect(x - 48 * s, y - 78 * s, 96 * s, 10 * s, 5 * s);
  g.fillStyle(0x60465f).fillRoundedRect(x - 31 * s, y - 108 * s, 62 * s, 48 * s, 20 * s);
  // A rear-facing unicorn driver with helmet and horn, in a personalised kart.
  g.fillStyle(tint).fillEllipse(x, y - 110 * s, 51 * s, 57 * s);
  g.fillTriangle(x - 25 * s, y - 124 * s, x - 24 * s, y - 152 * s, x - 6 * s, y - 124 * s);
  g.fillTriangle(x + 25 * s, y - 124 * s, x + 24 * s, y - 152 * s, x + 6 * s, y - 124 * s);
  g.fillStyle(0xf2cb76).fillTriangle(
    x - 5 * s,
    y - 136 * s,
    x + 7 * s,
    y - 136 * s,
    x + 3 * s,
    y - 166 * s,
  );
  g.fillStyle(0x806397).fillEllipse(x, y - 117 * s, 31 * s, 43 * s);
  g.fillStyle(0xe9bf74).fillRoundedRect(x - 71 * s, y - 25 * s, 142 * s, 15 * s, 6 * s);
  g.fillStyle(0xffd3bf)
    .fillCircle(x - 46 * s, y - 39 * s, 8 * s)
    .fillCircle(x + 46 * s, y - 39 * s, 8 * s);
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
