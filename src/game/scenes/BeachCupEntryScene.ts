import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { CLICK_NAVIGATION_MAP_DATA_KEY } from '../input/ClickNavigationSceneClassification';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  BEACH_CUP_DOOR,
  BEACH_CUP_HUB_LOCATION_ID,
  BEACH_CUP_HUB_TITLE,
  BEACH_CUP_LAYOUT,
  consumeBeachCupHubPlayerSpawn,
  setStarlightBeachPlayerSpawn,
} from '../world/StarlightBeachMap';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { ensureStarlightBeachScene } from './StarlightBeachSceneRegistration';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

const OWNER = 'beach-cup-hub';

export class BeachCupEntryScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;
  private leaving = false;

  public constructor() {
    super('BeachCupEntryScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(): void {
    this.leaving = false;
    const map = {
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      margin: 40,
      playerSpawn: consumeBeachCupHubPlayerSpawn(),
      colliders: [
        { id: 'north-wall', x: 640, y: 110, width: 1280, height: 170 },
      ],
    };
    this.data.set(CLICK_NAVIGATION_MAP_DATA_KEY, map);
    this.createHubArt();
    saveLocationCheckpoint(getBrowserSaveService(), BEACH_CUP_HUB_LOCATION_ID);
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-beach-cup-hub',
      map,
      colliderNamePrefix: OWNER,
      onBack: () => void this.leaveHub(),
    });
    this.runtime.create();
    getSceneInteractionRegistry(this).replaceOwnerTargets(OWNER, [
      {
        id: 'interaction:beach-cup-hub-exit',
        label: 'Starlight Beach',
        actionLabel: 'Return to Beach',
        actionKind: 'enter',
        position: BEACH_CUP_LAYOUT.exit,
        interactionRadius: 85,
        priority: 25,
        result: { type: 'callback', activate: () => void this.leaveHub() },
      },
    ]);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      getSceneInteractionRegistry(this).clearOwner(OWNER);
      this.runtime?.destroy();
      this.runtime = null;
    });
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }

  private createHubArt(): void {
    const floor = this.add.graphics().setName('beach-cup-hub:ground').setDepth(0);
    floor.fillStyle(0x377e91).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    floor.fillStyle(0xf0d6a2).fillRoundedRect(40, 76, 1200, 624, 34);
    floor.fillStyle(0xd6b38c).fillRoundedRect(56, 90, 1168, 586, 26);
    floor.fillStyle(0xf8e4b5).fillRoundedRect(66, 205, 1148, 452, 20);
    for (let y = 217; y < 650; y += 26) {
      floor.lineStyle(2, 0xd5ba8f, 0.6).lineBetween(66, y, 1214, y);
    }
    floor.fillStyle(0x74adb3).fillRect(40, 76, 1200, 119);
    floor.lineStyle(5, 0xf9e6bd).lineBetween(40, 195, 1240, 195);
    for (const x of [220, 500, 780, 1060]) {
      floor.fillStyle(0xffecc2).fillEllipse(x, 329, 216, 84);
      floor.lineStyle(4, 0x5597a2).strokeEllipse(x, 329, 212, 80);
    }
    for (const x of [500, 780, 1060]) {
      floor.fillStyle(0x8eaeaa).fillRoundedRect(x - 72, 224, 144, 86, 14);
      floor.lineStyle(5, 0xe4d3b3).strokeRoundedRect(x - 72, 224, 144, 86, 14);
      this.add
        .text(x, 258, 'Coming later', {
          color: '#fff7e7',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '17px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(3);
    }
    for (let x = 95; x <= 1185; x += 110) {
      floor.fillStyle(0xf7d7a1).fillTriangle(x, 118, x + 34, 118, x + 17, 149);
      floor.fillStyle(0xe8a4ac).fillTriangle(x + 36, 118, x + 70, 118, x + 53, 149);
    }
    this.add
      .text(640, 92, BEACH_CUP_HUB_TITLE, {
        color: '#fff5d9',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        backgroundColor: '#376b81',
        padding: { x: 15, y: 7 },
      })
      .setOrigin(0.5)
      .setDepth(3);
    floor.fillStyle(0x558d9c).fillRoundedRect(525, 606, 230, 76, 15);
    this.add
      .text(640, 628, '↓ Starlight Beach', {
        color: '#fff5d9',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('beach-cup-hub:exit')
      .setDepth(3);
  }

  private async leaveHub(): Promise<void> {
    if (this.leaving) return;
    this.leaving = true;
    try {
      await ensureStarlightBeachScene(this.game);
      if (!this.scene.isActive()) return;
      setStarlightBeachPlayerSpawn(BEACH_CUP_DOOR.returnPoint);
      setWorldArrivalFacing('StarlightBeachScene', 'down');
      this.scene.start('StarlightBeachScene');
    } catch {
      if (this.scene.isActive()) {
        getWorldFeedbackPresenter(this).showGuidance('The Beach could not open. Try again.');
      }
    } finally {
      this.leaving = false;
    }
  }
}
