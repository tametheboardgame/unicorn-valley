import Phaser from 'phaser';
import { GRAND_FINAL_RACE_ID } from '../../content/r65RaceExpansion';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { isPagesPreviewHost } from '../config/pagesPreviewHost';
import { getChampionUnicartStyle } from '../economy/ChampionshipVillageShopService';
import { formatShimmers } from '../economy/formatShimmers';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import {
  getExplorationSnackBoostRemainingSeconds,
  raceSnackSpeedMultiplier,
} from '../input/ExplorationGallop';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { BODY_COLOURS, colourValue, parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getUnicornProductionTextureKey } from '../player/UnicornProductionArt';
import { showGrandFinalChampionship } from '../racing/GrandFinalChampionship';
import { GRAND_PRIX_LENGTH, KART_VIEW_DISTANCE, projectKartRoad } from '../racing/GrandFinalKart';
import { competitivePodiumAnnouncement } from '../racing/PodiumAnnouncer';
import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import {
  createGrandPrixKartTexture,
  drawGrandFinalSideTrack,
  drawGrandPrixKartEffects,
  drawGrandPrixRoad,
  GRAND_PRIX_KART_ORIGIN_Y,
  GrandFinalCrowd,
  GrandFinalScenery,
} from '../racing/GrandFinalRaceArt';
import {
  applyGrandFinalResult,
  isGrandFinalChampion,
  nextGrandFinalFinish,
} from '../racing/GrandFinalResult';
import {
  canGrandFinalCrestJump,
  createGrandFinalRun,
  GRAND_FINAL_LAND,
  GRAND_FINAL_LAND_LENGTH,
  GRAND_FINAL_LENGTH,
  GRAND_FINAL_STEP,
  GRAND_FINAL_SURF_LENGTH,
  type GrandFinalDiscipline,
  type GrandFinalRun,
  getGrandFinalStandings,
  grandFinalPlayerSoundCues,
  grandFinalProgress,
  settleGrandFinalAtFinish,
  stepGrandFinal,
} from '../racing/GrandFinalRun';
import { nextDuckGate, sampleGrandFinalLand } from '../racing/GrandFinalTerrain';
import { ensurePaintedRacerFrames, getPaintedRacerAppearance } from '../racing/PaintedRaceRacers';
import { formatRacePlace } from '../racing/RaceCompetition';
import {
  createRaceHud,
  createRacePlate,
  loadRaceView,
  RACE_PROGRESS_WIDTH,
  RACE_REGIONS,
  raceResult,
} from '../racing/RaceInterface';
import { createSurfBoard, positionSurfBoard } from '../racing/SurfRaceArt';
import { getBrowserSaveService } from '../save/browserSaveService';
import type { SaveService } from '../save/SaveService';
import { grandFinalDiagnosticRun, grandFinalPreview } from '../testing/GrandFinalPreview';
import { createCharacterNameTag, positionCharacterNameTag } from '../ui/CharacterNameTag';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { loadRaceKit } from '../visual/VisualTighteningManager';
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
const JUMP_KEYS = ['SPACE', 'UP', 'W'] as const;
const RACE_KEYS = [...JUMP_KEYS, 'LEFT', 'RIGHT', 'A', 'D', 'T', 'DOWN', 'S'] as const;
type RaceKey = (typeof RACE_KEYS)[number];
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
  private surfBoards: Phaser.GameObjects.Graphics[] = [];
  private racerLabels: ReturnType<typeof createCharacterNameTag>[] = [];
  private hud!: ReturnType<typeof createRaceHud>;
  private title!: Text;
  private place!: Text;
  private timeText!: Text;
  private instruction!: Text;
  private instructionPlate!: Phaser.GameObjects.Container;
  private progress!: Phaser.GameObjects.Rectangle;
  private controls: Record<
    Control,
    {
      label: Text;
      hint: Text;
      hit: Phaser.GameObjects.Rectangle;
      plate: Phaser.GameObjects.Container;
    }
  > | null = null;
  private touches = new Map<number, Control>();
  private readonly keys = new Map<RaceKey, Phaser.Input.Keyboard.Key>();
  private pauseText!: Text;
  private pausePanel!: Phaser.GameObjects.Container;
  private pauseTargets: Phaser.GameObjects.Rectangle[] = [];
  private startLabel!: Text;
  private finishLabel!: Text;
  private mobileControls = false;
  private deck: Array<Phaser.GameObjects.Container | Phaser.GameObjects.Rectangle | Text> = [];
  private paused = false;
  private countdown = 3;
  private countdownSoundIndex: number | null = null;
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
    loadRaceKit(this);
    for (const key of ['championship', 'grand-prix']) {
      if (!this.textures.exists(key)) this.load.image(key, 'art/racing/' + key + '.webp');
    }
    for (const region of RACE_REGIONS) loadRaceView(this, region);
  }

  public create(data: unknown): void {
    const place = (data as { previewPlace?: number } | null)?.previewPlace;
    const diagnosticsPreview =
      (import.meta.env.DEV || isPagesPreviewHost(location.hostname)) &&
      new URLSearchParams(location.search).get('diagnostics') === '1';
    const preview =
      place && [1, 2, 3, 4].includes(place) && diagnosticsPreview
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
    const initialRun = createGrandFinalRun(this.playerName, this.tint, this.kartOnly);
    // Playwright drives a real built client on loopback. This is a local
    // diagnostic sandbox only; live Adventure and production never use it.
    const localDiagnostics =
      ['127.0.0.1', 'localhost'].includes(location.hostname) &&
      new URLSearchParams(location.search).get('diagnostics') === '1';
    const fixture =
      (diagnosticsPreview || localDiagnostics) && session.sideEffectPolicy === 'sandbox'
        ? (data as { diagnosticFixture?: string } | null)?.diagnosticFixture
        : undefined;
    this.run = preview?.run ?? grandFinalDiagnosticRun(initialRun, fixture);
    this.stage = this.run.racers[0].discipline;
    this.paused = false;
    this.countdown = 3;
    this.countdownSoundIndex = null;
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
    scope.own(() => {
      audio.stopOptionalActivitySfx(['surf-splash', 'kart-skid']);
      audio.leaveScene('RaceScene');
    });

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
    this.surfBoards = this.run.racers.map((racer, index) =>
      createSurfBoard(
        this,
        index === 0 ? 0xffc96b : racer.tint,
        `grand-final-surf-board:${racer.id}`,
      ).setVisible(false),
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

    this.hud = createRaceHud(this, '', 4);
    this.title = this.hud.heading.setName('grand-final-discipline');
    this.progress = this.hud.progress;
    this.place = this.hud.position.setName('grand-final-place');
    this.timeText = this.hud.time.setName('grand-final-time');
    const timer = this.hud.clock;
    timer?.setName('grand-final-timer-plate').setData('art-rendered-bounds', {
      x: timer.x - timer.width / 2,
      y: timer.y - timer.height / 2,
      width: timer.width,
      height: timer.height,
    });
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
      .setDepth(2.5)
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
      left: this.control('left', 116, 628),
      right: this.control('right', 1164, 628),
      trick: this.control('trick', 1164, 513),
    };
    this.deck.push(
      createRacePlate(this, 109, 42, 176, 48, 'plum').setDepth(40),
      createUiText(this, 109, 42, 'Ⅱ  Pause', {
        color: '#fff4d9',
        fontSize: '19px',
        fontStyle: 'bold',
      })
        .setOrigin(0.5)
        .setDepth(41),
      createUiActionHitTarget(this, 109, 42, 176, 48, 'grand-final-pause')
        .setDepth(42)
        .on('pointerup', () => this.togglePause()),
    );
    this.createPauseMenu();

    const keyboard = this.input.keyboard;
    if (keyboard) {
      for (const key of RACE_KEYS) this.keys.set(key, keyboard.addKey(key));
    }
    const jump = (event: KeyboardEvent) => {
      if (!event.repeat) this.jumpQueued = true;
    };
    const trick = (event: KeyboardEvent) => {
      if (!event.repeat) this.trickQueued = true;
    };
    const pause = (event: KeyboardEvent) => {
      if (!event.repeat) this.togglePause();
    };
    for (const key of JUMP_KEYS) keyboard?.on('keydown-' + key, jump);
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

    this.scale.on('resize', this.clearInput, this);
    scope.own(() => {
      for (const key of JUMP_KEYS) keyboard?.off('keydown-' + key, jump);
      keyboard?.off('keydown-T', trick);
      keyboard?.off('keydown-X', trick);
      keyboard?.off('keydown-ESC', pause);
      this.input.off('pointerup', release);
      this.input.off('pointerupoutside', release);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);

      this.scale.off('resize', this.clearInput, this);
      this.clearInput();
      this.keys.clear();
      this.controls = null;
      this.session = null;
    });
    this.changeStage();
    this.renderRace();
  }

  private get backLabel() {
    if (this.session?.source === 'just-games') return 'Back to Just Games';
    return this.session?.returnTarget.sceneKey === 'TitleScene'
      ? 'Back to Home'
      : 'Back to the stadium';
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
      [484, 'leave', this.backLabel, () => this.leave()],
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
    const width = 166;
    const height = control === 'trick' ? 76 : 105;
    const plate = createRacePlate(
      this,
      x,
      y,
      width,
      height,
      control === 'right' ? 'gold' : 'purple',
    ).setDepth(40);
    const hint = createUiText(this, x, y + (control === 'trick' ? 15 : 23), '', {
      color: control === 'right' ? '#493052' : '#f4e3ff',
      fontSize: '14px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(41);
    const label = createUiText(this, x, y - 10, '', {
      color: control === 'right' ? '#493052' : '#fff5de',
      fontSize: '22px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(41);
    const hit = createUiActionHitTarget(
      this,
      x,
      y,
      width,
      height,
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
    return { label, hint, hit, plate };
  }

  private clearInput(): void {
    this.touches.clear();
    for (const control of Object.values(this.controls ?? {})) control.plate.setScale(1);
    this.jumpQueued = false;
    this.trickQueued = false;
    for (const key of this.keys.values()) key.reset();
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
    if (this.paused) getVerticalSliceAudio().stopOptionalActivitySfx(['surf-splash', 'kart-skid']);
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
    const kart = this.stage === 'kart',
      surf = this.stage === 'surf';
    this.controls.left.label.setText(kart ? 'Left' : surf ? 'Surf  →' : 'Run  →');
    this.controls.left.hint.setText(kart ? '← / A' : 'Hold → / D');
    this.controls.right.label.setText(kart ? 'Right' : '↑  Jump');
    this.controls.right.hint.setText(kart ? '→ / D' : 'Space / ↑ / W');
    this.controls.trick.label.setText(surf ? 'Trick' : '↓  Duck');
    this.controls.trick.hint.setText(surf ? 'T / X' : 'Hold ↓ / S');
    this.syncCanvasControls();
  }

  public mobileControlState() {
    const surf = this.run.racers[0].run.surf;
    return {
      stage: this.stage,
      backLabel: this.backLabel,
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

  public setMobileControlsActive(active: boolean): void {
    if (this.mobileControls === active) return;
    this.mobileControls = active;
    this.syncCanvasControls();
  }

  private syncCanvasControls(): void {
    const show = !this.mobileControls && !this.resultShown && !this.paused;
    const showPause = !this.mobileControls && this.paused && !this.resultShown;
    this.pausePanel.setVisible(showPause);
    this.hud.setVisible(!this.resultShown && !this.paused);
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
      control.hint.setVisible(visible);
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
        const index = Math.ceil(this.countdown);
        if (this.countdownSoundIndex !== index) {
          this.countdownSoundIndex = index;
          getVerticalSliceAudio().playSfx('race-countdown');
        }
        this.countdown = Math.max(0, this.countdown - elapsed);
        if (this.countdown === 0) getVerticalSliceAudio().playSfx('race-go');
      } else {
        this.accumulator += elapsed;
        const held = [...this.touches.values()];
        const down = (key: RaceKey) => this.keys.get(key)?.isDown ?? false;
        const steer =
          Number(down('RIGHT') || down('D') || held.includes('right')) -
          Number(down('LEFT') || down('A') || held.includes('left'));
        while (this.accumulator >= GRAND_FINAL_STEP) {
          this.accumulator -= GRAND_FINAL_STEP;
          const previousPlayer = this.run.racers[0];
          this.run = stepGrandFinal(this.run, {
            throttle: down('RIGHT') || down('D') || held.includes('left') ? 1 : 0,
            jump: this.jumpQueued,
            trick: this.trickQueued,
            duck: this.stage === 'gallop' && (down('DOWN') || down('S') || held.includes('trick')),
            steer,
            snackPaceMultiplier: raceSnackSpeedMultiplier(
              this.session.sideEffectPolicy === 'world',
              this.stage !== 'kart',
            ),
          });
          for (const cue of grandFinalPlayerSoundCues(previousPlayer, this.run.racers[0])) {
            const audio = getVerticalSliceAudio();
            if (cue === 'surf-splash' || cue === 'kart-skid') audio.playOptionalActivitySfx(cue);
            else audio.playSfx(cue);
          }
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
      return 'Aim for boosts · avoid the puddles';
    }

    const progress = player.run.movement.progress;
    if (this.stage === 'surf') {
      if (GRAND_FINAL_SURF_LENGTH - progress < 1600) return 'Kart paddock ahead · prepare to steer';
      const surf = player.run.surf;
      if (surf && this.run.elapsedSeconds < (player.surfCrestBoostUntil ?? 0)) {
        return 'Smooth crest landing · BOOST!';
      }
      if (surf && canGrandFinalCrestJump(surf)) {
        return touch ? 'Wave crest · JUMP now!' : 'Wave crest · press Space or W!';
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
      return touch ? 'Low arch ahead · hold DUCK' : 'Low arch ahead · hold ↓ or S';
    }
    if (jumpDistance < 450) {
      return touch ? 'Hurdle ahead · JUMP!' : 'Hurdle ahead · press Space or W!';
    }
    if (GRAND_FINAL_LAND_LENGTH - progress < 1600) return 'Surf changeover ahead · keep moving';
    return 'Jump the hurdles · duck under low arches';
  }

  private renderRace(): void {
    const player = this.run.racers[0];
    this.hud.setSnackBoost(
      this.session?.sideEffectPolicy === 'world' ? getExplorationSnackBoostRemainingSeconds() : 0,
      this.stage !== 'kart',
    );
    const rank =
      getGrandFinalStandings(this.run).find(({ racer }) => racer.id === 'player')?.place ?? 1;
    this.place.setText(`${formatRacePlace(rank)} / 4`);
    const seconds = Math.floor(player.finishTimeSeconds ?? this.run.elapsedSeconds);
    this.timeText.setText(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
    const fraction = this.kartOnly
      ? player.kart.progress / GRAND_PRIX_LENGTH
      : grandFinalProgress(player) / GRAND_FINAL_LENGTH;
    this.progress.setDisplaySize(Math.max(1, RACE_PROGRESS_WIDTH * fraction), 8);
    this.instruction.setText(this.instructionMessage(false));
    const remaining = GRAND_PRIX_LENGTH - player.kart.progress;
    this.foreground.clear();
    this.crowd.begin();
    this.cars.clear();
    for (const kart of this.kartSprites) kart.setVisible(false);
    for (const board of this.surfBoards) board.setVisible(false);
    const showStart = this.stage === 'gallop' && player.run.movement.progress < 490;
    this.startLabel.setVisible(showStart);
    if (showStart) this.startLabel.setPosition(300 - player.run.movement.progress, 298);
    const showFinish = this.stage === 'kart' && remaining > 0 && remaining < KART_VIEW_DISTANCE;
    this.finishLabel.setVisible(showFinish);
    if (showFinish) {
      const finish = projectKartRoad(player.kart, GRAND_PRIX_LENGTH);
      this.finishLabel.setPosition(finish.x, finish.y - 179 * finish.scale).setScale(finish.scale);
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
      this.clearNameClashes(this.kartSprites);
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
      const incline = (angle * Math.PI) / 180;
      const dx = Math.cos(incline),
        dy = Math.sin(incline);
      if (this.stage === 'surf') {
        // Use exactly the ordinary Beach Cup board shape, player/NPC tints,
        // rotation and depth-relative foot contact. Keep the finale spray.
        const board = this.surfBoards[index];
        positionSurfBoard(board, sprite);
        board.setVisible(true);
        if (movement.grounded)
          for (let j = 0; j < 11; j++) {
            const wave = (this.run.elapsedSeconds * 3 + j * 0.39) % 1;
            this.cars
              .fillStyle(0xf2fffb, 1 - wave)
              .fillCircle(
                x - 60 * dx - wave * 56,
                y - 60 * dy - 40 * wave * (1 - wave) * (1 + (j % 3)),
                6 - 4 * wave,
              );
          }
      } else {
        this.cars
          .fillStyle(0x351e40, movement.grounded ? 0.21 : 0.1)
          .fillEllipse(x, ground + 3, movement.grounded ? 119 : 83, 15);
      }
    }
    this.clearNameClashes(this.sprites);
  }

  // Keep the player's name first, then only those rivals with room for a
  // label. In kart perspective the rider ahead must also clear our own kart.
  private clearNameClashes(
    sprites: readonly Phaser.GameObjects.Image[] | readonly Phaser.GameObjects.Sprite[],
  ) {
    for (const [i, { plate, label }] of this.racerLabels.entries()) {
      if (!plate.visible) continue;
      const blocked =
        i > 0 &&
        this.racerLabels.some((other, j) => {
          if (i === j || !sprites[j].visible) return false;
          const dx = Math.abs(other.plate.x - plate.x);
          if (
            j < i &&
            other.plate.visible &&
            dx < (other.plate.displayWidth + plate.displayWidth) / 2 + 12 &&
            Math.abs(other.plate.y - plate.y) <
              (other.plate.displayHeight + plate.displayHeight) / 2 + 12
          )
            return true;
          const rider = sprites[j];
          return (
            Math.abs(plate.x - rider.x) < plate.displayWidth / 2 + rider.displayWidth * 0.36 &&
            plate.y + plate.displayHeight / 2 > rider.y - rider.displayHeight * rider.originY &&
            plate.y - plate.displayHeight / 2 < rider.y
          );
        });
      plate.setVisible(!blocked);
      label.setVisible(!blocked);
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
    if (this.resultShown) return;
    this.resultShown = true;
    this.clearInput();
    this.syncCanvasControls();
    getVerticalSliceAudio().enterScene('RaceScene', false);
    getVerticalSliceAudio().playRaceFinish(
      getGrandFinalStandings(this.run).find(({ racer }) => racer.id === 'player')?.place,
    );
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
    this.showRaceResultsPanel();
  }

  private showRaceResultsPanel(): void {
    const standings = getGrandFinalStandings(this.run);
    const winner = isGrandFinalChampion(this.run);
    const placed = standings.find((row) => row.racer.id === 'player');
    const world = this.session?.sideEffectPolicy === 'world';
    this.resultPanel = raceResult(
      this,
      winner
        ? 'Champion of the Valley!'
        : this.kartOnly
          ? 'Grand Prix complete!'
          : 'Grand Final complete!',
      formatRacePlace(placed?.place ?? 4) +
        ' place   ·   ' +
        (placed?.racer.finishTimeSeconds ?? this.run.elapsedSeconds).toFixed(1) +
        's',
      world
        ? this.prize
          ? `+${formatShimmers(this.prize)} earned   ·   In your Bag: ${formatShimmers(this.wallet)}`
          : 'Your Grand Final result is saved.'
        : 'Practice only · Adventure progress unchanged',
      [
        {
          name: 'grand-final-results:Return',
          label: this.backLabel,
          press: () => this.leave(),
        },
        { name: 'grand-final-results:Race again', label: 'Race again', press: () => this.retry() },
      ],
      winner
        ? null
        : competitivePodiumAnnouncement(
            standings.map(({ racer, place }) => ({
              name: racer.name,
              place,
              isPlayer: racer.id === 'player',
              finished: racer.finishTimeSeconds !== null,
            })),
            world && !this.kartOnly ? 'grand-final' : 'practice',
          ),
    ).setName('grand-final-results');
  }

  private retry(): void {
    this.resultPanel?.destroy();
    this.resultPanel = null;
    getVerticalSliceAudio().enterScene('RaceScene', true);
    this.run = createGrandFinalRun(this.playerName, this.tint, this.kartOnly);
    this.countdown = 3;
    this.countdownSoundIndex = null;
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
