import { meadowPicture } from './MeadowArt';
import type Phaser from 'phaser';
import { worldDepthForY } from './WorldDepth';

export function drawSalon(scene: Phaser.Scene, depth: number): void {
  meadowPicture(scene, 425, 585, 'salon-front')
    .setOrigin(0.5, 284 / 332)
    .setName('mane-attraction')
    .setDepth(depth);
  scene.add
    .text(425, 456, 'The Mane Attraction', {
      fontFamily: 'system-ui',
      fontStyle: 'bold',
      fontSize: '19px',
      color: '#fff3da',
    })
    .setOrigin(0.5)
    .setDepth(depth + 0.01);
}

export const HORNSMITH_SPEAKER = 'resident:hornsmith';
export const HORNSMITH_TEXTURE = 'painted-hornsmith';

export function preloadHornsmith(scene: Phaser.Scene): void {
  if (!scene.textures.exists(HORNSMITH_TEXTURE)) {
    scene.load.image(HORNSMITH_TEXTURE, '/assets/unicorn/hornsmith.webp');
  }
}

export function drawHornsmith(scene: Phaser.Scene, x: number, y: number, scale: number): void {
  const height = 149 * scale;
  const depth = worldDepthForY(y, 0.5);
  scene.add.ellipse(x, y, height * 0.65, height * 0.12, 0x1b1641, 0.34).setDepth(depth - 0.01);
  const smith = scene.add.image(x, y, HORNSMITH_TEXTURE).setName('hornsmith-artisan');
  smith
    .setOrigin(0.5, 1)
    .setScale(height / smith.height)
    .setDepth(depth);
}
