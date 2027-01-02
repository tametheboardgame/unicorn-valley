import type Phaser from 'phaser';
import { SceneryCopy } from './WorldScenery';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';

const MEADOW_ART = 'meadow:landscape';

export function meadowPicture(scene: Phaser.Scene, x: number, y: number, frame: string) {
  return scene.add.existing(new SceneryCopy(scene, x, y, MEADOW_ART, frame));
}

export function preloadMeadow(scene: Phaser.Scene) {
  if (!scene.textures.exists(MEADOW_ART)) {
    scene.load.atlas(MEADOW_ART, '/art/moonflower/meadow.webp', '/art/moonflower/meadow.json');
  }
}

// A change to the windmill quest can replace the sails before the scene ends.
export function meadowMotion(target: Phaser.GameObjects.GameObject, tween: Phaser.Tweens.Tween) {
  const store = getBrowserAccessibilitySettingsStore();
  if (store.load().reducedMotion) tween.pause();
  const unsubscribe = store.subscribe(({ reducedMotion }) => {
    if (reducedMotion) tween.pause();
    else if (tween.isPaused()) tween.resume();
  });
  target.once('destroy', () => {
    unsubscribe();
    if (tween.isPlaying() || tween.isPaused()) tween.stop();
  });
}
