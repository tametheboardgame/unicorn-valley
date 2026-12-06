import type Phaser from 'phaser';

export const PAINTED_UNICORN_ATLAS_KEY = 'painted-unicorn-playtest';
export const PAINTED_PROFILE_ATLAS_KEY = 'painted-unicorn-profile';

let renderer: typeof import('./PaintedUnicornArt') | undefined;

export async function loadPaintedUnicornArt(): Promise<void> {
  renderer ??= await import('./PaintedUnicornArt');
}

export function getPaintedUnicornArt(scene: Phaser.Scene): typeof renderer {
  return scene.textures.exists(PAINTED_UNICORN_ATLAS_KEY) ? renderer : undefined;
}
