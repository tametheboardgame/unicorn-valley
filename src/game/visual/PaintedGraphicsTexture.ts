import type Phaser from 'phaser';

/** Rasterise the Graphics into an unregistered off-screen canvas first.
 * Phaser's string-key overload registers a blank surface then refreshes it.
 * Static cached assets own one canvas each until the manager removes them.
 * The existing-key branch deliberately retains Phaser's normal repaint. */
export function generateGraphicsTextureOnce(
  graphics: Phaser.GameObjects.Graphics,
  key: string,
  width: number,
  height: number,
): Phaser.GameObjects.Graphics {
  const textures = graphics.scene.textures;
  if (textures.exists(key)) return graphics.generateTexture(key, width, height);
  // Native external canvas is supported directly by Graphics and TextureManager.
  // Avoid a top-level Phaser runtime import into otherwise pure art/geometry modules.
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let registered = false;
  try {
    graphics.generateTexture(canvas, width, height);
    const texture = textures.addCanvas(key, canvas);
    if (!texture) throw new Error('Could not create graphics texture ' + key);
    registered = true;
    return graphics;
  } finally {
    if (!registered) {
      canvas.width = 1;
      canvas.height = 1;
    }
  }
}
