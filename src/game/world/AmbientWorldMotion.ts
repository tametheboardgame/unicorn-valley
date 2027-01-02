import type Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';

export interface MotionBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function ambientMotionInView(bounds: MotionBounds, view: MotionBounds): boolean {
  return (
    bounds.right >= view.left &&
    bounds.left <= view.right &&
    bounds.bottom >= view.top &&
    bounds.top <= view.bottom
  );
}

// Bounded deterministic wandering. Phase differences keep the flock from bobbing in unison.
export function butterflyMotionPose(seconds: number, index: number) {
  const phase = seconds * 1.35 + index * 1.91;
  return {
    x: 20 * Math.sin(phase) + 8 * Math.sin(phase * 1.7),
    y: 13 * Math.cos(phase * 1.1) + 5 * Math.sin(phase * 2.1),
    angle: 12 * Math.cos(phase),
    wing: 0.76 + 0.24 * Math.abs(Math.cos(seconds * 14 + index)),
  };
}

export function fountainWaterPose(seconds: number, index: number) {
  const phase = (seconds * 0.95 + index * 0.29) % 1;
  return {
    y: -55 + 65 * phase,
    x: 4 * Math.sin(phase * Math.PI),
    alpha: Math.min(1, Math.sin(phase * Math.PI) * 1.5) * 0.85,
    rippleScale: 0.35 + phase * 0.9,
    rippleAlpha: (1 - phase) * 0.52,
  };
}

// A single scene-scoped clock per decoration. No tweens, allocations or redraws
// while outside the camera; motion resumes naturally, not by catching up off-screen.
export function bindAmbientMotion(
  scene: Phaser.Scene,
  owner: Phaser.GameObjects.GameObject,
  bounds: MotionBounds,
  frame: (elapsedSeconds: number) => void,
  reset: () => void,
): void {
  const store = getBrowserAccessibilitySettingsStore();
  let reduced = store.load().reducedMotion;
  let elapsed = 0;
  let outstanding = 0;
  const unsubscribe = store.subscribe(({ reducedMotion }) => {
    if (reducedMotion === reduced) return;
    reduced = reducedMotion;
    if (reduced) reset();
  });
  const update = (_time: number, delta: number) => {
    if (reduced || !owner.active || !ambientMotionInView(bounds, scene.cameras.main.worldView))
      return;
    outstanding += Math.min(delta, 100);
    if (outstanding < 48) return;
    elapsed += outstanding / 1000;
    outstanding = 0;
    frame(elapsed);
  };
  const cleanup = () => {
    scene.events.off('update', update);
    scene.events.off('shutdown', cleanup);
    owner.off('destroy', cleanup);
    unsubscribe();
  };
  scene.events.on('update', update);
  scene.events.once('shutdown', cleanup);
  owner.once('destroy', cleanup);
  reset();
}
