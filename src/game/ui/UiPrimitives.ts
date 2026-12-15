import type Phaser from 'phaser';
import { createUiActionHitTarget, createUiText } from '../runtime/StartupSharedRuntime';
import { UI_DESIGN_TOKENS } from './UiDesignSystem';

export {
  type UiPanelShadowStyle,
  type UiPanelStyle,
  createUiActionHitTarget,
  createUiText,
  drawUiPanel,
  drawUiPanelShadow,
} from '../runtime/StartupSharedRuntime';

/** A single press surface covers the label and its surrounding artwork.
 * The scene owns the artwork, hover effect and the lifetime of both objects.
 */
export function createLabelledUiAction(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  onPress: () => void,
  name = '',
) {
  const label = createUiText(scene, x, y, text, {
    fontSize: `${UI_DESIGN_TOKENS.typography.compactActionPx}px`,
    fontStyle: 'bold',
  }).setOrigin(0.5);
  const hit = createUiActionHitTarget(scene, x, y, width, height, name);
  hit.on('pointerdown', onPress);
  return { label, hit };
}
