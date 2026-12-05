import Phaser from 'phaser';

export const PAINTED_UNICORN_ATLAS_KEY = 'painted-unicorn-playtest';
export const PAINTED_PROFILE_ATLAS_KEY = 'painted-unicorn-profile';
let renderer: typeof import('./PaintedUnicornArt') | undefined;

export function preloadPaintedUnicornArt(scene: Phaser.Scene): void {
  if (!scene.textures.exists(PAINTED_UNICORN_ATLAS_KEY)) {
    scene.load.image(PAINTED_UNICORN_ATLAS_KEY, '/assets/unicorn/painted-playtest.webp');
  }
  if (!scene.textures.exists(PAINTED_PROFILE_ATLAS_KEY)) {
    scene.load.image(PAINTED_PROFILE_ATLAS_KEY, '/assets/unicorn/painted-profile-details.webp');
  }
  if (renderer) return;

  // Phaser owns the load lifecycle so create() never races the module or the atlas.
  const file = new Phaser.Loader.File(scene.load, {
    type: 'unicorn-compositor',
    cache: false,
    key: PAINTED_UNICORN_ATLAS_KEY,
  });
  file.load = () => {
    const loader = file.loader;
    void import('./PaintedUnicornArt').then(
      (module) => {
        renderer = module;
        loader.nextFile(file, true);
      },
      () => loader.nextFile(file, false),
    );
  };
  scene.load.addFile(file);
}

export function getPaintedUnicornArt(scene: Phaser.Scene): typeof renderer {
  return scene.textures.exists(PAINTED_UNICORN_ATLAS_KEY) ? renderer : undefined;
}
