import Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { playActivitySfx } from '../audio/ActivityAudio';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { type ArcadeDirection, ArcadeKeyboardControls } from '../minigames/ArcadeKeyboardControls';
import { type ArcadeLayout, arcadeLayout } from '../minigames/ArcadeLayout';
import type { MiniGameId } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';
import type { ConfirmationButtonPresentation } from '../ui/ConfirmationModalStyle';
import { drawEnamel } from '../ui/UiEnamel';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import { type Brush, night } from './ArcadeArt';

export function arcadeChallengeContract<Key extends string>(key: Key) {
  return defineSceneContract({
    key,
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
}

interface ChallengePresentation {
  id: MiniGameId;
  title: string;
  instructions: string;
  introduction: string;
  accent: number;
  primaryDirection?: ArcadeDirection;
  actionName?: string;
  startLabel?: string;
  autoPractice?: boolean;
  inlineResult?: boolean;
  pauseAction?: boolean;
  gameplayAudio?: boolean;
}

export abstract class ArcadeChallengeScene extends Phaser.Scene {
  protected phase: 'ready' | 'playing' | 'paused' | 'result' = 'ready';
  protected controls!: ArcadeKeyboardControls;
  protected action!: ConfirmationButtonPresentation;
  protected status!: Phaser.GameObjects.Text;
  protected tally!: Phaser.GameObjects.Text;

  protected session!: MiniGameSession;
  protected view!: ArcadeLayout;
  protected reduced = false;
  protected cabinet!: ArcadeCabinetRound;
  private result: { score: number; title: string; detail: string; saved: boolean } | null = null;
  private readonly resultObjects: Phaser.GameObjects.GameObject[] = [];
  private readonly texturesOwned: string[] = [];
  private readonly releases: (() => void)[] = [];
  private pausedMessage = '';
  private pausedAction = '';
  private pauseButton?: ReturnType<ArcadeChallengeScene['button']>;
  protected constructor(
    key: string,
    private readonly presentation: ChallengePresentation,
  ) {
    super(key);
  }
  protected get isPaid() {
    return this.cabinet.isPaid;
  }
  protected get title() {
    return this.presentation.title;
  }
  protected get accent() {
    return '#' + this.presentation.accent.toString(16).padStart(6, '0');
  }
  protected get id() {
    return this.presentation.id;
  }
  protected abstract createBoard(): void;
  protected abstract resetGame(): void;
  protected abstract startGame(): void;
  protected abstract onAction(): void;
  protected abstract repaint(): void;
  protected onDirection(_direction: ArcadeDirection, _repeat: boolean): void {}
  protected onPause(): void {}
  protected prepare(): void {}
  protected get roundLevel() {
    return 1;
  }
  protected get replayLabel() {
    return 'Play again';
  }
  protected onReadyDirection(_direction: ArcadeDirection): void {}
  protected replay() {
    this.ready();
  }
  protected refreshReady() {
    this.phase = 'ready';
    this.clearDisplay();
    this.build();
    this.ready();
  }

  public create(data: unknown) {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== this.id) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    this.cabinet = new ArcadeCabinetRound(session);
    this.tweens.resumeAll();
    this.phase = 'ready';
    this.reduced = isReducedMotionEnabled();
    this.controls = new ArcadeKeyboardControls(this, {
      back: () => this.leave(),
      action: () => this.activate(),
      primaryDirection: this.presentation.primaryDirection,
      direction: (d, repeat) => {
        if (this.phase === 'ready' && !repeat) this.onReadyDirection(d);
        if (this.phase === 'playing') this.onDirection(d, repeat);
      },
    });
    this.prepare();
    const { width, height } = this.scale.gameSize;
    const layout = () =>
      arcadeLayout(this.scale.parentSize.width || width, this.scale.parentSize.height || height);
    this.view = layout();
    this.build();
    this.ready();
    const resize = () => {
      const next = layout();
      if (
        next.width === this.view.width &&
        next.height === this.view.height &&
        next.touch === this.view.touch &&
        Math.abs(next.unit - this.view.unit) < 0.01
      )
        return;
      this.pause();
      const [status, action, tally] = [this.status.text, this.action.label.text, this.tally.text];
      this.clearDisplay();
      this.view = next;
      this.build();
      this.status.setText(status);
      this.action.label.setText(action);
      this.tally.setText(tally);
      this.repaint();
      this.drawResult();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    this.game.events.on(Phaser.Core.Events.BLUR, this.pause, this);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.fitHud, this);
    bindSceneLifecycle(this.events).own(() => {
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
      this.game.events.off(Phaser.Core.Events.BLUR, this.pause, this);
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.fitHud, this);
      this.clearDisplay();
      this.result = null;
      this.scale.setGameSize(width, height);
    });
  }

  private clearDisplay() {
    for (const dispose of this.releases.splice(0)) dispose();
    this.resultObjects.length = 0;
    for (const child of [...this.children.list]) child.destroy();
    for (const key of this.texturesOwned.splice(0)) this.textures.remove(key);
  }
  protected texture(name: string, w: number, h: number, paint: (c: Brush) => void) {
    const key = `${this.id}-art-${name}`;
    const painted = createPaintedCanvasTexture(this, key, Math.ceil(w), Math.ceil(h), paint);
    if (!painted) throw new Error(`Could not create ${key}`);
    this.texturesOwned.push(key);
    return key;
  }
  /** Keep illustrated pieces together in one GPU texture, including rotating sprites. */
  protected atlas(name: string, count: number, paint: (c: Brush, i: number) => void) {
    const key = this.texture(name, 512, 128 * Math.ceil(count / 4), (c) => {
      for (let i = 0; i < count; i++) {
        c.save();
        c.translate(128 * (i % 4), 128 * Math.floor(i / 4));
        c.beginPath();
        c.rect(0, 0, 128, 128);
        c.clip();
        paint(c, i);
        c.restore();
      }
    });
    const texture = this.textures.get(key);
    for (let i = 0; i < count; i++)
      texture.add(String(i), 0, 128 * (i % 4), 128 * Math.floor(i / 4), 128, 128);
    return key;
  }
  protected backdrop(c: Brush) {
    night(c, this.view, this.accent);
  }
  /** Flatten a static playfield into the existing sky when its layout changes.
   * Keep moving tokens, effects and touch targets on the live display list. */
  protected paintPlayfield(art: Phaser.GameObjects.Graphics) {
    const key = `${this.id}-art-background`;
    const surface = this.textures.get(key) as Phaser.Textures.CanvasTexture;
    this.backdrop(surface.context);
    art.generateTexture(key, this.view.width, this.view.height).clear();
  }
  private build() {
    const {
      width: w,
      height: h,
      cx,
      header,
      footer,
      stacked,
      touch,
      unit,
      font,
      margin,
      actionWidth,
      ratio,
    } = this.view;
    this.scale.setGameSize(w, h);
    const key = this.texture('background', w, h, (c) => this.backdrop(c));
    this.add.image(0, 0, key).setOrigin(0).setDepth(-10);
    const backWidth = Math.min(w * 0.19, Math.max(150 * ratio, 86 * unit));
    const top = touch / 2 + Math.max(10, 9 * unit);
    const short = w / unit < 750;
    this.button(
      margin + backWidth / 2,
      top,
      'back',
      short ? 'Back' : this.backLabel(),
      () => this.leave(),
      'secondary',
      7,
      backWidth,
      touch,
    );
    this.pauseButton = this.presentation.pauseAction
      ? undefined
      : this.button(
          margin + backWidth + touch / 2 + 12,
          top,
          'pause',
          'Ⅱ',
          () => this.pause(),
          'secondary',
          7,
          touch,
          touch,
        );
    const space = Math.min(cx - margin - backWidth - touch - 28, cx - 128 * unit);
    const titleY = stacked ? top + touch / 2 + font * 1.18 : top - 4;
    const title = this.text(cx, titleY, this.title, Math.max(38 * ratio, 20 * unit), '#fff1be')
      .setFontStyle('italic bold')
      .setStroke('#3a124d', 7)
      .setShadow(0, 4, '#d95591', 0, true, true)
      .setName(this.id + '-title');
    this.fitLabel(title, stacked ? w - margin * 2 : space * 2);
    this.tally = this.text(cx, header - font * 0.69, '', font, '#ffdc8b').setName(
      this.id + '-tally',
    );
    const actionY = stacked ? h - touch / 2 - 20 : h - footer / 2;
    this.action = this.button(
      stacked ? cx : w - actionWidth / 2 - margin,
      actionY,
      this.presentation.actionName ?? 'action',
      '',
      () => this.activate(),
      'primary',
      7,
      actionWidth,
      touch,
    );
    this.status = this.text(
      stacked ? cx : (w - actionWidth - margin) / 2,
      stacked ? h - footer + font * 0.75 : actionY,
      '',
      font * 1.07,
    ).setName(this.id + '-status');
    for (const t of [this.status, this.tally]) t.setStroke('#140e33', 4).setDepth(6);
    this.createBoard();
  }
  protected fitLabel(label: Phaser.GameObjects.Text, room: number) {
    label.setScale(Math.min(1, Math.max(1, room) / Math.max(1, label.width)));
    return label;
  }
  private fitHud() {
    const { width: w, stacked, actionWidth, unit } = this.view;
    this.fitLabel(this.tally, stacked ? w * 0.94 : Math.min(w * 0.7, w - 282 * unit));
    this.fitLabel(this.status, w * 0.94 - (stacked ? 0 : actionWidth));
    this.fitLabel(this.action.label, actionWidth * 0.9);
    if (this.presentation.gameplayAudio) {
      const ownsAudio = this.phase === 'playing';
      if (this.action.hitTarget.getData('activity-owned-audio') !== ownsAudio)
        this.action.hitTarget.setData('activity-owned-audio', ownsAudio);
    }
    for (const obj of this.pauseButton?.objects ?? []) obj.setVisible(this.phase === 'playing');
  }
  protected text(x: number, y: number, value: string, size: number, color = '#fff1d7') {
    return createUiText(this, x, y, value, {
      color,
      fontSize: `${Math.round(size)}px`,
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }
  protected button(
    x: number,
    y: number,
    name: string,
    value: string,
    press: () => void,
    variant: 'primary' | 'secondary' = 'secondary',
    depth = 5,
    width = 84,
    height = 55,
  ) {
    const id = `${this.id}-${name}`;
    const plate = this.add.graphics().setDepth(depth);
    const hitTarget = createUiActionHitTarget(this, x, y, width, height, id).setDepth(depth + 1);
    const gold = variant === 'primary';
    const label = this.text(
      x,
      y,
      value,
      Math.min(height * 0.42, width / Math.max(2.1, value.length * 0.73)),
      gold ? '#4b2345' : '#fff6e9',
    )
      .setName(id + '-label')
      .setDepth(depth + 2);
    const paint = (selected = false) =>
      drawEnamel(
        plate.clear(),
        x,
        y,
        width,
        height,
        gold ? 'gold' : 'plum',
        Math.min(30, height * 0.47),
        selected,
      );
    paint();
    let idDown: number | null = null;
    hitTarget
      .on('pointerdown', (p: Phaser.Input.Pointer) => {
        idDown = p.id;
        paint(true);
      })
      .on('pointerout', () => {
        idDown = null;
        paint();
      })
      .on('pointerup', (p: Phaser.Input.Pointer) => {
        const ok = idDown === p.id;
        idDown = null;
        paint();
        if (ok) press();
      });
    return { label, hitTarget, objects: [plate, hitTarget, label] };
  }
  protected dragArea(
    name: string,
    x: number,
    y: number,
    width: number,
    height: number,
    move: (p: Phaser.Input.Pointer) => void,
    stop?: () => void,
  ) {
    let drag: number | null = null;
    const area = this.add
      .rectangle(x, y, width, height, 0, 0)
      .setDepth(4)
      .setName(`${this.id}-${name}`)
      .setInteractive({ useHandCursor: true });
    if (this.presentation.gameplayAudio) area.setData('activity-owned-audio', true);
    area.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.phase === 'playing' && drag === null) {
        drag = p.id;
        move(p);
      }
    });
    const moved = (p: Phaser.Input.Pointer) => {
      if (this.phase === 'playing' && drag === p.id && p.isDown) move(p);
    };
    const release = (p?: Phaser.Input.Pointer) => {
      if (!p || drag === p.id) {
        drag = null;
        stop?.();
      }
    };
    this.input.on('pointermove', moved).on('pointerup', release).on('pointerupoutside', release);
    this.events.on('arcade-pause', release);
    this.releases.push(() => {
      this.input
        .off('pointermove', moved)
        .off('pointerup', release)
        .off('pointerupoutside', release);
      this.events.off('arcade-pause', release);
    });
    return area;
  }

  protected finish(score: number, title: string, detail: string) {
    this.phase = 'result';
    this.controls.clear();
    const firstResult = this.result === null;
    this.result = { score, title, detail, saved: this.cabinet.settle(score) };
    if (firstResult && this.presentation.gameplayAudio && score > 0)
      playActivitySfx('activity-success');
    this.drawResult();
  }
  private drawResult() {
    if (!this.result) return;
    for (const object of this.resultObjects.splice(0)) object.destroy();
    const { score, title, detail, saved } = this.result;
    const units = (this.isPaid ? 'ticket' : 'point') + (score === 1 ? '' : 's');
    const reward = saved ? `${score} ${units} earned` : 'Could not save your tickets. Try again.';
    const action = saved ? this.replayLabel : 'Save tickets';
    if (this.presentation.inlineResult) {
      this.status.setText(saved ? title : reward);
      this.tally.setText(detail);
      this.action.label.setText(action);
      return;
    }
    const { cx: x, height: h, width: w, touch } = this.view;
    const y = h / 2,
      wide = Math.min(770, w - 30),
      stack = wide < 620;
    const high = Math.min(h - 16, Math.max(342, (stack ? 2 : 1) * touch + 258));
    const screen = this.add.rectangle(x, y, w, h, 0x100a2a, 0.72).setDepth(12).setInteractive();
    const panel = this.add
      .graphics()
      .setDepth(13)
      .setName(this.id + '-result');
    drawEnamel(panel, x, y, wide, high, 'panel', 31);
    this.resultObjects.push(screen, panel);
    for (const [off, label, size, col, name] of [
      [61, title, 40, '#ffe2a2', 'title'],
      [125, detail, 26, '#ffedff', 'detail'],
      [177, reward, 25, '#91f5f9', 'score'],
    ] as const) {
      const text = this.text(x, y - high / 2 + off, label, size, col)
        .setDepth(15)
        .setName(`${this.id}-result-${name}`);
      this.resultObjects.push(this.fitLabel(text, wide - 42));
    }
    const by = y + high / 2 - touch / 2 - 29,
      bw = stack ? wide - 50 : wide * 0.43;
    const key = this.id === 'pearl-pitch' ? (saved ? 'replay' : 'retry-save') : 'result-action';
    this.resultObjects.push(
      ...this.button(
        stack ? x : x - wide * 0.23,
        stack ? by - touch - 15 : by,
        key,
        action,
        () => this.activate(),
        'primary',
        17,
        bw,
        touch,
      ).objects,
      ...this.button(
        stack ? x : x + wide * 0.23,
        by,
        'result-back',
        this.backLabel(),
        () => this.leave(),
        'secondary',
        17,
        bw,
        touch,
      ).objects,
    );
  }
  private ready() {
    for (const object of this.resultObjects.splice(0)) object.destroy();
    this.result = null;
    this.phase = 'ready';
    this.resetGame();
    this.status.setText(this.presentation.introduction);
    this.tally.setText(this.isPaid ? this.cabinet.entry.balance : 'Free practice');
    this.action.label.setText(
      this.isPaid ? this.cabinet.entry.label : (this.presentation.startLabel ?? 'Start practice'),
    );
    if (!this.isPaid && this.presentation.autoPractice) this.activate();
    this.fitHud();
  }
  private activate() {
    if (this.phase === 'playing') {
      this.onAction();
      return;
    }
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.tweens.resumeAll();
      this.status.setText(this.pausedMessage);
      this.action.label.setText(this.pausedAction);
      return;
    }
    if (this.phase === 'result' && this.result) {
      if (this.result.saved) this.replay();
      else this.finish(this.result.score, this.result.title, this.result.detail);
      return;
    }
    const error = this.cabinet.start(this.roundLevel);
    if (error) {
      this.status.setText(error);
      return;
    }
    this.phase = 'playing';
    this.status.setText(this.presentation.instructions);
    this.startGame();
  }
  protected pause() {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.controls.clear();
    this.events.emit('arcade-pause');
    this.tweens.pauseAll();
    this.onPause();
    this.pausedMessage = this.status.text;
    this.pausedAction = this.action.label.text;
    this.status.setText('Paused. Continue when you are ready.');
    this.action.label.setText('Resume');
  }
  private backLabel() {
    return this.isPaid ? 'Back to Arcade' : 'Back to Games';
  }
  private leave() {
    returnFromMiniGame(this, this.session);
  }
}
