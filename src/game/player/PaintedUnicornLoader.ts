import Phaser from 'phaser';
import { preloadLumaSprite } from '../story/LumaSpriteAsset';
import {
  getPaintedUnicornArt,
  loadPaintedUnicornArt,
  PAINTED_PROFILE_ATLAS_KEY,
  PAINTED_UNICORN_ATLAS_KEY,
} from './PaintedUnicornRuntime';

export function preloadPaintedUnicornArt(scene: Phaser.Scene): void {
  preloadLumaSprite(scene);
  if (!scene.textures.exists(PAINTED_UNICORN_ATLAS_KEY)) {
    scene.load.image(PAINTED_UNICORN_ATLAS_KEY, '/assets/unicorn/painted-playtest.webp');
  }
  if (!scene.textures.exists(PAINTED_PROFILE_ATLAS_KEY)) {
    scene.load.image(PAINTED_PROFILE_ATLAS_KEY, '/assets/unicorn/painted-profile-details.webp');
  }
  if (getPaintedUnicornArt(scene)) return;

  // Phaser owns the load lifecycle so create() never races the module or the atlas.
  const file = new Phaser.Loader.File(scene.load, {
    type: 'unicorn-compositor',
    cache: false,
    key: PAINTED_UNICORN_ATLAS_KEY,
  });
  file.load = () => {
    const loader = file.loader;
    void loadPaintedUnicornArt().then(
      () => loader.nextFile(file, true),
      () => loader.nextFile(file, false),
    );
  };
  scene.load.addFile(file);
}
