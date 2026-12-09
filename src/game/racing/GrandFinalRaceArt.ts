import type Phaser from 'phaser';
import {
  GRAND_PRIX_BOOSTS,
  GRAND_PRIX_LENGTH,
  GRAND_PRIX_HAZARDS,
  type KartMotion,
  KART_VIEW_DISTANCE,
  projectKartRoad,
} from './GrandFinalKart';
import {
  GRAND_FINAL_LAND,
  GRAND_FINAL_LAND_LENGTH,
  GRAND_FINAL_SURF,
  GRAND_FINAL_SURF_LENGTH,
  type GrandFinalRacer,
} from './GrandFinalRun';
import { LAND_DUCK_GATES, sampleGrandFinalLand } from './GrandFinalTerrain';
import { sampleSurfSurface } from './SurfWave';

type Point = { x: number; y: number };

function quad(g: Phaser.GameObjects.Graphics, colour: number, a: Point, b: Point, c: Point, d: Point): void {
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

function scenery(g: Phaser.GameObjects.Graphics, theme: number, progress: number): void {
  const skies = [0xa9deef, 0xc9d8f2, 0xb5d8c4, 0xb1dbec];
  const hills = [0x8cbd94, 0x9cadd5, 0x6c9b7e, 0x86bdc4];
  g.clear().fillStyle(skies[theme]).fillRect(0, 0, 1280, 720);
  g.fillStyle(0xffe8af).fillCircle(1045, 135, 43);
  for (let i = 0; i < 7; i++) {
    const x = wrap(i * 250 - progress * 0.09, 1750) - 120;
    g.fillStyle(0xffffff, 0.73).fillEllipse(x, 145 + (i % 3) * 25, 140, 32);
    g.fillEllipse(x - 24, 130 + (i % 3) * 25, 74, 40);
    g.fillStyle(hills[theme]).fillEllipse(x, 355, 470, 255);
  }
  g.fillStyle(hills[theme]).fillRect(0, 350, 1280, 370);
  for (let i = 0; i < 13; i++) {
    const x = wrap(i * 143 - progress * 0.27, 1859) - 80;
    if (theme === 1) {
      g.fillStyle(0x8874b7).fillTriangle(x - 34, 420, x, 305, x + 43, 420);
      g.fillStyle(0xd9d1ff).fillTriangle(x, 305, x + 43, 420, x + 8, 406);
    } else if (theme === 3) {
      g.fillStyle(0xe9d7a7).fillEllipse(x, 426, 184, 65);
    } else {
      g.fillStyle(0x8d785d).fillRoundedRect(x - 8, 325, 16, 93, 5);
      g.fillStyle(theme === 2 ? 0x477965 : 0x73aa80).fillEllipse(x, 318, 94, 104);
      g.fillStyle(theme === 2 ? 0x87b18a : 0xe6afd0).fillEllipse(x - 12, 299, 53, 65);
    }
  }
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

function transitionArch(g: Phaser.GameObjects.Graphics, x: number, ground: number, surf: boolean): void {
  const accent = surf ? 0x8766b4 : 0x438c95;
  const top = ground - 226;
  g.fillStyle(0xf3d9a5).fillRoundedRect(x - 180, ground - 20, 360, 47, 10);
  g.fillStyle(0x69576e).fillRoundedRect(x - 144, top + 26, 28, 205, 8);
  g.fillRoundedRect(x + 116, top + 26, 28, 205, 8);
  g.fillStyle(accent).fillRoundedRect(x - 160, top, 320, 63, 16);
  g.lineStyle(4, 0xffe5a7).strokeRoundedRect(x - 154, top + 5, 308, 53, 12);
  for (let i = 0; i < 7; i++) {
    g.fillStyle(i % 2 ? 0xe6aed2 : 0xffdb87).fillTriangle(x - 125 + i * 38, top + 62, x - 95 + i * 38, top + 62, x - 110 + i * 38, top + 87);
  }
  if (surf) {
    g.fillStyle(0x443b59).fillRoundedRect(x - 56, ground - 66, 112, 51, 14);
    g.fillStyle(0xc8a4df).fillRoundedRect(x - 49, ground - 61, 98, 38, 12);
    g.fillStyle(0x303844).fillCircle(x - 44, ground - 13, 14).fillCircle(x + 44, ground - 13, 14);
  } else {
    for (const offset of [-60, -12, 36]) {
      g.fillStyle(offset === -12 ? 0xc8a5dc : 0x83d3d0).fillEllipse(x + offset, ground - 64, 28, 104);
      g.fillStyle(0xffecb9).fillEllipse(x + offset, ground - 65, 8, 77);
    }
  }
}

export function drawGrandFinalSideTrack(g: Phaser.GameObjects.Graphics, player: GrandFinalRacer, elapsed: number): void {
  const surf = player.discipline === 'surf';
  const progress = player.run.movement.progress;
  const theme = surf ? 3 : Math.min(2, Math.floor((progress * 3) / GRAND_FINAL_LAND_LENGTH));
  scenery(g, theme, progress);
  const ground = 530;
  const scroll = progress - 300;
  if (surf && GRAND_FINAL_SURF.surfTerrain) {
    const profile = GRAND_FINAL_SURF.surfTerrain;
    for (const [offset, colour] of [[-26, 0x85cbd3], [0, 0x4aa4bc], [42, 0x328ba9]] as const) {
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
      for (let xx = entry - 335; xx < entry - 8; xx += 36) g.fillStyle(0xe8cba0).fillRect(xx, ground + 8, 27, 88);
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
  const trackColours = [0xc9a77b, 0xa7a5c9, 0xc6ab8a];
  terrainBand(g, scroll, 0x7c9e73, -81, 400);
  terrainBand(g, scroll, 0xe2d0ac, -75, 130);
  terrainBand(g, scroll, trackColours[theme], -65, 106);
  terrainBand(g, scroll, 0xfff1c7, -65, 4);
  terrainBand(g, scroll, 0xfff1c7, 41, 4);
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

export function drawGrandPrixRoad(g: Phaser.GameObjects.Graphics, camera: KartMotion): void {
  const section = Math.min(3, Math.floor(camera.progress / 7000));
  scenery(g, section === 3 ? 0 : section, camera.progress);
  const verges = [0x8fc28a, 0x83b6be, 0x749e80, 0xbba68e];
  g.fillStyle(verges[section]).fillRect(0, 200, 1280, 520);
  // Long silhouettes give the road a distinct setting without occluding traffic.
  for (let i = 0; i < 7; i++) {
    const x = wrap(i * 230 - camera.progress * 0.06, 1610) - 100;
    g.fillStyle([0x72ad80, 0x9ba7cf, 0x527e69, 0xa193b0][section]).fillEllipse(x, 206, 380, 75);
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
    roadBand(g, camera, near, far, strip.lane - strip.halfWidth, strip.lane + strip.halfWidth, 0x62d6ce);
    for (let p = strip.start; p < strip.end - 35; p += 72) {
      if (p < camera.progress) continue;
      const a = projectKartRoad(camera, p, strip.lane - 0.15);
      const b = projectKartRoad(camera, p, strip.lane + 0.15);
      const tip = projectKartRoad(camera, p + 52, strip.lane);
      g.fillStyle(0xf8f0bd).fillTriangle(a.x, a.y, b.x, b.y, tip.x, tip.y);
    }
  }
  for (const hazard of GRAND_PRIX_HAZARDS) {
    if (hazard.end < camera.progress || hazard.start > camera.progress + KART_VIEW_DISTANCE) continue;
    const near = Math.max(camera.progress, hazard.start);
    roadBand(g, camera, near, hazard.end, hazard.lane - hazard.halfWidth, hazard.lane + hazard.halfWidth, 0x709bb5);
    for (let p = Math.max(near + 20, hazard.start + 20); p < hazard.end; p += 90) {
      const left = projectKartRoad(camera, p, hazard.lane - hazard.halfWidth * 0.72);
      const right = projectKartRoad(camera, p, hazard.lane + hazard.halfWidth * 0.72);
      g.lineStyle(Math.max(1, 4 * left.scale), 0xe0f3ef, 0.8).lineBetween(left.x, left.y, right.x, right.y);
    }
  }
  // Roadside flags and stands recede using the road projection, not a flat backdrop.
  for (let p = start + 3000; p > camera.progress + 100; p -= 300) {
    for (const side of [-1, 1]) {
      const { x, y, scale } = projectKartRoad(camera, p, side * 1.48);
      const h = 95 * scale;
      const region = Math.min(3, Math.floor(p / 7000));
      if (Math.floor(p / 300) % 3 === 0) {
        const outer = projectKartRoad(camera, p, side * 1.85);
        if (region === 1) {
          g.fillStyle(0x9c8bc9).fillTriangle(outer.x - 65 * scale, y, outer.x, y - 180 * scale, outer.x + 70 * scale, y);
          g.fillStyle(0xd4eff3).fillTriangle(outer.x, y - 180 * scale, outer.x + 70 * scale, y, outer.x + 5 * scale, y - 12 * scale);
        } else if (region === 3) {
          g.fillStyle(0x79658d).fillRoundedRect(outer.x - 75 * scale, y - 135 * scale, 150 * scale, 130 * scale, 8 * scale);
          for (let j = 0; j < 3; j++) {
            g.fillStyle(0xe4d3be).fillRect(outer.x - 68 * scale, y - (113 - j * 34) * scale, 136 * scale, 21 * scale);
            for (let k = 0; k < 5; k++) g.fillStyle(k % 2 ? 0xe9a4c4 : 0x8ccecc).fillCircle(outer.x + (-55 + k * 27) * scale, y - (119 - j * 34) * scale, 9 * scale);
          }
        } else {
          g.fillStyle(0x806d55).fillRoundedRect(outer.x - 12 * scale, y - 114 * scale, 24 * scale, 113 * scale, 6 * scale);
          g.fillStyle(region === 2 ? 0x3f765f : 0x8bbb82).fillEllipse(outer.x, y - 133 * scale, 152 * scale, 161 * scale);
          g.fillStyle(region === 2 ? 0x7eb58b : 0xd8afd1).fillEllipse(outer.x - 18 * scale, y - 155 * scale, 76 * scale, 88 * scale);
        }
      }
      g.fillStyle(0x79637b).fillRect(x - 3 * scale, y - h, 6 * scale, h);
      g.fillStyle(side === -1 ? 0xe7acd0 : 0xf0ca77);
      g.fillTriangle(x, y - h, x + side * 47 * scale, y - h * 0.83, x, y - h * 0.64);
    }
  }
  if (camera.progress < GRAND_PRIX_LENGTH && camera.progress + KART_VIEW_DISTANCE >= GRAND_PRIX_LENGTH) {
    const end = projectKartRoad(camera, GRAND_PRIX_LENGTH);
    const far = GRAND_PRIX_LENGTH + 70;
    for (let i = 0; i < 12; i++) {
      const l = -1 + i / 6;
      roadBand(g, camera, Math.max(camera.progress, GRAND_PRIX_LENGTH), far, l, l + 1 / 6, i % 2 ? 0x3e3750 : 0xfff5d9);
    }
    const s = end.scale;
    g.fillStyle(0x614b7a).fillRoundedRect(end.x - 510 * s, end.y - 210 * s, 1020 * s, 63 * s, 10 * s);
    g.fillStyle(0xe9bd77).fillRect(end.x - 486 * s, end.y - 151 * s, 26 * s, 151 * s);
    g.fillRect(end.x + 460 * s, end.y - 151 * s, 26 * s, 151 * s);
    for (let i = 0; i < 11; i++) {
      g.fillStyle(i % 2 ? 0xffe6a1 : 0xecabd0).fillTriangle(
        end.x - 440 * s + i * 80 * s, end.y - 151 * s,
        end.x - 380 * s + i * 80 * s, end.y - 151 * s,
        end.x - 410 * s + i * 80 * s, end.y - 121 * s,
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
): void {
  const s = Math.max(0.08, scale);
  g.fillStyle(0x3c3851, 0.24).fillEllipse(x, y - 3 * s, 154 * s, 29 * s);
  for (const side of [-1, 1]) {
    g.fillStyle(0x2e3445).fillRoundedRect(x + side * 63 * s - 18 * s, y - 57 * s, 36 * s, 55 * s, 10 * s);
    g.fillStyle(0x4a5260).fillRoundedRect(x + side * 63 * s - 12 * s, y - 52 * s, 24 * s, 36 * s, 7 * s);
  }
  g.fillStyle(0x473b58).fillRoundedRect(x - 65 * s, y - 91 * s, 130 * s, 89 * s, 27 * s);
  g.fillStyle(tint).fillRoundedRect(x - 59 * s, y - 86 * s, 118 * s, 78 * s, 23 * s);
  g.fillStyle(0xfff2d0, 0.42).fillRoundedRect(x - 48 * s, y - 78 * s, 96 * s, 10 * s, 5 * s);
  g.fillStyle(0x60465f).fillRoundedRect(x - 31 * s, y - 108 * s, 62 * s, 48 * s, 20 * s);
  // A rear-facing unicorn driver with helmet and horn, in a personalised kart.
  g.fillStyle(tint).fillEllipse(x, y - 110 * s, 51 * s, 57 * s);
  g.fillTriangle(x - 25 * s, y - 124 * s, x - 24 * s, y - 152 * s, x - 6 * s, y - 124 * s);
  g.fillTriangle(x + 25 * s, y - 124 * s, x + 24 * s, y - 152 * s, x + 6 * s, y - 124 * s);
  g.fillStyle(0xf2cb76).fillTriangle(x - 5 * s, y - 136 * s, x + 7 * s, y - 136 * s, x + 3 * s, y - 166 * s);
  g.fillStyle(0x806397).fillEllipse(x, y - 117 * s, 31 * s, 43 * s);
  g.fillStyle(0xe9bf74).fillRoundedRect(x - 71 * s, y - 25 * s, 142 * s, 15 * s, 6 * s);
  g.fillStyle(0xffd3bf).fillCircle(x - 46 * s, y - 39 * s, 8 * s).fillCircle(x + 46 * s, y - 39 * s, 8 * s);
  if (boosting) {
    g.fillStyle(0xffd876).fillTriangle(x - 31 * s, y - 8 * s, x - 9 * s, y - 8 * s, x - 20 * s, y + 31 * s);
    g.fillTriangle(x + 9 * s, y - 8 * s, x + 31 * s, y - 8 * s, x + 20 * s, y + 31 * s);
  }
}
