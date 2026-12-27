import { isPagesPreviewHost } from '../config/pagesPreviewHost';
import { grandFinalPreview } from '../testing/GrandFinalPreview';
import { formatShimmers } from '../economy/formatShimmers';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import type { SaveService } from '../save/SaveService';
import Phaser from 'phaser';
import { raceHudClearance } from '../ui/RaceHudClearance';
import { GRAND_FINAL_RACE_ID } from '../../content/r65RaceExpansion';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { getChampionUnicartStyle } from '../economy/ChampionshipVillageShopService';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { BODY_COLOURS, colourValue, parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getUnicornProductionTextureKey } from '../player/UnicornProductionArt';
import { showGrandFinalChampionship } from '../racing/GrandFinalChampionship';
import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import { GRAND_PRIX_LENGTH, KART_VIEW_DISTANCE, projectKartRoad } from '../racing/GrandFinalKart';
import {
  createGrandPrixKartTexture,
  drawGrandFinalSideTrack,
  drawGrandPrixKartEffects,
  drawGrandPrixRoad,
  GrandFinalCrowd,
  GrandFinalScenery,
  GRAND_PRIX_KART_ORIGIN_Y,
} from '../racing/GrandFinalRaceArt';
import {
  nextGrandFinalFinish,
  applyGrandFinalResult,
  isGrandFinalChampion,
} from '../racing/GrandFinalResult';
import {
  canGrandFinalCrestJump,
  createGrandFinalRun,
  getGrandFinalStandings,
  GRAND_FINAL_LAND,
  GRAND_FINAL_LENGTH,
  GRAND_FINAL_LAND_LENGTH,
  GRAND_FINAL_SURF_LENGTH,
  settleGrandFinalAtFinish,
  GRAND_FINAL_STEP,
  grandFinalProgress,
  stepGrandFinal,
  type GrandFinalDiscipline,
  type GrandFinalRun,
} from '../racing/GrandFinalRun';
import { nextDuckGate, sampleGrandFinalLand } from '../racing/GrandFinalTerrain';
import { ensurePaintedRacerFrames, getPaintedRacerAppearance } from '../racing/PaintedRaceRacers';
import { formatRacePlace } from '../racing/RaceCompetition';
import { createRacePlate, loadRaceView, RACE_REGIONS } from '../racing/RaceInterface';
import { createCharacterNameTag, positionCharacterNameTag } from '../ui/CharacterNameTag';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import { defineSceneContract } from './SceneCompositionContract';
import { bindSceneLifecycle } from './SceneLifecycleScope';

export const GRAND_FINAL_RACE_CONTRACT = defineSceneContract({
  key: 'GrandFinalRaceScene',
  category: 'race',
  loadBoundary: 'on-demand',
  audioContext: 'activity',
  persistence: 'return-payload',
  spawnReturn: 'return-payload',
  shell: 'none',
  interaction: 'scene-owned',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['racing', 'grand-final', 'touch', 'mini-game'],
});

type Text = Phaser.GameObjects.Text;
type Control = 'left' | 'right' | 'trick';
const STAGE_NAMES = {
  gallop: '1 · Valley Gallop',
  surf: '2 · Ocean Crossing',
  kart: '3 · Grand Prix',
};
const PRACTICE_NAME = 'Grand Prix · Practice';

export class GrandFinalRaceScene extends Phaser.Scene {
  private session: MiniGameSession | null = null;
  private run: GrandFinalRun = createGrandFinalRun();
  private stage: GrandFinalDiscipline = 'gallop';
  private track!: Phaser.GameObjects.Graphics;
  private foreground!: Phaser.GameObjects.Graphics;
  private crowd!: GrandFinalCrowd;
  private view!: GrandFinalScenery;
  private cars!: Phaser.GameObjects.Graphics;
  private sprites: Phaser.GameObjects.Sprite[] = [];
  private kartSprites: Phaser.GameObjects.Image[] = [];
  private racerLabels: ReturnType<typeof createCharacterNameTag>[] = [];
  private title!: Text;
  private place!: Text;
  private timeText!: Text;
  private instruction!: Text;
  private instructionPlate!: Phaser.GameObjects.Container;
  private progress!: Phaser.GameObjects.Rectangle;
  private controls: Record<
    Control,
    { label: Text; hit: Phaser.GameObjects.Rectangle; plate: Phaser.GameObjects.Container }
  > | null = null;
  private touches = new Map<number, Control>();
  private keys: Phaser.Input.Keyboard.Key[] = [];
  private pauseText!: Text;
  private pausePanel!: Phaser.GameObjects.Container;
  private pauseTargets: Phaser.GameObjects.Rectangle[] = [];
  private startLabel!: Text;
  private finishLabel!: Text;
  private mobileControls = false;
  private deck: Array<Phaser.GameObjects.Container | Phaser.GameObjects.Rectangle | Text> = [];
  private paused = false;
  private countdown = 3;
  private accumulator = 0;
  private jumpQueued = false;
  private trickQueued = false;
  private resultSaved = false;
  private finishNumber: number | null = null;
  private prize = 0;
  private wallet = 0;
  private service!: SaveService;
  private saveFailed = false;
  private resultShown = false;
  private resultPanel: Phaser.GameObjects.Container | null = null;
  private playerName = 'You';
  private tint = 0xbc8ad0;
  private kartOnly = false;

  public constructor() {
    super(GRAND_FINAL_RACE_CONTRACT.key);
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
    for (const region of RACE_REGIONS) loadRaceView(this, region);
  }

  public create(data: unknown): void {
    const place = (data as { previewPlace?: number } | null)?.previewPlace;
    const preview =
      place &&
      [1, 2, 3, 4].includes(place) &&
      (import.meta.env.DEV || isPagesPreviewHost(location.hostname)) &&
      new URLSearchParams(location.search).get('diagnostics') === '1'
        ? grandFinalPreview(place)
        : undefined;
    const session = readMiniGameSession(preview?.data ?? data);
    if (
      !session ||
      session.gameId !== MINI_GAME_IDS.rainbowRunRacing ||
      session.variantId !== GRAND_FINAL_RACE_ID
    ) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;

    this.service = preview?.service ?? getBrowserSaveService();
    const loaded = this.service.loadWithResult({ repairStorage: false });
    if (
      session.sideEffectPolicy === 'world' &&
      (loaded.status !== 'loaded' ||
        loaded.save.profile.currentLocationId !== GRAND_FINAL_VENUE_LOCATION_ID ||
        !canBoardGrandFinalExpress(loaded.save))
    ) {
      returnFromMiniGame(this, session);
      return;
    }
    this.kartOnly =
      session.sideEffectPolicy === 'sandbox' &&
      (data as { kartOnly?: boolean } | undefined)?.kartOnly === true;
    const appearance = parseUnicornAppearance(
      loaded.status === 'loaded' ? loaded.save.profile.appearance : {},
    );
    this.playerName = loaded.status === 'loaded' ? (loaded.save.profile.name ?? 'You') : 'You';
    this.tint = colourValue(BODY_COLOURS, appearance.bodyColour);
    this.run = preview?.run ?? createGrandFinalRun(this.playerName, this.tint, this.kartOnly);
    this.stage = this.run.racers[0].discipline;
    this.paused = false;
    this.countdown = 3;
    this.accumulator = 0;
    this.resultSaved = false;
    this.finishNumber = null;
    this.prize = 0;
    this.wallet = 0;
    this.saveFailed = false;
    this.resultShown = false;
    this.resultPanel = null;
    this.touches.clear();
    this.mobileControls = false;
    this.deck = [];
    this.pauseTargets = [];
    const scope = bindSceneLifecycle(this.events);
    const audio = getVerticalSliceAudio();
    audio.enterScene('RaceScene', true);
    scope.own(() => audio.leaveScene('RaceScene'));

    this.track = this.add.graphics().setDepth(0).setName('grand-final-track');
    this.foreground = this.add.graphics().setDepth(2);
    this.crowd = new GrandFinalCrowd(this);
    this.view = new GrandFinalScenery(this);
    this.cars = this.add.graphics().setDepth(5).setName('grand-final-vehicles');
    const playerTexture = createUnicornAppearanceTexture(this, 'grand-final-player', appearance);
    const playerUnicart =
      session.sideEffectPolicy === 'world' && loaded.status === 'loaded'
        ? getChampionUnicartStyle(loaded.save)
        : undefined;
    this.sprites = this.run.racers.map((racer, index) =>
      this.add
        .sprite(300, 530, index === 0 ? playerTexture : ensurePaintedRacerFrames(this, racer.id))
        .setOrigin(0.5, 0.82)
        .setDisplaySize(168, 136)
        .setDepth(8 + index)
        .setName(`grand-final-racer:${racer.id}`),
    );
    this.kartSprites = this.run.racers.map((racer, index) => {
      const look =
        index === 0 ? { appearance, palette: undefined } : getPaintedRacerAppearance(racer.id);
      const key = createGrandPrixKartTexture(
        this,
        `grand-final-kart-art:${racer.id}`,
        look.appearance,
        racer.tint,
        look.palette,
        index === 0 ? playerUnicart : undefined,
      );
      return this.add
        .image(0, 0, key)
        .setOrigin(0.5, GRAND_PRIX_KART_ORIGIN_Y)
        .setDepth(7)
        .setVisible(false)
        .setName(`grand-final-kart:${racer.id}`);
    });
    this.racerLabels = this.run.racers.map((racer) => {
      const tag = createCharacterNameTag(this, 300, 415, racer.name, racer.tint, 20);
      tag.plate.setName(`grand-final-name-tag:${racer.id}`);
      tag.label.setName(`grand-final-name-label:${racer.id}`);
      return tag;
    });

    // Leave a dedicated right-hand column for Pause and the fullscreen control.
    createRacePlate(this, 560, 50, 490, 70, 'plum').setDepth(40);
    this.title = createUiText(this, 560, 37, '', {
      color: '#fff4d9',
      fontSize: '25px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(41)
      .setName('grand-final-discipline');
    this.add.rectangle(560, 71, 410, 8, 0x382e51).setDepth(41);
    this.progress = this.add.rectangle(355, 71, 1, 8, 0xeac26e).setOrigin(0, 0.5).setDepth(42);
    createRacePlate(this, 132, 51, 205, 66, 'purple').setDepth(40);
    this.place = createUiText(this, 132, 51, '1st / 4', {
      color: '#fff4d9',
      fontSize: '28px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(41)
      .setName('grand-final-place');
    // A Graphics-only container has empty native bounds in Phaser.
    const timer = createRacePlate(this, 930, 51, 150, 66, 'plum')
      .setDepth(40)
      .setName('grand-final-timer-plate');
    timer.setData('art-rendered-bounds', {
      x: timer.x - timer.width / 2,
      y: timer.y - timer.height / 2,
      width: timer.width,
      height: timer.height,
    });
    this.timeText = createUiText(this, 930, 51, '0:00', {
      color: '#fff4d9',
      fontSize: '26px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(41)
      .setName('grand-final-time');

    this.startLabel = createUiText(this, 300, 298, 'START', {
      color: '#fff3cd',
      fontSize: '24px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(3)
      .setName('grand-final-start-line');
    this.finishLabel = createUiText(this, 640, 210, 'GRAND FINAL · FINISH', {
      color: '#fff3cd',
      fontSize: '24px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false)
      .setName('grand-final-finish-banner');

    this.instructionPlate = createRacePlate(this, 640, 668, 706, 52, 'plum').setDepth(40);
    this.instruction = createUiText(this, 640, 668, '', {
      color: '#fff6dd',
      fontSize: '19px',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: 675 },
    })
      .setOrigin(0.5)
      .setDepth(41)
      .setName('grand-final-instruction');
    this.controls = {
      left: this.control('left', 145, 665),
      right: this.control('right', 1135, 665),
      trick: this.control('trick', 1135, 573),
    };
    this.deck.push(
      createRacePlate(this, 1125, 51, 150, 60, 'plum').setDepth(40),
      createUiText(this, 1125, 51, 'Ⅱ Pause', {
        color: '#fff4d9',
        fontSize: '19px',
        fontStyle: 'bold',
      })
        .setOrigin(0.5)
        .setDepth(41),
      createUiActionHitTarget(this, 1125, 51, 150, 60, 'grand-final-pause')
        .setDepth(42)
        .on('pointerup', () => this.togglePause()),
    );
    this.createPauseMenu();

    const keyboard = this.input.keyboard;
    this.keys = keyboard
      ? [
          keyboard.addKey('LEFT', true),
          keyboard.addKey('RIGHT', true),
          keyboard.addKey('A'),
          keyboard.addKey('D'),
          keyboard.addKey('SPACE', true),
          keyboard.addKey('UP', true),
          keyboard.addKey('T'),
          keyboard.addKey('DOWN', true),
        ]
      : [];
    const jump = (event: KeyboardEvent) => {
      if (!event.repeat) this.jumpQueued = true;
    };
    const trick = (event: KeyboardEvent) => {
      if (!event.repeat) this.trickQueued = true;
    };
    const pause = (event: KeyboardEvent) => {
      if (!event.repeat) this.togglePause();
    };
    keyboard?.on('keydown-SPACE', jump);
    keyboard?.on('keydown-UP', jump);
    keyboard?.on('keydown-T', trick);
    keyboard?.on('keydown-X', trick);
    keyboard?.on('keydown-ESC', pause);
    const release = (pointer: Phaser.Input.Pointer) => this.touches.delete(pointer.id);
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    if (this.input.manager.pointersTotal < 3)
      this.input.addPointer(3 - this.input.manager.pointersTotal);
    const blur = () => {
      this.clearInput();
      if (!this.resultShown) {
        this.paused = true;
        this.pauseText.setText('Resume');
        this.syncCanvasControls();
      }
    };
    const visibility = () => {
      if (document.hidden) blur();
    };
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', visibility);
    this.positionCanvasPause();
    this.scale.on('resize', this.positionCanvasPause, this);
    this.scale.on('resize', this.clearInput, this);
    scope.own(() => {
      keyboard?.off('keydown-SPACE', jump);
      keyboard?.off('keydown-UP', jump);
      keyboard?.off('keydown-T', trick);
      keyboard?.off('keydown-X', trick);
      keyboard?.off('keydown-ESC', pause);
      this.input.off('pointerup', release);
      this.input.off('pointerupoutside', release);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
      this.scale.off('resize', this.positionCanvasPause, this);
      this.scale.off('resize', this.clearInput, this);
      this.clearInput();
      this.keys = [];
      this.controls = null;
      this.session = null;
    });
    this.changeStage();
    this.renderRace();
  }

  private createPauseMenu(): void {
    const panel = this.add.container(0, 0).setDepth(90).setName('grand-final-pause-menu');
    panel.add(this.add.rectangle(640, 360, 1280, 720, 0x2b2146, 0.62));
    panel.add(
      createUiText(this, 640, 207, 'Race paused', {
        color: '#fff4d9',
        fontSize: '34px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
    );
    for (const [y, name, text, action] of [
      [300, 'resume', 'Resume', () => this.togglePause()],
      [392, 'restart', 'Restart race', () => this.restartRace()],
      [484, 'leave', 'Leave race', () => this.leave()],
    ] as const) {
      panel.add(createRacePlate(this, 640, y, 360, 70, name === 'resume' ? 'gold' : 'plum'));
      const label = createUiText(this, 640, y, text, {
        color: name === 'resume' ? '#493052' : '#fff4d9',
        fontSize: '25px',
        fontStyle: 'bold',
      }).setOrigin(0.5);
      if (name === 'resume') this.pauseText = label;
      const target = createUiActionHitTarget(this, 640, y, 360, 70, `grand-final-${name}`).on(
        'pointerup',
        action,
      );
      this.pauseTargets.push(target);
      panel.add([label, target]);
    }
    this.pausePanel = panel;
    panel.setVisible(false);
    for (const target of this.pauseTargets) if (target.input) target.input.enabled = false;
  }

  private control(control: Control, x: number, y: number) {
    const width = control === 'trick' ? 210 : 230;
    const plate = createRacePlate(
      this,
      x,
      y,
      width,
      74,
      control === 'right' ? 'gold' : 'purple',
    ).setDepth(40);
    const label = createUiText(this, x, y, '', {
      color: control === 'right' ? '#493052' : '#fff5de',
      fontSize: '24px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(41);
    const hit = createUiActionHitTarget(
      this,
      x,
      y,
      width,
      74,
      `grand-final-control:${control}`,
    ).setDepth(42);
    const pointerId = (pointer?: Phaser.Input.Pointer) =>
      pointer?.id ?? -1 - ['left', 'right', 'trick'].indexOf(control);
    hit.on('pointerdown', (pointer?: Phaser.Input.Pointer) => {
      if (this.paused || this.resultShown) return;
      this.touches.set(pointerId(pointer), control);
      if (control === 'right' && this.stage !== 'kart') this.jumpQueued = true;
      if (control === 'trick' && this.stage === 'surf') this.trickQueued = true;
      plate.setScale(0.97);
    });
    const release = (pointer?: Phaser.Input.Pointer) => {
      this.touches.delete(pointerId(pointer));
      plate.setScale(1);
    };
    hit.on('pointerup', release).on('pointerout', release).on('pointerupoutside', release);
    return { label, hit, plate };
  }

  private clearInput(): void {
    this.touches.clear();
    for (const control of Object.values(this.controls ?? {})) control.plate.setScale(1);
    this.jumpQueued = false;
    this.trickQueued = false;
    for (const key of this.keys) key.reset();
  }

  private togglePause(): void {
    if (this.resultShown) return;
    if (this.saveFailed) {
      this.saveFailed = false;
      this.saveResult();
      if (this.saveFailed) return;
      this.showResults();
      return;
    }
    this.paused = !this.paused;
    this.pauseText.setText('Resume');
    this.clearInput();
    this.accumulator = 0;
    this.syncCanvasControls();
  }

  private changeStage(): void {
    const previous = this.stage;
    this.stage = this.run.racers[0].discipline;
    if (previous === 'gallop' && this.stage === 'surf') {
      this.jumpQueued = false;
      this.trickQueued = false;
      for (const [id, control] of this.touches) if (control !== 'left') this.touches.delete(id);
    } else {
      this.clearInput();
    }
    this.title.setText(this.kartOnly ? PRACTICE_NAME : STAGE_NAMES[this.stage]);
    if (!this.controls) return;
    this.controls.left.label.setText(
      this.stage === 'kart' ? '← Steer left' : this.stage === 'surf' ? 'Surf →' : 'Gallop →',
    );
    this.controls.right.label.setText(this.stage === 'kart' ? 'Steer right →' : 'Jump ↑');
    this.controls.trick.label.setText(this.stage === 'surf' ? 'Trick ✦' : 'Duck ↓');
    this.syncCanvasControls();
  }

  public mobileControlState() {
    const surf = this.run.racers[0].run.surf;
    return {
      stage: this.stage,
      paused: this.paused,
      finished: this.resultShown,
      saveFailed: this.saveFailed,
      instruction: this.instructionMessage(true),
      trickReady: Boolean(
        surf && !surf.grounded && surf.trickProgress === null && surf.speed >= 120,
      ),
      tricks: surf?.trickCount ?? 0,
    };
  }

  private positionCanvasPause(): void {
    const canvas = this.game.canvas.getBoundingClientRect();
    if (canvas.height <= 0) return;
    const controls = document.querySelector<HTMLElement>('.global-game-controls');
    const clearance = raceHudClearance(canvas.top, controls?.getBoundingClientRect().bottom);
    const top = (clearance * this.scale.gameSize.height) / canvas.height;
    // Plate, label and hit target move together. Restore the original row when clear.
    for (const part of this.deck) part.setY(Math.max(51, top + 30));
  }

  public setMobileControlsActive(active: boolean): void {
    if (this.mobileControls === active) return;
    this.mobileControls = active;
    this.syncCanvasControls();
  }

  private syncCanvasControls(): void {
    const show = !this.mobileControls && !this.resultShown && !this.paused;
    const showPause = !this.mobileControls && this.paused && !this.resultShown;
    this.pausePanel.setVisible(showPause);
    this.instructionPlate.setVisible(show);
    this.instruction.setVisible(show);
    for (const target of this.pauseTargets) if (target.input) target.input.enabled = showPause;
    for (const object of this.deck) {
      object.setVisible(show);
      if (object.input) object.input.enabled = show;
    }
    for (const [key, control] of Object.entries(this.controls ?? {})) {
      const visible = show && (key !== 'trick' || this.stage !== 'kart');
      control.plate.setVisible(visible);
      control.label.setVisible(visible);
      control.hit.setVisible(visible);
      if (control.hit.input) control.hit.input.enabled = visible;
    }
  }

  public toggleMobilePause(): void {
    this.togglePause();
  }

  public restartRace(): void {
    if (!this.session || this.resultShown) return;
    this.clearInput();
    this.retry();
  }

  public exitRace(): void {
    this.leave();
  }

  public update(_time: number, delta: number): void {
    if (!this.session || this.resultShown) return;
    const elapsed = Math.min(0.12, Math.max(0, delta / 1000));
    if (!this.paused) {
      if (this.countdown > 0) {
        this.countdown = Math.max(0, this.countdown - elapsed);
      } else {
        this.accumulator += elapsed;
        const held = [...this.touches.values()];
        const down = (index: number) => this.keys[index]?.isDown ?? false;
        const steer =
          Number(down(1) || down(3) || held.includes('right')) -
          Number(down(0) || down(2) || held.includes('left'));
        while (this.accumulator >= GRAND_FINAL_STEP) {
          this.accumulator -= GRAND_FINAL_STEP;
          this.run = stepGrandFinal(this.run, {
            throttle: down(1) || down(3) || held.includes('left') ? 1 : 0,
            jump: this.jumpQueued,
            trick: this.trickQueued,
            duck: this.stage === 'gallop' && (down(7) || held.includes('trick')),
            steer,
          });
          this.jumpQueued = false;
          this.trickQueued = false;
          if (this.run.racers[0].finishTimeSeconds !== null) {
            this.run = settleGrandFinalAtFinish(this.run);
            this.accumulator = 0;
            break;
          }
          if (this.stage !== this.run.racers[0].discipline) {
            this.changeStage();
            this.accumulator = 0;
            break;
          }
        }
      }
    }
    this.renderRace();
    if (this.run.racers[0].finishTimeSeconds !== null && !this.resultSaved && !this.saveFailed)
      this.saveResult();
    if (this.resultSaved) this.showResults();
  }

  /** A single guidance source for the desktop plate and the existing touch panel. */
  private instructionMessage(touch: boolean): string {
    const player = this.run.racers[0];
    if (this.saveFailed) return 'Could not save your result. Retry save.';
    if (this.paused) return 'Paused';
    if (this.countdown > 0) return `Ready… ${Math.ceil(this.countdown)}`;
    if (player.finishTimeSeconds !== null) return 'Finished!';

    if (this.stage === 'kart') {
      if (player.kart.offRoad) return 'Steer back onto the road!';
      if (player.kart.slippery) return 'Wet surface! Steer around puddles.';
      if (player.kart.boostSeconds > 0) return 'BOOST!';
      if (GRAND_PRIX_LENGTH - player.kart.progress < 1600) return 'Finish straight ahead!';
      return touch ? 'Steer LEFT or RIGHT · aim for boosts' : '← / →: steer · aim for boosts';
    }

    const progress = player.run.movement.progress;
    if (this.stage === 'surf') {
      if (GRAND_FINAL_SURF_LENGTH - progress < 1600) return 'Kart paddock ahead · prepare to steer';
      const surf = player.run.surf;
      if (surf && this.run.elapsedSeconds < (player.surfCrestBoostUntil ?? 0)) {
        return 'Smooth crest landing · BOOST!';
      }
      if (surf && canGrandFinalCrestJump(surf)) {
        return touch ? 'Wave crest · JUMP now!' : 'Wave crest · press Space!';
      }
      if (surf && !surf.grounded && surf.trickProgress === null && surf.speed >= 120) {
        if (player.surfCrestJumpStart !== undefined) {
          return touch ? 'Land smoothly or tap TRICK' : 'Land smoothly or press T';
        }
        return touch ? 'TRICK now while in the air!' : 'Press T for an airborne trick!';
      }
      return touch ? 'Hold SURF · jump from wave crests' : 'Hold → / D · jump from wave crests';
    }

    const gate = nextDuckGate(progress);
    const obstacle = GRAND_FINAL_LAND.obstacles.find(
      ({ progress: centre, width }) => progress <= centre + width / 2,
    );
    const gateDistance = gate ? Math.max(0, gate.progress - progress) : Infinity;
    const jumpDistance = obstacle ? Math.max(0, obstacle.progress - progress) : Infinity;
    if (gateDistance < 560 && gateDistance <= jumpDistance) {
      return touch ? 'Low arch ahead · hold DUCK' : 'Low arch ahead · hold ↓';
    }
    if (jumpDistance < 450) {
      return touch ? 'Hurdle ahead · JUMP!' : 'Hurdle ahead · press Space!';
    }
    if (GRAND_FINAL_LAND_LENGTH - progress < 1600) return 'Surf changeover ahead · keep moving';
    return touch
      ? 'Hold RUN · JUMP hurdles · DUCK low arches'
      : 'Hold → / D · Space: jump · ↓: duck';
  }

  private renderRace(): void {
    const player = this.run.racers[0];
    const rank =
      getGrandFinalStandings(this.run).find(({ racer }) => racer.id === 'player')?.place ?? 1;
    this.place.setText(`${formatRacePlace(rank)} / 4`);
    const seconds = Math.floor(player.finishTimeSeconds ?? this.run.elapsedSeconds);
    this.timeText.setText(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
    const fraction = this.kartOnly
      ? player.kart.progress / GRAND_PRIX_LENGTH
      : grandFinalProgress(player) / GRAND_FINAL_LENGTH;
    this.progress.setDisplaySize(Math.max(1, 410 * fraction), 8);
    this.instruction.setText(this.instructionMessage(false));
    const remaining = GRAND_PRIX_LENGTH - player.kart.progress;
    this.foreground.clear();
    this.crowd.begin();
    this.cars.clear();
    for (const kart of this.kartSprites) kart.setVisible(false);
    const showStart = this.stage === 'gallop' && player.run.movement.progress < 490;
    this.startLabel.setVisible(showStart);
    if (showStart) this.startLabel.setPosition(300 - player.run.movement.progress, 298);
    const showFinish = this.stage === 'kart' && remaining > 0 && remaining < KART_VIEW_DISTANCE;
    this.finishLabel.setVisible(showFinish);
    if (showFinish) {
      const finish = projectKartRoad(player.kart, GRAND_PRIX_LENGTH);
      this.finishLabel
        .setPosition(finish.x, finish.y - 179 * finish.scale)
        .setScale(Math.max(0.28, finish.scale));
    }
    if (this.stage === 'kart') {
      drawGrandPrixRoad(this.track, this.foreground, this.crowd, this.view, player.kart);
      this.crowd.end();
      for (const sprite of this.sprites) sprite.setVisible(false);
      for (const tag of this.racerLabels) {
        tag.label.setVisible(false);
        tag.plate.setVisible(false);
      }
      const rivals = this.run.racers
        .slice(1)
        .filter(
          (racer) =>
            racer.discipline === 'kart' &&
            racer.finishTimeSeconds === null &&
            racer.kart.progress >= player.kart.progress &&
            racer.kart.progress - player.kart.progress <= KART_VIEW_DISTANCE,
        )
        .sort((a, b) => b.kart.progress - a.kart.progress);
      for (const [order, rival] of rivals.entries()) {
        const point = projectKartRoad(player.kart, rival.kart.progress, rival.kart.lateral);
        const scale = Math.max(0.11, point.scale * 0.8);
        const index = this.run.racers.indexOf(rival);
        this.kartSprites[index]
          .setPosition(point.x, point.y)
          .setScale(scale)
          .setDepth(6 + order / 10)
          .setVisible(true);
        drawGrandPrixKartEffects(
          this.cars,
          point.x,
          point.y,
          scale,
          rival.kart.boostSeconds > 0,
          rival.kart.slippery,
        );
        this.positionRacerTag(index, point.x, point.y - 193 * scale, Math.max(0.48, point.scale));
      }
      this.kartSprites[0].setPosition(640, 612).setScale(1.15).setDepth(7).setVisible(true);
      drawGrandPrixKartEffects(
        this.cars,
        640,
        612,
        1.15,
        player.kart.boostSeconds > 0,
        player.kart.slippery,
      );
      return;
    }
    drawGrandFinalSideTrack(
      this.track,
      this.foreground,
      this.crowd,
      this.view,
      player,
      this.run.elapsedSeconds,
    );
    this.crowd.end();
    for (const [index, racer] of this.run.racers.entries()) {
      const sprite = this.sprites[index];
      const tag = this.racerLabels[index];
      const x = 300 + racer.run.movement.progress - player.run.movement.progress;
      const visible = racer.discipline === player.discipline && x > -130 && x < 1410;
      sprite.setVisible(visible);
      tag.label.setVisible(visible);
      tag.plate.setVisible(visible);
      if (!visible) continue;
      const movement = racer.run.movement;
      const ground =
        530 +
        [0, -25, 19, 38][index] -
        (this.stage === 'gallop' ? sampleGrandFinalLand(movement.progress).height : 0);
      const y = ground + movement.jumpOffset;
      const key = index === 0 ? 'grand-final-player' : `painted-${racer.id}`;
      const pose = !movement.grounded
        ? 'celebrate'
        : racer.run.forwardControlMultiplier > 0
          ? Math.floor(this.run.elapsedSeconds * 10) % 2
            ? 'gallop-a'
            : 'gallop-b'
          : 'idle';
      sprite.setTexture(getUnicornProductionTextureKey(key, this.stage === 'surf' ? 'idle' : pose));
      const ducking = this.stage === 'gallop' && racer.ducking;
      const angle =
        this.stage === 'gallop' && movement.grounded
          ? (-Math.atan(sampleGrandFinalLand(movement.progress).slope) * 180) / Math.PI
          : (racer.run.surf?.angle ?? 0);
      sprite
        .setPosition(x, y)
        .setDisplaySize(ducking ? 183 : 168, ducking ? 90 : 136)
        .setAngle(angle);
      sprite.setDepth(8 + ground / 1000);
      this.positionRacerTag(index, x, y - (ducking ? 85 : 121), 1);
      if (this.stage === 'surf') {
        this.cars.fillStyle(0x24576c).fillEllipse(x, y + 9, 151, 20);
        this.cars.fillStyle(racer.tint).fillEllipse(x, y + 3, 146, 15);
        this.cars.fillStyle(0xfff2c9).fillEllipse(x, y + 1, 102, 5);
      }
    }
  }

  private positionRacerTag(index: number, x: number, y: number, scale: number): void {
    const tag = this.racerLabels[index];
    positionCharacterNameTag(tag, x, y);
    tag.label.setScale(scale).setVisible(true);
    tag.plate
      .setScale(scale)
      .setPosition(x, y - 10 * scale)
      .setVisible(true);
  }

  private saveResult(): void {
    if (!this.session) return;
    if (this.session.sideEffectPolicy === 'sandbox') {
      this.resultSaved = true;
      return;
    }
    const service = this.service;
    const loaded = service.loadWithResult({ repairStorage: false });
    let result: ReturnType<typeof applyGrandFinalResult> = null;
    if (loaded.status === 'loaded') {
      this.finishNumber ??= nextGrandFinalFinish(loaded.save);
      result = applyGrandFinalResult(loaded.save, this.run, 'world', this.finishNumber);
    }
    if (result && service.saveWithResult(result.save).status === 'saved') {
      this.prize = result.shimmers;
      this.wallet = getShimmerBalanceFromSave(result.save);
      this.resultSaved = true;
    } else {
      this.paused = true;
      this.saveFailed = true;
      this.instruction.setText('Could not save your result. Resume to retry.');
      this.pauseText.setText('Retry save');
      this.syncCanvasControls();
    }
  }

  private showResults(): void {
    this.resultShown = true;
    this.clearInput();
    this.syncCanvasControls();
    getVerticalSliceAudio().enterScene('RaceScene', false);
    if (isGrandFinalChampion(this.run)) {
      this.resultPanel = showGrandFinalChampionship(
        this,
        this.run,
        this.session?.sideEffectPolicy === 'world',
        this.prize,
        () => this.showRaceResultsPanel(),
      );
      return;
    }
    getVerticalSliceAudio().playSfx('race-finish');
    this.showRaceResultsPanel();
  }

  private showRaceResultsPanel(): void {
    const standings = getGrandFinalStandings(this.run);
    const winner = isGrandFinalChampion(this.run);
    const root = this.add.container(0, 0).setDepth(100).setName('grand-final-results');
    this.resultPanel = root;
    root.add(this.add.rectangle(640, 360, 1280, 720, 0x2b2146, 0.93));
    root.add(createRacePlate(this, 640, 102, 700, 96, 'gold'));
    root.add(
      createUiText(
        this,
        640,
        102,
        winner
          ? 'Champion of the Valley!'
          : this.kartOnly
            ? 'Grand Prix complete!'
            : 'Grand Final complete!',
        {
          color: '#493052',
          fontSize: '40px',
          fontStyle: 'bold',
        },
      ).setOrigin(0.5),
    );
    for (const [index, { racer, place }] of standings.entries()) {
      const y = 212 + index * 75;
      root.add(createRacePlate(this, 640, y, 650, 62, racer.id === 'player' ? 'gold' : 'plum'));
      root.add(
        createUiText(
          this,
          640,
          y,
          `${formatRacePlace(place)}  ·  ${racer.name}  ·  ${racer.finishTimeSeconds === null ? 'Still racing' : `${racer.finishTimeSeconds.toFixed(1)} s`}`,
          {
            color: racer.id === 'player' ? '#493052' : '#fff1d5',
            fontSize: '24px',
            fontStyle: 'bold',
          },
        ).setOrigin(0.5),
      );
    }
    root.add(
      createUiText(
        this,
        640,
        514,
        this.session?.sideEffectPolicy === 'world'
          ? this.prize
            ? `+${formatShimmers(this.prize)} earned   ·   In your Bag: ${formatShimmers(this.wallet)}`
            : 'Your Grand Final result is saved. Race again any time.'
          : 'Practice complete · no Adventure rewards granted',
        { color: '#fff2ce', fontSize: '23px', align: 'center' },
      ).setOrigin(0.5),
    );
    for (const [x, text, callback] of [
      [460, 'Race again', () => this.retry()],
      [820, 'Return', () => this.leave()],
    ] as const) {
      root.add(createRacePlate(this, x, 610, 250, 72, 'purple'));
      root.add(
        createUiText(this, x, 610, text, {
          color: '#fff1d5',
          fontSize: '25px',
          fontStyle: 'bold',
        }).setOrigin(0.5),
      );
      root.add(
        createUiActionHitTarget(this, x, 610, 250, 72, `grand-final-results:${text}`).on(
          'pointerup',
          callback,
        ),
      );
    }
  }

  private retry(): void {
    this.resultPanel?.destroy();
    this.resultPanel = null;
    getVerticalSliceAudio().enterScene('RaceScene', true);
    this.run = createGrandFinalRun(this.playerName, this.tint, this.kartOnly);
    this.countdown = 3;
    this.paused = false;
    this.accumulator = 0;
    this.resultSaved = false;
    this.finishNumber = null;
    this.prize = 0;
    this.wallet = 0;
    this.saveFailed = false;
    this.resultShown = false;
    this.pauseText.setText('Resume');
    this.changeStage();
    this.renderRace();
  }

  private leave(): void {
    if (this.session) returnFromMiniGame(this, this.session);
  }
}
