import type Phaser from 'phaser';
import { drawUiPanel, drawUiPanelShadow } from './UiPrimitives';

const PALETTES = {
  purple: { fill: 0x64388a, edge: 0xe2beff, light: 0xd39df6 },
  gold: { fill: 0xffd47e, edge: 0xfff0c6, light: 0xfffbdd },
  pearl: { fill: 0xfff8ee, edge: 0xe7c9f1, light: 0xffffff },
  plum: { fill: 0x3b234e, edge: 0xd8b4ee, light: 0xc396e0 },
} as const;

type GlossPlateTone = keyof typeof PALETTES;

export function createGlossPlate(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  tone: GlossPlateTone,
  radius = Math.min(30, height / 2),
): Phaser.GameObjects.Container {
  const { fill, edge, light } = PALETTES[tone];
  const graphics = scene.add.graphics();
  drawUiPanelShadow(graphics, 0, 0, width, height, radius, {
    offsetX: 0,
    offsetY: 5,
    alpha: 0.3,
  });
  drawUiPanel(graphics, 0, 0, width, height, { fill, stroke: edge, lineWidth: 2, radius });
  graphics.fillStyle(light, 0.21);
  graphics.fillRoundedRect(-width / 2 + 5, -height / 2 + 5, width - 10, height / 2 - 4, {
    tl: radius - 5,
    tr: radius - 5,
    bl: 5,
    br: 5,
  });
  return scene.add.container(x, y, [graphics]).setSize(width, height);
}
