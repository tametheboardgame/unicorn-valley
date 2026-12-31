import Phaser from 'phaser';
import { interiorPainting, type InteriorBrush } from './InteriorPainting';

// Phaser checks render flags but does not reject distant sprites. Cull the first
// placement and its copies in world space. A parent or a rotated camera needs its own transform.
export class SceneryCopy extends Phaser.GameObjects.Image {
  private readonly extent = new Phaser.Geom.Rectangle();
  // Phaser transforms all four corners on every getBounds call. The Brook alone
  // checks hundreds of stationary plants and pieces of water per camera frame.
  // Keep only the last unparented bounds. Re-evaluate visibility for every camera.
  private lastX = Number.NaN;
  private lastY = Number.NaN;
  private lastWidth = Number.NaN;
  private lastHeight = Number.NaN;
  private lastOriginX = Number.NaN;
  private lastOriginY = Number.NaN;
  private lastRotation = Number.NaN;

  override willRender(camera: Phaser.Cameras.Scene2D.Camera): boolean {
    if (!super.willRender(camera)) return false;
    if (
      this.parentContainer ||
      ('rotation' in camera && camera.rotation !== 0) ||
      this.scrollFactorX !== 1 ||
      this.scrollFactorY !== 1
    )
      return true;
    const { x, y, displayWidth, displayHeight, originX, originY, rotation } = this;
    if (
      x !== this.lastX ||
      y !== this.lastY ||
      displayWidth !== this.lastWidth ||
      displayHeight !== this.lastHeight ||
      originX !== this.lastOriginX ||
      originY !== this.lastOriginY ||
      rotation !== this.lastRotation
    ) {
      this.getBounds(this.extent);
      this.lastX = x;
      this.lastY = y;
      this.lastWidth = displayWidth;
      this.lastHeight = displayHeight;
      this.lastOriginX = originX;
      this.lastOriginY = originY;
      this.lastRotation = rotation;
    }
    return Phaser.Geom.Intersects.RectangleToRectangle(this.extent, camera.worldView);
  }
}

// First use owns the pooled canvas until scene shutdown. Variants have explicit keys.
// Placement, mirroring and scale never require another paint or texture upload.
export function scenery(scene: Phaser.Scene, prefix: string) {
  const place = (x: number, y: number, key: string) =>
    scene.add.existing(new SceneryCopy(scene, x, y, key));
  return (
    id: string,
    x: number,
    y: number,
    width: number,
    height: number,
    draw: (p: InteriorBrush) => void,
    depth: number,
  ) => {
    const key = `${prefix}:${id}`;
    if (scene.textures.exists(key)) {
      return place(x, y, key).setName(key).setDepth(depth);
    }
    return interiorPainting(scene, prefix, place)(id, x, y, width, height, depth, draw);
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

// Phaser Graphics has no reliable path bounds. These limits are local to the
// artwork and include strokes, shadows and overhangs. Leave transformed groups
// to Phaser rather than risk clipping a rotated view or a nested decoration.
type Limits = readonly [left: number, top: number, right: number, bottom: number];

function inView(
  art: Phaser.GameObjects.Graphics | Phaser.GameObjects.Container,
  camera: Phaser.Cameras.Scene2D.Camera,
  [left, top, right, bottom]: Limits,
) {
  if (
    art.parentContainer ||
    art.rotation ||
    ('rotation' in camera && camera.rotation !== 0) ||
    art.scaleX !== 1 ||
    art.scaleY !== 1 ||
    art.scrollFactorX !== 1 ||
    art.scrollFactorY !== 1
  )
    return true;
  const v = camera.worldView;
  return (
    art.x + right >= v.left &&
    art.x + left <= v.right &&
    art.y + bottom >= v.top &&
    art.y + top <= v.bottom
  );
}

export class SceneryDrawing extends Phaser.GameObjects.Graphics {
  constructor(
    scene: Phaser.Scene,
    private readonly limits: Limits,
  ) {
    super(scene);
  }
  override willRender(camera: Phaser.Cameras.Scene2D.Camera): boolean {
    return super.willRender(camera) && inView(this, camera, this.limits);
  }
}

export class SceneryGroup extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    private readonly limits: Limits,
  ) {
    super(scene, 0, 0);
  }
  override willRender(camera: Phaser.Cameras.Scene2D.Camera): boolean {
    return super.willRender(camera) && inView(this, camera, this.limits);
  }
}
