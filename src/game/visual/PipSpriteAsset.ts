import type Phaser from 'phaser';

export const PAINTED_PIP_TEXTURE_KEY = 'painted-pip';

export function preloadPaintedPipArt(scene: Phaser.Scene): void {
  if (!scene.textures.exists(PAINTED_PIP_TEXTURE_KEY)) {
    scene.load.image(PAINTED_PIP_TEXTURE_KEY, '/assets/unicorn/pip-painted.webp');
  }
}
