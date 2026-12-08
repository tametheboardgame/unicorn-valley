import type Phaser from 'phaser';
import type { RaceObstacleDefinition } from './RaceCourse';
import { sampleSurfWaveHeight } from './SurfWave';

export interface SurfWaveVisual {
  art: Phaser.GameObjects.Graphics;
  obstacle: RaceObstacleDefinition;
  groundY: number;
}

export function drawSurfWave(visual: SurfWaveVisual, elapsedSeconds: number): void {
  const { art, obstacle } = visual;
  const height = obstacle.waveProfile
    ? sampleSurfWaveHeight(obstacle.waveProfile, elapsedSeconds)
    : obstacle.clearanceHeight;
  const half = obstacle.width / 2;
  art.setY(visual.groundY - height);
  art.clear();
  // The origin is the physical crest. Keep the base anchored to the water.
  const contour = [
    [-1, 1],
    [-0.86, 0.78],
    [-0.68, 0.51],
    [-0.42, 0.23],
    [-0.1, 0.04],
    [0.2, 0],
    [0.49, 0.06],
    [0.65, 0.2],
    [0.57, 0.34],
    [0.32, 0.42],
    [0.64, 0.68],
    [1, 1],
  ];
  art.fillStyle(0x126b9e, 0.95);
  art.beginPath();
  art.moveTo(-half, height);
  for (const [x, y] of contour) art.lineTo(x * half, y * height);
  art.closePath();
  art.fillPath();
  art.fillStyle(0x55cdda, 0.86);
  art.beginPath();
  art.moveTo(-half, height);
  for (const [x, y] of contour.slice(1, 10)) art.lineTo(x * half, y * height);
  art.lineTo(-half * 0.1, height * 0.77);
  art.closePath();
  art.fillPath();
  art.lineStyle(5, 0xf3ffff, 0.98);
  art.beginPath();
  art.moveTo(-half * 0.68, height * 0.51);
  for (const [x, y] of contour.slice(3, 10)) art.lineTo(x * half, 2.5 + y * height);
  art.strokePath();
  art.fillStyle(0xe1ffff, 0.7).fillEllipse(0, height + 1, obstacle.width + 16, 8);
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
  board
    .setPosition(sprite.x, sprite.y + 7)
    .setAngle(sprite.angle)
    .setDepth(sprite.depth - 0.1);
}
