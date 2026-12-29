import Phaser from 'phaser';
import { interiorPainting, type InteriorBrush } from './InteriorPainting';

// Phaser checks render flags but does not reject distant sprites. Only cull the
// repeated scenery in world space. A parent or a rotated camera needs its own transform.
class SceneryCopy extends Phaser.GameObjects.Image {
  private readonly extent = new Phaser.Geom.Rectangle();
  override willRender(camera: Phaser.Cameras.Scene2D.Camera): boolean {
    if (!super.willRender(camera)) return false;
    if (
      this.parentContainer ||
      ('rotation' in camera && camera.rotation !== 0) ||
      this.scrollFactorX !== 1 ||
      this.scrollFactorY !== 1
    )
      return true;
    return Phaser.Geom.Intersects.RectangleToRectangle(
      this.getBounds(this.extent),
      camera.worldView,
    );
  }
}

// First use owns the pooled canvas until scene shutdown. Variants have explicit keys.
// Placement, mirroring and scale never require another paint or texture upload.
export function scenery(scene: Phaser.Scene, prefix: string) {
  return (
    id: string,
    x: number,
    y: number,
    width: number,
    height: number,
    draw: (p: InteriorBrush) => void,
    depth: number,
  ) => {
    const key = prefix + ':' + id;
    if (scene.textures.exists(key)) {
      return scene.add
        .existing(new SceneryCopy(scene, x, y, key))
        .setName(key)
        .setDepth(depth);
    }
    return interiorPainting(scene, prefix)(id, x, y, width, height, depth, draw);
  };
}

export function seeds(seed: number) {
  let n = seed;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) | 0;
    return (n >>> 0) / 4294967296;
  };
}
