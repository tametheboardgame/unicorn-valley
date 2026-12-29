import Phaser from 'phaser';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import { woodTree } from './WoodsArt';

const ALIGNMENT_ANCHOR = 'world-layer-alignment-anchor';
const WOODS_REPLACEMENT_PREFIX = 'world-layer-alignment:woods-bottom-tree';

const WOODS_BOTTOM_TREES = [
  { x: 520, y: 1830, scale: 1.18 },
  { x: 1290, y: 1810, scale: 1.04 },
  { x: 2780, y: 1830, scale: 1.16 },
] as const;

function findNamedContainer(
  scene: Phaser.Scene,
  name: string,
): Phaser.GameObjects.Container | null {
  const object = scene.children.getByName(name);
  return object instanceof Phaser.GameObjects.Container ? object : null;
}

function alignWoods(scene: Phaser.Scene): void {
  if (!findNamedContainer(scene, 'r6-region-gateway-art:whispering-woods:production-upgrade'))
    return;
  // Southern crowns must sort independently of the top edge, including after returning from Beach.
  if (!scene.children.getByName(`${WOODS_REPLACEMENT_PREFIX}:0`)) {
    WOODS_BOTTOM_TREES.forEach((tree, index) => {
      woodTree(scene, tree.x, tree.y, tree.scale, WOODS_REPLACEMENT_PREFIX + ':' + index);
    });
  }
}

export class WorldLayerAlignmentManager {
  private readonly refresh = new RefreshThrottle(120);

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
    });
  }

  private update(): void {
    if (!this.refresh.shouldRun(this.game.loop.time)) {
      return;
    }
    for (const scene of this.game.scene.getScenes(true)) {
      if (scene.scene.key !== 'WhisperingWoodsScene') {
        continue;
      }
      alignWoods(scene);

      if (!scene.children.getByName(ALIGNMENT_ANCHOR)) {
        scene.add.zone(-64, -64, 2, 2).setName(ALIGNMENT_ANCHOR).setVisible(false);
      }
    }
  }
}

let manager: WorldLayerAlignmentManager | null = null;

export function getWorldLayerAlignmentManager(game: Phaser.Game): WorldLayerAlignmentManager {
  manager ??= new WorldLayerAlignmentManager(game);
  return manager;
}
