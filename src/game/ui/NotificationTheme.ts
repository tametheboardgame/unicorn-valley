import type Phaser from 'phaser';
import { createUiText, drawUiPanel, drawUiPanelShadow } from './UiPrimitives';

// The message kind owns the palette, including the tablet DOM version of the contextual hint.
export const NOTIFICATION_PALETTES = {
  context: { fill: 0x382449, border: 0xac80c8, text: '#fff5e8', accent: 0xffd285 },
  guidance: { fill: 0x382449, border: 0xc39cde, text: '#fff5e8', accent: 0xffd285 },
  reaction: { fill: 0x382449, border: 0xb58ad1, text: '#fff5e8', accent: 0xffd285 },
  reward: { fill: 0x432c55, border: 0xd5ac79, text: '#fff5e8', accent: 0xffd285 },
  wonderbook: { fill: 0x4a2d66, border: 0xdcb1f5, text: '#fff6ff', accent: 0xf0c4ff },
  'quest-complete': { fill: 0x443052, border: 0xf1cd8d, text: '#fff5e8', accent: 0xffdf9d },
} as const;

export type NotificationKind = keyof typeof NOTIFICATION_PALETTES;

export function notificationCssColour(colour: number): string {
  return `#${colour.toString(16).padStart(6, '0')}`;
}

export function drawNotificationSurface(
  surface: Phaser.GameObjects.Graphics,
  kind: NotificationKind,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const palette = NOTIFICATION_PALETTES[kind];
  const radius = Math.min(24, height / 2);
  drawUiPanelShadow(surface, x, y, width, height, radius, { offsetY: 5, alpha: 0.28 });
  drawUiPanel(surface, x, y, width, height, {
    fill: palette.fill,
    stroke: palette.border,
    lineWidth: 3,
    radius,
  });
}

export function createNotificationLabel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  message: string,
): Phaser.GameObjects.Container {
  const text = createUiText(scene, 0, 0, message, {
    color: NOTIFICATION_PALETTES.context.text,
    fontSize: '15px',
    fontStyle: 'bold',
  }).setOrigin(0.5);
  const surface = scene.add.graphics();
  drawNotificationSurface(surface, 'context', 0, 0, text.width + 26, 28);
  return scene.add.container(x, y, [surface, text]);
}
