import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import type Phaser from 'phaser';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';

const HEAD_TEXTURE_PREFIX = 'dialogue-head:';
const HEAD_TEXTURE_SIZE = 192;

const HEAD_BOUNDS = {
  hornsmith: { x: 20, y: 0, size: 164 },
  resident: { x: 102, y: 8, size: 91 },
  core: { x: 79, y: -4, size: 92 },
  pip: { x: 36, y: -4, size: 110 },
  luma: { x: -9, y: -26, size: 217 },
} as const;

export function fitDialoguePortrait(
  sprite: Phaser.GameObjects.Sprite,
  frame: Phaser.GameObjects.Arc,
  kind: keyof typeof HEAD_BOUNDS,
): void {
  const { scene, texture } = sprite;
  if (!texture.key.startsWith(HEAD_TEXTURE_PREFIX)) {
    const key = HEAD_TEXTURE_PREFIX + texture.key;
    const source = texture.getSourceImage();
    const painted = getPaintedUnicornArt(scene);
    const bounds = painted?.getPaintedUnicornHeadBounds(texture) ?? HEAD_BOUNDS[kind];
    if (scene.textures.exists(key) || createHeadTexture(scene, key, source, bounds)) {
      sprite.setTexture(key);
    }
  }

  const diameter = frame.displayWidth - 10;
  const scale = diameter / Math.max(sprite.width, sprite.height);
  sprite.setOrigin(0.5).setPosition(frame.x, frame.y).setScale(scale);
}

function createHeadTexture(
  scene: Phaser.Scene,
  key: string,
  source: unknown,
  { x, y, size }: { x: number; y: number; size: number },
): boolean {
  if (!(source instanceof HTMLCanvasElement || source instanceof HTMLImageElement)) return false;

  return !!createPaintedCanvasTexture(
    scene,
    key,
    HEAD_TEXTURE_SIZE,
    HEAD_TEXTURE_SIZE,
    (context) => {
      const radius = HEAD_TEXTURE_SIZE / 2;
      context.imageSmoothingQuality = 'high';
      context.beginPath();
      context.arc(radius, radius, radius, 0, Math.PI * 2);
      context.clip();
      context.drawImage(source, x, y, size, size, 0, 0, HEAD_TEXTURE_SIZE, HEAD_TEXTURE_SIZE);
    },
  );
}
