import Phaser from 'phaser';

/** Paint a new pooled surface before Phaser registers and initially uploads it.
 * Existing textures and later animated repaint/refresh remain the caller's responsibility.
 * Ownership transfers to the texture manager only after successful registration. */
export function createPaintedCanvasTexture<T>(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => T,
): { texture: Phaser.Textures.CanvasTexture; painted: T } | null {
  if (scene.textures.exists(key)) return null;
  const pool = Phaser.Display.Canvas.CanvasPool;
  const canvas = pool.create(scene.textures, width, height, Phaser.CANVAS, true);
  let registered = false;
  try {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    const painted = paint(context);
    const texture = scene.textures.addCanvas(key, canvas);
    if (!texture) return null;
    registered = true;
    return { texture, painted };
  } finally {
    if (!registered) pool.remove(canvas);
  }
}
