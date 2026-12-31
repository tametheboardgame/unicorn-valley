import { cottageFinish } from './CottageFurnitureVariantCatalogue';
import type Phaser from 'phaser';
import type { HomeStyleState } from '../save/saveSchema';

const atlas = 'moonflower:interior';
export function preloadCottage(scene: Phaser.Scene) {
  if (!scene.textures.exists(atlas))
    scene.load.atlas(atlas, '/art/moonflower/interior.webp', '/art/moonflower/interior.json');
}

export function cottagePicture(
  scene: Phaser.Scene,
  frame: string,
  x: number,
  y: number,
  depth: number,
  name = `cottage-art:${frame}`,
) {
  return scene.add.image(x, y, atlas, frame).setName(name).setDepth(depth);
}

// The same plates and palette tokens are used in Room Style and in the walkable home.
export function cottageFrames({ furnitureVariants: v }: HomeStyleState) {
  return {
    bed: `bed-${cottageFinish('bed', v.bed)}`,
    quilt: `quilt-${cottageFinish('bed', v.bed)}`,
    sofa: `sofa-${cottageFinish('sofa', v.sofa)}`,
    table: `table-${cottageFinish('teaSet', v.teaSet)}`,
    chair: `chair-${cottageFinish('teaSet', v.teaSet)}`,
    fire: `fire-${cottageFinish('fireplace', v.fireplace)}`,
  };
}
