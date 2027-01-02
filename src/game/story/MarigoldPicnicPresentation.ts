import type Phaser from 'phaser';
import { meadowPicture } from '../world/MeadowArt';
import type { SaveGame } from '../save/saveSchema';
import { RAINBOW_MEADOW_LAYOUT } from '../world/RainbowMeadowMap';
import { worldDepthForY } from '../world/WorldDepth';
import { getPicnicTheme, isMarigoldPicnicReady } from './MarigoldPicnicStory';

const hill = RAINBOW_MEADOW_LAYOUT.picnicHill;
const prefix = 'rainbow-meadow:picnic-hill:';
export function createPicnicHillLandscape(scene: Phaser.Scene): void {
  const { x, y } = hill.centre;
  meadowPicture(scene, x + 10, y + 35, 'shadow')
    .setDisplaySize(840, 420)
    .setAlpha(0.52)
    .setDepth(2.14)
    .setName(`${prefix}shadow`);
  meadowPicture(scene, x, y, 'hill').setScale(2).setDepth(2.18).setName(`${prefix}ground`);
  for (const [i, p] of hill.flowerPatches.entries()) {
    meadowPicture(scene, p.x, p.y, 'spray')
      .setFlipX(i % 2 === 0)
      .setDepth(worldDepthForY(p.y, -0.3))
      .setName(`${prefix}flower:${i}:a`);
  }
  for (const [i, p] of hill.grassTufts.entries()) {
    meadowPicture(scene, p.x, p.y, 'grass').setDepth(2.2).setName(`${prefix}grass:${i}`);
  }
}

export function createMarigoldPicnicPresentation(scene: Phaser.Scene, save: SaveGame | null): void {
  if (!isMarigoldPicnicReady(save)) return;
  const theme = getPicnicTheme(save);
  if (!theme) return;
  const { x, y, angle, width, height } = hill.blanket;
  const { leftPost, rightPost, lineY } = hill.bunting;
  // The embroidery and place settings stay beneath hooves.
  const place = (key: string, frame: string, dx: number, dy: number) =>
    meadowPicture(scene, x + dx, y + dy, frame)
      .setDepth(2.45)
      .setName(prefix + key);
  place('blanket-shadow', 'shadow', 6, 13).setDisplaySize(556, 284).setAngle(angle).setDepth(2.26);
  place('blanket', `blanket-${theme}`, 0, 0)
    .setDisplaySize(width, height)
    .setAngle(angle)
    .setDepth(2.3);
  place('cushion:0', `pillow-${theme}`, -70, -65).setAngle(-8);
  place('cushion:1', `pillow-${theme}`, 55, -72).setAngle(7);
  place('basket', 'basket', -135, -4);
  place('food', 'treats', 0, 30);
  place('flower-jar', `bouquet-${theme}`, 116, -32);
  place('pip-compass', 'compass', 130, 42);
  for (const [side, post] of [
    ['left', leftPost],
    ['right', rightPost],
  ] as const) {
    meadowPicture(scene, post.x, post.y, 'upright')
      .setDisplaySize(42, 150)
      .setDepth(worldDepthForY(post.y + 50))
      .setName(`${prefix}bunting-${side}-post`);
  }
  meadowPicture(scene, x, lineY, `bunting-${theme}`)
    .setScale(2)
    .setDepth(worldDepthForY(lineY - 20))
    .setName(`${prefix}bunting`);
}
