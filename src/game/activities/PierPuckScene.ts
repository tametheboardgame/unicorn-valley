import Phaser from 'phaser';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import {
  advancePierPuck,
  createPierPuckMatch,
  PIER_PUCK_GOALS_TO_WIN,
  PIER_PUCK_TABLE,
  PIER_PUCK_TICKETS_PER_GOAL,
  type PierPuckMatch,
} from '../minigames/PierPuckRules';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import { bindSceneLifecycle } from '../scenes/SceneLifecycleScope';
import {
  type ConfirmationButtonPresentation,
  createConfirmationButton,
} from '../ui/ConfirmationModalStyle';
import { createUiText } from '../ui/UiPrimitives';

export const PIER_PUCK_CONTRACT = defineSceneContract({
  key: 'PierPuckScene',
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

const LEFT = 280;
const TOP = 162;
const CENTRE = 640;
const PLAYER_COLOR = 0xdd849e;
const KEEPER_COLOR = 0x7fc5d8;
const { width, height, goalWidth } = PIER_PUCK_TABLE;
type MatchStatus = 'ready' | 'playing' | 'paused' | 'result' | 'save-retry';

export class PierPuckScene extends Phaser.Scene {
  private session!: MiniGameSession;
  private cabinet!: ArcadeCabinetRound;
  private match!: PierPuckMatch;
  private state: MatchStatus = 'ready';
  private target!: TablePoint;
  private pointerId: number | null = null;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private action!: ConfirmationButtonPresentation;
  private message!: Phaser.GameObjects.Text;
  private tally!: Phaser.GameObjects.Text;
  private playerScore!: Phaser.GameObjects.Text;
  private keeperScore!: Phaser.GameObjects.Text;
  private serve!: Phaser.GameObjects.Text;
  private mallet!: Phaser.GameObjects.Graphics;
  private keeper!: Phaser.GameObjects.Graphics;
  private puck!: Phaser.GameObjects.Graphics;

  public constructor() {
    super(PIER_PUCK_CONTRACT.key);
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== MINI_GAME_IDS.pierPuck) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    this.cabinet = new ArcadeCabinetRound(session);
    this.createTable();
    this.ready();
    const keyboard = this.input.keyboard;
    this.cursors = keyboard?.createCursorKeys();
    keyboard?.on('keydown-SPACE', this.actionKey, this);
    keyboard?.on('keydown-ENTER', this.actionKey, this);
    keyboard?.on('keydown-ESC', this.leave, this);
    this.input.on('pointermove', this.movePointer, this);
    this.input.on('pointerup', this.releasePointer, this);
    this.input.on('pointerupoutside', this.releasePointer, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.pause, this);
    bindSceneLifecycle(this.events).own(() => {
      keyboard?.off('keydown-SPACE', this.actionKey, this);
      keyboard?.off('keydown-ENTER', this.actionKey, this);
      keyboard?.off('keydown-ESC', this.leave, this);
      this.input.off('pointermove', this.movePointer, this);
      this.input.off('pointerup', this.releasePointer, this);
      this.input.off('pointerupoutside', this.releasePointer, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.pause, this);
      this.pointerId = null;
    });
  }

  public update(_time: number, delta: number): void {
    if (this.state !== 'playing') return;
    const { player, goals } = this.match;
    const beforeGoals = goals.player + goals.keeper;
    const wasServing = this.match.serveSeconds > 0;
    const moveX =
      Number(this.cursors?.right.isDown ?? false) - Number(this.cursors?.left.isDown ?? false);
    const moveY =
      Number(this.cursors?.down.isDown ?? false) - Number(this.cursors?.up.isDown ?? false);
    const steering = moveX !== 0 || moveY !== 0;
    const target = steering ? { x: player.x + moveX * 96, y: player.y + moveY * 96 } : this.target;
    advancePierPuck(this.match, delta / 1000, target);
    if (steering) this.target = { x: player.x, y: player.y };
    this.paintMatch();
    if (this.match.winner) {
      this.finish();
    } else if (beforeGoals !== goals.player + goals.keeper) {
      this.message.setText(
        this.match.scorer === 'player' ? 'You scored!' : 'The keeper scored. Next puck!',
      );
    } else if (!wasServing && this.match.serveSeconds > 0) {
      this.message.setText('Fresh puck from the centre.');
    }
  }

  private createTable(): void {
    this.cameras.main.setBackgroundColor('#302541');
    this.text(CENTRE, 49, 'Pier Puck', 43);
    this.text(
      CENTRE,
      100,
      'Drag your pink mallet or use the arrow keys. First to three goals wins.',
      20,
    );
    const frame = this.add.graphics({ x: LEFT, y: TOP }).setName('pier-puck-table');
    frame.fillStyle(0x160f28, 0.45).fillRoundedRect(-24, -20, width + 48, height + 60, 40);
    frame.fillStyle(0xcc8e83).fillRoundedRect(-20, -25, width + 40, height + 50, 34);
    frame.fillStyle(0xffddb0).fillRoundedRect(-13, -19, width + 26, height + 38, 28);
    frame.fillStyle(0x2f5875).fillRoundedRect(-5, -7, width + 10, height + 14, 17);
    frame.fillStyle(0x40768e).fillRoundedRect(0, 0, width, height, 11);
    frame.fillStyle(0x75526a, 0.45).fillRect(6, height / 2, width - 12, height / 2 - 6);
    frame.lineStyle(4, 0xaad8d8, 0.85).lineBetween(0, height / 2, width, height / 2);
    frame.strokeCircle(width / 2, height / 2, 72).strokeCircle(width / 2, height / 2, 8);
    for (const y of [0, height]) {
      const top = y === 0;
      const x = (width - goalWidth) / 2;
      const mouthY = top ? y - 10 : y;
      frame
        .lineStyle(3, top ? KEEPER_COLOR : PLAYER_COLOR, 0.85)
        .beginPath()
        .arc(width / 2, y, 90, top ? 0 : Math.PI, top ? Math.PI : 2 * Math.PI)
        .strokePath();
      frame.fillStyle(top ? 0x294559 : 0x513849).fillRoundedRect(x, mouthY, goalWidth, 11, 5);
      frame.lineStyle(2, 0xf8dfb1, 0.76).lineBetween(x + 5, y, x + goalWidth - 5, y);
      for (const post of [x, x + goalWidth]) {
        frame.fillStyle(0xffe5bd).fillCircle(post, y, 6);
      }
    }
    this.text(137, 286, 'You', 24).setColor('#ffd4dd');
    this.text(1143, 286, 'Harbour Keeper', 22).setColor('#beeaf0');
    this.playerScore = this.text(137, 338, '', 43).setName('pier-puck-player-score');
    this.keeperScore = this.text(1143, 338, '', 43).setName('pier-puck-keeper-score');
    this.mallet = this.drawMallet(PLAYER_COLOR, 0x8d4664, 'pier-puck-player');
    this.keeper = this.drawMallet(KEEPER_COLOR, 0x356281, 'pier-puck-keeper');
    this.puck = this.add.graphics().setName('pier-puck-disc').setDepth(2);
    this.puck.fillStyle(0x213046, 0.6).fillEllipse(3, 5, 30, 23);
    this.puck.fillStyle(0x25314b).fillCircle(0, 0, 13);
    this.puck.lineStyle(3, 0xffe2ac).strokeCircle(0, 0, 11);
    this.puck.fillStyle(0xeec383).fillCircle(0, 0, 4);

    this.serve = this.text(CENTRE, 281, '', 23).setDepth(3).setName('pier-puck-serve');
    this.message = this.text(CENTRE, 609, '', 21).setName('pier-puck-message');
    this.tally = this.text(165, 656, '', 17).setName('pier-puck-tally');
    this.action = createConfirmationButton(this, {
      name: 'pier-puck-action',
      x: CENTRE,
      y: 658,
      width: 285,
      height: 53,
      depth: 3,
      label: '',
      variant: 'primary',
      onActivate: () => this.activate(),
    });
    createConfirmationButton(this, {
      name: 'pier-puck-back',
      x: 1122,
      y: 59,
      width: 240,
      height: 53,
      depth: 3,
      label: this.cabinet.isPaid ? 'Back to Arcade' : 'Back to Games',
      variant: 'secondary',
      onActivate: () => this.leave(),
    });
    this.add
      .rectangle(CENTRE, TOP + height * 0.75, width, height / 2, 0, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.state !== 'playing' || this.pointerId !== null) return;
        this.pointerId = pointer.id;
        this.movePointer(pointer);
      });
  }

  private drawMallet(top: number, side: number, name: string): Phaser.GameObjects.Graphics {
    const mallet = this.add.graphics().setName(name).setDepth(1);
    mallet.fillStyle(0x1a273a, 0.45).fillEllipse(4, 8, 58, 50);
    mallet.fillStyle(side).fillCircle(0, 2, 26);
    mallet.fillStyle(top).fillCircle(0, -2, 23);
    mallet.lineStyle(3, 0xfff1d3, 0.7).strokeCircle(0, -2, 16);
    mallet.fillStyle(side).fillCircle(0, -2, 9);
    return mallet;
  }

  private paintMatch(): void {
    const { player, keeper, puck, goals, serveSeconds } = this.match;
    this.mallet.setPosition(LEFT + player.x, TOP + player.y);
    this.keeper.setPosition(LEFT + keeper.x, TOP + keeper.y);
    this.puck.setPosition(LEFT + puck.x, TOP + puck.y);
    const playerScore = `${goals.player} / ${PIER_PUCK_GOALS_TO_WIN}`;
    const keeperScore = `${goals.keeper} / ${PIER_PUCK_GOALS_TO_WIN}`;
    const serveText =
      this.state === 'paused'
        ? 'Paused'
        : this.state === 'playing' && serveSeconds > 0
          ? 'Puck incoming!'
          : '';
    if (this.playerScore.text !== playerScore) this.playerScore.setText(playerScore);
    if (this.keeperScore.text !== keeperScore) this.keeperScore.setText(keeperScore);
    if (this.serve.text !== serveText) this.serve.setText(serveText);
  }

  private movePointer(pointer: Phaser.Input.Pointer): void {
    if (this.state === 'playing' && pointer.id === this.pointerId) {
      this.target = { x: pointer.x - LEFT, y: pointer.y - TOP };
    }
  }

  private releasePointer(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.pointerId) this.pointerId = null;
  }

  private actionKey(event: KeyboardEvent): void {
    if (!event.repeat) this.activate();
  }

  private activate(): void {
    if (this.state === 'playing') {
      this.pause();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.action.label.setText('Pause');
      this.message.setText('Drag your mallet to meet the puck.');
    } else if (this.state === 'result') {
      this.ready();
    } else if (this.state === 'save-retry') {
      this.finish();
    } else {
      const error = this.cabinet.start();
      if (error) {
        this.message.setText(error);
        return;
      }
      this.state = 'playing';
      this.action.label.setText('Pause');
      this.tally.setText(this.cabinet.isPaid ? 'Arcade match' : 'Practice match');
      this.message.setText('Drag your mallet to meet the puck.');
    }
  }

  private pause(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.pointerId = null;
    this.target = { x: this.match.player.x, y: this.match.player.y };
    this.action.label.setText('Resume match');
    this.message.setText('Resume when you are ready.');
    this.paintMatch();
  }

  private ready(): void {
    this.state = 'ready';
    this.pointerId = null;
    this.match = createPierPuckMatch(!this.cabinet.isPaid);
    this.target = { x: this.match.player.x, y: this.match.player.y };
    this.paintMatch();
    this.action.label.setText(this.cabinet.isPaid ? this.cabinet.entry.label : 'Start practice');
    this.tally.setText(this.cabinet.isPaid ? this.cabinet.entry.balance : 'Free practice');
    this.message.setText(
      this.cabinet.isPaid
        ? 'Earn two tickets for every goal you score.'
        : 'Try a slower match against the Harbour Keeper.',
    );
  }

  private finish(): void {
    const earned = this.match.goals.player * PIER_PUCK_TICKETS_PER_GOAL;
    const saved = this.cabinet.settle(earned);
    this.state = saved ? 'result' : 'save-retry';
    this.pointerId = null;
    this.serve.setText('');
    this.action.label.setText(saved ? 'Play again' : 'Save tickets');
    this.message.setText(
      saved
        ? this.match.winner === 'player'
          ? 'You won the match!'
          : 'Well played! The Harbour Keeper won this one.'
        : 'Your tickets could not be saved. Tap Save tickets to try again.',
    );
    this.tally.setText(
      this.cabinet.isPaid && saved ? `${earned} tickets earned` : 'Match complete',
    );
  }

  private leave(): void {
    returnFromMiniGame(this, this.session);
  }

  private text(x: number, y: number, value: string, size: number): Phaser.GameObjects.Text {
    return createUiText(this, x, y, value, {
      color: '#fff1d7',
      fontSize: `${size}px`,
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }
}
