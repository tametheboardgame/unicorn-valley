import Phaser from 'phaser';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { type ArcadeDirection, ArcadeKeyboardControls } from '../minigames/ArcadeKeyboardControls';
import type { MiniGameId } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';
import {
  type ConfirmationButtonPresentation,
  createConfirmationButton,
  createConfirmationPanel,
} from '../ui/ConfirmationModalStyle';
import { createUiText } from '../ui/UiPrimitives';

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
}

export abstract class ArcadeChallengeScene extends Phaser.Scene {
  protected phase: 'ready' | 'playing' | 'paused' | 'result' = 'ready';
  protected controls!: ArcadeKeyboardControls;
  protected action!: ConfirmationButtonPresentation;
  protected status!: Phaser.GameObjects.Text;
  protected tally!: Phaser.GameObjects.Text;
  private session!: MiniGameSession;
  private cabinet!: ArcadeCabinetRound;
  private readonly resultObjects: Phaser.GameObjects.GameObject[] = [];
  private pausedMessage = '';
  private pausedAction = '';
  private resultAction: (() => void) | null = null;

  protected constructor(
    key: string,
    private readonly presentation: ChallengePresentation,
  ) {
    super(key);
  }

  protected get isPaid(): boolean {
    return this.cabinet.isPaid;
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== this.presentation.id) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    this.cabinet = new ArcadeCabinetRound(session);
    this.controls = new ArcadeKeyboardControls(this, {
      action: () => this.activate(),
      back: () => this.leave(),
      direction: (direction, repeat) => {
        if (!repeat && this.phase === 'playing') this.onDirection(direction);
      },
    });
    this.cameras.main.setBackgroundColor('#302541');
    this.text(640, 53, this.presentation.title, 43).setName(`${this.presentation.id}-title`);
    this.text(640, 106, this.presentation.instructions, 21);
    this.tally = this.text(640, 143, '', 19).setName(`${this.presentation.id}-tally`);
    this.status = this.text(640, 600, '', 21).setName(`${this.presentation.id}-status`);
    this.action = this.button(640, 654, 'action', '', () => this.activate(), 'primary', 5, 264);
    this.button(1120, 55, 'back', this.backLabel(), () => this.leave(), 'secondary', 5, 236);
    this.createBoard();
    this.ready();
    this.game.events.on(Phaser.Core.Events.BLUR, this.pause, this);
    bindSceneLifecycle(this.events).own(() => {
      this.game.events.off(Phaser.Core.Events.BLUR, this.pause, this);
      this.resultObjects.length = 0;
      this.resultAction = null;
    });
  }

  protected abstract createBoard(): void;
  protected abstract resetGame(): void;
  protected abstract startGame(): void;
  protected abstract onAction(): void;
  protected onDirection(_direction: ArcadeDirection): void {}

  protected text(x: number, y: number, value: string, size: number, color = '#fff1d7') {
    return createUiText(this, x, y, value, {
      color,
      fontSize: `${size}px`,
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  protected button(
    x: number,
    y: number,
    name: string,
    label: string,
    onActivate: () => void,
    variant: 'primary' | 'secondary' = 'secondary',
    depth = 5,
    width = 84,
    height = 55,
  ) {
    return createConfirmationButton(this, {
      x,
      y,
      name: `${this.presentation.id}-${name}`,
      label,
      onActivate,
      variant,
      depth,
      width,
      height,
    });
  }

  protected dragArea(
    name: string,
    x: number,
    y: number,
    width: number,
    height: number,
    move: (pointer: Phaser.Input.Pointer) => void,
  ): void {
    let drag: number | null = null;
    const area = this.add
      .rectangle(x, y, width, height, 0, 0)
      .setName(`${this.presentation.id}-${name}`)
      .setDepth(3)
      .setInteractive({ useHandCursor: true });
    area.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.phase !== 'playing') return;
      drag = pointer.id;
      move(pointer);
    });
    const moved = (pointer: Phaser.Input.Pointer) => {
      if (this.phase === 'playing' && drag === pointer.id && pointer.isDown) move(pointer);
    };
    const release = (pointer: Phaser.Input.Pointer) => {
      if (drag === pointer.id) drag = null;
    };
    this.input.on('pointermove', moved).on('pointerup', release).on('pointerupoutside', release);
    bindSceneLifecycle(this.events).own(() => {
      this.input
        .off('pointermove', moved)
        .off('pointerup', release)
        .off('pointerupoutside', release);
    });
  }

  protected finish(score: number, title: string, detail: string): void {
    this.phase = 'result';
    this.controls.clear();
    for (const object of this.resultObjects.splice(0)) object.destroy();
    const saved = this.cabinet.settle(score);
    this.resultAction = saved ? () => this.ready() : () => this.finish(score, title, detail);
    const units = this.isPaid
      ? score === 1
        ? 'ticket'
        : 'tickets'
      : score === 1
        ? 'point'
        : 'points';
    this.resultObjects.push(
      this.add.rectangle(640, 360, 1280, 720, 0x302541).setDepth(12).setInteractive(),
      ...createConfirmationPanel(this, {
        name: `${this.presentation.id}-result`,
        x: 640,
        y: 360,
        width: 720,
        height: 342,
        depth: 13,
        accent: this.presentation.accent,
      }),
      this.text(640, 267, title, 42, '#49325b')
        .setDepth(16)
        .setName(`${this.presentation.id}-result-title`),
      this.text(640, 331, detail, 26, '#49325b').setDepth(16),
      this.text(
        640,
        377,
        saved ? `${score} ${units} earned` : 'Could not save your tickets. Try again.',
        22,
        '#49325b',
      )
        .setDepth(16)
        .setName(`${this.presentation.id}-result-score`),
      ...this.button(
        500,
        456,
        'result-action',
        saved ? 'Play again' : 'Save tickets',
        () => this.activate(),
        'primary',
        17,
        222,
      ).objects,
      ...this.button(
        780,
        456,
        'result-back',
        this.backLabel(),
        () => this.leave(),
        'secondary',
        17,
        222,
      ).objects,
    );
  }

  private ready(): void {
    for (const object of this.resultObjects.splice(0)) object.destroy();
    this.resultAction = null;
    this.phase = 'ready';
    this.resetGame();
    this.status.setText(this.presentation.introduction);
    this.tally.setText(this.isPaid ? this.cabinet.entry.balance : 'Free practice');
    this.action.label.setText(this.isPaid ? this.cabinet.entry.label : 'Start practice');
  }

  private activate(): void {
    if (this.phase === 'playing') {
      this.onAction();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.status.setText(this.pausedMessage);
      this.action.label.setText(this.pausedAction);
    } else if (this.phase === 'result') {
      this.resultAction?.();
    } else {
      const error = this.cabinet.start();
      if (error) {
        this.status.setText(error);
        return;
      }
      this.phase = 'playing';
      this.startGame();
    }
  }

  protected pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.controls.clear();
    this.pausedMessage = this.status.text;
    this.pausedAction = this.action.label.text;
    this.status.setText('Paused. Continue when you are ready.');
    this.action.label.setText('Resume');
  }

  private backLabel(): string {
    return this.isPaid ? 'Back to Arcade' : 'Back to Games';
  }

  private leave(): void {
    returnFromMiniGame(this, this.session);
  }
}
