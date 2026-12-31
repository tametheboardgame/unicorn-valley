import type Phaser from 'phaser';
import { SceneryGroup } from './WorldScenery';

// Reach includes the outermost painted stroke from the group's origin.
// Graphics paths don't report their visual extent through Container.getBounds.
export function villageScenery(
  scene: Phaser.Scene,
  x: number,
  y: number,
  objects: Phaser.GameObjects.GameObject[],
  reach: number,
  vertical = reach,
) {
  return scene.add.existing(
    new SceneryGroup(scene, [-reach, -vertical, reach, vertical]).setPosition(x, y).add(objects),
  );
}
