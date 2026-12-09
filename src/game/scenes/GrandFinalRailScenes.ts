import Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { CLICK_NAVIGATION_MAP_DATA_KEY } from '../input/ClickNavigationSceneClassification';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import { ensurePaintedRacerFrames } from '../racing/PaintedRaceRacers';
import { RAINBOW_RUN_NPC_RACERS } from '../racing/RaceCompetition';
import { createRacePlate } from '../racing/RaceInterface';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  GRAND_FINAL_STATION_RETURN_POINT,
  GRAND_FINAL_VENUE_LAYOUT,
  GRAND_FINAL_VENUE_LOCATION_ID,
} from '../world/GrandFinalLocation';
import {
  createGrandFinalRacerTargets,
  createGrandFinalTrain,
  drawGrandFinalWindow,
} from '../world/GrandFinalRailArt';
import {
  applyGrandFinalJourneyArrival,
  getGrandFinalJourney,
  GRAND_FINAL_TRAIN_RIDDEN_FLAG,
  type GrandFinalTravelDirection,
} from '../world/GrandFinalRailTravel';
import { setStarlightBeachPlayerSpawn } from '../world/StarlightBeachLocation';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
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

const JOURNEY_MS = 9000;
const REGION_NAMES = ['Starlight Beach', 'Whispering Woods', 'Crystal Brook', 'Rainbow Meadow'];
const AUDIO_KEY = 'CrystalBrookScene';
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
    audio.enterScene(AUDIO_KEY);
    scope.own(() => audio.leaveScene(AUDIO_KEY));
    this.cameras.main.setBackgroundColor('#35585c');

    this.scenery = this.add.graphics().setName('grand-final-train-window').setDepth(1);
    const interior = this.add.graphics().setDepth(2);
    interior.fillStyle(0x365a5d).fillRect(0, 0, GAME_WIDTH, 120);
    interior.fillStyle(0x365a5d).fillRect(0, 385, GAME_WIDTH, GAME_HEIGHT - 385);
    interior.fillStyle(0xe8d7b8).fillRect(0, 390, GAME_WIDTH, 12);
    interior.fillStyle(0x426e6c).fillRect(0, 120, 100, 270).fillRect(1180, 120, 100, 270);
    for (const x of [100, 460, 820, 1180]) {
      interior.fillStyle(0x29474c).fillRoundedRect(x - 12, 115, 24, 283, 9);
      interior.fillStyle(0xd2b37b).fillRect(x - 5, 132, 10, 250);
    }
    for (const x of [200, 490, 790, 1080]) {
      interior.fillStyle(0x27484d).fillRoundedRect(x - 116, 407, 232, 156, 22);
      interior.fillStyle(0x8b718d).fillRoundedRect(x - 107, 410, 214, 124, 20);
      interior.lineStyle(3, 0xcdb2bd).strokeRoundedRect(x - 97, 420, 194, 101, 16);
      interior.fillStyle(0xd8c1a1).fillRoundedRect(x - 122, 528, 244, 24, 8);
    }
    createUnicornAppearanceTexture(
      this,
      'grand-final-train-player',
      parseUnicornAppearance(loaded.save.profile.appearance),
    );
    const riders = [
      { name: loaded.save.profile.name ?? 'You', texture: 'grand-final-train-player' },
      ...RAINBOW_RUN_NPC_RACERS.map((racer) => ({
        name: racer.name,
        texture: ensurePaintedRacerFrames(this, racer.id),
      })),
    ];
    riders.forEach((rider, index) => {
      const x = [200, 490, 790, 1080][index];
      this.add
        .sprite(x, 521, rider.texture)
        .setDisplaySize(150, 122)
        .setOrigin(0.5, 0.82)
        .setDepth(3);
      createUiText(this, x, 559, rider.name, {
        color: '#fff0cf',
        fontSize: '18px',
        fontStyle: 'bold',
      })
        .setOrigin(0.5)
        .setDepth(3);
    });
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
      REGION_NAMES[region] +
        '  ·  ' +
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

  public create(): void {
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
    const map = {
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      margin: 40,
      playerSpawn: GRAND_FINAL_VENUE_LAYOUT.spawn,
      colliders: [
        { id: 'grandstand', x: 640, y: 108, width: 1280, height: 220 },
        { id: 'trophy-pedestal', ...GRAND_FINAL_VENUE_LAYOUT.trophy },
      ],
    };
    this.data.set(CLICK_NAVIGATION_MAP_DATA_KEY, map);
    this.drawVenue();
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
    audio.enterScene(AUDIO_KEY);
    scope.own(() => audio.leaveScene(AUDIO_KEY));
    getSceneInteractionRegistry(this).replaceOwnerTargets(VENUE_OWNER, [
      ...createGrandFinalRacerTargets(
        this,
        [
          { x: 300, y: 384 },
          { x: 980, y: 380 },
          { x: 1050, y: 552 },
        ],
        'venue',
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
        actionLabel: 'Inspect',
        actionKind: 'inspect',
        position: GRAND_FINAL_VENUE_LAYOUT.startGate,
        interactionRadius: 95,
        priority: 30,
        result: {
          type: 'callback',
          activate: () =>
            getWorldFeedbackPresenter(this).showGuidance(
              'The triathlon course is being prepared. Gallop, surf and race a kart in the Grand Final!',
            ),
        },
      },
    ]);
  }

  public update(time: number): void {
    this.runtime?.update(time);
  }

  private drawVenue(): void {
    const floor = this.add.graphics().setName('grand-final-venue-floor').setDepth(0);
    floor.fillStyle(0x8cba91).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    floor.fillStyle(0xd7bf95).fillRoundedRect(52, 218, 1176, 474, 48);
    floor.fillStyle(0xf0ddb6).fillRoundedRect(66, 232, 1148, 445, 40);
    floor.fillStyle(0xd7a984).fillRect(0, 92, GAME_WIDTH, 126);
    floor.fillStyle(0x7a9b9c).fillRect(0, 0, GAME_WIDTH, 92);
    for (let x = 36; x < GAME_WIDTH; x += 52) {
      floor.fillStyle(0x66777b).fillRoundedRect(x, 18, 36, 64, 4);
      floor.fillStyle(0xdec9ac).fillRect(x + 2, 25, 32, 6);
    }
    createGrandFinalTrain(this, 640, 143).setScale(0.82);
    for (let x = 64; x < 1216; x += 48) {
      const y = 168 + ((x / 48) % 2) * 22;
      floor.fillStyle(0x8b6868).fillRoundedRect(x, y, 41, 31, 4);
      floor
        .fillStyle([0xe5a8bf, 0x9bcee0, 0xa9d3a1, 0xf1d690][Math.floor(x / 48) % 4])
        .fillCircle(x + 20, y + 1, 11);
    }
    floor.fillStyle(0x6b577c).fillRoundedRect(446, 225, 388, 74, 18);
    floor.lineStyle(5, 0xf7deac).strokeRoundedRect(446, 225, 388, 74, 18);
    floor
      .fillStyle(0x957794)
      .fillRoundedRect(453, 278, 27, 74, 8)
      .fillRoundedRect(800, 278, 27, 74, 8);
    createUiText(this, 640, 259, 'VALLEY GRAND FINAL', {
      color: '#fff2d2',
      fontSize: '29px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setName('grand-final-start-gate')
      .setDepth(8);
    for (let x = 84; x < 1196; x += 80) {
      floor.fillStyle(0xe8adbe).fillTriangle(x, 225, x + 35, 225, x + 17, 252);
      floor.fillStyle(0xe9c77f).fillTriangle(x + 38, 225, x + 72, 225, x + 55, 252);
    }
    const p = GRAND_FINAL_VENUE_LAYOUT.trophy;
    floor.fillStyle(0x9b7c72).fillRoundedRect(p.x - 86, p.y - 46, 172, 92, 14);
    floor.fillStyle(0xc8af94).fillRoundedRect(p.x - 78, p.y - 38, 156, 75, 12);
    const cup = this.add.graphics().setDepth(8).setName('grand-final-trophy-display');
    cup.fillStyle(0xe5b560).fillRoundedRect(598, 407, 84, 48, 16);
    cup.fillStyle(0xffe1a0).fillEllipse(640, 407, 84, 23);
    cup.fillStyle(0xa97647).fillRect(632, 450, 16, 18);
    cup.fillStyle(0xf3d19a).fillRoundedRect(610, 465, 60, 14, 5);
    for (const [index, color] of [0xf1a5bf, 0xa4c5e7, 0xa0c58d, 0xeed099].entries()) {
      cup.fillStyle(color).fillCircle(612 + index * 18, 427, 7);
    }
    createUiText(this, 640, 497, 'Grand Champion', {
      color: '#533c4b',
      fontSize: '15px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(9);
    floor.fillStyle(0x527c79).fillRoundedRect(101, 572, 208, 80, 16);
    createUiText(this, 205, 611, '← Return Express', {
      color: '#fff0cf',
      fontSize: '20px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(8)
      .setName('grand-final-return-sign');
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
