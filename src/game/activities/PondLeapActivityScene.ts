import { playActivitySfx } from '../audio/ActivityAudio';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { readMiniGameSession, type MiniGameSession } from '../minigames/MiniGameSession';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';
import { drawEnamel, ENAMEL_INK } from '../ui/UiEnamel';
import { createLabelledUiAction, createUiText } from '../ui/UiPrimitives';
import { POND_ART, paintFrog, paintLeaf, paintPond } from './PondLeapArt';
import { type PondLayout, pondLayout } from './PondLeapLayout';
import {
  POND_LEAP_ASSISTANCE_LEVELS,
  POND_LEAP_COURSE_IDS,
  POND_LEAP_MODES,
  POND_LEAP_PRACTICE_ATTEMPTS,
  POND_LEAP_RIPPLE_RUSH_HOPS,
  POND_LEAP_RIPPLE_RUSH_SPLASH_LIMIT,
  applyPondLeapModePressure,
  createPondLeapModeRunState,
  defaultPondLeapAssistance,
  getPondLeapAssistanceProfile,
  getPondLeapCourse,
  getPondLeapTimingChallenge,
  isPondLeapCourseComplete,
  isPondLeapModeFinished,
  isPondLeapTimingSuccessful,
  pondLeapModeTitle,
  recordPondLeapModeAttempt,
  type PondLeapAssistanceLevel,
  type PondLeapCourseId,
  type PondLeapMode,
} from './PondLeapRules';

export const POND_LEAP_CONTRACT = defineSceneContract({
  key: 'PondLeapActivityScene',
  category: 'activity',
  loadBoundary: 'on-demand',
  audioContext: 'activity',
  persistence: 'none',
  spawnReturn: 'return-payload',
  shell: 'none',
  interaction: 'scene-owned',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['mini-game', 'touch'],
});

export class PondLeapActivityScene extends Phaser.Scene {
  private session!: MiniGameSession;
  private layout!: PondLayout;
  private mode: PondLeapMode = 'classic';
  private help: PondLeapAssistanceLevel = 'standard';
  private courseId: PondLeapCourseId = 'sunny-steps';
  private reflection = false;
  private reduced = false;
  private run = createPondLeapModeRunState();
  private best = 0;
  private hop = 0;
  private phase = 0;
  private finished = false;
  private paused = false;
  private flight: { hit: boolean; elapsed: number } | null = null;
  private frog!: Phaser.GameObjects.Graphics;
  private marker!: Phaser.GameObjects.Rectangle;
  private status!: Phaser.GameObjects.Text;
  private splash!: Phaser.GameObjects.Graphics;
  private ring!: Phaser.GameObjects.Ellipse;
  private zone!: Phaser.GameObjects.Graphics;
  private progress!: Phaser.GameObjects.Text;
  private choice?: Phaser.GameObjects.Container;
  private controls: Phaser.GameObjects.GameObject[] = [];
  private backdrop!: Phaser.GameObjects.Graphics;
  private leaving = false;

  public constructor() {
    super(POND_LEAP_CONTRACT.key);
  }
  public preload() {
    if (!this.textures.exists(POND_ART)) this.load.image(POND_ART, '/art/pond/rainbow-pond.webp');
  }
  public create(data: { discoveredReflection?: boolean }) {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== MINI_GAME_IDS.pondLeap) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    this.reduced = isReducedMotionEnabled();
    this.reflection = data.discoveredReflection === true;
    this.mode = 'classic';
    this.help = 'standard';
    this.courseId = 'sunny-steps';
    this.best = 0;
    this.leaving = false;
    this.choice = undefined;
    const { width, height } = this.scale.gameSize;
    this.restart();
    const scope = bindSceneLifecycle(this.events);
    const resize = () => {
      const next = this.measure();
      if (
        next.width === this.layout.width &&
        next.height === this.layout.height &&
        next.button === this.layout.button
      )
        return;
      if (!this.finished) this.paused = true;
      this.draw();
    };
    scope.listen(this.scale, Phaser.Scale.Events.RESIZE, resize);
    scope.listen(this.game.events, Phaser.Core.Events.BLUR, () => this.pause());
    const keys = this.input.keyboard;
    if (keys)
      scope.listen(keys, 'keydown', (event: KeyboardEvent) => {
        if (event.repeat) return;
        switch (event.code) {
          case 'Escape':
            event.stopImmediatePropagation();
            this.leave();
            break;
          case 'Space':
          case 'Enter':
            if (this.finished) this.restart();
            else if (this.paused) this.resume();
            else this.leap();
            break;
          case 'KeyP':
            if (this.paused) this.resume();
            else this.pause();
            break;
          case 'KeyR':
            this.restart();
            break;
          case 'KeyM':
            if (this.paused) this.changeMode();
            else this.pause();
            break;
          case 'KeyC':
            if (this.paused) this.changeCourse();
            break;
          case 'KeyH':
            if (this.paused) this.changeHelp();
            break;
        }
      });
    scope.own(() => {
      this.leaving = true;
      this.flight = null;
      this.controls = [];
      this.choice = undefined;
      this.scale.setGameSize(width, height);
    });
  }
  private get course() {
    return getPondLeapCourse(this.courseId);
  }
  private measure() {
    return pondLayout(
      this.scale.parentSize.width || 1280,
      this.scale.parentSize.height || 720,
      this.course,
    );
  }
  private get timing() {
    return applyPondLeapModePressure(
      getPondLeapTimingChallenge(this.courseId, this.hop, this.help),
      this.mode,
      this.run.successes,
    );
  }
  private get value() {
    return (Math.sin(this.phase) + 1) / 2;
  }
  private label(x: number, y: number, text: string, size: number, max: number, name: string) {
    const label = createUiText(this, x, y, text, {
      fontStyle: 'bold',
      fontSize: size + 'px',
      color: ENAMEL_INK,
      align: 'center',
    })
      .setOrigin(0.5)
      .setName('pond-leap:' + name);
    if (label.width > max) label.setScale(max / label.width);
    return label;
  }
  private button(
    x: number,
    y: number,
    width: number,
    text: string,
    name: string,
    action: () => void,
    gold = false,
  ) {
    const { button, font } = this.layout;
    const panel = this.add.graphics();
    const redraw = (focus = false) =>
      drawEnamel(panel.clear(), x, y, width, button, gold ? 'gold' : 'plum', button * 0.36, focus);
    redraw();
    const { label, hit } = createLabelledUiAction(
      this,
      x,
      y,
      width,
      button,
      text,
      action,
      'pond-leap:' + name,
    );
    label
      .setName('pond-leap:' + name + '-label')
      .setFontSize(font + (gold ? 4 : 0))
      .setColor(gold ? '#382140' : ENAMEL_INK);
    if (label.width > width - 20) label.setScale((width - 20) / label.width);
    hit.on('pointerover', () => redraw(true)).on('pointerout', () => redraw());
  }
  private draw() {
    this.layout = this.measure();
    const {
      width: w,
      height: h,
      button,
      cx,
      font,
      header,
      footer,
      size,
      points,
      tall,
      meterY,
      meterWidth,
    } = this.layout;
    this.scale.setGameSize(w, h);
    this.children.removeAll(true);
    this.choice = undefined;
    paintPond(this, w, h, this.reflection);
    const controlStart = this.children.length;
    this.backdrop = this.add.graphics();
    const top = button / 2 + 13;
    const { side, optionsX, titleWidth, titleX } = this.layout;
    this.button(14 + side / 2, top, side, '‹ Back', 'back', () => this.leave());
    this.button(optionsX, top, side, 'Options', 'options', () => this.pause());
    const titleY = tall ? header - button / 2 - 12 : top;

    drawEnamel(this.backdrop, titleX, titleY, titleWidth, button, 'panel', 26);
    this.label(titleX, titleY, 'Lily Pad Leap', Math.max(32, font + 6), titleWidth - 22, 'title');
    this.controls = this.children.list.slice(controlStart);
    points.forEach((p, i) => {
      paintLeaf(this, p, size, i, this.course.accent);
    });
    this.ring = this.add
      .ellipse(0, 0, 172 * size, 85 * size, 0xffed83, 0.14)
      .setName('pond-leap:next-pad')
      .setStrokeStyle(5 * size, 0xfff6ab);
    this.frog = paintFrog(this, size);
    this.splash = this.add.graphics().setName('pond-leap:splash').setVisible(false);
    this.splash.lineStyle(4, 0xbefeff).strokeEllipse(0, 0, 120, 58).strokeEllipse(0, 0, 168, 81);
    drawEnamel(
      this.backdrop,
      cx,
      footer + (h - footer) / 2 - 2,
      w - 24,
      h - footer - 18,
      'panel',
      28,
    );
    const meterStart = this.children.length;
    this.progress = this.label(cx, footer + 33, '', font, w - 50, 'progress');
    this.status = this.label(cx, footer + (tall ? 154 : button + 76), '', font, w - 50, 'status');
    this.backdrop
      .fillStyle(0x1f1739)
      .fillRoundedRect(cx - meterWidth / 2 - 7, meterY - 20, meterWidth + 14, 40, 17);
    this.zone = this.add.graphics().setName('pond-leap:zone');
    this.marker = this.add
      .rectangle(cx, meterY, 12, 55, 0xfff7e6)
      .setStrokeStyle(3, 0x472253)
      .setName('pond-leap:marker');
    const by = tall ? h - button / 2 - 29 : meterY;
    const bw = tall ? (w - 80) / 2 : Math.min(232, w * 0.184);
    this.button(30 + bw / 2, by, bw, 'Restart', 'restart', () => this.restart());
    this.button(w - 30 - bw / 2, by, bw, 'Leap!', 'leap', () => this.leap(), true);
    this.controls.push(...this.children.list.slice(meterStart));
    this.sync();
    if (this.flight) this.drawFlight();
    if (this.paused || this.finished) this.panel();
  }
  private fit(label: Phaser.GameObjects.Text, text: string) {
    label.setText(text).setScale(1);
    label.setScale(Math.min(1, (this.layout.width - 66) / label.width));
  }
  private sync() {
    const { points, meterY, meterWidth, cx, size, tall } = this.layout;
    const here = points[this.hop],
      next = points[this.hop + 1];
    this.frog.setPosition(here.x, here.y - 6 * size);
    this.ring.setVisible(!!next);
    if (next) this.ring.setPosition(next.x, next.y);
    this.splash.setVisible(false);
    const { centre, tolerance } = this.timing;
    const x = cx + meterWidth * (centre - 0.5),
      half = tolerance * meterWidth;
    const g = this.zone.clear();
    g.fillStyle(0x6adcab).fillRoundedRect(x - half, meterY - 15, half * 2, 30, 9);
    g.lineStyle(3, 0xfffbd1).strokeRoundedRect(x - half, meterY - 15, half * 2, 30, 9);
    g.fillStyle(0x104e54).fillTriangle(x - 9, meterY - 6, x + 9, meterY - 6, x, meterY + 6);
    this.marker.setX(cx + (this.value - 0.5) * meterWidth);
    const { attempts, successes, splashes } = this.run;
    const score =
      this.mode === 'classic'
        ? successes + ' / 5'
        : this.mode === 'practice'
          ? attempts + ' / ' + POND_LEAP_PRACTICE_ATTEMPTS + ' tries'
          : successes +
            ' / ' +
            POND_LEAP_RIPPLE_RUSH_HOPS +
            '   •   ' +
            (POND_LEAP_RIPPLE_RUSH_SPLASH_LIMIT - splashes) +
            ' lives';
    this.fit(
      this.progress,
      (tall ? '' : this.course.title + '   •   ') +
        pondLeapModeTitle(this.mode) +
        '   •   ' +
        score +
        '   •   ' +
        getPondLeapAssistanceProfile(this.help).title,
    );
    this.fit(this.status, 'Tap Leap when the white line is inside the box.');
  }
  private restart(paused = false) {
    this.run = createPondLeapModeRunState();
    this.hop = 0;
    this.phase = 0;
    this.flight = null;
    this.finished = false;
    this.paused = paused;
    this.draw();
  }
  private leap() {
    if (this.flight || this.finished || this.paused || this.leaving) return;
    const hit = isPondLeapTimingSuccessful(this.value, this.timing);
    this.flight = { hit, elapsed: 0 };
    if (hit) getVerticalSliceAudio().playSfx('race-jump');
    this.fit(
      this.status,
      hit
        ? 'Boing!'
        : this.mode === 'ripple-rush'
          ? 'Splash! One life used.'
          : 'Splash! Try the same pad again.',
    );
    this.drawFlight();
  }
  // The scene owns a single flight, including its completion. Restart discards it
  // synchronously, so an old tween cannot advance a new crossing.
  public update(_time: number, delta: number) {
    if (this.leaving || this.paused || this.finished) return;
    if (this.flight) {
      this.flight.elapsed += delta;
      if (this.flight.elapsed >= (this.flight.hit ? 520 : 430)) this.land();
      else this.drawFlight();
      return;
    }
    this.phase += delta * this.timing.sweepSpeed;
    this.marker.setX(this.layout.cx + (this.value - 0.5) * this.layout.meterWidth);
  }
  private drawFlight() {
    if (!this.flight) return;
    const { points, size } = this.layout;
    const a = points[this.hop],
      b = points[this.hop + 1];
    const t = this.flight.elapsed / (this.flight.hit ? 520 : 430);
    if (this.flight.hit) {
      const p = this.reduced ? 1 : (1 - Math.cos(t * Math.PI)) / 2;
      this.frog.setPosition(
        a.x + (b.x - a.x) * p,
        a.y + (b.y - a.y) * p - (6 + Math.sin(p * Math.PI) * 76) * size,
      );
    } else
      this.splash
        .setPosition(b.x, b.y)
        .setScale(size * (this.reduced ? 1 : 0.6 + t * 0.75))
        .setVisible(true);
  }
  private land() {
    if (!this.flight) return;
    const { hit } = this.flight;
    this.flight = null;
    this.run = recordPondLeapModeAttempt(this.run, hit);
    if (hit) playActivitySfx('table-tap');
    else getVerticalSliceAudio().playOptionalActivitySfx('surf-splash');
    this.best = Math.max(this.best, this.run.streak);
    if (hit) this.hop++;
    const crossed = isPondLeapCourseComplete(this.hop, this.courseId);
    this.finished = this.mode === 'classic' ? crossed : isPondLeapModeFinished(this.mode, this.run);
    if (crossed && !this.finished) this.hop = 0;
    this.sync();
    if (this.finished) {
      if (crossed) playActivitySfx('activity-success');
      this.panel();
    }
  }
  private pause() {
    if (this.paused || this.finished || this.leaving) return;
    this.paused = true;
    this.panel();
  }
  private resume() {
    this.paused = false;
    this.toggleControls(true);
    this.choice?.destroy(true);
    this.choice = undefined;
  }
  private changeMode() {
    this.mode = POND_LEAP_MODES[(POND_LEAP_MODES.indexOf(this.mode) + 1) % POND_LEAP_MODES.length];
    this.help = defaultPondLeapAssistance(this.mode);
    this.restart(true);
  }
  private changeCourse() {
    this.courseId =
      POND_LEAP_COURSE_IDS[
        (POND_LEAP_COURSE_IDS.indexOf(this.courseId) + 1) % POND_LEAP_COURSE_IDS.length
      ];
    this.restart(true);
  }
  private changeHelp() {
    this.help =
      POND_LEAP_ASSISTANCE_LEVELS[
        (POND_LEAP_ASSISTANCE_LEVELS.indexOf(this.help) + 1) % POND_LEAP_ASSISTANCE_LEVELS.length
      ];
    this.draw();
  }
  private toggleControls(show: boolean) {
    for (const obj of this.controls) {
      if (
        obj instanceof Phaser.GameObjects.Graphics ||
        obj instanceof Phaser.GameObjects.Text ||
        obj instanceof Phaser.GameObjects.Rectangle
      )
        obj.setVisible(show);
      if (obj.input) obj.input.enabled = show;
    }
  }
  private panel() {
    this.toggleControls(false);
    const { cx, width: w, height: h, button, font } = this.layout;
    const y = h / 2;
    const start = this.children.length;

    const bw = Math.min(700, w - 34),
      inner = bw - 42;
    const space = button + 13;
    const ph = Math.min(h - 18, space * 4 + font * 4 + 75);
    const top = y - ph / 2;
    drawEnamel(this.add.graphics(), cx, y, bw, ph, 'panel', 34);
    const line = (dy: number, text: string, key: string, large = false) =>
      this.label(cx, top + dy, text, large ? font + 10 : font, inner, key);
    const pair = (
      left: string,
      lKey: string,
      a: () => void,
      right: string,
      rKey: string,
      b: () => void,
    ) => {
      const by = top + ph - button / 2 - 24;
      this.button(cx - inner / 4 - 4, by, inner / 2 - 10, left, lKey, a);
      this.button(cx + inner / 4 + 4, by, inner / 2 - 10, right, rKey, b, true);
    };
    if (this.finished) {
      const { successes, splashes, bestStreak } = this.run;
      const failed = this.mode === 'ripple-rush' && successes < POND_LEAP_RIPPLE_RUSH_HOPS;
      line(
        ph * 0.14,
        failed
          ? 'Keep trying!'
          : this.mode === 'practice'
            ? 'Practice complete!'
            : splashes
              ? 'Pond crossed!'
              : 'Perfect crossing!',
        'result',
        true,
      );
      line(ph * 0.3, this.course.title + '   •   ' + pondLeapModeTitle(this.mode), 'result-mode');
      line(
        ph * 0.43,
        successes +
          (successes === 1 ? ' jump' : ' jumps') +
          '   •   ' +
          splashes +
          (splashes === 1 ? ' splash' : ' splashes'),
        'score',
        true,
      );
      line(ph * 0.56, 'Best streak ' + bestStreak + '   •   This visit ' + this.best, 'best');
      line(
        ph * 0.68,
        failed ? 'Try Relaxed for a wider box.' : 'Try another course in Options.',
        'hint',
      );
      pair(
        this.session.source === 'just-games' ? 'Back to Games' : 'Back to Meadow',
        'back-to-meadow',
        () => this.leave(),
        'Play again',
        'play-again',
        () => this.restart(),
      );
    } else {
      line(38, 'Pond options', 'options-title', true);
      line(76, 'Changing mode or course starts a new round.', 'reset-hint');
      const dy = top + 105 + button / 2;
      this.button(cx, dy, inner, 'Mode   ›   ' + pondLeapModeTitle(this.mode), 'mode', () =>
        this.changeMode(),
      );
      this.button(cx, dy + space, inner, 'Course   ›   ' + this.course.title, 'course', () =>
        this.changeCourse(),
      );
      this.button(
        cx,
        dy + 2 * space,
        inner,
        'Timing   ›   ' + getPondLeapAssistanceProfile(this.help).title,
        'help',
        () => this.changeHelp(),
      );
      line(
        ph - button - 55,
        this.mode === 'classic'
          ? 'Cross five pads. Retry any splash.'
          : this.mode === 'practice'
            ? 'Ten tries. Build your best streak.'
            : 'Eight jumps before three splashes.',
        'goal',
      );
      pair(
        'Leave',
        'leave',
        () => this.leave(),
        'Play',
        'resume',
        () => this.resume(),
      );
    }
    this.choice = this.add
      .container(0, 0, this.children.list.slice(start))
      .setName(this.finished ? 'pond-leap:completion' : 'pond-leap:options-panel')
      .setDepth(30);
  }
  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    returnFromMiniGame(this, this.session);
  }
}
