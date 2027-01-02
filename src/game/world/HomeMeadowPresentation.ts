import type Phaser from 'phaser';

import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
function addButterfly(
  scene: Phaser.Scene,
  x: number,
  y: number,
  colour: number,
  delay: number,
): void {
  const leftWing = scene.add.ellipse(-6, 0, 11, 8, colour, 0.78).setAngle(-20);
  const rightWing = scene.add.ellipse(6, 0, 11, 8, colour, 0.78).setAngle(20);
  const body = scene.add.ellipse(0, 1, 3, 9, 0x6f5b62, 0.85);
  const butterfly = scene.add.container(x, y, [leftWing, rightWing, body]).setDepth(6.1);

  scene.tweens.add({
    targets: butterfly,
    x: x + 48,
    y: y - 24,
    angle: 8,
    duration: 2600,
    delay,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  scene.tweens.add({
    targets: [leftWing, rightWing],
    scaleX: 0.55,
    duration: 260,
    delay,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
}

/**
 * H1.3 quiet home meadow replacing the former outdoor Wonderbook display.
 * It is intentionally scenery rather than another activity hub: walkable grass,
 * low wildflowers and small ambient movement only.
 */
export function renderHomeMeadow(scene: Phaser.Scene): void {
  // The stationary meadow is painted into the terrain. Only the butterflies move.
  if (isReducedMotionEnabled()) return;
  addButterfly(scene, 755, 1110, 0xe6b1f5, 0);
  addButterfly(scene, 980, 1260, 0xf4b2c7, 480);
}
