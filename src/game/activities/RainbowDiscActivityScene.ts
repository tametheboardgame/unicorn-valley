import { playActivitySfx } from '../audio/ActivityAudio';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { DEFAULT_UNICORN_APPEARANCE, parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { createResidentAppearanceSprite } from '../population/SupportingResidentArt';
import { getBrowserSaveService } from '../save/browserSaveService';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { readMiniGameSession, type MiniGameSession } from '../minigames/MiniGameSession';
import { createLabelledUiAction, drawUiPanel } from '../ui/UiPrimitives';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import { UI_COLOURS, UI_FONT } from '../ui/uiTheme';
import {
  RAINBOW_DISC_PASSING_DRILL_ROUNDS,
  RAINBOW_DISC_STREAK_THROWS,
  RAINBOW_DISC_TARGET_RANGE_THROWS,
  rainbowDiscStreakTarget,
  rainbowDiscStreakTiming,
  resolveRainbowDiscStreakAttempt,
  type RainbowDiscPracticeDrill,
  type RainbowDiscStreakAttemptResult,
} from './RainbowDiscPracticeRules';
import {
  RAINBOW_DISC_GOALS_TO_WIN,
  applyRainbowDiscAssistance,
  getRainbowDiscAssistanceProfile,
  isRainbowDiscMatchComplete,
  isRainbowDiscReleaseAccurate,
  rainbowDiscDefenceCueProfile,
  rainbowDiscDefenceLane,
  rainbowDiscMissOffset,
  rainbowDiscOpenLane,
  varyRainbowDiscTimingChallenge,
  type RainbowDiscAssistanceLevel,
  type RainbowDiscTimingChallenge,
} from './RainbowDiscRules';
import {
  createRainbowDiscRing,
  drawRainbowTarget,
  resolveRainbowDiscHornCatchPoint,
  resolveRainbowDiscResidentBodyOrigin,
} from '../world/RainbowDiscArt';
import { RAINBOW_DISC_PLAYER_APPEARANCES } from '../world/RainbowDiscMeadowPresentation';

interface RainbowDiscActivitySceneData {
  returnScene?: string;
  mode?: 'match' | 'practice';
}

interface Point {
  x: number;
  y: number;
}

const PITCH = 'rainbow-disc-activity:meadow';
const PLAYER_TEXTURE_KEY = 'rainbow-disc-activity:player-unicorn';
const FIELD_LEFT = 80;
const FIELD_RIGHT = 1200;
const FIELD_TOP = 128;
const FIELD_BOTTOM = 590;
const RECEIVER_Y = [225, 360, 495] as const;
const THROW_X = [220, 440, 680] as const;
const TARGET_X = [535, 775, 1040] as const;
const PASS_COUNT = 3;
const PRACTICE_TARGET_BASE_Y = 470;
const PRACTICE_TARGETS = [
  {
    x: 700,
    y: 325,
    radius: 78,
    points: 1,
    tolerance: 0.27,
    sweepSpeed: 0.0035,
    label: 'Easy',
  },
  {
    x: 890,
    y: 325,
    radius: 58,
    points: 2,
    tolerance: 0.18,
    sweepSpeed: 0.0051,
    label: 'Medium',
  },
  {
    x: 1080,
    y: 325,
    radius: 42,
    points: 3,
    tolerance: 0.11,
    sweepSpeed: 0.0072,
    label: 'Hard',
  },
] as const;
const ACTIVITY_THROWER_SIZE = { width: 122, height: 86 } as const;
const ACTIVITY_RESIDENT_SCALE = 0.62;
const ACTIVITY_RESIDENT_BODY_ORIGIN = resolveRainbowDiscResidentBodyOrigin(false);
const ACTIVITY_FLIPPED_RESIDENT_BODY_ORIGIN = resolveRainbowDiscResidentBodyOrigin(true);
const TIMING_TRACK_LEFT = 462;
const TIMING_TRACK_WIDTH = 350;

export class RainbowDiscActivityScene extends Phaser.Scene {
  private miniGameSession: MiniGameSession | null = null;
  private returnScene = 'RainbowMeadowScene';
  private mode: 'match' | 'practice' = 'match';
  private possession = 0;
  private playerScore = 0;
  private oppositionScore = 0;
  private attackSequence = 0;
  private defenceSequence = 0;
  private practiceThrows = 0;
  private practiceScore = 0;
  private practiceStreak = 0;
  private practiceDrill: RainbowDiscPracticeDrill = 'menu';
  private practiceFailureReason: Exclude<RainbowDiscStreakAttemptResult, 'hit'> | null = null;
  private modeMenu = false;
  private bestTargetRangeScore = 0;
  private bestPassingStreak = 0;
  private bestRainbowStreak = 0;
  private phase: 'attack' | 'defence' = 'attack';
  private opponentAdvance = 0;
  private defenceAttackLane = 1;
  private defenceCueRoute: Phaser.GameObjects.Graphics | null = null;
  private lastRenderedDefenceCueLane: number | null = null;
  private selectedReceiver = 1;
  private dragging = false;
  private actionLocked = false;
  private completed = false;
  private timingPhase = 0;
  private timingValue = 0.5;
  private timingChallengeIndex = 0;
  private diagnosticTimingPinned = false;
  private assistance: RainbowDiscAssistanceLevel = 'standard';
  private matchSetup = true;
  private dragStartPoint: Point | null = null;

  private playLayer: Phaser.GameObjects.Container | null = null;
  private headerTitle: Phaser.GameObjects.Text | null = null;
  private headerSubtitle: Phaser.GameObjects.Text | null = null;
  private fieldModeLabel: Phaser.GameObjects.Text | null = null;
  private disc: Phaser.GameObjects.Graphics | null = null;
  private aimGraphics: Phaser.GameObjects.Graphics | null = null;
  private statusText: Phaser.GameObjects.Text | null = null;
  private progressText: Phaser.GameObjects.Text | null = null;
  private timingLabel: Phaser.GameObjects.Text | null = null;
  private timingTrack: Phaser.GameObjects.Graphics | null = null;
  private timingMarker: Phaser.GameObjects.Rectangle | null = null;
  private timingSuccessZone: Phaser.GameObjects.Rectangle | null = null;
  private timingDifficultyText: Phaser.GameObjects.Text | null = null;
  private reducedMotion = false;
  private receiverRings: Phaser.GameObjects.Arc[] = [];
  private receiverSprites: Phaser.GameObjects.Sprite[] = [];

  public constructor() {
    super('RainbowDiscActivityScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
    if (!this.textures.exists(PITCH)) this.load.image(PITCH, '/art/disc/meadow.webp');
  }

  public create(data: RainbowDiscActivitySceneData = {}): void {
    this.reducedMotion = isReducedMotionEnabled();
    this.miniGameSession = readMiniGameSession(data);
    this.returnScene =
      this.miniGameSession?.returnTarget.sceneKey ?? data.returnScene ?? 'RainbowMeadowScene';
    this.mode =
      this.miniGameSession?.variantId === 'practice'
        ? 'practice'
        : this.miniGameSession?.variantId === 'match'
          ? 'match'
          : (data.mode ?? 'match');
    this.possession = 0;
    this.playerScore = 0;
    this.oppositionScore = 0;
    this.attackSequence = 0;
    this.defenceSequence = 0;
    this.practiceThrows = 0;
    this.practiceScore = 0;
    this.practiceStreak = 0;
    this.practiceDrill = this.mode === 'practice' ? 'menu' : 'target-range';
    this.practiceFailureReason = null;
    this.modeMenu = false;
    this.bestTargetRangeScore = 0;
    this.bestPassingStreak = 0;
    this.bestRainbowStreak = 0;
    this.phase = 'attack';
    this.opponentAdvance = 0;
    this.defenceAttackLane = 1;
    this.lastRenderedDefenceCueLane = null;
    this.selectedReceiver = 1;
    this.dragging = false;
    this.actionLocked = false;
    this.completed = false;
    this.timingPhase = 0;
    this.timingValue = 0.5;
    this.timingChallengeIndex = 0;
    this.assistance = 'standard';
    this.matchSetup = this.mode === 'match';
    this.dragStartPoint = null;

    this.cameras.main.setBackgroundColor('#6ead72');
    this.createBackdrop();
    this.createPlayerTexture();
    this.renderPossession();

    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerupoutside', this.cancelDrag, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.cancelDrag, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.keyboard?.on('keydown-UP', this.selectPreviousMatchLane, this);
    this.input.keyboard?.on('keydown-DOWN', this.selectNextMatchLane, this);
    this.input.keyboard?.on('keydown-W', this.selectPreviousMatchLane, this);
    this.input.keyboard?.on('keydown-S', this.selectNextMatchLane, this);
    this.input.keyboard?.on('keydown-LEFT', this.selectPreviousPracticeTarget, this);
    this.input.keyboard?.on('keydown-RIGHT', this.selectNextPracticeTarget, this);
    this.input.keyboard?.on('keydown-A', this.selectPreviousPracticeTarget, this);
    this.input.keyboard?.on('keydown-D', this.selectNextPracticeTarget, this);
    this.input.keyboard?.on('keydown-SPACE', this.keyboardThrow, this);
    this.input.keyboard?.on('keydown-ENTER', this.keyboardThrow, this);
    this.input.keyboard?.on('keydown', this.handlePracticeMenuKeyboard, this);
    this.input.keyboard?.on('keydown-ESC', this.leaveActivity, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', this.handlePointerMove, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.cancelDrag, this);
      this.input.off('pointerupoutside', this.cancelDrag, this);
      this.input.off('pointerup', this.handlePointerUp, this);
      this.input.keyboard?.off('keydown-UP', this.selectPreviousMatchLane, this);
      this.input.keyboard?.off('keydown-DOWN', this.selectNextMatchLane, this);
      this.input.keyboard?.off('keydown-W', this.selectPreviousMatchLane, this);
      this.input.keyboard?.off('keydown-S', this.selectNextMatchLane, this);
      this.input.keyboard?.off('keydown-LEFT', this.selectPreviousPracticeTarget, this);
      this.input.keyboard?.off('keydown-RIGHT', this.selectNextPracticeTarget, this);
      this.input.keyboard?.off('keydown-A', this.selectPreviousPracticeTarget, this);
      this.input.keyboard?.off('keydown-D', this.selectNextPracticeTarget, this);
      this.input.keyboard?.off('keydown-SPACE', this.keyboardThrow, this);
      this.input.keyboard?.off('keydown-ENTER', this.keyboardThrow, this);
      this.input.keyboard?.off('keydown', this.handlePracticeMenuKeyboard, this);
      this.input.keyboard?.off('keydown-ESC', this.leaveActivity, this);
      this.playLayer?.destroy(true);
      this.playLayer = null;
      this.headerTitle = null;
      this.headerSubtitle = null;
      this.fieldModeLabel = null;
      this.disc = null;
      this.aimGraphics = null;
      this.statusText = null;
      this.progressText = null;
      this.timingLabel = null;
      this.timingTrack = null;
      this.timingMarker = null;
      this.timingSuccessZone = null;
      this.timingDifficultyText = null;
      this.dragStartPoint = null;
      this.receiverRings = [];
      this.receiverSprites = [];
    });
  }

  public update(_time: number, delta: number): void {
    if (!this.isTimingActive()) {
      return;
    }

    const profile = this.currentTimingProfile();
    if (!this.diagnosticTimingPinned) {
      this.timingPhase += delta * profile.sweepSpeed;
      this.timingValue = (Math.sin(this.timingPhase) + 1) / 2;
    }
    this.timingMarker?.setX(TIMING_TRACK_LEFT + this.timingValue * TIMING_TRACK_WIDTH);
    this.updateTimingSuccessZone();
    this.refreshTimingMeterVisibility();
  }

  // Read-only diagnostics for proving lane choice, timing and score transitions
  // without bypassing the player's normal controls or mutating game state.
  public getDiagnosticMatchState(): {
    mode: string;
    phase: string;
    selectedReceiver: number;
    openLane: number | null;
    possession: number;
    playerScore: number;
    oppositionScore: number;
    actionLocked: boolean;
    timingActive: boolean;
    defenceCueLane: number | null;
    defenceCueRenderedLane: number | null;
    practiceThrows: number;
  } {
    return {
      mode: this.mode,
      phase: this.phase,
      selectedReceiver: this.selectedReceiver,
      openLane:
        this.mode === 'match' && this.phase === 'attack'
          ? rainbowDiscOpenLane(this.attackSequence, this.possession)
          : null,
      possession: this.possession,
      playerScore: this.playerScore,
      oppositionScore: this.oppositionScore,
      actionLocked: this.actionLocked,
      timingActive: this.isTimingActive(),
      // Expose the actual live, visible cue without scanning every Phaser object.
      defenceCueLane:
        this.phase === 'defence' && this.defenceCueRoute?.active && this.defenceCueRoute.visible
          ? this.defenceAttackLane
          : null,
      // Record which player-visible cue was actually drawn for this defence turn.
      // The 600ms graphic can expire before Playwright resumes after the throw.
      defenceCueRenderedLane: this.phase === 'defence' ? this.lastRenderedDefenceCueLane : null,
      practiceThrows: this.practiceThrows,
    };
  }

  public primeDiagnosticSuccessfulTiming(): void {
    if (!this.isTimingActive()) {
      throw new Error('Rainbow Disc timing is not active.');
    }

    const profile = this.currentTimingProfile();
    this.timingValue = profile.centre;
    this.timingPhase = Math.asin(Phaser.Math.Clamp(profile.centre * 2 - 1, -1, 1));
    this.diagnosticTimingPinned = true;
    this.timingMarker?.setX(TIMING_TRACK_LEFT + this.timingValue * TIMING_TRACK_WIDTH);
    this.updateTimingSuccessZone();
  }

  private createBackdrop(): void {
    if (this.textures.exists(PITCH)) {
      this.add.image(640, 360, PITCH).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    }
    const panel = this.add.graphics().setName('rainbow-disc-activity:panel');
    panel.fillStyle(0xfffbf1).lineStyle(4, 0x744980);
    panel.fillRoundedRect(234, 12, 812, 102, 32);
    panel.strokeRoundedRect(234, 12, 812, 102, 32);
    panel.fillRoundedRect(60, 581, 1160, 109, 30);
    panel.strokeRoundedRect(60, 581, 1160, 109, 30);

    this.headerTitle = this.add
      .text(GAME_WIDTH / 2, 44, '', {
        color: '#5f496d',
        fontFamily: UI_FONT,
        fontSize: '32px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:header-title');

    this.headerSubtitle = this.add
      .text(GAME_WIDTH / 2, 83, '', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 780 },
      })
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:header-subtitle');

    const field = this.add.graphics().setName('rainbow-disc-activity:field');
    field.fillStyle(0x96dba0, 0.55);
    field.lineStyle(4, 0xfff7d7, 0.98);
    field.fillRoundedRect(
      FIELD_LEFT,
      FIELD_TOP,
      FIELD_RIGHT - FIELD_LEFT,
      FIELD_BOTTOM - FIELD_TOP,
      30,
    );
    field.strokeRoundedRect(
      FIELD_LEFT,
      FIELD_TOP,
      FIELD_RIGHT - FIELD_LEFT,
      FIELD_BOTTOM - FIELD_TOP,
      30,
    );

    const markings = this.add.graphics().setName('rainbow-disc-activity:field-markings');
    markings.lineStyle(4, 0xf8f0c9, 0.48);
    markings.lineBetween(315, FIELD_TOP + 22, 315, FIELD_BOTTOM - 22);
    markings.lineBetween(975, FIELD_TOP + 22, 975, FIELD_BOTTOM - 22);
    markings.lineStyle(5, 0xf8e8ab, 0.7);
    markings.lineBetween(1090, FIELD_TOP + 22, 1090, FIELD_BOTTOM - 22);

    markings.lineStyle(4, 0xffffff, 0.36);
    markings.strokeCircle(640, 360, 96);
    markings.lineBetween(640, FIELD_TOP + 20, 640, FIELD_BOTTOM - 20);
    markings.fillStyle(0xffffff, 0.68).fillCircle(640, 360, 7);

    this.fieldModeLabel = this.add
      .text(1140, 154, '', {
        color: '#405231',
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:field-mode-label');

    const progressCard = this.add.graphics();
    progressCard.fillStyle(0xf4ead8, 1);
    progressCard.fillRoundedRect(94, 115, 340, 32, 16);
    this.progressText = this.add
      .text(264, 131, '', {
        color: '#5f496d',
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:scoreline');

    const statusCard = this.add.graphics();
    statusCard.fillStyle(0xf4ead8, 1);
    statusCard.fillRoundedRect(330, 596, 620, 42, 18);
    this.statusText = this.add
      .text(640, 617, '', {
        color: '#5f496d',
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 580 },
      })
      .setOrigin(0.5);

    this.createTimingMeter();
    this.createButton(165, 617, 180, 'Modes', () => this.returnToCurrentModeMenu(), 'modes');
    this.createButton(1090, 617, 210, this.backLabel(), () => this.leaveActivity(), 'back');
    this.refreshModeChrome();
  }

  private createTimingMeter(): void {
    this.timingLabel = this.add
      .text(435, 660, 'Throw inside the box', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5)
      .setName('rainbow-disc-activity:timing-label');

    this.timingTrack = this.add.graphics().setName('rainbow-disc-activity:timing-track');
    this.timingTrack.fillStyle(0xd8cfc0, 1);
    this.timingTrack.lineStyle(2, 0x9b8977, 0.65);
    this.timingTrack.fillRoundedRect(TIMING_TRACK_LEFT, 649, TIMING_TRACK_WIDTH, 22, 11);
    this.timingTrack.strokeRoundedRect(TIMING_TRACK_LEFT, 649, TIMING_TRACK_WIDTH, 22, 11);

    this.timingSuccessZone = this.add
      .rectangle(TIMING_TRACK_LEFT, 660, 120, 14, 0x9fd394, 0.95)
      .setStrokeStyle(3, 0x225848)
      .setName('rainbow-disc-activity:timing-success-zone');

    this.timingMarker = this.add
      .rectangle(TIMING_TRACK_LEFT, 660, 8, 34, 0x6f4d80, 1)
      .setName('rainbow-disc-activity:timing-marker');

    this.timingDifficultyText = this.add
      .text(832, 660, '', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setName('rainbow-disc-activity:timing-difficulty');

    this.updateTimingSuccessZone();
  }

  private createPlayerTexture(): void {
    const saveService = getBrowserSaveService();
    const loadedSave = saveService.load();
    const appearance = loadedSave
      ? parseUnicornAppearance(loadedSave.profile.appearance)
      : this.miniGameSession?.sideEffectPolicy === 'sandbox'
        ? DEFAULT_UNICORN_APPEARANCE
        : parseUnicornAppearance(saveService.createNewGame().profile.appearance);
    createUnicornAppearanceTexture(this, PLAYER_TEXTURE_KEY, appearance);
  }

  private renderPossession(): void {
    this.playLayer?.destroy(true);
    this.disc = null;
    this.aimGraphics = null;
    this.defenceCueRoute = null;
    this.playLayer = this.add.container(0, 0).setDepth(10);
    this.receiverRings = [];
    this.receiverSprites = [];
    this.dragging = false;
    this.dragStartPoint = null;
    this.actionLocked = false;
    this.selectedReceiver = Phaser.Math.Clamp(this.selectedReceiver, 0, RECEIVER_Y.length - 1);
    this.refreshTimingMeterVisibility();

    if (
      this.modeMenu ||
      this.completed ||
      (this.mode === 'match' ? this.matchSetup : this.practiceDrill === 'menu')
    ) {
      const card = this.add.graphics();
      const tall = this.mode === 'practice' && !this.modeMenu && !this.completed;
      const y = tall ? 146 : 165;
      const h = tall ? 430 : 376;
      card.fillStyle(0x492551, 0.2).fillRoundedRect(232, y + 7, 816, h, 36);
      card.fillStyle(0xfff9ec, 0.98).fillRoundedRect(232, y, 816, h, 36);
      card.lineStyle(4, 0x765081).strokeRoundedRect(232, y, 816, h, 36);
      this.playLayer.add(card);
    }

    if (this.modeMenu) {
      this.renderModeMenu();
      return;
    }

    if (this.completed) {
      this.headerSubtitle?.setText(
        'Play again or change the challenge. Your practice bests last for this visit.',
      );
      this.renderResult();
      return;
    }

    if (this.mode === 'match' && this.matchSetup) {
      this.refreshModeChrome();
      this.renderMatchSetup();
      return;
    }

    if (this.isTimingActive()) {
      this.createButton(
        200,
        512,
        176,
        'Throw',
        () => this.keyboardThrow(),
        'throw',
        this.playLayer,
      );
      this.headerSubtitle?.setText(
        'Tap a target, then Throw when the bar is inside the box. Or drag the disc and let go.',
      );
    } else if (this.phase === 'defence') {
      this.headerSubtitle?.setText('Watch the pass line, then tap the receiver to block it.');
    } else {
      this.refreshModeChrome();
    }

    if (this.mode === 'practice') {
      if (this.practiceDrill === 'menu') {
        this.renderPracticeMenu();
      } else if (this.practiceDrill === 'passing-drill') {
        this.renderPassingDrillRound();
      } else if (this.practiceDrill === 'rainbow-streak') {
        this.renderRainbowStreakRound();
      } else {
        this.renderPracticeRound();
      }
      return;
    }

    if (this.phase === 'defence') {
      this.renderDefencePhase();
      return;
    }

    const throwOrigin = this.throwOrigin();
    const targetX = TARGET_X[this.possession] ?? TARGET_X[0];
    const openLane = rainbowDiscOpenLane(this.attackSequence, this.possession);

    const thrower = this.add
      .sprite(throwOrigin.x - 28, throwOrigin.y, PLAYER_TEXTURE_KEY)
      .setDisplaySize(ACTIVITY_THROWER_SIZE.width, ACTIVITY_THROWER_SIZE.height)
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:thrower');
    this.playLayer.add(thrower);

    RECEIVER_Y.forEach((receiverY, index) => {
      const appearance =
        RAINBOW_DISC_PLAYER_APPEARANCES[
          (index + this.possession + 1) % RAINBOW_DISC_PLAYER_APPEARANCES.length
        ];
      const receiver = createResidentAppearanceSprite(
        this,
        `rainbow-disc-activity:receiver:${this.possession}:${index}`,
        `rainbow-disc-activity:receiver:${index}`,
        appearance,
      )
        .setPosition(targetX, receiverY)
        .setOrigin(ACTIVITY_RESIDENT_BODY_ORIGIN.x, ACTIVITY_RESIDENT_BODY_ORIGIN.y)
        .setScale(ACTIVITY_RESIDENT_SCALE)
        .setInteractive({ useHandCursor: true });
      receiver.on('pointerdown', () => this.selectReceiver(index));
      this.receiverSprites.push(receiver);

      const marked = index !== openLane;
      const ring = this.add
        .circle(
          targetX,
          receiverY,
          55,
          marked ? 0xf2b4c2 : 0xfff4b8,
          index === this.selectedReceiver ? 0.2 : 0.05,
        )
        .setStrokeStyle(
          4,
          index === this.selectedReceiver ? 0xf4c96b : marked ? 0xd9899f : 0xc9b55f,
          index === this.selectedReceiver ? 0.94 : 0.48,
        )
        .setName(`rainbow-disc-activity:receiver-ring:${index}`);
      this.receiverRings.push(ring);
      this.playLayer?.add([ring, receiver]);
      this.addLaneBadge(targetX, receiverY, index, marked);

      if (marked) {
        const defenderPoint = this.defenderPoint(index);
        const defenderX = defenderPoint.x;
        const defenderY = defenderPoint.y;
        const defenderAppearance =
          RAINBOW_DISC_PLAYER_APPEARANCES[(index + 3) % RAINBOW_DISC_PLAYER_APPEARANCES.length];
        const defenderHalo = this.add
          .circle(defenderX, defenderY, 42, 0xe38da7, 0.14)
          .setStrokeStyle(3, 0xd37894, 0.78)
          .setName(`rainbow-disc-activity:defender-halo:${index}`);
        const defender = createResidentAppearanceSprite(
          this,
          `rainbow-disc-activity:defender:${this.possession}:${index}`,
          `rainbow-disc-activity:defender:${index}`,
          defenderAppearance,
        )
          .setPosition(defenderX, defenderY)
          .setOrigin(
            ACTIVITY_FLIPPED_RESIDENT_BODY_ORIGIN.x,
            ACTIVITY_FLIPPED_RESIDENT_BODY_ORIGIN.y,
          )
          .setScale(ACTIVITY_RESIDENT_SCALE)
          .setFlipX(true);
        this.playLayer?.add([defenderHalo, defender]);
      }
    });

    this.aimGraphics = this.add.graphics().setName('rainbow-disc-activity:aim-line').setDepth(25);
    this.playLayer.add(this.aimGraphics);

    this.disc = createRainbowDiscRing(
      this,
      'rainbow-disc-activity:disc',
      throwOrigin.x,
      throwOrigin.y,
      18,
      7,
    )
      .setScale(1, 0.62)
      .setDepth(30);
    this.disc.on('pointerdown', () => {
      if (!this.actionLocked) {
        this.dragging = true;
        this.dragStartPoint = this.throwOrigin();
      }
    });
    this.playLayer.add(this.disc);

    this.statusText?.setText(
      this.possession === PASS_COUNT - 1
        ? 'Final pass: find the open lane and reach the end zone.'
        : `Pass ${this.possession + 1} of ${PASS_COUNT}: two lanes are marked — find the open receiver.`,
    );
    this.progressText?.setText(this.matchScoreLabel());
    this.refreshReceiverSelection();
  }

  private addLaneBadge(targetX: number, receiverY: number, index: number, marked: boolean): void {
    const badge = this.add
      .text(targetX + 64, receiverY, marked ? 'Marked' : 'Open', {
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: marked ? '#80375c' : '#145847',
        padding: { x: 8, y: 14 },
      })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.selectReceiver(index))
      .setName('rainbow-disc-activity:lane-' + index);
    this.playLayer?.add(badge);
  }

  private renderDefencePhase(): void {
    const opponentThrowerX = 390;
    const opponentReceiverX = 920;

    const yourDefender = this.add
      .sprite(610, 370, PLAYER_TEXTURE_KEY)
      .setDisplaySize(ACTIVITY_THROWER_SIZE.width, ACTIVITY_THROWER_SIZE.height)
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:defence-player');
    this.playLayer?.add(yourDefender);

    const opponentThrower = createResidentAppearanceSprite(
      this,
      'rainbow-disc-activity:opponent-thrower',
      'rainbow-disc-activity:opponent-thrower',
      RAINBOW_DISC_PLAYER_APPEARANCES[4],
    )
      .setPosition(opponentThrowerX, 370)
      .setOrigin(ACTIVITY_RESIDENT_BODY_ORIGIN.x, ACTIVITY_RESIDENT_BODY_ORIGIN.y)
      .setScale(ACTIVITY_RESIDENT_SCALE)
      .setFlipX(false);
    this.playLayer?.add(opponentThrower);

    RECEIVER_Y.forEach((receiverY, index) => {
      const appearance =
        RAINBOW_DISC_PLAYER_APPEARANCES[(index + 2) % RAINBOW_DISC_PLAYER_APPEARANCES.length];
      const attacker = createResidentAppearanceSprite(
        this,
        `rainbow-disc-activity:opponent-receiver:${index}`,
        `rainbow-disc-activity:opponent-receiver:${index}`,
        appearance,
      )
        .setPosition(opponentReceiverX, receiverY)
        .setOrigin(ACTIVITY_RESIDENT_BODY_ORIGIN.x, ACTIVITY_RESIDENT_BODY_ORIGIN.y)
        .setScale(ACTIVITY_RESIDENT_SCALE)
        .setInteractive({ useHandCursor: true });
      attacker.on('pointerdown', () => this.resolveDefenceChoice(index));

      const ring = this.add
        .circle(
          opponentReceiverX,
          receiverY,
          55,
          0xb9d9ef,
          index === this.selectedReceiver ? 0.2 : 0.05,
        )
        .setStrokeStyle(
          4,
          index === this.selectedReceiver ? 0x6f95cb : 0x8cb7d7,
          index === this.selectedReceiver ? 0.95 : 0.5,
        )
        .setName(`rainbow-disc-activity:receiver-ring:${index}`);
      this.receiverRings.push(ring);
      this.receiverSprites.push(attacker);
      this.playLayer?.add([ring, attacker]);
    });

    this.disc = createRainbowDiscRing(
      this,
      'rainbow-disc-activity:disc',
      opponentThrowerX + 35,
      330,
      18,
      7,
    )
      .setScale(1, 0.62)
      .setDepth(30);
    this.playLayer?.add(this.disc);

    const cue = rainbowDiscDefenceCueProfile(this.assistance);
    const cueY = RECEIVER_Y[this.defenceAttackLane] ?? RECEIVER_Y[1];
    const routeStartX = opponentThrowerX + 55;
    const routeTargetX = opponentReceiverX - 72;
    const routeEndX = Phaser.Math.Linear(routeStartX, routeTargetX, cue.routeReach);
    const routeEndY = Phaser.Math.Linear(370, cueY, cue.routeReach);
    const route = this.add
      .graphics()
      .setName(`rainbow-disc-activity:defence-read-cue:${this.defenceAttackLane}`)
      .setDepth(18);
    route.lineStyle(12, 0x253752, cue.routeAlpha);
    route.lineBetween(routeStartX, 370, routeEndX, routeEndY);
    route.lineStyle(6, 0xf9ffff, cue.routeAlpha);
    route.lineBetween(routeStartX, 370, routeEndX, routeEndY);
    this.playLayer?.add(route);
    this.defenceCueRoute = route;
    this.lastRenderedDefenceCueLane = this.defenceAttackLane;

    const intendedReceiver = this.receiverSprites[this.defenceAttackLane];
    if (intendedReceiver && !this.reducedMotion) {
      this.tweens.add({
        targets: intendedReceiver,
        x: intendedReceiver.x - cue.receiverCutPx,
        duration: Math.max(120, Math.round(cue.durationMs * 0.38)),
        yoyo: true,
        ease: 'Sine.InOut',
      });
    }

    if (cue.ringPulse && !this.reducedMotion) {
      const intendedRing = this.receiverRings[this.defenceAttackLane];
      if (intendedRing) {
        this.tweens.add({
          targets: intendedRing,
          alpha: { from: 0.55, to: 1 },
          duration: Math.max(140, Math.round(cue.durationMs * 0.32)),
          yoyo: true,
          repeat: 1,
          ease: 'Sine.InOut',
        });
      }
    }

    this.actionLocked = true;
    this.statusText?.setText('Defend! Watch the line. Which lane will they use?');
    this.progressText?.setText(`${this.matchScoreLabel()} · Attack ${this.opponentAdvance + 1}/2`);
    this.refreshReceiverSelection();

    this.time.delayedCall(cue.durationMs, () => {
      if (this.assistance !== 'gentle' && !this.reducedMotion) route.destroy();
      if (this.defenceCueRoute === route) this.defenceCueRoute = null;
      if (this.completed || this.phase !== 'defence') {
        return;
      }
      this.actionLocked = false;
      this.statusText?.setText('Your turn! Tap a receiver or use ↑/↓ then Space.');
    });
  }

  private refreshModeChrome(): void {
    this.headerTitle?.setText(this.mode === 'practice' ? 'Rainbow Disc Practice' : 'Rainbow Disc');
    this.headerSubtitle?.setText(
      this.mode === 'practice'
        ? 'Choose a drill: target throwing, open-lane passing or a sudden-death Rainbow Streak.'
        : 'First to 2 goals. Build a three-catch chain, read the defenders and protect the disc.',
    );
    this.fieldModeLabel?.setText(this.mode === 'practice' ? 'PRACTICE' : 'END\nZONE');
  }

  private returnToCurrentModeMenu(): void {
    if (this.actionLocked) {
      return;
    }

    this.modeMenu = false;
    this.completed = false;
    this.dragging = false;
    this.practiceFailureReason = null;
    this.refreshModeChrome();

    if (this.mode === 'practice') {
      this.returnToPracticeMenu();
      return;
    }

    this.matchSetup = true;
    this.resetMatchState();
    this.renderPossession();
  }

  private openModeMenu(): void {
    if (this.actionLocked) {
      return;
    }

    this.modeMenu = true;
    this.completed = false;
    this.actionLocked = false;
    this.dragging = false;
    this.headerTitle?.setText('Rainbow Disc');
    this.headerSubtitle?.setText('Choose how you want to play.');
    this.fieldModeLabel?.setText('PLAY');
    this.renderPossession();
  }

  private renderModeMenu(): void {
    this.statusText?.setText('Choose a match or one of three practice drills.');
    this.progressText?.setText('RAINBOW DISC · Match or Practice');

    const title = this.add
      .text(640, 220, 'Match or Practice?', {
        color: '#5f496d',
        fontFamily: UI_FONT,
        fontSize: '30px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:mode-menu-title');
    this.playLayer?.add(title);

    this.createButton(
      470,
      350,
      280,
      'Match · First to 2',
      () => this.selectGameMode('match'),
      'mode-match',
      this.playLayer,
    );
    this.createButton(
      810,
      350,
      280,
      'Practice · 3 drills',
      () => this.selectGameMode('practice'),
      'mode-practice',
      this.playLayer,
    );

    const help = this.add
      .text(
        640,
        430,
        'Modes keeps you inside Rainbow Disc. Back exits to the Meadow or Just Games.',
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 760 },
        },
      )
      .setOrigin(0.5);
    this.playLayer?.add(help);
  }

  private selectGameMode(mode: 'match' | 'practice'): void {
    this.mode = mode;
    this.modeMenu = false;
    this.practiceFailureReason = null;
    this.refreshModeChrome();

    if (mode === 'match') {
      this.matchSetup = true;
      this.resetMatchState();
      this.renderPossession();
      return;
    }

    this.practiceDrill = 'menu';
    this.practiceThrows = 0;
    this.practiceScore = 0;
    this.practiceStreak = 0;
    this.selectedReceiver = 1;
    this.completed = false;
    this.actionLocked = false;
    this.timingPhase = 0;
    this.timingChallengeIndex = 0;
    this.renderPossession();
  }

  private renderMatchSetup(): void {
    this.statusText?.setText(
      'Choose how much throw help you want. You can change it after the match.',
    );
    this.progressText?.setText('MATCH · First to 2 goals');

    const title = this.add
      .text(640, 215, 'Choose your throw help', {
        color: '#5f496d',
        fontFamily: UI_FONT,
        fontSize: '28px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:match-setup-title');
    this.playLayer?.add(title);

    const copy = this.add
      .text(
        640,
        260,
        'Gentle gives you more time. Standard is the normal game. Challenge is quicker and tighter.',
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 820 },
        },
      )
      .setOrigin(0.5);
    this.playLayer?.add(copy);

    this.createButton(
      390,
      365,
      220,
      '1 · Gentle',
      () => this.startMatch('gentle'),
      'match-assistance-gentle',
      this.playLayer,
    );
    this.createButton(
      640,
      365,
      220,
      '2 · Standard',
      () => this.startMatch('standard'),
      'match-assistance-standard',
      this.playLayer,
    );
    this.createButton(
      890,
      365,
      220,
      '3 · Challenge',
      () => this.startMatch('challenge'),
      'match-assistance-challenge',
      this.playLayer,
    );

    this.createButton(
      1080,
      205,
      220,
      'Match / Practice',
      () => this.openModeMenu(),
      'switch-mode-branch',
      this.playLayer,
    );

    const help = this.add
      .text(640, 440, 'Tap a level, or press 1, 2 or 3.', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.playLayer?.add(help);
  }

  private startMatch(level: RainbowDiscAssistanceLevel): void {
    this.assistance = level;
    this.matchSetup = false;
    this.resetMatchState();
    this.renderPossession();
  }

  private renderPracticeMenu(): void {
    const assistance = getRainbowDiscAssistanceProfile(this.assistance);
    this.statusText?.setText(`Pick a drill. Throw help is set to ${assistance.title}.`);
    this.progressText?.setText('PRACTICE · Choose a drill');

    const title = this.add
      .text(640, 176, 'Choose a practice drill', {
        color: '#5f496d',
        fontFamily: UI_FONT,
        fontSize: '26px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:practice-menu-title');
    this.playLayer?.add(title);

    this.createButton(
      1080,
      176,
      220,
      'Match / Practice',
      () => this.openModeMenu(),
      'switch-mode-branch',
      this.playLayer,
    );

    const assistanceLabel = this.add
      .text(325, 236, 'Throw help', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.playLayer?.add(assistanceLabel);

    for (const [level, x, key] of [
      ['gentle', 470, 'G'],
      ['standard', 650, 'S'],
      ['challenge', 830, 'C'],
    ] as const) {
      const profile = getRainbowDiscAssistanceProfile(level);
      this.createButton(
        x,
        236,
        160,
        `${this.assistance === level ? '✓ ' : ''}${key} · ${profile.title}`,
        () => this.setPracticeAssistance(level),
        `practice-assistance-${level}`,
        this.playLayer,
      );
    }

    this.createButton(
      640,
      320,
      620,
      `1 · Target Range — 5 throws · Best ${this.bestTargetRangeScore}`,
      () => this.startPracticeDrill('target-range'),
      'practice-target-range',
      this.playLayer,
    );
    this.createButton(
      640,
      410,
      620,
      `2 · Passing Drill — 6 passes · Best ${this.bestPassingStreak}`,
      () => this.startPracticeDrill('passing-drill'),
      'practice-passing-drill',
      this.playLayer,
    );
    this.createButton(
      640,
      500,
      620,
      `3 · Rainbow Streak — sudden death · Best ${this.bestRainbowStreak}`,
      () => this.startPracticeDrill('rainbow-streak'),
      'practice-rainbow-streak',
      this.playLayer,
    );

    const help = this.add
      .text(640, 554, '1/2/3 choose a drill · G/S/C changes help · Streak ends on any miss.', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.playLayer?.add(help);
  }

  private startPracticeDrill(drill: Exclude<RainbowDiscPracticeDrill, 'menu'>): void {
    this.practiceDrill = drill;
    this.practiceThrows = 0;
    this.practiceScore = 0;
    this.practiceStreak = 0;
    this.practiceFailureReason = null;
    this.selectedReceiver = 1;
    this.completed = false;
    this.actionLocked = false;
    this.timingPhase = 0;
    this.timingChallengeIndex = 0;
    this.renderPossession();
  }

  private renderPassingDrillRound(): void {
    const throwOrigin = this.throwOrigin();
    const targetX = 900;
    const openLane = rainbowDiscOpenLane(this.practiceThrows, this.practiceThrows % 3);

    const thrower = this.add
      .sprite(throwOrigin.x - 28, throwOrigin.y, PLAYER_TEXTURE_KEY)
      .setDisplaySize(ACTIVITY_THROWER_SIZE.width, ACTIVITY_THROWER_SIZE.height)
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:thrower');
    this.playLayer?.add(thrower);

    RECEIVER_Y.forEach((receiverY, index) => {
      const appearance =
        RAINBOW_DISC_PLAYER_APPEARANCES[(index + 1) % RAINBOW_DISC_PLAYER_APPEARANCES.length];
      const receiver = createResidentAppearanceSprite(
        this,
        `rainbow-disc-practice:receiver:${this.practiceThrows}:${index}`,
        `rainbow-disc-activity:receiver:${index}`,
        appearance,
      )
        .setPosition(targetX, receiverY)
        .setOrigin(ACTIVITY_RESIDENT_BODY_ORIGIN.x, ACTIVITY_RESIDENT_BODY_ORIGIN.y)
        .setScale(ACTIVITY_RESIDENT_SCALE)
        .setInteractive({ useHandCursor: true });
      receiver.on('pointerdown', () => this.selectReceiver(index));
      this.receiverSprites.push(receiver);

      const marked = index !== openLane;
      const ring = this.add
        .circle(
          targetX,
          receiverY,
          55,
          marked ? 0xf2b4c2 : 0xfff4b8,
          index === this.selectedReceiver ? 0.2 : 0.05,
        )
        .setStrokeStyle(
          4,
          index === this.selectedReceiver ? 0xf4c96b : marked ? 0xd9899f : 0xc9b55f,
          index === this.selectedReceiver ? 0.94 : 0.5,
        )
        .setName(`rainbow-disc-activity:receiver-ring:${index}`);
      this.receiverRings.push(ring);
      this.playLayer?.add([ring, receiver]);
      this.addLaneBadge(targetX, receiverY, index, marked);

      if (marked) {
        const defenderPoint = this.defenderPoint(index);
        const defender = createResidentAppearanceSprite(
          this,
          `rainbow-disc-practice:defender:${this.practiceThrows}:${index}`,
          `rainbow-disc-activity:defender:${index}`,
          RAINBOW_DISC_PLAYER_APPEARANCES[(index + 3) % RAINBOW_DISC_PLAYER_APPEARANCES.length],
        )
          .setPosition(defenderPoint.x, defenderPoint.y)
          .setOrigin(
            ACTIVITY_FLIPPED_RESIDENT_BODY_ORIGIN.x,
            ACTIVITY_FLIPPED_RESIDENT_BODY_ORIGIN.y,
          )
          .setScale(ACTIVITY_RESIDENT_SCALE)
          .setFlipX(true);
        this.playLayer?.add(defender);
      }
    });

    this.aimGraphics = this.add.graphics().setName('rainbow-disc-activity:aim-line').setDepth(25);
    this.playLayer?.add(this.aimGraphics);
    this.disc = createRainbowDiscRing(
      this,
      'rainbow-disc-activity:disc',
      throwOrigin.x,
      throwOrigin.y,
      18,
      7,
    )
      .setScale(1, 0.62)
      .setDepth(30);
    this.disc.on('pointerdown', () => {
      if (!this.actionLocked) {
        this.dragging = true;
        this.dragStartPoint = this.throwOrigin();
      }
    });
    this.playLayer?.add(this.disc);

    this.statusText?.setText(
      `Pass ${this.practiceThrows + 1} of ${RAINBOW_DISC_PASSING_DRILL_ROUNDS}: select Open and throw inside the box.`,
    );
    this.progressText?.setText(
      `Passing · Score ${this.practiceScore}/${RAINBOW_DISC_PASSING_DRILL_ROUNDS} · Streak ${this.practiceStreak} · Best ${this.bestPassingStreak}`,
    );
    this.refreshReceiverSelection();
  }

  private renderRainbowStreakRound(): void {
    const throwOrigin = this.throwOrigin();
    const calledTarget = rainbowDiscStreakTarget(this.practiceThrows);

    const thrower = this.add
      .sprite(throwOrigin.x - 28, throwOrigin.y, PLAYER_TEXTURE_KEY)
      .setDisplaySize(ACTIVITY_THROWER_SIZE.width, ACTIVITY_THROWER_SIZE.height)
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:thrower');
    this.playLayer?.add(thrower);

    const targets = this.add
      .graphics()
      .setName('rainbow-disc-activity:practice-targets')
      .setDepth(16);
    this.playLayer?.add(targets);

    targets.lineStyle(4, 0xf4edc4, 0.55);
    targets.lineBetween(
      PRACTICE_TARGETS[0].x - 105,
      PRACTICE_TARGET_BASE_Y,
      PRACTICE_TARGETS[PRACTICE_TARGETS.length - 1].x + 105,
      PRACTICE_TARGET_BASE_Y,
    );

    PRACTICE_TARGETS.forEach((target, index) => {
      targets.lineStyle(8, 0x7d5b44, 0.9);
      targets.lineBetween(target.x, target.y + target.radius, target.x, PRACTICE_TARGET_BASE_Y);
      drawRainbowTarget(targets, target.x, target.y, target.radius, 9);
      targets.fillStyle(index === calledTarget ? 0xffffff : 0xffefae, 0.95);
      targets.fillCircle(target.x, target.y, Math.max(7, target.radius * 0.16));

      const selector = this.add
        .circle(
          target.x,
          target.y,
          target.radius + 14,
          index === calledTarget ? 0xc9f4ff : 0xfff4b8,
          index === this.selectedReceiver ? 0.16 : index === calledTarget ? 0.1 : 0,
        )
        .setStrokeStyle(
          index === calledTarget ? 6 : 4,
          index === this.selectedReceiver ? 0xf4c96b : index === calledTarget ? 0x69bddd : 0xc9b55f,
          index === calledTarget || index === this.selectedReceiver ? 0.95 : 0.18,
        )
        .setInteractive({ useHandCursor: true })
        .setName(`rainbow-disc-activity:receiver-ring:${index}`);
      selector.on('pointerdown', () => this.selectReceiver(index));
      this.receiverRings.push(selector);
      this.playLayer?.add(selector);

      const label = this.add
        .text(
          target.x,
          PRACTICE_TARGET_BASE_Y + 22,
          index === calledTarget ? `★ ${target.label.toUpperCase()}` : target.label,
          {
            color: '#5f496d',
            fontFamily: UI_FONT,
            fontSize: '16px',
            fontStyle: 'bold',
            align: 'center',
          },
        )
        .setOrigin(0.5);
      this.playLayer?.add(label);
    });

    this.aimGraphics = this.add.graphics().setName('rainbow-disc-activity:aim-line').setDepth(25);
    this.playLayer?.add(this.aimGraphics);
    this.disc = createRainbowDiscRing(
      this,
      'rainbow-disc-activity:disc',
      throwOrigin.x,
      throwOrigin.y,
      18,
      7,
    )
      .setScale(1, 0.62)
      .setDepth(30);
    this.disc.on('pointerdown', () => {
      if (!this.actionLocked) {
        this.dragging = true;
        this.dragStartPoint = this.throwOrigin();
      }
    });
    this.playLayer?.add(this.disc);

    const called = PRACTICE_TARGETS[calledTarget] ?? PRACTICE_TARGETS[1];
    this.statusText?.setText(
      `Throw ${this.practiceThrows + 1} of ${RAINBOW_DISC_STREAK_THROWS}: hit ★ ${called.label}. Wrong target or miss ends the run.`,
    );
    this.progressText?.setText(
      `Rainbow Streak · Hits ${this.practiceScore} · Streak ${this.practiceStreak} · Best ${this.bestRainbowStreak}`,
    );
    this.refreshReceiverSelection();
  }

  private renderPracticeRound(): void {
    const throwOrigin = this.throwOrigin();

    const thrower = this.add
      .sprite(throwOrigin.x - 28, throwOrigin.y, PLAYER_TEXTURE_KEY)
      .setDisplaySize(ACTIVITY_THROWER_SIZE.width, ACTIVITY_THROWER_SIZE.height)
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:thrower');
    this.playLayer?.add(thrower);

    const targets = this.add
      .graphics()
      .setName('rainbow-disc-activity:practice-targets')
      .setDepth(16);
    this.playLayer?.add(targets);

    targets.lineStyle(4, 0xf4edc4, 0.55);
    targets.lineBetween(
      PRACTICE_TARGETS[0].x - 105,
      PRACTICE_TARGET_BASE_Y,
      PRACTICE_TARGETS[PRACTICE_TARGETS.length - 1].x + 105,
      PRACTICE_TARGET_BASE_Y,
    );

    PRACTICE_TARGETS.forEach((target, index) => {
      targets.lineStyle(8, 0x7d5b44, 0.9);
      targets.lineBetween(target.x, target.y + target.radius, target.x, PRACTICE_TARGET_BASE_Y);
      drawRainbowTarget(targets, target.x, target.y, target.radius, 9);
      targets.fillStyle(0xffefae, 0.92);
      targets.fillCircle(target.x, target.y, Math.max(7, target.radius * 0.16));

      const selector = this.add
        .circle(
          target.x,
          target.y,
          target.radius + 14,
          0xfff4b8,
          index === this.selectedReceiver ? 0.12 : 0,
        )
        .setStrokeStyle(4, 0xf4c96b, index === this.selectedReceiver ? 0.88 : 0.12)
        .setInteractive({ useHandCursor: true })
        .setName(`rainbow-disc-activity:receiver-ring:${index}`);
      selector.on('pointerdown', () => this.selectReceiver(index));
      this.receiverRings.push(selector);
      this.playLayer?.add(selector);

      const points = this.add
        .text(target.x, PRACTICE_TARGET_BASE_Y + 22, `${target.points} pt • ${target.label}`, {
          color: '#5f496d',
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
        })
        .setOrigin(0.5);
      this.playLayer?.add(points);
    });

    this.aimGraphics = this.add.graphics().setName('rainbow-disc-activity:aim-line').setDepth(25);
    this.playLayer?.add(this.aimGraphics);

    this.disc = createRainbowDiscRing(
      this,
      'rainbow-disc-activity:disc',
      throwOrigin.x,
      throwOrigin.y,
      18,
      7,
    )
      .setScale(1, 0.62)
      .setDepth(30);
    this.disc.on('pointerdown', () => {
      if (!this.actionLocked) {
        this.dragging = true;
        this.dragStartPoint = this.throwOrigin();
      }
    });
    this.playLayer?.add(this.disc);

    const selected = PRACTICE_TARGETS[this.selectedReceiver] ?? PRACTICE_TARGETS[1];
    this.statusText?.setText(
      `Throw ${this.practiceThrows + 1} of ${RAINBOW_DISC_TARGET_RANGE_THROWS}: ${selected.label} target — ${selected.points} point${selected.points === 1 ? '' : 's'}.`,
    );
    this.progressText?.setText(
      `Practice: ${this.practiceThrows}/${RAINBOW_DISC_TARGET_RANGE_THROWS} • Score: ${this.practiceScore}`,
    );
    this.refreshReceiverSelection();
    this.updateTimingSuccessZone();
  }

  private renderResult(): void {
    if (this.mode === 'practice') {
      this.statusText?.setText(
        this.practiceDrill === 'rainbow-streak' && this.practiceFailureReason
          ? this.practiceFailureReason === 'wrong-target'
            ? 'Wrong target — streak over.'
            : 'Missed timing — streak over.'
          : 'Practice complete!',
      );
      this.progressText?.setText(this.practiceResultProgress());
    } else {
      this.statusText?.setText(
        this.playerScore > this.oppositionScore ? 'You win the Rainbow Disc match!' : 'Good match!',
      );
      this.progressText?.setText(this.matchScoreLabel());
    }

    const burst = this.add.graphics().setName('rainbow-disc-activity:score-burst');
    for (let index = 0; index < 12; index += 1) {
      const angle = (Math.PI * 2 * index) / 12;
      const colour = [0xf19fbd, 0xffdc7d, 0x86cae0, 0xb9a0df][index % 4];
      burst.fillStyle(colour, 0.94);
      burst.fillCircle(
        (index < 6 ? 304 : 976) + Math.cos(angle * 2) * 26,
        268 + Math.sin(angle * 2) * 46,
        7,
      );
    }

    const title = this.add
      .text(
        GAME_WIDTH / 2,
        300,
        this.mode === 'practice'
          ? this.practiceDrill === 'rainbow-streak' && this.practiceFailureReason
            ? 'STREAK OVER'
            : 'PRACTICE COMPLETE!'
          : this.playerScore > this.oppositionScore
            ? 'YOU WIN!'
            : 'GOOD MATCH!',
        {
          color: '#5f496d',
          fontFamily: UI_FONT,
          fontSize: '36px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setName('rainbow-disc-activity:result');
    const summary = this.add
      .text(
        GAME_WIDTH / 2,
        365,
        this.mode === 'practice'
          ? this.practiceResultSummary()
          : `Final score: You ${this.playerScore} · ${this.oppositionScore} Village`,
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '18px',
          fontStyle: 'bold',
          align: 'center',
        },
      )
      .setOrigin(0.5);

    summary.setWordWrapWidth(754);
    this.playLayer?.add([burst, title, summary]);
    this.createButton(
      510,
      460,
      250,
      this.mode === 'practice' ? 'Practice again' : 'Play again',
      () => this.restartRun(),
      'replay',
      this.playLayer,
    );
    this.createButton(
      790,
      460,
      250,
      this.mode === 'practice' ? 'Practice menu' : 'Change level',
      () => {
        if (this.mode === 'practice') {
          this.returnToPracticeMenu();
        } else {
          this.returnToMatchSetup();
        }
      },
      this.mode === 'practice' ? 'result-menu' : 'result-change-level',
      this.playLayer,
    );
  }

  private backLabel(): string {
    return this.miniGameSession?.source === 'just-games' ? 'Back to Games' : 'Back to Meadow';
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.dragging || this.actionLocked || !this.disc || this.completed) {
      return;
    }

    const x = Phaser.Math.Clamp(pointer.x, FIELD_LEFT + 35, FIELD_RIGHT - 35);
    const y = Phaser.Math.Clamp(pointer.y, FIELD_TOP + 30, FIELD_BOTTOM - 30);
    this.disc.setPosition(x, y);

    const throwOrigin = this.throwOrigin();
    this.aimGraphics?.clear();
    this.aimGraphics?.lineStyle(5, 0xffffff, 0.52);
    this.aimGraphics?.lineBetween(throwOrigin.x, throwOrigin.y, x, y);

    const nearest = this.nearestReceiverIndex({ x, y });
    if (nearest !== this.selectedReceiver) {
      this.selectReceiver(nearest);
    }
  }

  private cancelDrag(): void {
    if (!this.dragging || !this.disc || !this.dragStartPoint) return;
    this.disc.setPosition(this.dragStartPoint.x, this.dragStartPoint.y);
    this.aimGraphics?.clear();
    this.dragStartPoint = null;
    this.dragging = false;
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (
      !this.dragging ||
      this.actionLocked ||
      !this.disc ||
      this.completed ||
      this.phase === 'defence'
    ) {
      return;
    }

    this.dragging = false;
    const release = {
      x: Phaser.Math.Clamp(pointer.x, FIELD_LEFT + 35, FIELD_RIGHT - 35),
      y: Phaser.Math.Clamp(pointer.y, FIELD_TOP + 30, FIELD_BOTTOM - 30),
    };
    const dragStart = this.dragStartPoint ?? this.throwOrigin();
    this.dragStartPoint = null;
    const assistance = getRainbowDiscAssistanceProfile(this.assistance);
    const dragDistance = Phaser.Math.Distance.Between(
      dragStart.x,
      dragStart.y,
      release.x,
      release.y,
    );

    if (dragDistance < assistance.minimumPointerDrag) {
      this.disc.setPosition(dragStart.x, dragStart.y);
      this.aimGraphics?.clear();
      this.statusText?.setText('Drag towards a lane or target, then release the disc.');
      return;
    }

    const receiverIndex = this.nearestReceiverIndex(release);
    this.selectedReceiver = receiverIndex;
    this.refreshReceiverSelection();
    this.commitTimedThrow(receiverIndex);
  }

  private keyboardThrow(): void {
    if (
      this.actionLocked ||
      this.completed ||
      this.dragging ||
      (this.mode === 'practice' && this.practiceDrill === 'menu')
    ) {
      return;
    }

    if (this.phase === 'defence' && this.mode === 'match') {
      this.resolveDefenceChoice(this.selectedReceiver);
      return;
    }

    if (this.isTimingActive()) this.commitTimedThrow(this.selectedReceiver);
  }

  private commitTimedThrow(receiverIndex: number): void {
    this.selectedReceiver = Phaser.Math.Clamp(receiverIndex, 0, RECEIVER_Y.length - 1);
    this.refreshReceiverSelection();

    const target = this.receiverPoint(this.selectedReceiver);
    const profile = this.currentTimingProfile();
    const accurate = isRainbowDiscReleaseAccurate(
      this.timingValue,
      profile.tolerance,
      profile.centre,
    );
    const missOffset = rainbowDiscMissOffset(this.timingValue, profile.centre);
    this.diagnosticTimingPinned = false;

    this.resolveThrow(
      target,
      accurate,
      accurate ? target : { x: target.x - 20, y: target.y + missOffset },
      this.selectedReceiver,
    );
    this.timingChallengeIndex += 1;
  }

  private resolveThrow(
    target: Point,
    accurate: boolean,
    missPoint: Point,
    receiverIndex = this.selectedReceiver,
  ): void {
    if (!this.disc || this.actionLocked) {
      return;
    }

    this.actionLocked = true;
    // The throw meter is unavailable while the disc is in flight. Hide it
    // immediately so visual and diagnostic readiness agree with input locking.
    this.refreshTimingMeterVisibility();
    this.dragging = false;
    this.aimGraphics?.clear();

    const intercepted =
      this.mode === 'match' && this.phase === 'attack' && this.isReceiverMarked(receiverIndex);
    const blockedPracticePass =
      this.mode === 'practice' &&
      this.practiceDrill === 'passing-drill' &&
      this.isReceiverMarked(receiverIndex);
    const destination =
      intercepted || blockedPracticePass
        ? this.defenderPoint(receiverIndex)
        : accurate
          ? target
          : missPoint;

    this.tweens.add({
      targets: this.disc,
      x: destination.x,
      y: destination.y,
      angle: this.disc.angle + (this.reducedMotion ? 0 : 280),
      duration: 430,
      ease: 'Sine.Out',
      onComplete: () => {
        if (this.mode === 'practice') {
          this.handlePracticeAttempt(accurate && !blockedPracticePass, receiverIndex);
        } else if (intercepted) {
          this.handleTurnover('intercepted');
        } else if (accurate) {
          this.handleCatch();
        } else {
          this.handleTurnover('missed');
        }
      },
    });
  }

  private handleCatch(): void {
    const receiver = this.receiverSprites[this.selectedReceiver];
    if (receiver && !this.reducedMotion) {
      const direction = receiver.flipX ? -1 : 1;
      this.tweens.add({
        targets: receiver,
        angle: direction * 7,
        duration: 120,
        yoyo: true,
        ease: 'Sine.Out',
      });
    }

    this.possession += 1;
    playActivitySfx(this.possession >= PASS_COUNT ? 'table-score' : 'table-tap');
    if (this.possession >= PASS_COUNT) {
      this.playerScore += 1;
      this.attackSequence += 1;
      this.possession = 0;
      if (!this.reducedMotion) this.cameras.main.flash(150, 255, 239, 164, false);

      if (isRainbowDiscMatchComplete(this.playerScore, this.oppositionScore)) {
        this.completed = true;
        this.statusText?.setText('Goal! That wins the match.');
        this.progressText?.setText(this.matchScoreLabel());
        this.time.delayedCall(520, () => this.renderPossession());
        return;
      }

      this.statusText?.setText('Goal! The village team starts the next possession.');
      this.beginDefence();
      this.time.delayedCall(620, () => this.renderPossession());
      return;
    }

    this.statusText?.setText('Caught! Keep the chain moving.');
    this.time.delayedCall(420, () => this.renderPossession());
  }

  private handlePracticeAttempt(success: boolean, receiverIndex: number): void {
    if (this.practiceDrill === 'passing-drill') {
      if (success) {
        playActivitySfx('table-tap');
        this.practiceScore += 1;
        this.practiceStreak += 1;
        this.bestPassingStreak = Math.max(this.bestPassingStreak, this.practiceStreak);
        this.statusText?.setText('Clean pass! Keep the streak going.');
        if (!this.reducedMotion) this.cameras.main.flash(90, 255, 239, 164, false);
      } else {
        this.practiceStreak = 0;
        this.statusText?.setText('Marked or mistimed — reset and find the next open lane.');
        if (!this.reducedMotion) this.cameras.main.shake(80, 0.0015);
      }

      this.practiceThrows += 1;
      if (this.practiceThrows >= RAINBOW_DISC_PASSING_DRILL_ROUNDS) {
        this.completed = true;
        this.time.delayedCall(320, () => this.renderPossession());
        return;
      }
      this.time.delayedCall(360, () => this.renderPossession());
      return;
    }

    if (this.practiceDrill === 'rainbow-streak') {
      const outcome = resolveRainbowDiscStreakAttempt(this.practiceThrows, receiverIndex, success);

      this.practiceThrows += 1;

      if (outcome === 'hit') {
        this.practiceScore += 1;
        this.practiceStreak += 1;
        this.bestRainbowStreak = Math.max(this.bestRainbowStreak, this.practiceStreak);
        this.statusText?.setText('Yes! Correct target and clean timing.');
        if (!this.reducedMotion) this.cameras.main.flash(90, 255, 239, 164, false);

        if (this.practiceThrows >= RAINBOW_DISC_STREAK_THROWS) {
          this.completed = true;
          this.time.delayedCall(320, () => this.renderPossession());
          return;
        }

        this.time.delayedCall(360, () => this.renderPossession());
        return;
      }

      this.practiceFailureReason = outcome;
      this.completed = true;
      this.statusText?.setText(
        outcome === 'wrong-target'
          ? 'Wrong target — Rainbow Streak ends here.'
          : 'Missed the timing window — Rainbow Streak ends here.',
      );
      if (!this.reducedMotion) this.cameras.main.shake(100, 0.0018);
      this.time.delayedCall(420, () => this.renderPossession());
      return;
    }

    if (success) {
      this.practiceScore += PRACTICE_TARGETS[receiverIndex]?.points ?? 1;
      this.bestTargetRangeScore = Math.max(this.bestTargetRangeScore, this.practiceScore);
      this.statusText?.setText('Hit! Pick another target.');
      if (!this.reducedMotion) this.cameras.main.flash(90, 255, 239, 164, false);
    } else {
      this.statusText?.setText('Missed — next disc.');
      if (!this.reducedMotion) this.cameras.main.shake(80, 0.0015);
    }

    this.practiceThrows += 1;
    if (this.practiceThrows >= RAINBOW_DISC_TARGET_RANGE_THROWS) {
      this.completed = true;
      this.time.delayedCall(320, () => this.renderPossession());
      return;
    }

    this.time.delayedCall(360, () => this.renderPossession());
  }

  private handleTurnover(reason: 'intercepted' | 'missed'): void {
    this.statusText?.setText(
      reason === 'intercepted'
        ? 'Intercepted! Possession flips — now stop their attack.'
        : 'Loose throw! They collect it — switch to defence.',
    );
    if (!this.reducedMotion) this.cameras.main.shake(110, 0.002);
    this.attackSequence += 1;
    this.possession = 0;
    this.beginDefence();
    this.time.delayedCall(520, () => this.renderPossession());
  }

  private throwOrigin(): Point {
    if (this.mode === 'practice') {
      return { x: 245, y: this.practiceDrill === 'passing-drill' ? 370 : 350 };
    }

    return {
      x: THROW_X[this.possession] ?? THROW_X[0],
      y: 370,
    };
  }

  private receiverPoint(index: number): Point {
    if (this.mode === 'practice' && this.practiceDrill !== 'passing-drill') {
      const target = PRACTICE_TARGETS[index] ?? PRACTICE_TARGETS[1];
      return { x: target.x, y: target.y };
    }

    const receiver = this.receiverSprites[index];
    if (receiver) {
      const appearanceIndex =
        (index + this.possession + 1) % RAINBOW_DISC_PLAYER_APPEARANCES.length;
      return resolveRainbowDiscHornCatchPoint(
        receiver,
        RAINBOW_DISC_PLAYER_APPEARANCES[appearanceIndex] ?? RAINBOW_DISC_PLAYER_APPEARANCES[0],
      );
    }

    return {
      x:
        this.mode === 'practice' && this.practiceDrill === 'passing-drill'
          ? 900
          : (TARGET_X[this.possession] ?? TARGET_X[0]),
      y: (RECEIVER_Y[index] ?? RECEIVER_Y[1]) - 58,
    };
  }

  private nearestReceiverIndex(point: Point): number {
    let nearest = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;
    RECEIVER_Y.forEach((_receiverY, index) => {
      const target = this.receiverPoint(index);
      const distance = Phaser.Math.Distance.Between(point.x, point.y, target.x, target.y);
      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  private selectPreviousMatchLane(): void {
    if (this.mode === 'practice' && this.practiceDrill !== 'passing-drill') {
      return;
    }
    this.selectPreviousReceiver();
  }

  private selectNextMatchLane(): void {
    if (this.mode === 'practice' && this.practiceDrill !== 'passing-drill') {
      return;
    }
    this.selectNextReceiver();
  }

  private selectPreviousPracticeTarget(): void {
    if (
      this.mode !== 'practice' ||
      (this.practiceDrill !== 'target-range' && this.practiceDrill !== 'rainbow-streak')
    ) {
      return;
    }
    this.selectPreviousReceiver();
  }

  private selectNextPracticeTarget(): void {
    if (
      this.mode !== 'practice' ||
      (this.practiceDrill !== 'target-range' && this.practiceDrill !== 'rainbow-streak')
    ) {
      return;
    }
    this.selectNextReceiver();
  }

  private selectPreviousReceiver(): void {
    if (this.actionLocked || this.completed) {
      return;
    }
    this.selectReceiver((this.selectedReceiver + RECEIVER_Y.length - 1) % RECEIVER_Y.length);
  }

  private selectNextReceiver(): void {
    if (this.actionLocked || this.completed) {
      return;
    }
    this.selectReceiver((this.selectedReceiver + 1) % RECEIVER_Y.length);
  }

  private selectReceiver(index: number): void {
    if (this.actionLocked || this.completed) {
      return;
    }
    this.selectedReceiver = Phaser.Math.Clamp(index, 0, RECEIVER_Y.length - 1);
    this.refreshReceiverSelection();
  }

  private refreshReceiverSelection(): void {
    this.receiverRings.forEach((ring, index) => {
      const selected = index === this.selectedReceiver;
      const marked =
        (this.mode === 'match' && this.phase === 'attack' && this.isReceiverMarked(index)) ||
        (this.mode === 'practice' &&
          this.practiceDrill === 'passing-drill' &&
          this.isReceiverMarked(index));
      const baseStroke = this.phase === 'defence' ? 0x315e82 : marked ? 0x80375c : 0x145847;
      ring.setFillStyle(
        this.phase === 'defence' ? 0xb9d9ef : marked ? 0xf2b4c2 : 0xfff4b8,
        selected ? 0.2 : 0.05,
      );
      ring.setStrokeStyle(selected ? 7 : 3, selected ? 0x542e74 : baseStroke, selected ? 1 : 0.74);
    });
    this.updateTimingSuccessZone();

    if (
      this.mode === 'practice' &&
      this.practiceDrill === 'target-range' &&
      this.statusText &&
      !this.completed
    ) {
      const target = PRACTICE_TARGETS[this.selectedReceiver] ?? PRACTICE_TARGETS[1];
      this.statusText.setText(
        `Throw ${this.practiceThrows + 1} of ${RAINBOW_DISC_TARGET_RANGE_THROWS}: ${target.label} target — ${target.points} point${target.points === 1 ? '' : 's'}.`,
      );
    }
  }

  private currentTimingProfile(): RainbowDiscTimingChallenge {
    const baseProfile =
      this.mode === 'practice'
        ? this.practiceDrill === 'passing-drill'
          ? { tolerance: 0.22, sweepSpeed: 0.0042, label: 'Passing' }
          : this.practiceDrill === 'rainbow-streak'
            ? rainbowDiscStreakTiming(this.practiceThrows)
            : (() => {
                const target = PRACTICE_TARGETS[this.selectedReceiver] ?? PRACTICE_TARGETS[1];
                return {
                  tolerance: target.tolerance,
                  sweepSpeed: target.sweepSpeed,
                  label: target.label,
                };
              })()
        : { tolerance: 0.22, sweepSpeed: 0.0042, label: 'Match' };

    return varyRainbowDiscTimingChallenge(
      applyRainbowDiscAssistance(baseProfile, this.assistance),
      this.timingChallengeIndex,
    );
  }

  private isTimingActive(): boolean {
    if (this.modeMenu || this.completed || this.actionLocked) {
      return false;
    }

    if (this.mode === 'match') {
      return !this.matchSetup && this.phase === 'attack';
    }

    return this.practiceDrill !== 'menu';
  }

  private refreshTimingMeterVisibility(): void {
    const visible = this.isTimingActive();
    this.timingLabel?.setVisible(visible);
    this.timingTrack?.setVisible(visible);
    this.timingSuccessZone?.setVisible(visible);
    this.timingMarker?.setVisible(visible);
    this.timingDifficultyText?.setVisible(visible);

    if (visible) {
      this.updateTimingSuccessZone();
    }
  }

  private updateTimingSuccessZone(): void {
    if (!this.timingSuccessZone || !this.timingDifficultyText) {
      return;
    }

    const profile = this.currentTimingProfile();
    const start = Phaser.Math.Clamp(profile.centre - profile.tolerance, 0, 1);
    const end = Phaser.Math.Clamp(profile.centre + profile.tolerance, 0, 1);
    const width = (end - start) * TIMING_TRACK_WIDTH;
    const x = TIMING_TRACK_LEFT + ((start + end) / 2) * TIMING_TRACK_WIDTH;

    this.timingSuccessZone.setPosition(x, 660).setDisplaySize(Math.max(18, width), 14);
    const assistance = getRainbowDiscAssistanceProfile(this.assistance);
    this.timingDifficultyText.setText(
      this.mode === 'practice'
        ? `${profile.label} • ${assistance.title} • ${profile.sweepSpeed.toFixed(4)} speed`
        : `${assistance.title} • Match timing`,
    );
  }

  private isReceiverMarked(index: number): boolean {
    const openLane =
      this.mode === 'practice' && this.practiceDrill === 'passing-drill'
        ? rainbowDiscOpenLane(this.practiceThrows, this.practiceThrows % 3)
        : rainbowDiscOpenLane(this.attackSequence, this.possession);
    return index !== openLane;
  }

  private defenderPoint(index: number): Point {
    const targetX = TARGET_X[this.possession] ?? TARGET_X[0];
    const receiverY = RECEIVER_Y[index] ?? RECEIVER_Y[1];
    return {
      x: targetX - 150,
      y: receiverY + (index === 0 ? -20 : index === 2 ? 20 : 0),
    };
  }

  private resolveDefenceChoice(index: number): void {
    if (this.actionLocked || this.completed || this.phase !== 'defence') {
      return;
    }

    this.selectedReceiver = index;
    this.refreshReceiverSelection();
    this.actionLocked = true;
    this.lastRenderedDefenceCueLane = null;

    const correct = index === this.defenceAttackLane;
    if (correct) {
      this.statusText?.setText('Intercepted! You read the route and win the disc back.');
      if (!this.reducedMotion) this.cameras.main.flash(100, 215, 244, 193, false);
      this.defenceSequence += 1;
      this.beginAttack();
      this.time.delayedCall(520, () => this.renderPossession());
      return;
    }

    this.opponentAdvance += 1;
    if (this.opponentAdvance >= 2) {
      this.oppositionScore += 1;
      if (!this.reducedMotion) this.cameras.main.shake(110, 0.002);
      this.defenceSequence += 1;

      if (isRainbowDiscMatchComplete(this.playerScore, this.oppositionScore)) {
        this.completed = true;
        this.statusText?.setText('The village team scores. Good match — have another go!');
        this.progressText?.setText(this.matchScoreLabel());
        this.time.delayedCall(620, () => this.renderPossession());
        return;
      }

      this.statusText?.setText('Village goal. Your team starts with the disc.');
      this.beginAttack();
      this.time.delayedCall(620, () => this.renderPossession());
      return;
    }

    this.statusText?.setText('They advance. Watch the next receiver movement carefully.');
    this.defenceAttackLane = rainbowDiscDefenceLane(this.defenceSequence, this.opponentAdvance);
    this.selectedReceiver = 1;
    this.time.delayedCall(520, () => this.renderPossession());
  }

  private practiceResultProgress(): string {
    if (this.practiceDrill === 'passing-drill') {
      return `Passing · ${this.practiceScore}/${RAINBOW_DISC_PASSING_DRILL_ROUNDS} · Best streak ${this.bestPassingStreak}`;
    }
    if (this.practiceDrill === 'rainbow-streak') {
      return `Rainbow Streak · ${this.practiceScore}/${RAINBOW_DISC_STREAK_THROWS} hits · Best ${this.bestRainbowStreak}`;
    }
    return `Target Range · Score ${this.practiceScore} · Best ${this.bestTargetRangeScore}`;
  }

  private practiceResultSummary(): string {
    if (this.practiceDrill === 'passing-drill') {
      return `You completed ${this.practiceScore} clean passes. Best streak: ${this.bestPassingStreak}.`;
    }
    if (this.practiceDrill === 'rainbow-streak') {
      if (this.practiceFailureReason === 'wrong-target') {
        return `Wrong target. You reached a streak of ${this.practiceScore}. Best this visit: ${this.bestRainbowStreak}.`;
      }
      if (this.practiceFailureReason === 'miss') {
        return `The throw missed the green timing window. You reached a streak of ${this.practiceScore}. Best this visit: ${this.bestRainbowStreak}.`;
      }
      return `Perfect run: ${this.practiceScore}/${RAINBOW_DISC_STREAK_THROWS} called targets. Best streak: ${this.bestRainbowStreak}.`;
    }
    return `You scored ${this.practiceScore} points from ${RAINBOW_DISC_TARGET_RANGE_THROWS} throws.`;
  }

  private handlePracticeMenuKeyboard(event: KeyboardEvent): void {
    if (this.mode === 'match' && this.matchSetup) {
      if (event.key === '1') {
        event.preventDefault();
        this.startMatch('gentle');
      } else if (event.key === '2') {
        event.preventDefault();
        this.startMatch('standard');
      } else if (event.key === '3') {
        event.preventDefault();
        this.startMatch('challenge');
      }
      return;
    }

    if (this.mode !== 'practice' || this.practiceDrill !== 'menu') {
      return;
    }

    if (event.key === '1') {
      event.preventDefault();
      this.startPracticeDrill('target-range');
    } else if (event.key === '2') {
      event.preventDefault();
      this.startPracticeDrill('passing-drill');
    } else if (event.key === '3') {
      event.preventDefault();
      this.startPracticeDrill('rainbow-streak');
    } else if (event.key.toLowerCase() === 'g') {
      event.preventDefault();
      this.setPracticeAssistance('gentle');
    } else if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      this.setPracticeAssistance('standard');
    } else if (event.key.toLowerCase() === 'c') {
      event.preventDefault();
      this.setPracticeAssistance('challenge');
    }
  }

  private setPracticeAssistance(level: RainbowDiscAssistanceLevel): void {
    this.assistance = level;
    this.renderPossession();
  }

  private returnToMatchSetup(): void {
    this.completed = false;
    this.matchSetup = true;
    this.renderPossession();
  }

  private returnToPracticeMenu(): void {
    this.completed = false;
    this.practiceDrill = 'menu';
    this.practiceThrows = 0;
    this.practiceScore = 0;
    this.practiceStreak = 0;
    this.practiceFailureReason = null;
    this.selectedReceiver = 1;
    this.actionLocked = false;
    this.renderPossession();
  }

  private matchScoreLabel(): string {
    return `YOU ${this.playerScore}  •  ${this.oppositionScore} VILLAGE  ·  First to ${RAINBOW_DISC_GOALS_TO_WIN}`;
  }

  private beginAttack(): void {
    this.phase = 'attack';
    this.opponentAdvance = 0;
    this.possession = 0;
    this.selectedReceiver = 1;
  }

  private beginDefence(): void {
    this.lastRenderedDefenceCueLane = null;
    this.phase = 'defence';
    this.opponentAdvance = 0;
    this.possession = 0;
    this.defenceAttackLane = rainbowDiscDefenceLane(this.defenceSequence, 0);
    this.selectedReceiver = 1;
  }

  private resetMatchState(): void {
    this.lastRenderedDefenceCueLane = null;
    this.possession = 0;
    this.playerScore = 0;
    this.oppositionScore = 0;
    this.attackSequence = 0;
    this.defenceSequence = 0;
    this.phase = 'attack';
    this.opponentAdvance = 0;
    this.defenceAttackLane = rainbowDiscDefenceLane(0, 0);
    this.selectedReceiver = 1;
    this.completed = false;
    this.actionLocked = false;
    this.timingPhase = 0;
    this.timingChallengeIndex = 0;
  }

  private restartRun(): void {
    if (this.mode === 'practice') {
      if (this.practiceDrill === 'menu') {
        this.renderPossession();
        return;
      }
      this.practiceThrows = 0;
      this.practiceScore = 0;
      this.practiceStreak = 0;
      this.practiceFailureReason = null;
      this.selectedReceiver = 1;
      this.completed = false;
      this.actionLocked = false;
      this.timingPhase = 0;
      this.renderPossession();
      return;
    }

    this.practiceThrows = 0;
    this.practiceScore = 0;
    this.resetMatchState();
    this.renderPossession();
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    labelText: string,
    onPress: () => void,
    name: string,
    parent: Phaser.GameObjects.Container | null = null,
  ): void {
    const visual = this.add.graphics().setName(`rainbow-disc-activity:${name}-visual`);

    const draw = (fill: number, stroke: number): void => {
      visual.clear();
      drawUiPanel(visual, x, y, width, 50, {
        fill,
        stroke,
        radius: 18,
        alpha: 1,
        lineWidth: UI_DESIGN_TOKENS.border.controlPx,
      });
    };
    draw(UI_COLOURS.mint, 0x6aa996);

    const { label, hit } = createLabelledUiAction(
      this,
      x,
      y,
      width,
      50,
      labelText,
      onPress,
      `rainbow-disc-activity:${name}`,
    );
    hit.on('pointerover', () => draw(UI_COLOURS.gold, 0xc29a4c));
    hit.on('pointerout', () => draw(UI_COLOURS.mint, 0x6aa996));
    parent?.add([visual, label, hit]);
  }

  private leaveActivity(): void {
    if (this.miniGameSession) {
      returnFromMiniGame(this, this.miniGameSession);
      return;
    }

    this.scene.stop();
    if (this.game.scene.isPaused(this.returnScene)) {
      this.game.scene.resume(this.returnScene);
    } else if (!this.game.scene.isActive(this.returnScene)) {
      this.game.scene.start(this.returnScene);
    }
  }
}
