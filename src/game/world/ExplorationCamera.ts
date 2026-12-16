import type Phaser from 'phaser';
import { isExplorationGallopHeld } from '../input/ExplorationGallop';
import { stepExplorationCameraOffset } from './ExplorationCameraPolicy';

/** Use Phaser's bounded, immediate follow; smooth only the small gallop look-ahead. */
export function followExplorationPlayer(
  scene: Phaser.Scene,
  player: Phaser.Physics.Arcade.Sprite,
): void {
  const camera = scene.cameras.main;
  camera.startFollow(player, true, 1, 1);
  camera.setDeadzone();
  camera.centerOn(player.x, player.y);

  let offset = { x: 0, y: 0 };
  const update = (_time: number, delta: number): void => {
    const body = player.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;
    offset = stepExplorationCameraOffset(
      offset,
      body.velocity,
      isExplorationGallopHeld(scene.scene.key),
      camera.zoom,
      delta,
    );
    camera.setFollowOffset(offset.x, offset.y);
  };
  scene.events.on('postupdate', update);
  scene.events.once('shutdown', () => scene.events.off('postupdate', update));
}
