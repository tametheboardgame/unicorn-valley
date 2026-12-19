import type Phaser from 'phaser';

const texture = 'starlight-sunrise-spiral';

export function preloadSunriseSpiral(scene: Phaser.Scene): void {
  if (!scene.textures.exists(texture)) {
    scene.load.image(texture, '/art/shells/sunrise-spiral.png');
  }
}

// Keep a readable fallback for offline saves whose shell asset has not been cached yet.
export function sunriseSpiral(scene: Phaser.Scene, x: number, y: number, size: number) {
  if (scene.textures.exists(texture)) {
    return scene.add.image(x, y, texture).setDisplaySize(size, size);
  }
  return scene.add
    .text(x, y, '🐚', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: `${Math.round(size * 0.7)}px`,
    })
    .setOrigin(0.5);
}
