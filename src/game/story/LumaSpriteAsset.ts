import type Phaser from 'phaser';

export const LUMA_SPRITE_TEXTURE_KEY = 'painted-luma';

export function preloadLumaSprite(scene: Phaser.Scene): void {
  if (!scene.textures.exists(LUMA_SPRITE_TEXTURE_KEY)) {
    scene.load.image(LUMA_SPRITE_TEXTURE_KEY, '/assets/unicorn/luma-painted.webp');
  }
}
