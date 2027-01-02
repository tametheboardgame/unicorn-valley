import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { cottagePicture } from '../home/CottageArt';
import type { MapPoint } from '../world/MapTraversal';
import { worldDepthForY } from '../world/WorldDepth';

// The painted lectern, clasp and cover share a frame. Keep the glint separate.
export function renderWonderbookWorldProp(scene: Phaser.Scene, { x, y }: MapPoint): void {
  const depth = worldDepthForY(y + 72, -0.2);
  cottagePicture(scene, 'book', x, y + 9, depth, 'cottage-furniture:wonderbook-nook');
  const glint = cottagePicture(scene, 'spark', x - 33, y - 41, depth + 0.1).setScale(0.55);
  if (!isReducedMotionEnabled())
    scene.tweens.add({
      targets: glint,
      alpha: 0.2,
      yoyo: true,
      duration: 1450,
      repeat: -1,
      ease: 'Sine.InOut',
    });
}
