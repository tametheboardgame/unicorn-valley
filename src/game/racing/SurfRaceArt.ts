import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { createRacePlate } from './RaceInterface';
import { sampleSurfSurface, type SurfTerrainProfile } from './SurfWave';

interface SurfPalette {
  verge: number;
  track: number;
  rim: number;
  near: number;
}

export interface SurfTerrainVisual {
  art: Phaser.GameObjects.Graphics;
  profile: SurfTerrainProfile;
  startX: number;
  groundY: number;
  worldWidth: number;
  palette: SurfPalette;
  foam: Phaser.GameObjects.Ellipse[];
  buoys: Phaser.GameObjects.Container[];
}

export function createSurfTerrain(
  scene: Phaser.Scene,
  profile: SurfTerrainProfile,
  startX: number,
  groundY: number,
  length: number,
  worldWidth: number,
  palette: SurfPalette,
): SurfTerrainVisual {
  const art = scene.add.graphics().setDepth(4).setName('surf-wave-surface');
  const foam: Phaser.GameObjects.Ellipse[] = [];
  for (let x = startX + 270; x < startX + length; x += 290) {
    foam.push(
      scene.add
        .ellipse(x, groundY, 46, 6, 0xe4fcff, 0.84)
        .setDepth(6)
        .setName(foam.length === 0 ? 'surf-wave-foam:first' : 'surf-wave-foam'),
    );
  }
  const buoys = [
    { x: startX - 74, title: 'START' },
    { x: startX + length, title: 'FINISH!' },
  ].map(({ x, title }) => {
    const shape = scene.add.graphics();
    shape.fillStyle(0x155b77).fillEllipse(0, 4, 100, 24);
    shape.fillStyle(0xffc664).fillEllipse(0, 0, 96, 22);
    shape.fillStyle(0xe99f85).fillRoundedRect(-9, -83, 18, 83, 6);
    shape.fillStyle(0xfff3d9).fillRect(-9, -60, 18, 20);
    shape.fillStyle(0x9c74c0).fillRoundedRect(-64, -110, 128, 37, 12);
    const label = scene.add
      .text(0, -92, title, {
        color: '#fff8e7',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    return scene.add
      .container(x, groundY, [shape, label])
      .setDepth(12)
      .setName(title === 'START' ? 'surf-start-buoy' : 'surf-finish-buoy');
  });
  const visual = { art, profile, startX, groundY, worldWidth, palette, foam, buoys };
  drawSurfTerrain(visual, 0, 0);
  return visual;
}

/** Render the same continuous surface sampled by the board's contact solver. */
export function drawSurfTerrain(
  visual: SurfTerrainVisual,
  elapsedSeconds: number,
  scrollX: number,
): void {
  const { art, profile, startX, groundY, worldWidth, palette, foam, buoys } = visual;
  const left = Math.max(0, Math.floor((scrollX - 200) / 8) * 8);
  const right = Math.min(worldWidth, scrollX + GAME_WIDTH + 210);
  const points: { x: number; y: number }[] = [];
  for (let x = left; x <= right + 8; x += 8) {
    const surface = sampleSurfSurface(profile, x - startX, elapsedSeconds);
    points.push({ x, y: groundY - surface.height });
  }
  if (!points.length) return;
  art.clear();
  // A moving, translucent swell behind the contact surface, not four solid parallel rails.
  const bands = [
    { offset: -38, fill: palette.near, alpha: 0.74, ripple: 13 },
    { offset: 0, fill: palette.track, alpha: 0.88, ripple: 0 },
    { offset: 39, fill: palette.verge, alpha: 0.42, ripple: 10 },
    { offset: 94, fill: palette.verge, alpha: 0.72, ripple: 17 },
  ];
  for (const { offset, fill, alpha, ripple } of bands) {
    const waterY = (point: { x: number; y: number }) =>
      point.y + offset + Math.sin(point.x / 64 + elapsedSeconds * 2.1) * ripple;
    art.fillStyle(fill, alpha);
    art.beginPath();
    art.moveTo(points[0].x, waterY(points[0]));
    for (const point of points) art.lineTo(point.x, waterY(point));
    art.lineTo(points[points.length - 1].x, GAME_HEIGHT + 20);
    art.lineTo(points[0].x, GAME_HEIGHT + 20);
    art.closePath();
    art.fillPath();
  }
  // Break up the contact edge into moving whitecaps and translucent, drifting water highlights.
  for (let index = 1; index < points.length; index++) {
    const point = points[index];
    const prior = points[index - 1];
    const surface = sampleSurfSurface(profile, point.x - startX, elapsedSeconds);
    const crest = Math.max(0, Math.min(1, -surface.curvature * 360));
    const shimmer = 0.5 + 0.5 * Math.sin(point.x / 34 + elapsedSeconds * 4);
    art.lineStyle(2 + crest * 4, palette.rim, 0.13 + crest * shimmer * 0.74);
    art.lineBetween(prior.x, prior.y, point.x, point.y);
  }
  const flow = elapsedSeconds * profile.rollSpeed * 0.72;
  for (let row = 0; row < 4; row++) {
    const spacing = 134 + row * 17;
    const drift = flow * (1 + row * 0.17);
    const first = Math.floor((left + drift) / spacing) * spacing - drift;
    for (let x = first; x < right; x += spacing) {
      const surface = sampleSurfSurface(profile, x - startX, elapsedSeconds);
      const y = groundY - surface.height + 30 + row * 37;
      const pulse = 0.5 + 0.5 * Math.sin(x / 72 + elapsedSeconds * 2 + row);
      art.fillStyle(palette.rim, 0.12 + pulse * 0.23);
      art.fillEllipse(x + row * 19, y, 24 + pulse * 47, 2 + pulse * 3);
    }
  }
  for (const [index, bubble] of foam.entries()) {
    const x = startX + 270 + index * 290 - (flow % 290);
    const surface = sampleSurfSurface(profile, x - startX, elapsedSeconds);
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSeconds * 3 + index * 1.7);
    bubble
      .setPosition(x, groundY - surface.height + 2)
      .setAngle((-Math.atan(surface.slope) * 180) / Math.PI)
      .setAlpha(0.38 + pulse * 0.48)
      .setScale(0.65 + pulse * 0.55, 0.7 + pulse * 0.3);
  }
  for (const buoy of buoys) {
    const surface = sampleSurfSurface(profile, buoy.x - startX, elapsedSeconds);
    buoy.setY(groundY - surface.height);
  }
}

export function createSurfBoard(
  scene: Phaser.Scene,
  tint: number,
  name: string,
): Phaser.GameObjects.Graphics {
  const board = scene.add.graphics().setName(name);
  board.fillStyle(0x18475f, 0.95).fillEllipse(0, 5, 146, 18);
  board.fillStyle(tint).fillEllipse(0, 0, 146, 17);
  board.fillStyle(0xfff6db).fillEllipse(0, -2, 102, 7);
  board.fillStyle(0x51b7c1).fillEllipse(35, -2, 22, 7);
  return board;
}

export function positionSurfBoard(
  board: Phaser.GameObjects.Graphics,
  sprite: Phaser.GameObjects.Sprite,
): void {
  const angle = (sprite.angle * Math.PI) / 180;
  board
    .setPosition(sprite.x - Math.sin(angle) * 7, sprite.y + Math.cos(angle) * 7)
    .setAngle(sprite.angle)
    .setDepth(sprite.depth - 0.1);
}

export function createSurfTrickControl(scene: Phaser.Scene, onTrick: () => void) {
  const x = GAME_WIDTH - 116;
  const y = GAME_HEIGHT - 220;
  const plate = createRacePlate(scene, x, y, 166, 76, 'purple', 25)
    .setName('surf-trick-plate')
    .setScrollFactor(0)
    .setDepth(110);
  const title = scene.add
    .text(x, y - 14, 'Trick (T)', {
      color: '#fff8ed',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setName('surf-trick-title')
    .setScrollFactor(0)
    .setDepth(111);
  const hint = scene.add
    .text(x, y + 9, 'Jump first', {
      color: '#f6eaff',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setName('surf-trick-ready')
    .setScrollFactor(0)
    .setDepth(111);
  const count = scene.add
    .text(x, y + 25, 'Tricks: 0', {
      color: '#ffe7a7',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
    })
    .setOrigin(0.5)
    .setName('surf-trick-count')
    .setScrollFactor(0)
    .setDepth(111);
  scene.add
    .zone(x, y, 170, 76)
    .setScrollFactor(0)
    .setDepth(112)
    .setName('surf-trick-target')
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', onTrick);
  return {
    update(ready: boolean, active: boolean, landed: number): void {
      plate.setAlpha(ready || active ? 1 : 0.75);
      title.setAlpha(ready || active ? 1 : 0.85);
      hint.setText(active ? 'Land it!' : ready ? 'Trick ready' : 'Jump first');
      count.setText(`Tricks: ${landed}`);
    },
  };
}
