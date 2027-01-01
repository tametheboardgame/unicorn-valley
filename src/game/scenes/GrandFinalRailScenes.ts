import Phaser from 'phaser';
import { AREAS, PROVINCE } from '../../content/everhorn';
import { GRAND_FINAL_RACE_ID } from '../../content/r65RaceExpansion';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { createWalkInDoorTargets } from '../interaction/createWalkInDoorTargets';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import { createRacePlate } from '../racing/RaceInterface';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getLumaCompanionMode } from '../story/LumaCompanionState';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  GRAND_FINAL_STATION_RETURN_POINT,
  GRAND_FINAL_VENUE_LAYOUT,
  GRAND_FINAL_VENUE_LOCATION_ID,
  GRAND_FINAL_VENUE_MAP,
} from '../world/GrandFinalLocation';
import {
  createGrandFinalCarriagePassengers,
  drawGrandFinalWindow,
} from '../world/GrandFinalRailArt';
import {
  applyGrandFinalJourneyArrival,
  GRAND_FINAL_TRAIN_RIDDEN_FLAG,
  type GrandFinalTravelDirection,
  getGrandFinalJourney,
} from '../world/GrandFinalRailTravel';
import {
  GRAND_FINAL_ROOM_IDS,
  GRAND_FINAL_ROOMS,
  GRAND_FINAL_VILLAGE_DOOR_HIT_AREA,
  type GrandFinalRoomId,
  isGrandFinalRoomId,
} from '../world/GrandFinalRooms';
import {
  createGrandFinalVillageArt,
  createGrandFinalVillageTargets,
} from '../world/GrandFinalVillageArt';
import { setStarlightBeachPlayerSpawn } from '../world/StarlightBeachLocation';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { GrandFinalRoomScene } from './GrandFinalRoomScene';
import { defineSceneContract } from './SceneCompositionContract';
import { bindSceneLifecycle } from './SceneLifecycleScope';
import { ensureSceneRegistered } from './SceneManifest';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

export const GRAND_FINAL_EXPRESS_CONTRACT = defineSceneContract({
  key: 'GrandFinalExpressScene',
  category: 'story',
  loadBoundary: 'on-demand',
  audioContext: 'world',
  persistence: 'save-location',
  spawnReturn: 'save-location',
  shell: 'none',
  interaction: 'scene-owned',
  responsive: 'canvas-fit',
  teardown: 'scene-lifecycle-scope',
  testTags: ['grand-final-travel', 'continue', 'racing'],
});

export const GRAND_FINAL_VENUE_CONTRACT = defineSceneContract({
  key: 'GrandFinalVenueScene',
  category: 'exploration',
  loadBoundary: 'on-demand',
  audioContext: 'world',
  persistence: 'save-location',
  spawnReturn: 'scene-owned',
  shell: 'exploration',
  interaction: 'world-coordinator',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['grand-final-travel', 'continue', 'click-navigation', 'racing'],
});

export { GrandFinalRoomScene };

const JOURNEY_MS = 9000;
const REGION_NAMES = [AREAS.beach, AREAS.woods, AREAS.brook, AREAS.meadow];
const VENUE_OWNER = 'grand-final-venue';

function prepareBeachReturn(): void {
  setStarlightBeachPlayerSpawn(GRAND_FINAL_STATION_RETURN_POINT);
  setWorldArrivalFacing('StarlightBeachScene', 'down');
}

export class GrandFinalExpressScene extends Phaser.Scene {
  private direction: GrandFinalTravelDirection = 'outbound';
  private elapsed = 0;
  private transitioning = false;
  private failed = false;
  private scenery: Phaser.GameObjects.Graphics | null = null;
  private status: Phaser.GameObjects.Text | null = null;
  private progress: Phaser.GameObjects.Rectangle | null = null;
  private skipPlate: ReturnType<typeof createRacePlate> | null = null;
  private skipLabel: Phaser.GameObjects.Text | null = null;
  private skipTarget: Phaser.GameObjects.Rectangle | null = null;
  private canSkip = false;
  private reducedMotion = false;

  public constructor() {
    super(GRAND_FINAL_EXPRESS_CONTRACT.key);
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(data?: { direction?: GrandFinalTravelDirection }): void {
    this.direction = data?.direction === 'return' ? 'return' : 'outbound';
    this.elapsed = 0;
    this.transitioning = false;
    this.failed = false;
    const service = getBrowserSaveService();
    const loaded = service.loadWithResult({ repairStorage: false });
    if (loaded.status !== 'loaded' || !applyGrandFinalJourneyArrival(loaded.save, this.direction)) {
      this.scene.start('TitleScene');
      return;
    }
    this.reducedMotion = isReducedMotionEnabled();
    this.canSkip =
      this.reducedMotion || loaded.save.world.flags[GRAND_FINAL_TRAIN_RIDDEN_FLAG] === true;
    const scope = bindSceneLifecycle(this.events);
    const audio = getVerticalSliceAudio();
    audio.enterScene(this.scene.key);
    audio.playOptionalActivitySfx('train-departure');
    scope.own(() => {
      audio.stopOptionalActivitySfx(['train-departure']);
      audio.leaveScene(this.scene.key);
    });
    this.cameras.main.setBackgroundColor('#35585c');

    this.scenery = this.add.graphics().setName('grand-final-train-window').setDepth(1);
    const interior = this.add.graphics().setDepth(2);
    interior.fillStyle(0x27454b).fillRect(0, 0, GAME_WIDTH, 112);
    interior.fillStyle(0x31555a).fillRect(0, 480, GAME_WIDTH, GAME_HEIGHT - 480);
    interior.fillStyle(0x31555a).fillRect(0, 112, 90, 368).fillRect(1190, 112, 90, 368);
    interior.fillStyle(0x182e39).fillRect(0, 473, GAME_WIDTH, 22);
    interior.fillStyle(0xe5c18a).fillRect(0, 477, GAME_WIDTH, 8);
    for (const x of [90, 365, 640, 915, 1190]) {
      interior.fillStyle(0x253e46).fillRoundedRect(x - 14, 108, 28, 385, 11);
      interior.fillStyle(0xc29c6e).fillRoundedRect(x - 7, 120, 14, 352, 5);
    }
    for (const x of [227, 502, 777, 1052]) {
      interior.lineStyle(3, 0xb7e0df, 0.32).strokeRoundedRect(x - 119, 124, 238, 340, 15);
      interior.lineStyle(4, 0xefffff, 0.15).lineBetween(x - 99, 145, x - 15, 229);
    }
    interior.fillStyle(0x203d48).fillRect(0, 579, GAME_WIDTH, 141);
    interior.fillStyle(0xd9ba87).fillRect(0, 576, GAME_WIDTH, 3);
    createGrandFinalCarriagePassengers(
      this,
      loaded.save.profile.name ?? 'You',
      parseUnicornAppearance(loaded.save.profile.appearance),
      getLumaCompanionMode(loaded.save) === 'following',
    );
    createUiText(this, 640, 44, 'Grand Final Express', {
      color: '#fff2ce',
      fontSize: '37px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(4);
    this.status = createUiText(this, 640, 91, '', { color: '#ffedcf', fontSize: '21px' })
      .setOrigin(0.5)
      .setDepth(4)
      .setName('grand-final-train-status');
    this.add.rectangle(640, 591, 680, 13, 0x203f45).setDepth(4);
    this.progress = this.add.rectangle(300, 591, 1, 9, 0xf3c46e).setOrigin(0, 0.5).setDepth(5);

    this.skipPlate = createRacePlate(this, 880, 656, 260, 60, 'gold', 22).setDepth(4);
    this.skipLabel = createUiText(this, 880, 656, 'Skip journey', {
      color: '#493053',
      fontStyle: 'bold',
      fontSize: '22px',
    })
      .setOrigin(0.5)
      .setDepth(5);
    this.skipTarget = createUiActionHitTarget(
      this,
      880,
      656,
      260,
      60,
      'grand-final-train-skip',
    ).setDepth(6);
    this.skipTarget.on('pointerup', () => void this.arrive());
    if (!this.canSkip) {
      this.skipPlate.setVisible(false);
      this.skipLabel.setVisible(false);
      this.skipTarget.setVisible(false).disableInteractive();
    }
    createRacePlate(this, 400, 656, 260, 60, 'plum', 22).setDepth(4);
    createUiText(this, 400, 656, 'Return to departure', {
      color: '#fff4d9',
      fontStyle: 'bold',
      fontSize: '20px',
    })
      .setOrigin(0.5)
      .setDepth(5);
    createUiActionHitTarget(this, 400, 656, 260, 60, 'grand-final-train-cancel')
      .setDepth(6)
      .on('pointerup', () => void this.cancelJourney());
    const keyboard = this.input.keyboard;
    if (keyboard) {
      const enter = () => {
        if (this.canSkip || this.failed) void this.arrive();
      };
      const back = () => void this.cancelJourney();
      keyboard.on('keydown-ENTER', enter);
      keyboard.on('keydown-ESC', back);
      scope.own(() => {
        keyboard.off('keydown-ENTER', enter);
        keyboard.off('keydown-ESC', back);
      });
    }
    scope.own(() => {
      this.scenery = null;
      this.status = null;
      this.progress = null;
      this.skipPlate = null;
      this.skipLabel = null;
      this.skipTarget = null;
    });
    this.paintJourney();
  }

  public update(_time: number, delta: number): void {
    if (this.transitioning || this.failed) return;
    this.elapsed = Math.min(JOURNEY_MS, this.elapsed + Math.min(delta, 100));
    this.paintJourney();
    if (this.elapsed >= JOURNEY_MS) void this.arrive();
  }

  private paintJourney(): void {
    const index = Math.min(3, Math.floor(this.elapsed / (JOURNEY_MS / 4)));
    const region = this.direction === 'outbound' ? index : 3 - index;
    if (this.scenery)
      drawGrandFinalWindow(this.scenery, region, this.reducedMotion ? 0 : this.elapsed * 0.09);
    this.status?.setText(
      `${REGION_NAMES[region]}, ${PROVINCE}  ·  ` +
        (this.direction === 'outbound' ? 'To the Grand Final' : 'To Starlight Station'),
    );
    this.progress?.setDisplaySize(Math.max(1, (680 * this.elapsed) / JOURNEY_MS), 9);
  }

  private async arrive(): Promise<void> {
    if (this.transitioning) return;
    this.transitioning = true;
    this.failed = false;
    const journey = getGrandFinalJourney(this.direction);
    try {
      await ensureSceneRegistered(this.game, journey.destinationScene);
      if (!this.scene.isActive()) return;
      const service = getBrowserSaveService();
      const loaded = service.loadWithResult({ repairStorage: false });
      const next =
        loaded.status === 'loaded'
          ? applyGrandFinalJourneyArrival(loaded.save, this.direction)
          : null;
      if (!next || service.saveWithResult(next).status !== 'saved')
        throw new Error('Arrival could not be saved');
      if (journey.destinationScene === 'StarlightBeachScene') prepareBeachReturn();
      this.scene.start(journey.destinationScene);
    } catch {
      if (this.scene.isActive()) {
        this.failed = true;
        this.canSkip = true;
        this.status?.setText('Could not save arrival. Retry or return to departure.');
        this.skipPlate?.setVisible(true);
        this.skipLabel?.setText('Retry arrival').setVisible(true);
        this.skipTarget?.setVisible(true).setInteractive({ useHandCursor: true });
      }
    } finally {
      this.transitioning = false;
    }
  }

  private async cancelJourney(): Promise<void> {
    if (this.transitioning) return;
    this.transitioning = true;
    const journey = getGrandFinalJourney(this.direction);
    try {
      await ensureSceneRegistered(this.game, journey.originScene);
      if (!this.scene.isActive()) return;
      if (journey.originScene === 'StarlightBeachScene') prepareBeachReturn();
      this.scene.start(journey.originScene);
    } catch {
      if (this.scene.isActive())
        this.status?.setText('Could not reopen the departure station. Try again.');
    } finally {
      this.transitioning = false;
    }
  }
}

export class GrandFinalVenueScene extends Phaser.Scene {
  private runtime: WalkableInteriorRuntime | null = null;
  private leaving = false;

  public constructor() {
    super(GRAND_FINAL_VENUE_CONTRACT.key);
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(data: { fromRoom?: GrandFinalRoomId } = {}): void {
    this.leaving = false;
    const loaded = getBrowserSaveService().loadWithResult({ repairStorage: false });
    if (
      loaded.status !== 'loaded' ||
      !canBoardGrandFinalExpress(loaded.save) ||
      loaded.save.profile.currentLocationId !== GRAND_FINAL_VENUE_LOCATION_ID
    ) {
      this.scene.start('TitleScene');
      return;
    }
    const scope = bindSceneLifecycle(this.events);
    const map = isGrandFinalRoomId(data.fromRoom)
      ? { ...GRAND_FINAL_VENUE_MAP, playerSpawn: GRAND_FINAL_ROOMS[data.fromRoom].outside }
      : GRAND_FINAL_VENUE_MAP;
    createGrandFinalVillageArt(this);
    this.runtime = new WalkableInteriorRuntime(this, {
      playerTextureKey: 'player-unicorn-grand-final-venue',
      map,
      colliderNamePrefix: VENUE_OWNER,
      onBack: () => void this.boardReturn(),
    });
    this.runtime.create();
    scope.own(() => {
      getSceneInteractionRegistry(this).clearOwner(VENUE_OWNER);
      this.runtime?.destroy();
      this.runtime = null;
    });
    const audio = getVerticalSliceAudio();
    audio.enterScene(this.scene.key);
    scope.own(() => audio.leaveScene(this.scene.key));
    getSceneInteractionRegistry(this).replaceOwnerTargets(VENUE_OWNER, [
      ...createGrandFinalVillageTargets(this),
      ...GRAND_FINAL_ROOM_IDS.flatMap((roomId) =>
        createWalkInDoorTargets(
          `interaction:grand-final-room:${roomId}`,
          GRAND_FINAL_ROOMS[roomId].title,
          'Enter',
          GRAND_FINAL_ROOMS[roomId].entrance,
          GRAND_FINAL_VILLAGE_DOOR_HIT_AREA,
          () => void this.enterRoom(roomId),
        ),
      ),
      {
        id: 'interaction:grand-final-return-train',
        label: 'Return Express',
        actionLabel: 'Board train',
        actionKind: 'enter',
        position: GRAND_FINAL_VENUE_LAYOUT.returnTrain,
        interactionRadius: 110,
        priority: 35,
        result: { type: 'callback', activate: () => void this.boardReturn() },
      },
      {
        id: 'interaction:grand-final-start-gate',
        label: 'Valley Grand Final',
        actionLabel: 'Start race',
        actionKind: 'start',
        position: GRAND_FINAL_VENUE_LAYOUT.startGate,
        interactionRadius: 95,
        priority: 30,
        result: {
          type: 'callback',
          activate: () => void this.startGrandFinal(),
        },
      },
    ]);
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }

  private async enterRoom(roomId: GrandFinalRoomId): Promise<void> {
    if (this.leaving) return;
    this.leaving = true;
    try {
      await ensureSceneRegistered(this.game, 'GrandFinalRoomScene');
      if (this.scene.isActive()) this.scene.start('GrandFinalRoomScene', { roomId });
    } catch {
      if (this.scene.isActive()) {
        getWorldFeedbackPresenter(this).showGuidance(
          'This door could not open. Step back and try again.',
        );
      }
    } finally {
      this.leaving = false;
    }
  }

  private async startGrandFinal(): Promise<void> {
    if (this.leaving) return;
    this.leaving = true;
    try {
      await launchMiniGame(this, {
        gameId: MINI_GAME_IDS.rainbowRunRacing,
        variantId: GRAND_FINAL_RACE_ID,
        source: 'world',
        returnTarget: { sceneKey: 'GrandFinalVenueScene', mode: 'start' },
        worldContext: { locationId: GRAND_FINAL_VENUE_LOCATION_ID },
      });
    } catch {
      if (this.scene.isActive()) {
        getWorldFeedbackPresenter(this).showGuidance('Could not open the race. Please try again.');
      }
    } finally {
      this.leaving = false;
    }
  }

  private async boardReturn(): Promise<void> {
    if (this.leaving) return;
    this.leaving = true;
    try {
      await ensureSceneRegistered(this.game, 'GrandFinalExpressScene');
      if (this.scene.isActive())
        this.scene.start('GrandFinalExpressScene', { direction: 'return' });
    } catch {
      if (this.scene.isActive())
        getWorldFeedbackPresenter(this).showGuidance('The return train could not open. Try again.');
    } finally {
      this.leaving = false;
    }
  }
}
