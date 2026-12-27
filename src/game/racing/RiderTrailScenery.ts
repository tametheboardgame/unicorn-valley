import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { loadRaceView, raceViewKey } from './RaceInterface';
import type { RiderTrailKey } from './RiderTrialRun';

const region = (trail: RiderTrailKey) => (trail === 'crystal' ? 'brook' : trail);
export function preloadTrailView(scene: Phaser.Scene, trail: RiderTrailKey) {
  loadRaceView(scene, region(trail));
}

type Project = (distance: number, lane: number) => { x: number; y: number; scale: number };

// Paint the fixed ground once. The moving posts, sparkles and hazards share
// the original camera projection so the lane edges never drift at a jump.
export function createTrailView(
  scene: Phaser.Scene,
  trail: RiderTrailKey,
  colours: { sky: number; far: number; verge: number; road: number },
  project: Project,
  range: number,
  edge: number,
) {
  const horizon = project(range, 0).y;
  const key = raceViewKey(region(trail));
  scene.cameras.main.setBackgroundColor(colours.sky);
  if (scene.textures.exists(key)) {
    scene.add
      .image(0, -74, key)
      .setOrigin(0)
      .setDisplaySize(GAME_WIDTH, horizon + 92)
      .setName('trail-panorama-' + region(trail));
  } else {
    scene.add.circle(944, 119, 52, 0xffe7b2, 0.92);
    scene.add.ellipse(245, horizon + 4, 760, 240, colours.far, 0.81);
    scene.add.ellipse(1080, horizon + 8, 810, 257, colours.far, 0.9);
  }
  const ground = scene.add.graphics();
  ground.fillStyle(colours.verge).fillRect(0, horizon, GAME_WIDTH, GAME_HEIGHT - horizon);
  for (let i = 0; i < 22; i++) {
    const d = (i * range) / 22;
    const { x, y, scale: s } = project(d, edge);
    for (const side of [-1, 1]) {
      const offset = (side === 1 ? x : GAME_WIDTH - x) + side * 156 * s;
      ground.fillStyle(i % 2 ? 0x201943 : 0xffe6a8, 0.09).fillEllipse(offset, y, 600 * s, 64 * s);
    }
  }
  const strip = (lane: number, colour: number, alpha: number) => {
    const a = project(range, -lane),
      b = project(range, lane),
      c = project(0, lane),
      d = project(0, -lane);
    ground
      .fillStyle(colour, alpha)
      .beginPath()
      .moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .lineTo(c.x, c.y)
      .lineTo(d.x, d.y)
      .closePath()
      .fillPath();
  };
  strip(edge + 0.12, 0x37223c, 0.32);
  strip(edge + 0.046, 0xffedb7, 0.85);
  strip(edge, colours.road, 1);
  strip(edge - 0.09, 0xffe8bd, 0.15);
  strip(0.5, 0x744163, 0.09);
  for (let i = 0; i < 8; i++)
    ground.fillStyle(0xffedcd, 0.038).fillRect(0, horizon, GAME_WIDTH, 8 + i * 6);
}

export function drawTrailPost(
  g: Phaser.GameObjects.Graphics,
  trail: RiderTrailKey,
  colour: number,
  x: number,
  y: number,
  s: number,
  index: number,
) {
  const outside = x < GAME_WIDTH / 2 ? -1 : 1;
  const px = x + outside * s * (63 + (index % 3) * 38);
  g.fillStyle(0x271c42, 0.29).fillEllipse(x, y, 42 * s, 14 * s);
  g.fillStyle(0x513450).fillRoundedRect(x - 9 * s, y - 44 * s, 18 * s, 45 * s, 5 * s);
  g.fillStyle(colour).fillRoundedRect(x - 6 * s, y - 40 * s, 12 * s, 35 * s, 3 * s);
  g.fillStyle(0xfff4bb).fillCircle(x, y - 41 * s, 8 * s);
  if (trail === 'crystal') {
    for (const side of [-1, 1]) {
      const cx = px + side * 14 * s;
      const tip = y - (side > 0 ? 76 : 47) * s;
      g.fillStyle(0x54a9ca).fillTriangle(cx - 20 * s, y, cx, tip, cx + 20 * s, y);
      g.fillStyle(0xe6ffff).fillTriangle(cx - 20 * s, y, cx, tip, cx - 4 * s, y);
    }
  } else {
    g.fillStyle(trail === 'woods' ? 0x203f48 : 0x47805c).fillEllipse(
      px,
      y - 11 * s,
      87 * s,
      46 * s,
    );
    for (let i = -1; i <= 1; i++) {
      const yy = y - (i ? 23 : 36) * s;
      const xx = px + i * 23 * s;
      g.fillStyle(trail === 'woods' ? 0xa697ef : 0xffb4cd).fillCircle(xx, yy, 12 * s);
      g.fillStyle(0xfff1bc).fillCircle(xx, yy, 5 * s);
    }
    if (trail === 'woods' && index % 3 === 0) {
      g.fillStyle(0xffda82, 0.25).fillCircle(x, y - 45 * s, 35 * s);
      g.fillStyle(0xffe69e).fillRoundedRect(x - 7 * s, y - 57 * s, 14 * s, 23 * s, 3 * s);
    }
  }
}
