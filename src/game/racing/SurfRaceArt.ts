import type Phaser from 'phaser';
import type { RaceObstacleDefinition } from './RaceCourse';
import { sampleSurfWaveHeight } from './SurfWave';

export interface SurfWaveVisual {
  art: Phaser.GameObjects.Graphics;
  obstacle: RaceObstacleDefinition;
}

export function drawSurfWave(visual: SurfWaveVisual, elapsedSeconds: number): void {
  const { art, obstacle } = visual;
  const height = obstacle.waveProfile
    ? sampleSurfWaveHeight(obstacle.waveProfile, elapsedSeconds)
    : obstacle.clearanceHeight;
  const half = obstacle.width / 2;
  art.clear();
  // The topmost foam crest is at precisely the simulated clearance height.
  art.fillStyle(0x137eaa, 0.95);
  art.beginPath();
  art.moveTo(-half, 0);
  art.lineTo(-half * 0.76, -height * 0.3);
  art.lineTo(-half * 0.28, -height * 0.78);
  art.lineTo(half * 0.2, -height);
  art.lineTo(half * 0.54, -height * 0.82);
  art.lineTo(half * 0.34, -height * 0.53);
  art.lineTo(half, 0);
  art.closePath();
  art.fillPath();
  art.fillStyle(0x60d7e4, 0.86);
  art.fillTriangle(-half, 0, half * 0.2, -height, half * 0.34, -height * 0.53);
  art.lineStyle(5, 0xf3ffff, 0.96);
  art.beginPath();
  art.moveTo(-half * 0.28, -height * 0.78);
  art.lineTo(half * 0.2, -height + 2.5);
  art.lineTo(half * 0.54, -height * 0.82);
  art.lineTo(half * 0.34, -height * 0.53);
  art.strokePath();
  art.fillStyle(0xe1ffff, 0.66).fillEllipse(0, 1, obstacle.width + 16, 8);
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
