import Phaser from 'phaser';
import { createWalkThroughDoorTarget } from '../interaction/createWalkThroughDoorTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import { createWoodsCupHubArt } from '../world/WoodsCupHubArt';
import {
  WOODS_CUP_DOOR,
  WOODS_CUP_HUB_LOCATION_ID,
  WOODS_CUP_HUB_MAP,
  WOODS_CUP_LAYOUT,
  consumeWoodsCupHubPlayerSpawn,
  setWhisperingWoodsPlayerSpawn,
} from '../world/WhisperingWoodsMap';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

const INTERACTION_OWNER = 'woods-cup-hub';

export class WoodsCupEntryScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;

  public constructor() {
    super('WoodsCupEntryScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(): void {
    createWoodsCupHubArt(this);
    saveLocationCheckpoint(getBrowserSaveService(), WOODS_CUP_HUB_LOCATION_ID);
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-woods-cup-hub',
      map: { ...WOODS_CUP_HUB_MAP, playerSpawn: consumeWoodsCupHubPlayerSpawn() },
      colliderNamePrefix: INTERACTION_OWNER,
      onBack: () => this.leaveHub(),
    });
    this.runtime.create();

    getSceneInteractionRegistry(this).replaceOwnerTargets(INTERACTION_OWNER, [
      createWalkThroughDoorTarget({
        id: 'interaction:woods-cup-hub-exit',
        doorDirection: 'down',
        label: 'Whispering Woods',
        actionLabel: 'Return to Woods',
        position: WOODS_CUP_LAYOUT.exitWalkThrough,
        directArea: { width: 232, height: 84, offsetY: 8 },
        priority: 35,
        result: { type: 'callback', activate: () => this.leaveHub() },
      }),
    ]);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      getSceneInteractionRegistry(this).clearOwner(INTERACTION_OWNER);
      this.runtime?.destroy();
      this.runtime = null;
    });
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }

  private leaveHub(): void {
    setWhisperingWoodsPlayerSpawn(WOODS_CUP_DOOR.returnPoint);
    setWorldArrivalFacing('WhisperingWoodsScene', 'down');
    this.scene.start('WhisperingWoodsScene');
  }
}
