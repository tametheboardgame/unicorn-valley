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
  // Parallel swell faces give all four racers distinct water lanes and believable contact.
  const lanes = [
    { offset: -34, fill: palette.near, alpha: 0.96 },
    { offset: 0, fill: palette.track, alpha: 0.96 },
    { offset: 18, fill: palette.verge, alpha: 0.78 },
    { offset: 48, fill: palette.verge, alpha: 0.98 },
  ];
  for (const { offset, fill, alpha } of lanes) {
    art.fillStyle(fill, alpha);
    art.beginPath();
    art.moveTo(points[0].x, points[0].y + offset);
    for (const point of points) art.lineTo(point.x, point.y + offset);
    art.lineTo(points[points.length - 1].x, GAME_HEIGHT + 20);
    art.lineTo(points[0].x, GAME_HEIGHT + 20);
    art.closePath();
    art.fillPath();
    art.lineStyle(offset === 0 ? 4 : 2, palette.rim, offset === 0 ? 0.95 : 0.55);
    art.beginPath();
    art.moveTo(points[0].x, points[0].y + offset);
    for (const point of points) art.lineTo(point.x, point.y + offset);
    art.strokePath();
  }
  for (const bubble of foam) {
    const surface = sampleSurfSurface(profile, bubble.x - startX, elapsedSeconds);
    bubble
      .setY(groundY - surface.height + 2)
      .setAngle((-Math.atan(surface.slope) * 180) / Math.PI);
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
  const y = GAME_HEIGHT - 194;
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
