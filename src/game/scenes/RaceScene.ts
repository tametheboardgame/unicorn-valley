import { raceRise, raceIncline } from '../racing/RaceTerrain';
import { WORLD } from '../../content/everhorn';
import Phaser from 'phaser';
import { RACE_MUSIC_ACTIVE } from '../../content/audioBindings';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { GRAND_FINAL_EXPRESS_TICKET_ITEM_ID } from '../../content/r65RaceExpansion';
import { itemRegistry } from '../../content/registries';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import {
  type MiniGameSession,
  miniGameSceneData,
  readMiniGameSession,
} from '../minigames/MiniGameSession';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import {
  DEFAULT_UNICORN_APPEARANCE,
  normaliseUnicornName,
  parseUnicornAppearance,
} from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getUnicornProductionTextureKey } from '../player/UnicornProductionArt';
import { applyGrandFinalInvitation } from '../racing/GrandFinalProgression';
import {
  applyPaintedRacePlayerPose,
  ensurePaintedRacerFrames,
  paintedRacerKey,
} from '../racing/PaintedRaceRacers';
import {
  createR65RacePresentation,
  loadRaceKit,
  raceSparkle,
  showCrystalCascadeShortcutFeedback,
} from '../racing/R65RacePresentation';
import {
  createRaceAssistanceControl,
  type RaceAssistanceControl,
} from '../racing/RaceAssistanceControl';
import {
  createRaceCompetitionState,
  formatRacePlace,
  getRaceStandings,
  NOVA_RACER_ID,
  RAINBOW_RUN_NPC_RACERS,
  type RaceCompetitionState,
  type RaceStanding,
  stepRaceCompetition,
} from '../racing/RaceCompetition';
import {
  PRACTICE_RAINBOW_RUN_COURSE,
  type RaceCollectableDefinition,
  selectRaceCourse,
} from '../racing/RaceCourse';
import { showRaceCupVictory } from '../racing/RaceCupVictory';
import {
  MEADOW_RACE_DIFFICULTY,
  resolveRacePlayerTuning,
  STANDARD_RACE_DIFFICULTY,
} from '../racing/RaceDifficulty';
import { earningsLabel } from '../racing/RaceEarnings';
import { getRaceCupForCourse, RACE_HUB_CUPS, type RaceHubCup } from '../racing/RaceHubCups';
import {
  addRaceBackControl,
  addRaceJumpControl,
  createRaceHud,
  createRaceNameTag,
  createRacePlate,
  loadRaceView,
  positionRaceNameTag,
  RACE_PROGRESS_WIDTH,
  RACE_RACER_DISPLAY,
  raceRacerDepth,
} from '../racing/RaceInterface';
import {
  createLayeredRaceBackdrop,
  raceLandscape,
  createRaceSpeedStreaks,
  playRaceFinishBurst,
  type RaceSpeedStreak,
  resolveRaceCountdown,
  updateRaceSpeedStreaks,
} from '../racing/RacePresentation';
import { applyRaceResultToSave, type RaceRewardSummary } from '../racing/RaceResults';
import {
  clearRaceReturnScene,
  consumeRaceReturnScene,
  getRaceHubReturnScene,
  isRaceReturnSceneKey,
  peekRaceReturnScene,
  raceReturnLabel,
  setRaceGateReturnSpawn,
} from '../racing/RaceReturnContext';
import {
  createRaceRunState,
  type RaceRunEvent,
  type RaceRunState,
  stepRaceRun,
} from '../racing/RaceRun';
import { getRaceScenery } from '../racing/RaceScenery';
import { recordCupRace } from '../racing/RainbowCupPoints';
import {
  createSurfBoard,
  createSurfTerrain,
  createSurfTrickControl,
  drawSurfTerrain,
  positionSurfBoard,
  type SurfTerrainVisual,
} from '../racing/SurfRaceArt';
import { sampleSurfSurface } from '../racing/SurfWave';
import { getBrowserSaveService, takeRacePreviewPlace } from '../save/browserSaveService';
import type { SaveWriteStatus } from '../save/SaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import type { SaveGame } from '../save/saveSchema';
import { followUnicornNameTag } from '../ui/CharacterNameTag';
import { ensureNovaRaceTexture } from '../visual/NovaPresentation';
import { RAINBOW_RUN_HUB_LOCATION_ID } from '../world/RainbowRunHubMap';

const PLAYER_TEXTURE_KEY = 'player-unicorn-race';
const COURSE = PRACTICE_RAINBOW_RUN_COURSE;
const COURSE_START_X = 260;
const COURSE_GROUND_Y = 575;
const COURSE_WORLD_WIDTH = COURSE.length + 760;
const RACE_SAVE_FAILURE_MESSAGES = {
  'blocked-newer-version': `Open the newer version of ${WORLD} to use that save.`,
  'storage-failed': 'Couldn’t save this race result. Your finish time is shown above.',
} satisfies Record<Exclude<SaveWriteStatus, 'saved'>, string>;

interface NpcRacerVisual {
  sprite: Phaser.GameObjects.Sprite;
  tag: ReturnType<typeof createRaceNameTag>;
  laneOffset: number;
  shadow: Phaser.GameObjects.Ellipse | null;
}

export class RaceScene extends Phaser.Scene {
  private readonly audio = getVerticalSliceAudio();
  private miniGameSession: MiniGameSession | null = null;
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private assistanceControl: RaceAssistanceControl | null = null;
  private player: Phaser.GameObjects.Sprite | null = null;
  private playerShadow: Phaser.GameObjects.Ellipse | null = null;
  private previewFinish = false;
  private runState: RaceRunState = createRaceRunState();
  private competitionState: RaceCompetitionState = createRaceCompetitionState();
  private elapsedMs = 0;
  private finishTimeMs = 0;
  private playerFinishPlace = 0;
  private raceRewardSummary: RaceRewardSummary | null = null;
  private raceSaveFailure: Exclude<SaveWriteStatus, 'saved'> | null = null;
  private raceStarted = false;
  private countdownElapsedMs = 0;
  private countdownCueIndex = -1;
  private countdownContainer: Phaser.GameObjects.Container | null = null;
  private countdownText: Phaser.GameObjects.Text | null = null;
  private difficulty = STANDARD_RACE_DIFFICULTY;
  private speedBurstRemainingMs = 0;
  private speedStreaks: RaceSpeedStreak[] = [];
  private hud: ReturnType<typeof createRaceHud> | null = null;
  private finishOrderText: Phaser.GameObjects.Text | null = null;
  private statusTimer: Phaser.Time.TimerEvent | null = null;
  private finishPanel: Phaser.GameObjects.Container | null = null;
  private readonly collectableSprites = new Map<string, Phaser.GameObjects.Container>();
  private readonly npcRacerVisuals = new Map<string, NpcRacerVisual>();
  private exiting = false;
  private paintedRacers = false;
  private surfTerrainVisual: SurfTerrainVisual | null = null;
  private surfTrickControl: ReturnType<typeof createSurfTrickControl> | null = null;
  private surfTrickRequested = false;
  private readonly surfBoards = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Graphics>();

  public constructor() {
    super('RaceScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
    loadRaceKit(this);
    loadRaceView(
      this,
      raceLandscape(readMiniGameSession(this.sys.settings.data)?.variantId ?? COURSE.id),
    );
  }

  public create(data: unknown = {}): void {
    this.miniGameSession = readMiniGameSession(data);
    if (this.miniGameSession?.variantId) {
      selectRaceCourse(this.miniGameSession.variantId);
    }

    this.difficulty =
      this.miniGameSession?.source === 'world' &&
      RACE_HUB_CUPS.meadow.courseIds.some((id) => id === COURSE.id)
        ? MEADOW_RACE_DIFFICULTY
        : STANDARD_RACE_DIFFICULTY;
    this.runState = createRaceRunState(COURSE);
    this.competitionState = createRaceCompetitionState(RAINBOW_RUN_NPC_RACERS, COURSE);
    this.elapsedMs = 0;
    this.finishTimeMs = 0;
    this.playerFinishPlace = 0;
    this.raceSaveFailure = null;
    this.raceRewardSummary = null;
    this.raceStarted = false;
    this.data.set(RACE_MUSIC_ACTIVE, false);
    this.countdownElapsedMs = 0;
    this.countdownCueIndex = -1;
    this.speedBurstRemainingMs = 0;
    this.collectableSprites.clear();
    this.npcRacerVisuals.clear();
    this.speedStreaks = [];
    this.surfTerrainVisual = null;
    this.surfTrickControl = null;
    this.surfTrickRequested = false;
    this.surfBoards.clear();
    this.exiting = false;

    this.createCourse();

    const saveService = getBrowserSaveService();
    // Only the temporary earnings save primes a finish. Race again runs the full course.
    const previewPlace = takeRacePreviewPlace();
    this.previewFinish = Boolean(previewPlace && !this.miniGameSession);
    if (previewPlace && this.previewFinish) {
      this.elapsedMs = 20000;
      this.runState.movement.progress = COURSE.length - 80;
      for (const [index, npc] of this.competitionState.npcRacers.entries()) {
        npc.elapsedSeconds = 20;
        npc.run.movement.progress =
          index < previewPlace - 1 ? COURSE.length - 1 : COURSE.length - 400;
      }
    }
    const { save } = saveService.loadWithResult({ repairStorage: !this.isSandboxSession() });
    const appearance = save
      ? parseUnicornAppearance(save.profile.appearance)
      : DEFAULT_UNICORN_APPEARANCE;
    this.paintedRacers = Boolean(getPaintedUnicornArt(this));
    createUnicornAppearanceTexture(this, PLAYER_TEXTURE_KEY, appearance);

    this.playerShadow = this.add
      .ellipse(COURSE_START_X, COURSE_GROUND_Y + 6, 104, 24, 0x4d5d46, 0.22)
      .setName('race-ground-shadow:player')
      .setDepth(24);
    this.player = this.add
      .sprite(
        COURSE_START_X,
        COURSE_GROUND_Y + this.runState.movement.jumpOffset,
        PLAYER_TEXTURE_KEY,
      )
      .setName('race-player-unicorn')
      .setDisplaySize(RACE_RACER_DISPLAY.width, RACE_RACER_DISPLAY.height)
      .setOrigin(0.5, RACE_RACER_DISPLAY.originY)
      .setDepth(raceRacerDepth(0));
    followUnicornNameTag(this.player, normaliseUnicornName(save?.profile.name ?? ''), 0xffdb84);
    this.createNpcRacers();
    if (COURSE.surface === 'surf') {
      this.surfBoards.set(this.player, createSurfBoard(this, 0xffc96b, 'surf-player-board'));
      this.playerShadow.setVisible(false);
      for (const definition of RAINBOW_RUN_NPC_RACERS) {
        const visual = this.npcRacerVisuals.get(definition.id);
        if (visual) {
          this.surfBoards.set(
            visual.sprite,
            createSurfBoard(this, definition.tint, `surf-board:${definition.id}`),
          );
        }
      }
      this.updateSurfPresentation();
    }

    this.pointerInput = new PointerTouchInputAdapter();
    this.inputController = new InputController([new KeyboardInputAdapter(this), this.pointerInput]);

    this.cameras.main.setBackgroundColor('#9bdff2');
    this.cameras.main.setBounds(0, 0, COURSE_WORLD_WIDTH, GAME_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1, -GAME_WIDTH * 0.24, 0);
    this.cameras.main.setDeadzone(350, GAME_HEIGHT);

    this.speedStreaks = createRaceSpeedStreaks(this);
    this.createHud();
    this.createJumpButton();
    if (COURSE.surface === 'surf') {
      this.surfTrickControl = createSurfTrickControl(this, () => this.requestSurfTrick());
      this.input.keyboard?.on('keydown-T', this.requestSurfTrick, this);
    }
    this.createExitButton();
    this.createCountdownOverlay();
    this.assistanceControl = createRaceAssistanceControl(
      this,
      GAME_WIDTH - 150,
      165,
      (_mode, description) => this.showRaceStatus(description),
    );

    this.audio.enterScene(this.scene.key, false);
    this.input.once('pointerdown', () => void this.audio.unlock());
    this.input.keyboard?.once('keydown', () => void this.audio.unlock());
    this.input.keyboard?.on('keydown-ESC', this.exitRace, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-ESC', this.exitRace, this);
      this.input.keyboard?.off('keydown-T', this.requestSurfTrick, this);
      this.audio.leaveScene(this.scene.key);
      this.statusTimer?.destroy();
      this.statusTimer = null;
      this.inputController?.destroy();
      this.inputController = null;
      this.pointerInput = null;
      this.assistanceControl = null;
      this.player = null;
      this.playerShadow = null;
      this.raceRewardSummary = null;
      this.hud = null;
      this.finishOrderText = null;
      this.finishPanel = null;
      this.countdownContainer = null;
      this.countdownText = null;
      this.speedStreaks = [];
      this.collectableSprites.clear();
      this.npcRacerVisuals.clear();
      this.surfTerrainVisual = null;
      this.surfTrickControl = null;
      this.surfTrickRequested = false;
      this.surfBoards.clear();
    });
  }

  public update(time: number, delta: number): void {
    if (!this.inputController || !this.player) {
      return;
    }

    this.inputController.update();

    if (this.inputController.justPressed('BACK')) {
      this.exitRace();
      return;
    }

    if (!this.raceStarted && !this.updateCountdown(delta)) {
      this.updatePlayerPresentation(time);
      this.updateNpcRacerPresentation(time);
      this.updateSurfPresentation();
      updateRaceSpeedStreaks(this.speedStreaks, delta, false);
      return;
    }

    const wasFinished = this.runState.movement.finished;
    const wasGrounded = this.runState.movement.grounded;
    const jumpRequested = this.inputController.justPressed('RACE_JUMP');
    const tuning = resolveRacePlayerTuning(
      this.difficulty,
      this.assistanceControl?.getMode() ?? 'standard',
    );
    // The preview must cross the line even if no one holds Run during the countdown.
    if (this.previewFinish) this.runState.forwardControlMultiplier = 1;
    const result = stepRaceRun(
      this.runState,
      COURSE,
      delta / 1000,
      jumpRequested,
      tuning.forwardSpeedMultiplier,
      { ...tuning, surfTrickRequested: this.surfTrickRequested },
    );
    this.surfTrickRequested = false;
    this.runState = result.state;
    if (
      (jumpRequested || COURSE.surface === 'surf') &&
      wasGrounded &&
      !this.runState.movement.grounded
    ) {
      this.audio.playSfx('race-jump');
    }
    this.competitionState = stepRaceCompetition(
      this.competitionState,
      RAINBOW_RUN_NPC_RACERS,
      COURSE,
      delta / 1000,
    );

    if (!wasFinished) {
      this.elapsedMs += Math.max(0, Math.min(delta, 50));
    }
    this.speedBurstRemainingMs = Math.max(0, this.speedBurstRemainingMs - delta);

    const movement = this.runState.movement;
    this.player.setPosition(
      COURSE_START_X + movement.progress,
      COURSE_GROUND_Y - raceRise(COURSE.id, movement.progress) + movement.jumpOffset,
    );

    this.updatePlayerPresentation(time);
    this.updateNpcRacerPresentation(time);
    this.updateSurfPresentation();
    this.handleRaceEvents(result.events);
    updateRaceSpeedStreaks(
      this.speedStreaks,
      delta,
      !movement.finished,
      this.speedBurstRemainingMs > 0 ? 1.55 : this.runState.stumbleRemaining > 0 ? 0.65 : 1,
    );

    const justFinished = !wasFinished && movement.finished;
    if (justFinished) {
      this.data.set(RACE_MUSIC_ACTIVE, false);
      this.finishTimeMs = this.elapsedMs;
      this.playerFinishPlace =
        this.getCurrentStandings().find((standing) => standing.isPlayer)?.place ?? 1;
      const result = this.saveRaceResult();
      this.raceRewardSummary = result?.summary ?? null;
      updateRaceSpeedStreaks(this.speedStreaks, delta, false);
      this.audio.playSfx('race-finish');
      if (result?.wonCup) {
        showRaceCupVictory(
          this,
          result.save,
          result.wonCup,
          () => void this.returnFromCupVictory(),
          result.ticketIssuedNow,
          earningsLabel(result.summary.shimmersEarned, result.summary.firstWin),
        );
      } else {
        playRaceFinishBurst(this);
        this.cameras.main.flash(300, 255, 245, 173, false);
        this.cameras.main.shake(170, 0.004);
        this.time.delayedCall(260, () => this.showFinishPanel());
      }
    }

    this.updateHud();
  }

  private updateCountdown(delta: number): boolean {
    this.countdownElapsedMs += Math.max(0, Math.min(delta, 100));
    const countdown = resolveRaceCountdown(this.countdownElapsedMs);

    if (countdown.cueIndex !== this.countdownCueIndex) {
      this.countdownCueIndex = countdown.cueIndex;
      this.countdownText?.setText(countdown.cue).setAlpha(1).setScale(0.66);
      if (this.countdownText) {
        this.tweens.killTweensOf(this.countdownText);
        this.tweens.add({
          targets: this.countdownText,
          scaleX: countdown.readyToRace ? 1.24 : 1,
          scaleY: countdown.readyToRace ? 1.24 : 1,
          duration: 190,
          ease: 'Back.Out',
        });
      }

      if (countdown.readyToRace) {
        this.raceStarted = true;
        this.data.set(RACE_MUSIC_ACTIVE, true);
        this.audio.playSfx('race-go');
        this.cameras.main.flash(110, 255, 248, 198, false);
        this.time.delayedCall(430, () => {
          if (!this.countdownContainer) {
            return;
          }
          this.tweens.add({
            targets: this.countdownContainer,
            alpha: 0,
            y: this.countdownContainer.y - 18,
            duration: 230,
            ease: 'Quad.In',
            onComplete: () => this.countdownContainer?.setVisible(false),
          });
        });
      } else {
        this.audio.playSfx('race-countdown');
      }
    }

    return this.raceStarted;
  }

  private createCountdownOverlay(): void {
    const panel = createRacePlate(this, 0, 0, 294, 195, 'plum', 32);
    const ready = this.add
      .text(0, -52, 'READY?', {
        color: '#fff5cf',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.countdownText = this.add
      .text(0, 22, '3', {
        color: '#ffffff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '72px',
        fontStyle: 'bold',
        stroke: '#8c63a7',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setScale(0.66);
    const hint = this.add
      .text(
        0,
        74,
        COURSE.surface === 'surf'
          ? 'Ride the swell • SPACE to jump • T to trick'
          : 'Jump with SPACE or tap',
        {
          color: '#f6eaff',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '13px',
        },
      )
      .setOrigin(0.5);

    this.countdownContainer = this.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 74, [panel, ready, this.countdownText, hint])
      .setScrollFactor(0)
      .setDepth(132);
  }

  private updatePlayerPresentation(time: number): void {
    if (!this.player) {
      return;
    }

    const movement = this.runState.movement;
    if (
      !applyPaintedRacePlayerPose(
        this.player,
        PLAYER_TEXTURE_KEY,
        this.runState,
        this.raceStarted && COURSE.surface !== 'surf',
        this.elapsedMs,
      )
    ) {
      const { width, height } = RACE_RACER_DISPLAY;
      if (this.runState.stumbleRemaining > 0) {
        this.player.setAngle(Math.sin(time * 0.09) * 10);
        this.player.setDisplaySize(width - 4, height - 4);
      } else if (movement.grounded && COURSE.surface === 'surf') {
        this.player.setAngle(0).setDisplaySize(width, height);
      } else if (movement.grounded) {
        const stride = Math.sin(time * 0.03);
        const speedLean = this.speedBurstRemainingMs > 0 ? -3.2 : -0.8;
        this.player.setAngle(stride * 2.8 + speedLean);
        this.player.setDisplaySize(width + 2 + Math.abs(stride) * 4, height - 2 - stride * 3.5);
      } else {
        this.player.setAngle(Phaser.Math.Clamp(movement.verticalVelocity * 0.018, -11, 10));
        this.player.setDisplaySize(width + 4, height - 4);
      }
    }

    this.applySurfPose(this.player, this.runState, 0);
    if (this.playerShadow) {
      const airborne = !movement.grounded;
      const angle = raceIncline(COURSE.id, movement.progress);
      if (!airborne) this.player.rotation += angle;
      this.playerShadow
        .setPosition(this.player.x, COURSE_GROUND_Y - raceRise(COURSE.id, movement.progress) + 6)
        .setRotation(angle);
      this.playerShadow.setScale(airborne ? 0.72 : 1, airborne ? 0.72 : 1);
      this.playerShadow.setAlpha(airborne ? 0.11 : 0.23);
    }
  }

  private createNpcRacers(): void {
    for (let index = 0; index < RAINBOW_RUN_NPC_RACERS.length; index += 1) {
      const definition = RAINBOW_RUN_NPC_RACERS[index];
      const isNova = definition.id === NOVA_RACER_ID;
      const key = this.paintedRacers
        ? ensurePaintedRacerFrames(this, definition.id)
        : isNova
          ? ensureNovaRaceTexture(this)
          : PLAYER_TEXTURE_KEY;
      const sprite = this.add
        .sprite(COURSE_START_X - 18 - index * 15, COURSE_GROUND_Y + definition.laneOffset, key)
        .setDisplaySize(RACE_RACER_DISPLAY.width, RACE_RACER_DISPLAY.height)
        .setOrigin(0.5, RACE_RACER_DISPLAY.originY)
        .setDepth(raceRacerDepth(definition.laneOffset))
        .setName(isNova ? 'nova-modern-racer' : `race-racer:${definition.id}`);
      if (!this.paintedRacers && !isNova) sprite.setTint(definition.tint);

      const tag = createRaceNameTag(
        this,
        sprite.x,
        sprite.y - sprite.displayHeight * sprite.originY - 4,
        definition.name,
        definition.tint,
        35 + index,
      );
      if (isNova) tag.label.setName('nova-race-name');

      const shadow =
        COURSE.surface !== 'surf'
          ? this.add
              .ellipse(
                sprite.x,
                COURSE_GROUND_Y + definition.laneOffset + 6,
                94,
                17,
                0x65513d,
                0.24,
              )
              .setName(`race-ground-shadow:${definition.id}`)
              .setDepth(24)
          : null;
      this.npcRacerVisuals.set(definition.id, {
        sprite,
        tag,
        laneOffset: definition.laneOffset,
        shadow,
      });
    }
  }

  private updateNpcRacerPresentation(time: number): void {
    for (let index = 0; index < this.competitionState.npcRacers.length; index += 1) {
      const racer = this.competitionState.npcRacers[index];
      const visual = this.npcRacerVisuals.get(racer.id);
      if (!visual) {
        continue;
      }

      const movement = racer.run.movement;
      const x = COURSE_START_X + movement.progress;
      const foot = COURSE_GROUND_Y + visual.laneOffset - raceRise(COURSE.id, movement.progress);
      const y = foot + movement.jumpOffset;
      const stride = Math.sin(time * 0.026 + index * 0.8);
      let angle: number;
      let width: number = RACE_RACER_DISPLAY.width;
      let height: number = RACE_RACER_DISPLAY.height;
      if (racer.run.stumbleRemaining > 0) {
        angle = Math.sin(time * 0.085 + index) * 9;
        width -= 4;
        height -= 4;
      } else if (movement.grounded && COURSE.surface === 'surf') {
        angle = 0;
      } else if (movement.grounded) {
        angle = stride * 2.4 - 0.6;
        width += Math.abs(stride) * 3;
        height -= stride * 2.5;
      } else {
        angle = Phaser.Math.Clamp(movement.verticalVelocity * 0.016, -10, 9);
      }

      if (this.paintedRacers) {
        const texture = getUnicornProductionTextureKey(
          paintedRacerKey(racer.id),
          !this.raceStarted ||
            movement.finished ||
            racer.run.stumbleRemaining > 0 ||
            (COURSE.surface === 'surf' && movement.grounded)
            ? 'idle'
            : !movement.grounded
              ? 'celebrate'
              : stride < 0
                ? 'gallop-b'
                : 'gallop-a',
        );
        if (visual.sprite.texture.key !== texture) visual.sprite.setTexture(texture);
        if (movement.grounded) angle = 0;
      } else if (racer.id === NOVA_RACER_ID) {
        const pose =
          !this.raceStarted || movement.finished || (COURSE.surface === 'surf' && movement.grounded)
            ? 'idle'
            : movement.grounded && stride < 0
              ? 'gallop-b'
              : 'gallop-a';
        const texture = ensureNovaRaceTexture(this, pose);
        if (visual.sprite.texture.key !== texture) visual.sprite.setTexture(texture);
      } else {
        visual.sprite.setDisplaySize(width, height);
      }
      visual.sprite.setPosition(x, y).setAngle(angle);
      this.applySurfPose(visual.sprite, racer.run, visual.laneOffset);
      if (visual.shadow) {
        const tilt = raceIncline(COURSE.id, movement.progress);
        if (movement.grounded) visual.sprite.rotation += tilt;
        visual.shadow.setPosition(x, foot + 6).setRotation(tilt);
        visual.shadow.setScale(movement.grounded ? 1 : 0.72);
        visual.shadow.setAlpha(movement.grounded ? 0.24 : 0.12);
      }
      // A rider passing in front should never mask the player's name or face.
      // Fade competing labels with distance, without moving their pointers.
      const separation = (other: Phaser.GameObjects.Sprite) =>
        Math.max(Math.abs(x - other.x) - 107, other.y - y - 32, y - other.y - 121);
      let gap = this.player ? separation(this.player) : 22;
      for (const other of this.npcRacerVisuals.values()) {
        if (other === visual) break;
        if (other.tag.label.alpha > 0.5) gap = Math.min(gap, separation(other.sprite));
      }
      const alpha = Phaser.Math.Clamp(gap / 22, 0, 1);
      visual.tag.label.setAlpha(alpha);
      visual.tag.plate.setAlpha(alpha);
      positionRaceNameTag(
        visual.tag,
        visual.sprite.x,
        visual.sprite.y - visual.sprite.displayHeight * visual.sprite.originY - 4,
      );
    }
  }

  private requestSurfTrick(event?: KeyboardEvent): void {
    if (event?.repeat || !this.raceStarted || this.runState.movement.finished) return;
    this.surfTrickRequested = true;
  }

  private getSurfTime(): number {
    return Math.max(
      this.runState.surf?.elapsedSeconds ?? 0,
      ...this.competitionState.npcRacers.map(({ run }) => run.surf?.elapsedSeconds ?? 0),
    );
  }

  private applySurfPose(sprite: Phaser.GameObjects.Sprite, run: RaceRunState, lane: number): void {
    const { surf } = run;
    const terrain = COURSE.surfTerrain;
    if (!terrain || !surf) return;
    if (surf.grounded || surf.finished) {
      const surface = sampleSurfSurface(terrain, surf.progress, this.getSurfTime());
      sprite
        .setY(COURSE_GROUND_Y - surface.height + lane)
        .setAngle((-Math.atan(surface.slope) * 180) / Math.PI);
    } else {
      sprite.setY(COURSE_GROUND_Y - surf.height + lane).setAngle(surf.angle);
    }
  }

  private updateSurfPresentation(): void {
    const visual = this.surfTerrainVisual;
    if (!visual) return;
    const elapsed = this.getSurfTime();
    drawSurfTerrain(visual, elapsed, this.cameras.main.scrollX);
    for (const [sprite, board] of this.surfBoards) {
      positionSurfBoard(board, sprite);
    }
    for (const collectable of COURSE.collectables) {
      const surface = sampleSurfSurface(visual.profile, collectable.progress, elapsed);
      this.collectableSprites
        .get(collectable.id)
        ?.setY(COURSE_GROUND_Y - surface.height - collectable.heightAboveGround);
    }
    const surf = this.runState.surf;
    if (surf) {
      const surface = sampleSurfSurface(visual.profile, surf.progress, elapsed);
      const ready =
        this.raceStarted &&
        !surf.finished &&
        !surf.grounded &&
        surf.trickProgress === null &&
        surf.speed >= 120 &&
        surf.height - surface.height > 14;
      this.surfTrickControl?.update(ready, surf.trickProgress !== null, surf.trickCount);
    }
  }

  private handleRaceEvents(events: readonly RaceRunEvent[]): void {
    for (const event of events) {
      if (event.type === 'obstacle-hit') {
        this.cameras.main.shake(110, 0.006);
        this.audio.playSfx('race-impact');
        this.showRaceStatus(`Bump! ${event.obstacle.label} slowed you a little. Keep going!`);
      } else if (event.type === 'boost-entered') {
        this.speedBurstRemainingMs = 780;
        this.audio.playSfx('race-boost');
        this.cameras.main.flash(150, 255, 239, 160, false);
        this.showRaceStatus(`${event.boost.label}! Faster! ✦`);
      } else if (event.type === 'collectable-collected') {
        this.collectableSprites.get(event.collectable.id)?.destroy(true);
        this.collectableSprites.delete(event.collectable.id);
        this.audio.playSfx('collect');
        this.cameras.main.flash(90, 255, 247, 190, false);
      } else if (event.type === 'surf-trick-landed') {
        this.speedBurstRemainingMs = 1400;
        this.audio.playSfx('race-boost');
        this.showRaceStatus('Trick landed! Surf boost!');
      } else if (event.type === 'surf-trick-missed') {
        this.showRaceStatus('Soft splash. Keep surfing!');
      } else if (event.type === 'shortcut-taken' && COURSE.id === CRYSTAL_CASCADE_RACE_ID) {
        showCrystalCascadeShortcutFeedback(this);
      }
    }
  }

  private createCourse(): void {
    const scenery = getRaceScenery(COURSE.id);
    createLayeredRaceBackdrop(this, COURSE_WORLD_WIDTH, COURSE_GROUND_Y, COURSE.id);
    if (COURSE.surfTerrain) {
      this.surfTerrainVisual = createSurfTerrain(
        this,
        COURSE.surfTerrain,
        COURSE_START_X,
        COURSE_GROUND_Y,
        COURSE.length,
        COURSE_WORLD_WIDTH,
        scenery,
      );
    } else {
      createR65RacePresentation(this, COURSE, COURSE_START_X, COURSE_GROUND_Y, COURSE_WORLD_WIDTH);
    }
    for (const collectable of COURSE.collectables) this.createRaceCollectable(collectable);
  }

  private createRaceCollectable(collectable: RaceCollectableDefinition): void {
    const x = COURSE_START_X + collectable.progress;
    const y =
      COURSE_GROUND_Y - raceRise(COURSE.id, collectable.progress) - collectable.heightAboveGround;
    const container = raceSparkle(this, x, y).setName('race-pickup:' + collectable.id);
    this.collectableSprites.set(collectable.id, container);

    this.tweens.add({
      targets: container,
      ...(COURSE.surface === 'surf' ? {} : { y: y - 9 }),
      angle: 6,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 680,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  private createHud(): void {
    this.hud = createRaceHud(
      this,
      `${COURSE.surface === 'surf' ? 'Starlight Surf' : 'Rainbow Run'} • ${COURSE.name}`,
      RAINBOW_RUN_NPC_RACERS.length + 1,
      COURSE.collectables.length,
    );
  }

  private createJumpButton(): void {
    addRaceJumpControl(
      this,
      (pressed) => this.pointerInput?.setButton('RACE_JUMP', pressed),
      COURSE.surface === 'surf',
    );
  }

  private createExitButton(): void {
    addRaceBackControl(this, this.returnDestinationLabel(), () => this.exitRace());
  }

  private getFinalCupStandings(): RaceStanding[] {
    // Resolve the remaining computer finishes without making the player wait on the results panel.
    let finalCompetition = this.competitionState;
    for (
      let step = 0;
      step < 3600 && finalCompetition.npcRacers.some((racer) => !racer.run.movement.finished);
      step += 1
    ) {
      finalCompetition = stepRaceCompetition(
        finalCompetition,
        RAINBOW_RUN_NPC_RACERS,
        COURSE,
        1 / 60,
      );
    }
    return this.getCurrentStandings(finalCompetition);
  }

  private getCurrentStandings(competition = this.competitionState): RaceStanding[] {
    return getRaceStandings(
      {
        id: 'player',
        name: 'You',
        progress: this.runState.movement.progress,
        finished: this.runState.movement.finished,
        finishTimeSeconds: this.runState.movement.finished ? this.finishTimeMs / 1000 : null,
        isPlayer: true,
      },
      competition,
      RAINBOW_RUN_NPC_RACERS,
    );
  }

  private saveRaceResult(): {
    save: SaveGame;
    summary: RaceRewardSummary;
    wonCup: RaceHubCup | null;
    ticketIssuedNow: boolean;
  } | null {
    if (this.isSandboxSession()) {
      return null;
    }

    const input = {
      raceId: COURSE.id,
      finishTimeMs: this.finishTimeMs,
      place: this.playerFinishPlace,
      participantCount: RAINBOW_RUN_NPC_RACERS.length + 1,
    };
    const saveService = getBrowserSaveService();
    const previous = saveService.loadWithResult({ repairStorage: false });
    if (previous.status === 'blocked-newer-version' || previous.status === 'storage-failed') {
      this.raceSaveFailure = previous.status;
      return null;
    }
    const save = previous.save ?? saveService.createNewGame();
    const result = applyRaceResultToSave(save, input);
    const cup = this.miniGameSession?.source === 'world' ? getRaceCupForCourse(COURSE.id) : null;
    const scored = cup
      ? recordCupRace(result.save, cup, COURSE.id, this.getFinalCupStandings())
      : null;
    const invitation = applyGrandFinalInvitation(scored?.save ?? result.save, 'world');
    const write = saveService.saveWithResult(invitation.save);
    if (write.status !== 'saved') {
      this.raceSaveFailure = write.status;
      return null;
    }
    const trophy = scored?.trophyItemId;
    return {
      save: write.save,
      summary: {
        ...result.summary,
        newRewardItemIds: [
          ...result.summary.newRewardItemIds,
          ...(trophy ? [trophy] : []),
          ...(invitation.ticketIssuedNow ? [GRAND_FINAL_EXPRESS_TICKET_ITEM_ID] : []),
        ],
      },
      wonCup: trophy ? cup : null,
      ticketIssuedNow: invitation.ticketIssuedNow,
    };
  }

  private updateHud(): void {
    const movement = this.runState.movement;
    const ratio = Phaser.Math.Clamp(movement.progress / COURSE.length, 0, 1);
    this.hud?.progress.setDisplaySize(Math.max(1, RACE_PROGRESS_WIDTH * ratio), 8);
    const shownMs = movement.finished ? this.finishTimeMs : this.elapsedMs;
    this.hud?.time.setText(`${(shownMs / 1000).toFixed(1)}s`);
    this.hud?.setSparkles?.(this.runState.collectedIds.length);

    const standings = this.getCurrentStandings();
    const playerStanding = standings.find((standing) => standing.isPlayer);
    if (playerStanding) {
      this.hud?.position.setText(`${formatRacePlace(playerStanding.place)} / ${standings.length}`);
    }

    if (this.finishOrderText) {
      const allFinished = standings.every((standing) => standing.finished);
      this.finishOrderText.setText(
        allFinished
          ? `Finish order: ${standings.map((standing) => standing.name).join(' • ')}`
          : `Current order: ${standings.map((standing) => standing.name).join(' • ')}`,
      );
    }
  }

  private showRaceStatus(message: string): void {
    this.statusTimer?.destroy();
    this.hud?.showStatus(message);
    this.statusTimer = this.time.delayedCall(1500, () => {
      this.hud?.hideStatus();
      this.statusTimer = null;
    });
  }

  private showFinishPanel(): void {
    if (this.finishPanel) {
      return;
    }

    const standings = this.getCurrentStandings();
    const place =
      this.playerFinishPlace || standings.find((standing) => standing.isPlayer)?.place || 1;
    const reward = this.raceRewardSummary;
    const sandbox = this.isSandboxSession();
    const bestText = sandbox
      ? `Practice time: ${(this.finishTimeMs / 1000).toFixed(1)}s`
      : reward
        ? reward.isPersonalBest
          ? reward.previousBestTimeMs === null
            ? `Personal best: ${(reward.bestTimeMs / 1000).toFixed(1)}s ✦`
            : `New personal best: ${(reward.bestTimeMs / 1000).toFixed(1)}s • was ${(reward.previousBestTimeMs / 1000).toFixed(1)}s ✦`
          : `Personal best: ${(reward.bestTimeMs / 1000).toFixed(1)}s`
        : '';
    const rewardLines = sandbox
      ? ['Practice only • adventure race progress unchanged.']
      : this.raceSaveFailure
        ? [RACE_SAVE_FAILURE_MESSAGES[this.raceSaveFailure]]
        : reward
          ? [
              earningsLabel(reward.shimmersEarned, reward.firstWin),
              ...reward.newRewardItemIds.map((itemId) => `New: ${itemRegistry.get(itemId).name}`),
              ...(reward.rainbowCupRewardItemId
                ? ['✦ Valley Racing Pennant earned for your Cottage!']
                : []),
            ]
          : ['Your race record has been saved.'];

    const panel = createRacePlate(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 820, 530, 'pearl', 32);
    const ribbon = createRacePlate(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 218,
      510,
      62,
      'purple',
      28,
    );
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 218, `You finished ${formatRacePlace(place)}!`, {
        color: '#fff6d5',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    const time = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 - 158,
        `Race time: ${(this.finishTimeMs / 1000).toFixed(1)} seconds`,
        {
          color: '#60486d',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '21px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setAlpha(0);
    const best = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 122, bestText, {
        color: '#8a5f58',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setAlpha(0);
    const rewards = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, rewardLines.join('\n'), {
        color: '#654d70',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        align: 'center',
        lineSpacing: 5,
        wordWrap: { width: 740 },
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setName('race-finish-rewards');
    const sparkles = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 48,
        `Course sparkles: ${this.runState.collectedIds.length} / ${COURSE.collectables.length} • missing some is OK!`,
        {
          color: '#735b80',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '17px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setAlpha(0);

    this.finishOrderText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 88, '', {
        color: '#735b80',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 740 },
      })
      .setOrigin(0.5)
      .setAlpha(0);

    const restart = createRacePlate(
      this,
      GAME_WIDTH / 2 - 145,
      GAME_HEIGHT / 2 + 195,
      230,
      70,
      'gold',
      26,
    ).setAlpha(0);
    const restartText = this.add
      .text(GAME_WIDTH / 2 - 145, GAME_HEIGHT / 2 + 195, 'Race again', {
        color: '#60486d',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setAlpha(0);

    const exit = createRacePlate(
      this,
      GAME_WIDTH / 2 + 145,
      GAME_HEIGHT / 2 + 195,
      230,
      70,
      'pearl',
      26,
    ).setAlpha(0);
    const destination = this.returnDestinationLabel();
    const exitText = this.add
      .text(GAME_WIDTH / 2 + 145, GAME_HEIGHT / 2 + 195, `Back to ${destination}`, {
        color: '#60486d',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 198 },
      })
      .setOrigin(0.5)
      .setName('race-finish-exit-label')
      .setAlpha(0);

    this.finishPanel = this.add
      .container(0, 0, [
        panel,
        ribbon,
        title,
        time,
        best,
        rewards,
        sparkles,
        this.finishOrderText,
        restart,
        restartText,
        exit,
        exitText,
      ])
      .setScrollFactor(0)
      .setDepth(150)
      .setAlpha(0)
      .setScale(0.86);

    this.updateHud();
    this.tweens.add({
      targets: this.finishPanel,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 260,
      ease: 'Back.Out',
    });
    this.time.delayedCall(170, () => {
      this.tweens.add({ targets: [time, best], alpha: 1, y: '-=6', duration: 180 });
    });
    this.time.delayedCall(300, () => {
      this.tweens.add({ targets: [rewards, sparkles], alpha: 1, y: '-=5', duration: 190 });
    });
    this.time.delayedCall(410, () => {
      if (this.finishOrderText) {
        this.tweens.add({ targets: this.finishOrderText, alpha: 1, duration: 170 });
      }
    });
    this.time.delayedCall(500, () => {
      restart.setInteractive({ useHandCursor: true });
      exit.setInteractive({ useHandCursor: true });
      this.tweens.add({
        targets: [restart, restartText, exit, exitText],
        alpha: 1,
        y: '-=5',
        duration: 190,
      });
    });

    restart.on('pointerdown', () => this.restartRace());
    exit.on('pointerdown', () => this.exitRace());
  }

  public restartRace(): void {
    this.pointerInput?.setButton('RACE_JUMP', false);
    this.scene.restart(this.miniGameSession ? miniGameSceneData(this.miniGameSession) : undefined);
  }

  private isSandboxSession(): boolean {
    return this.miniGameSession?.sideEffectPolicy === 'sandbox';
  }

  private returnDestinationLabel(): string {
    if (this.raceSaveFailure === 'blocked-newer-version') {
      return 'Home';
    }
    if (this.miniGameSession?.source === 'just-games') {
      return 'Games';
    }

    const target = this.miniGameSession?.returnTarget.sceneKey;
    if (isRaceReturnSceneKey(target)) {
      return raceReturnLabel(target);
    }

    return raceReturnLabel(peekRaceReturnScene(this.sys.game));
  }

  private async returnFromCupVictory(): Promise<void> {
    const session = this.miniGameSession;
    const returnScene = getRaceHubReturnScene(COURSE.id, 'RainbowRunEntryScene');
    if (session && session.returnTarget.sceneKey !== returnScene) {
      try {
        const { ensureSceneRegistered } = await import('./SceneManifest');
        await ensureSceneRegistered(this.game, returnScene);
        if (!this.scene.isActive()) return;
        this.miniGameSession = {
          ...session,
          returnTarget: { sceneKey: returnScene, mode: 'start', payload: {} },
        };
      } catch {
        // Keep the original return available if the race hub could not load.
      }
    }
    if (this.scene.isActive()) this.exitRace();
  }

  public exitRace(): void {
    if (this.exiting) {
      return;
    }
    this.exiting = true;

    if (this.raceSaveFailure === 'blocked-newer-version') {
      clearRaceReturnScene(this.sys.game);
      this.scene.start('TitleScene');
      return;
    }

    if (this.miniGameSession) {
      if (this.miniGameSession.source === 'world') {
        setRaceGateReturnSpawn(COURSE.id, this.miniGameSession.returnTarget.sceneKey);
      }
      if (
        !this.isSandboxSession() &&
        this.miniGameSession.returnTarget.sceneKey === 'RainbowRunEntryScene'
      ) {
        saveLocationCheckpoint(getBrowserSaveService(), RAINBOW_RUN_HUB_LOCATION_ID);
      }
      clearRaceReturnScene(this.sys.game);
      returnFromMiniGame(this, this.miniGameSession);
      return;
    }

    const returnScene = consumeRaceReturnScene(this.sys.game, 'RainbowRunEntryScene');
    setRaceGateReturnSpawn(COURSE.id, returnScene);
    if (returnScene === 'RainbowRunEntryScene') {
      saveLocationCheckpoint(getBrowserSaveService(), RAINBOW_RUN_HUB_LOCATION_ID);
    }
    this.scene.start(returnScene, {});
  }
}
