import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { SceneryCopy } from './WorldScenery';

const atlas = 'moonflower:glade';

// Like the moonflower poses, the single fixed atlas is reused across visits.
// Only scene-owned placements are rebuilt. No live canvas or per-object uploads.
export function preloadGlade(scene: Phaser.Scene) {
  if (!scene.textures.exists(atlas)) {
    scene.load.atlas(atlas, '/art/moonflower/glade.webp', '/art/moonflower/glade.json');
  }
}

export function gladeArt(scene: Phaser.Scene, frame: string, x: number, y: number, depth: number) {
  return scene.add
    .existing(new SceneryCopy(scene, x, y, atlas, frame))
    .setName(`glade-art:${frame}`)
    .setDepth(depth);
}

// Nothing runs at idle. A still sequence lights all the marks together.
export function answerInLights(
  scene: Phaser.Scene,
  points: readonly [number, number][],
  water = false,
): void {
  const still = isReducedMotionEnabled();
  for (const [index, [x, y]] of points.entries()) {
    const light = gladeArt(scene, 'sparkle', x, y, 86).setScale(1.5).setAlpha(0);
    const delay = still ? 0 : index * 160;
    scene.tweens.add({
      targets: light,
      alpha: 1,
      delay,
      duration: 260,
      ease: 'Sine.Out',
      yoyo: true,
      onComplete: () => light.destroy(),
    });
    if (!water) continue;
    const ring = scene.add
      .ellipse(x, y, 38, 15)
      .setStrokeStyle(3, 0xc5faff)
      .setAlpha(0)
      .setDepth(7);
    scene.tweens.add({
      targets: ring,
      delay,
      alpha: { from: 0.86, to: 0 },
      scale: still ? 1 : 1.9,
      duration: 760,
      onComplete: () => ring.destroy(),
    });
  }
}
