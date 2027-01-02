import Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import {
  type FireflyLanternAttemptResult,
  type FireflyLanternMilestone,
  getFireflyLanternProgress,
  recordFireflyLanternAttempt,
} from '../activities/FireflyLanternActivity';
import {
  drawFirefly,
  GROVE,
  type LanternChoice,
  LanternView,
} from '../activities/FireflyLanternArt';
import { lanternLayout } from '../activities/FireflyLanternLayout';
import {
  FIREFLY_MULTICOLOUR_MISTAKE_LIMIT,
  FIREFLY_NORMAL_TARGET,
  FIREFLY_NORMAL_TUNING,
  type FireflyColour,
  type FireflyLanternMode,
  type FireflyLanternTuning,
  type FireflyNormalDifficulty,
  getEndlessTuning,
  getMulticolourFireflyColour,
  isMulticolourAttemptFinished,
  normalCompletionCopy,
} from '../activities/FireflyLanternRules';
import { playActivitySfx } from '../audio/ActivityAudio';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import {
  type MiniGameSession,
  miniGameSceneData,
  readMiniGameSession,
} from '../minigames/MiniGameSession';
import { getBrowserSaveService } from '../save/browserSaveService';

const MULTICOLOUR_TUNING: FireflyLanternTuning = {
  lifetimeMs: 2250,
  hitSize: 112,
  bobDurationMs: 700,
  spawnDelayMs: 330,
};

const MILESTONE_LABELS: Readonly<Record<FireflyLanternMilestone, string>> = {
  'normal-first': '🏮 Lantern Keeper added to your Wonderbook!',
  'multicolour-first': '🌈 Prism Keeper added to your Wonderbook!',
  'endless-glow': '✨ Endless Glow added to your Wonderbook!',
  'endless-mastery': '🌙 Midnight Lantern Master added to your Wonderbook!',
};

interface FireflyLanternSceneData {
  mode?: FireflyLanternMode;
  difficulty?: FireflyNormalDifficulty;
  startImmediately?: boolean;
  choose?: boolean;
  visit?: number;
  visitBest?: number;
}

type FireflySelector = 'mode' | 'difficulty';

export class FireflyLanternScene extends Phaser.Scene {
  private miniGameSession: MiniGameSession | null = null;
  private mode: FireflyLanternMode = 'normal';
  private difficulty: FireflyNormalDifficulty = 'classic';
  private opportunityIndex = 0;
  private score = 0;
  private mistakes = 0;
  private currentTarget: Phaser.GameObjects.Container | null = null;
  private currentColour: FireflyColour = 'yellow';
  private roundTimer: Phaser.Time.TimerEvent | null = null;
  private view!: LanternView;
  private hud!: ReturnType<LanternView['hud']>;
  private reduced = false;
  private paused = false;
  private pausePanel?: Phaser.GameObjects.Container;
  private visit = 0;
  private resultData?: { result: FireflyLanternAttemptResult | null; completed: boolean };
  private returning = false;
  private selectorContainer: Phaser.GameObjects.Container | null = null;
  private activeSelector: FireflySelector | null = null;
  private finished = false;
  private attemptStarted = false;
  private modesUnlocked = false;
  private endlessBestAtStart = 0;
  private options: LanternChoice[] = [];

  public constructor() {
    super('FireflyLanternScene');
  }

  public preload() {
    if (!this.textures.exists(GROVE)) this.load.image(GROVE, '/art/firefly/lantern-grove.webp');
  }
  public create(data: FireflyLanternSceneData = {}): void {
    this.miniGameSession = readMiniGameSession(data);
    this.paused = false;
    this.pausePanel = undefined;
    this.resultData = undefined;
    this.returning = false;
    this.visit = data.visit ?? 0;
    this.reduced = isReducedMotionEnabled();
    this.time.paused = false;
    this.tweens.resumeAll();
    this.mode =
      data.mode ?? (this.miniGameSession?.variantId as FireflyLanternMode | undefined) ?? 'normal';
    this.difficulty = data.difficulty ?? 'classic';
    this.opportunityIndex = 0;
    this.score = 0;
    this.mistakes = 0;
    this.finished = false;
    this.attemptStarted = false;
    this.currentTarget = null;
    this.roundTimer = null;
    this.selectorContainer = null;
    this.activeSelector = null;
    this.cameras.main.setBackgroundColor('#203b3d');

    if (this.isSandboxSession()) {
      this.modesUnlocked = true;
      this.endlessBestAtStart = data.visitBest ?? 0;
    } else {
      const progress = getFireflyLanternProgress(getBrowserSaveService());
      this.modesUnlocked = progress.modesUnlocked;
      this.endlessBestAtStart = progress.endlessBest;
    }

    const { width, height } = this.scale.gameSize;
    this.render();
    const resize = () => {
      const next = this.measure();
      const grid = this.view.grid;
      if (
        this.returning ||
        (grid.width === next.width && grid.height === next.height && grid.button === next.button)
      )
        return;
      if (this.attemptStarted && !this.finished) this.setPause(true);
      this.render();
    };
    const blur = () => this.setPause(true);
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    this.game.events.on(Phaser.Core.Events.BLUR, blur);
    this.input.keyboard?.on('keydown', this.key, this);

    if (!data.choose && ((data.startImmediately && data.mode) || this.miniGameSession?.variantId)) {
      this.startAttempt(this.mode, data.difficulty ?? 'classic');
    } else if (this.modesUnlocked) {
      this.select('mode');
    } else {
      this.startAttempt('normal', 'classic');
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
      this.game.events.off(Phaser.Core.Events.BLUR, blur);
      this.time.paused = false;
      this.tweens.resumeAll();
      this.scale.setGameSize(width, height);
      this.roundTimer?.destroy();
      this.roundTimer = null;
      this.currentTarget = null;
      this.selectorContainer = null;
      this.activeSelector = null;
      this.input.keyboard?.off('keydown', this.key, this);
      this.options = [];
    });
  }

  private key(event: KeyboardEvent) {
    if (event.repeat || this.returning) return;
    const key = event.key;
    if (key === 'Escape') this.leaveActivity();
    else if (key === ' ' || key === 'Enter') {
      // Resume remains keyboard-accessible; only a direct hit can catch a light.
      if (this.paused) this.setPause(false);
    } else if (this.activeSelector) this.options[Number(key) - 1]?.run();
    else if (this.finished) {
      if (event.code === 'KeyR') this.retryAttempt();
      if (event.code === 'KeyM' && this.modesUnlocked) this.restartActivity();
    } else if (event.code === 'KeyP') this.setPause(!this.paused);
  }

  private measure() {
    return lanternLayout(this.scale.parentSize.width || 1280, this.scale.parentSize.height || 720);
  }
  private status(text: string) {
    this.view.fit(this.hud.status, text);
  }
  private instruction(text: string) {
    this.view.fit(this.hud.instruction, text);
  }
  private scoreLine(text: string) {
    this.view.fit(this.hud.score, text);
  }
  private render() {
    const grid = this.measure();
    const target = this.currentTarget;
    const instruction = this.hud?.instruction.text ?? '';
    const status = this.hud?.status.text ?? '';
    if (target) this.tweens.killTweensOf(target);
    this.currentTarget = null;
    this.children.removeAll(true);
    this.selectorContainer = null;
    this.pausePanel = undefined;
    this.view = new LanternView(this, grid);
    this.scale.setGameSize(grid.width, grid.height);
    this.hud = this.view.hud(
      { text: '‹ Back', name: 'lantern-back', run: () => this.leaveActivity() },
      { text: 'Pause', name: 'lantern-pause', run: () => this.setPause(true) },
    );
    this.hud.actions.setVisible(this.attemptStarted && !this.paused);
    this.instruction(instruction);
    this.status(status);
    this.updateScoreText();
    if (this.resultData) this.showResultPanel(this.resultData.result, this.resultData.completed);
    else if (this.activeSelector) this.select(this.activeSelector);
    else if (target) this.drawTarget();
    if (this.paused) this.pauseMenu();
  }
  private setPause(on: boolean) {
    if (this.paused === on || this.finished || !this.attemptStarted || this.returning) return;
    this.paused = on;
    this.time.paused = on;
    this.hud.actions.setVisible(!on);
    if (on) {
      this.tweens.pauseAll();
      this.pauseMenu();
    } else {
      this.tweens.resumeAll();
      this.pausePanel?.destroy(true);
      this.pausePanel = undefined;
    }
  }
  private pauseMenu() {
    const choices: LanternChoice[] = [
      { text: 'Resume', name: 'lantern-resume', run: () => this.setPause(false) },
    ];
    if (this.modesUnlocked)
      choices.push({
        text: 'Choose game',
        name: 'lantern-change',
        run: () => this.restartActivity(),
      });
    choices.push({ text: 'Back', name: 'lantern-exit', run: () => this.leaveActivity() });
    this.pausePanel = this.view.dialog(
      'lantern-paused',
      'Lantern paused',
      'Your light will wait.',
      '',
      choices,
    );
  }
  private select(kind: FireflySelector) {
    this.destroySelector();
    this.activeSelector = kind;
    const modes = kind === 'mode';
    this.instruction('Tap a card or press 1, 2 or 3.');
    this.status(modes ? 'Choose game' : 'Normal');
    this.scoreLine('Best ' + this.endlessBestAtStart);
    const cards = modes
      ? ['Normal\nEight stars', 'Multicolour\nSkip crosses', 'Endless\nBuild a streak']
      : ['Gentle\nBig and slow', 'Classic\nRegular', 'Swift\nSmall and quick'];
    this.options = cards.map((text, i) => ({
      text: '(' + (i + 1) + ') ' + text,
      name: 'r5-final-firefly-selector-button:' + (i + 1),
      run: () => {
        if (!modes) this.startAttempt('normal', (['gentle', 'classic', 'swift'] as const)[i]);
        else if (i === 0) this.select('difficulty');
        else this.startAttempt(i === 1 ? 'multicolour' : 'endless');
      },
    }));
    this.selectorContainer = this.view.dialog(
      'firefly-' + kind + '-selector',
      modes ? 'Choose game' : 'How fast?',
      modes ? 'Endless best ' + this.endlessBestAtStart : 'Guide eight stars.',
      '',
      this.options,
    );
  }
  private destroySelector(): void {
    this.selectorContainer?.destroy(true);
    this.selectorContainer = null;
    this.activeSelector = null;
  }

  private startAttempt(
    mode: FireflyLanternMode,
    difficulty: FireflyNormalDifficulty = 'classic',
  ): void {
    this.destroySelector();
    this.mode = mode;
    this.difficulty = difficulty;
    this.opportunityIndex = 0;
    this.score = 0;
    this.mistakes = 0;
    this.finished = false;
    this.attemptStarted = true;
    this.hud.actions.setVisible(true);

    if (mode === 'normal') {
      this.instruction(`Normal · ${difficulty}   •   Tap or click the stars.`);
    } else if (mode === 'multicolour') {
      this.instruction('Tap or click stars. Let crosses fly by.');
    } else {
      this.instruction('Catch every star by tapping it. One miss ends the streak.');
    }
    this.updateScoreText();
    this.status('Ready!');
    this.time.delayedCall(650, () => this.spawnFirefly());
  }

  private tuningForCurrentFirefly(): FireflyLanternTuning {
    if (this.mode === 'normal') {
      return FIREFLY_NORMAL_TUNING[this.difficulty];
    }
    if (this.mode === 'multicolour') {
      return MULTICOLOUR_TUNING;
    }
    return getEndlessTuning(this.score);
  }

  private spawnFirefly(): void {
    if (this.finished || !this.attemptStarted || this.currentTarget) {
      return;
    }
    const tuning = this.tuningForCurrentFirefly();

    this.currentColour =
      this.mode === 'multicolour' ? getMulticolourFireflyColour(this.opportunityIndex) : 'yellow';
    this.drawTarget();
    if (this.mode === 'normal') {
      this.status(`Golden light ${this.opportunityIndex + 1} of ${FIREFLY_NORMAL_TARGET}`);
    } else if (this.mode === 'multicolour') {
      this.status(this.currentColour === 'yellow' ? 'Star! Catch it!' : 'Cross! Let it fly by.');
    } else {
      this.status(
        `Streak ${this.score}   •   ${this.score < 12 ? 'Aim for 12' : this.score < 24 ? 'Aim for 24' : 'Mastery!'}`,
      );
    }

    this.roundTimer = this.time.delayedCall(tuning.lifetimeMs, () =>
      this.completeCurrentFirefly(false),
    );
  }

  private drawTarget() {
    const grid = this.view.grid;
    const tuning = this.tuningForCurrentFirefly();
    const size = Math.max(grid.minHit, tuning.hitSize);
    const p = grid.field(this.opportunityIndex, this.visit);
    const art = drawFirefly(this, this.currentColour, size);
    const zone = this.add.zone(0, 0, size, size).setInteractive({ useHandCursor: true });
    const target = this.add
      .container(p.x, p.y, [art, zone])
      .setName('firefly-lantern-target')
      .setDepth(40);
    this.currentTarget = target;
    zone.on('pointerdown', () => {
      // Ignore stale/twice-delivered pointer events after a target was replaced.
      if (this.currentTarget === target) this.completeCurrentFirefly(true);
    });
    if (!this.reduced)
      this.tweens.add({
        targets: target,
        y: p.y - 15,
        duration: tuning.bobDurationMs,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
  }
  private completeCurrentFirefly(caught: boolean): void {
    if (!this.currentTarget || this.finished || this.paused || this.returning) {
      return;
    }
    this.roundTimer?.destroy();
    this.roundTimer = null;

    const target = this.currentTarget;
    this.currentTarget = null;
    this.tweens.killTweensOf(target);
    target.destroy(true);

    if (!caught && this.mode === 'endless') {
      this.finishActivity();
      return;
    }
    const star = this.currentColour === 'yellow';
    if (caught) {
      if (star) {
        this.score++;
        playActivitySfx('puzzle-step');
      } else this.mistakes++;
      if (!this.reduced) this.cameras.main.flash(100, 255, star ? 247 : 142, 190, false);
      this.status(
        star ? 'Caught!' : FIREFLY_MULTICOLOUR_MISTAKE_LIMIT - this.mistakes + ' chances left',
      );
    } else this.status(star ? 'That light found its way home.' : 'Good choice!');
    this.opportunityIndex++;
    this.updateScoreText();
    this.queueNextOrFinish();
  }

  private queueNextOrFinish(): void {
    const finished =
      (this.mode === 'normal' && this.opportunityIndex >= FIREFLY_NORMAL_TARGET) ||
      (this.mode === 'multicolour' && isMulticolourAttemptFinished(this.score, this.mistakes));
    if (finished) {
      this.time.delayedCall(260, () => this.finishActivity());
      return;
    }
    const delay = this.tuningForCurrentFirefly().spawnDelayMs;
    this.time.delayedCall(delay, () => this.spawnFirefly());
  }

  private updateScoreText(): void {
    if (this.mode === 'normal') {
      this.scoreLine(`Guided: ${this.score} / ${FIREFLY_NORMAL_TARGET}`);
    } else if (this.mode === 'multicolour') {
      this.scoreLine(`${this.score}/8   •   ${this.mistakes}/3 mistakes`);
    } else {
      this.scoreLine(
        `Streak ${this.score}   •   Best ${Math.max(this.score, this.endlessBestAtStart)}`,
      );
    }
  }

  private finishActivity(): void {
    if (this.finished) {
      return;
    }
    this.finished = true;
    this.attemptStarted = false;
    this.roundTimer?.destroy();
    this.roundTimer = null;
    this.currentTarget?.destroy(true);
    this.currentTarget = null;

    const completed = this.mode !== 'endless' && this.score >= FIREFLY_NORMAL_TARGET;
    if (this.isSandboxSession()) {
      this.modesUnlocked = true;
      if (this.mode === 'endless')
        this.endlessBestAtStart = Math.max(this.endlessBestAtStart, this.score);
      if (completed) playActivitySfx('activity-success');
      this.showResultPanel(null, completed);
      return;
    }

    const result = recordFireflyLanternAttempt(getBrowserSaveService(), {
      mode: this.mode,
      score: this.score,
      completed,
    });
    this.modesUnlocked = result.modesUnlocked;
    this.endlessBestAtStart = result.endlessBest;
    if (completed) playActivitySfx('activity-success');
    this.showResultPanel(result, completed);
  }

  private showResultPanel(result: FireflyLanternAttemptResult | null, completed: boolean): void {
    this.resultData = { result, completed };
    this.hud.actions.setVisible(false);
    const choices: LanternChoice[] = [
      { text: 'Try again', name: 'lantern-retry', run: () => this.retryAttempt() },
    ];
    if (this.modesUnlocked)
      choices.push({
        text: 'Choose game',
        name: 'lantern-choose',
        run: () => this.restartActivity(),
      });
    else
      choices.push({
        text: 'Try Gentle',
        name: 'lantern-gentle',
        run: () =>
          this.restartActivity({ mode: 'normal', difficulty: 'gentle', startImmediately: true }),
      });
    choices.push({
      text: this.isSandboxSession() ? 'Back to Games' : 'Back to Woods',
      name: 'lantern-result-back',
      run: () => this.leaveActivity(),
    });
    const earned = !!result?.newMilestones.length;
    const reward = this.isSandboxSession()
      ? 'Practice only • Adventure unchanged'
      : earned
        ? result!.newMilestones.map((m) => MILESTONE_LABELS[m]).join('\n')
        : 'Best scores saved';
    const n = this.score;
    let title = completed ? 'The lantern is glowing!' : 'A cosy lantern evening';
    let summary =
      n +
      ' / 8 lights' +
      (result ? '   •   Best ' + result.normalBest : '') +
      '\n' +
      normalCompletionCopy(n);
    if (this.mode === 'multicolour') {
      title = completed ? 'Rainbow brilliant!' : 'Watch for crosses';
      summary =
        n +
        ' / 8 stars   •   ' +
        this.mistakes +
        ' / 3 mistakes\n' +
        (completed ? 'All eight lights made it!' : 'Only tap the stars.');
    } else if (this.mode === 'endless') {
      title = 'Endless glow';
      summary =
        'Streak ' +
        n +
        '   •   ' +
        (result ? 'Best ' : 'Best this visit ') +
        this.endlessBestAtStart +
        '\n' +
        (n < 12 ? 'Next goal 12' : n < 24 ? 'Next goal 24' : 'Mastery!');
    }
    this.view.dialog('firefly-result-panel', title, summary, reward, choices, earned);
    this.status('R to retry • Esc to leave');
  }

  private isSandboxSession(): boolean {
    return this.miniGameSession?.sideEffectPolicy === 'sandbox';
  }

  private retryAttempt(): void {
    this.restartActivity({
      mode: this.mode,
      difficulty: this.difficulty,
      startImmediately: true,
    });
  }

  private restartActivity(data: FireflyLanternSceneData = {}): void {
    if (this.returning) return;
    this.returning = true;
    const next = {
      ...data,
      visit: this.visit + 1,
      visitBest: this.endlessBestAtStart,
      choose: !data.startImmediately,
    };
    this.scene.restart(this.miniGameSession ? miniGameSceneData(this.miniGameSession, next) : next);
  }

  private leaveActivity(): void {
    if (this.returning) return;
    this.returning = true;
    if (this.miniGameSession) {
      returnFromMiniGame(this, this.miniGameSession);
      return;
    }

    this.scene.start('WhisperingWoodsScene');
  }
}
