import type Phaser from 'phaser';
import type { ItemId } from '../../content/contentTypes';
import { cottagePicture } from './CottageArt';
import { getCottageDecorationProfile } from './CottageDecorationCatalogue';

// Shared by the editor tiles, large preview and saved placements.
export function renderCottageDecoration(
  scene: Phaser.Scene,
  itemId: ItemId,
  x: number,
  y: number,
  scale = 1,
) {
  const frame = getCottageDecorationProfile(itemId) ? itemId : 'spark';
  return [
    cottagePicture(scene, frame, x, y, 6, `cottage-decoration-art:${itemId}`).setScale(scale),
  ];
}
