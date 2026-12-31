import type Phaser from 'phaser';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import { createResidentNameTag, unicornNameTagY } from '../ui/CharacterNameTag';

// One small shared shadow for all resident poses and scenes. A soft edge
// keeps the contact visible on bright grass as well as dark indoor floors.
const HOOF_SHADOW = 'resident-hoof-shadow';
export function hoofShadow(sprite: Phaser.GameObjects.Sprite) {
  const { scene, displayWidth, displayHeight } = sprite;
  const painter = getPaintedUnicornArt(scene);
  const hoof = painter?.isPaintedUnicornTexture(sprite.texture)
    ? painter.PAINTED_UNICORN_IDLE_HOOF_ORIGIN
    : sprite.originY;
  createPaintedCanvasTexture(scene, HOOF_SHADOW, 96, 20, (c) => {
    c.save();
    c.scale(48, 10);
    const shade = c.createRadialGradient(1, 1, 0, 1, 1, 1);
    shade.addColorStop(0, '#20284480');
    shade.addColorStop(0.55, '#26334a54');
    shade.addColorStop(1, '#26334a00');
    c.fillStyle = shade;
    c.fillRect(0, 0, 2, 2);
    c.restore();
  });
  return scene.add
    .image(sprite.x, sprite.y + (hoof - sprite.originY) * displayHeight, HOOF_SHADOW)
    .setDisplaySize(displayWidth * 0.55, displayHeight * 0.16)
    .setName(HOOF_SHADOW);
}

// Build these in local space after scaling. Walk poses, depth sorting and
// movement then need no separate tag or shadow update.
export function residentLayers(
  sprite: Phaser.GameObjects.Sprite,
  name: string,
  accent?: number,
  accessories: Phaser.GameObjects.GameObject[] = [],
) {
  const tag = createResidentNameTag(sprite.scene, name, unicornNameTagY(sprite) - 4, accent);
  return [hoofShadow(sprite), sprite, ...accessories, tag];
}

export const RIPPLE_IDLE_TEXTURE = 'crystal-brook:ripple:idle';

export function residentTouchArea(sprite: Phaser.GameObjects.Sprite) {
  const top = unicornNameTagY(sprite) - 32;
  const bottom = sprite.y + 20;
  return { width: 126, height: bottom - top, offsetY: (bottom + top) / 2 };
}
