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

// Native lettering sits over this carved rim. The caller paints the mount
// into the same surface so signs never need a stack of border sprites.
export function carvedPanel(
  p: InteriorBrush,
  x: number,
  y: number,
  width: number,
  height: number,
  fill = '#17494b',
) {
  p.box(x, y + 5, width, height, 19, '#713c35', '#452e3e', 4);
  p.box(
    x,
    y,
    width,
    height,
    19,
    p.gradient(y, y + height, '#ffdc87', '#a55031', '#efab4f'),
    '#452e3e',
    3.5,
  );
  p.box(x + 6, y + 6, width - 12, height - 12, 14, fill, '#ffd082', 2);
  p.line('#fff4cd', 2, x + 38, y + 4, x + width * 0.52, y + 4);
}
