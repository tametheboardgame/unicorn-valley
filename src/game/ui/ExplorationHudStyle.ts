import type Phaser from 'phaser';
import { CONCEPT_UI } from './ConceptUi';
import { drawEnamel } from './UiEnamel';

export const EXPLORATION_HUD_BUTTONS = [
  { x: 83, width: 118, label: 'Map', name: 'map', size: 16, icon: 'map' },
  { x: 210, width: 118, label: 'Bag', name: 'bag', size: 16, icon: 'bag' },
  { x: 330, width: 118, label: 'Book', name: 'book', size: 16, icon: 'book' },
  { x: 465, width: 136, label: 'Settings', name: 'settings-nav', size: 15, icon: 'settings' },
] as const;

export const EXPLORATION_HUD_SHIMMER = { x: 700, y: 52, width: 210, height: 62 };
export const EXPLORATION_HUD_LOCATION = { x: 1007, y: 52, width: 324, height: 62 };

export function drawExplorationHudNavigation(surface: Phaser.GameObjects.Graphics): void {
  drawEnamel(surface, 278, 52, 524, 80, 'panel', 24);
  surface.lineStyle(2, CONCEPT_UI.lavenderLine, 0.34);
  for (const dividerX of [150, 270, 390]) {
    surface.lineBetween(dividerX, 23, dividerX, 81);
  }
}
