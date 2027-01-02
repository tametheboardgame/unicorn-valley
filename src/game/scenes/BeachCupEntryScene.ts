import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { createWalkThroughDoorTarget } from '../interaction/createWalkThroughDoorTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { chooseTalkLine } from '../population/AmbientResidentRoutine';
import { BEACH_CUP_HOST } from '../population/R6RaceHubResidents';
import { createSupportingResidentSprite } from '../population/SupportingResidentArt';
import { createRaceNameTag } from '../racing/RaceInterface';
import { createRegionalCupTrophy } from '../racing/RainbowTrophyArt';
import { worldDepthForY } from '../world/WorldDepth';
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
} from '../world/StarlightBeachLocation';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { ensureStarlightBeachScene } from './StarlightBeachSceneRegistration';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

const OWNER = 'beach-cup-hub';

export class BeachCupEntryScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;
  private leaving = false;
  private hostTalkCount = 0;

  public constructor() {
    super('BeachCupEntryScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(): void {
    this.leaving = false;
    this.hostTalkCount = 0;
    const map = {
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      margin: 40,
      playerSpawn: consumeBeachCupHubPlayerSpawn(),
      colliders: [
        { id: 'north-wall', x: 640, y: 110, width: 1280, height: 170 },
        { id: 'beach-cup-plinth', ...BEACH_CUP_LAYOUT.plinth },
        { id: 'records-board', ...BEACH_CUP_LAYOUT.board, width: 216, height: 30 },
      ],
    };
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
      createWalkThroughDoorTarget({
        id: 'interaction:beach-cup-hub-exit',
        doorDirection: 'down',
        label: 'Starlight Beach',
        actionLabel: 'Return to Beach',
        position: BEACH_CUP_LAYOUT.exit,
        directArea: { width: 126, height: 126 },
        priority: 25,
        result: { type: 'callback', activate: () => this.leaveHub() },
      }),
      this.createHostInteraction(),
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
    for (const x of [82, 358, 640, 922, 1198]) {
      floor.fillStyle(0xcda778).fillRoundedRect(x - 32, 125, 64, 66, 8);
      floor.fillStyle(0xf3d29d).fillRoundedRect(x - 28, 122, 56, 62, 6);
      for (const offset of [-21, 0, 21]) {
        floor.fillStyle(0xe6be89).fillRect(x + offset - 9, 110, 18, 24);
      }
    }
    floor.lineStyle(5, 0xf9e6bd).lineBetween(40, 195, 1240, 195);
    for (const x of [220, 500, 780, 1060]) {
      floor.fillStyle(0xffecc2).fillEllipse(x, 329, 216, 84);
      floor.lineStyle(4, 0x5597a2).strokeEllipse(x, 329, 212, 80);
    }
    const plinth = BEACH_CUP_LAYOUT.plinth;
    const front = plinth.y + plinth.height / 2;
    const pedestal = this.add
      .graphics()
      .setName('beach-cup-hub:plinth')
      .setDepth(worldDepthForY(front));
    pedestal.fillStyle(0xb78e5a, 0.5).fillEllipse(plinth.x, front, 220, 36);
    pedestal.fillStyle(0x946c46).fillRoundedRect(plinth.x - 95, plinth.y - 47, 190, 97, 16);
    pedestal.fillStyle(0xdbb479).fillRoundedRect(plinth.x - 88, plinth.y - 45, 176, 85, 14);
    pedestal.fillStyle(0xfbe1ad).fillEllipse(plinth.x, plinth.y - 45, 190, 31);
    createRegionalCupTrophy(this, 'beach', plinth.x, plinth.y - 85, 0.86)
      .setDepth(worldDepthForY(front, 0.2))
      .setName('beach-cup-hub:trophy');
    // A fitted plaque identifies the trophy without adding a floating UI label.
    const plaqueY = plinth.y + 4;
    pedestal.fillStyle(0x9f7448).fillRoundedRect(plinth.x - 81, plaqueY - 23, 162, 46, 7);
    pedestal.fillStyle(0xf9e2aa).fillRoundedRect(plinth.x - 78, plaqueY - 21, 156, 40, 5);
    for (const offset of [-70, 70]) {
      pedestal.fillStyle(0xb88d50).fillCircle(plinth.x + offset, plaqueY - 14, 2);
      pedestal.fillStyle(0xb88d50).fillCircle(plinth.x + offset, plaqueY + 12, 2);
    }
    this.add
      .text(plinth.x, plaqueY - 7, BEACH_CUP_HUB_TITLE, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#68482f',
      })
      .setOrigin(0.5)
      .setDepth(worldDepthForY(front, 0.3))
      .setName('beach-cup-hub:trophy-plaque');
    this.add
      .text(plinth.x, plaqueY + 8, 'CUP TROPHY', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#326b78',
      })
      .setOrigin(0.5)
      .setDepth(worldDepthForY(front, 0.3));

    for (const [index, x] of [220, 500, 780, 1060].entries()) {
      this.add
        .text(x, 345, index < 2 ? 'LAND RACE' : 'SURF RACE', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: index < 2 ? '#825735' : '#236b8a',
        })
        .setOrigin(0.5)
        .setDepth(3);
    }
    for (let i = 0; i < 42; i++) {
      const x = 76 + ((i * 127) % 1110);
      const y = 382 + ((i * 79) % 218);
      floor.fillStyle(i % 3 === 0 ? 0xe9a9a4 : 0xd3ad7c, 0.58).fillEllipse(x, y, 9, 5);
    }
    for (let x = 95; x <= 1185; x += 110) {
      floor.fillStyle(0xf7d7a1).fillTriangle(x, 118, x + 34, 118, x + 17, 149);
      floor.fillStyle(0xe8a4ac).fillTriangle(x + 36, 118, x + 70, 118, x + 53, 149);
    }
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

  private createHostInteraction(): InteractionTarget {
    const resident = BEACH_CUP_HOST;
    const position = BEACH_CUP_LAYOUT.host;
    const depth = worldDepthForY(position.y);
    createSupportingResidentSprite(this, resident)
      .setPosition(position.x, position.y)
      .setDisplaySize(174, 116)
      .setFlipX(true)
      .setDepth(depth)
      .setName('beach-cup-hub:host');
    createRaceNameTag(this, position.x, position.y - 87, resident.name, 0x6fddd5, depth + 1);
    return {
      id: 'interaction:beach-cup-host',
      label: resident.name,
      actionLabel: 'Talk',
      actionKind: 'talk',
      position,
      interactionRadius: 105,
      priority: 24,
      result: {
        type: 'callback',
        activate: () =>
          getWorldConversationPresenter().startShort(
            this,
            resident.id,
            resident.name,
            chooseTalkLine(resident.talk.lines, this.hostTalkCount++),
          ),
      },
    };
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
