import type Phaser from 'phaser';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  advanceMaze,
  createMazeRound,
  type MazePower,
  mazeClouds,
  MOONLIGHT_HOME_BONUS,
  MOONLIGHT_LEVELS,
  MOONLIGHT_TIME_PICKUP_MS,
} from '../minigames/MoonlightMazeRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const MOONLIGHT_MAZE_CONTRACT = arcadeChallengeContract('MoonlightMazeScene');
const TOP = 176;
const BOARD_CENTRE = 549;
const BOARD_WIDTH = 748;
const BOARD_HEIGHT = 396;
const CONTROL_X = 1094;
const POWER_DISPLAY: Readonly<
  Record<MazePower, { mark: string; colour: number; message: string }>
> = {
  time: { mark: '+', colour: 0xf8d483, message: 'Time Star! Eight extra seconds.' },
  shield: { mark: '◇', colour: 0xdba2e4, message: 'Moon Shield! It protects you from one cloud.' },
  freeze: { mark: '✦', colour: 0x8bdbe4, message: 'Frost Spark! Walk through frozen clouds.' },
};

function directionFrom(dx: number, dy: number): ArcadeDirection {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export class MoonlightMazeScene extends ArcadeChallengeScene {
  private levelIndex = 0;
  private round = createMazeRound();
  private remainingMs = 0;
  private stepMs = 0;
  private carriedScore = 0;
  private broughtHome = 0;
  private tile = 44;
  private left = 185;
  private board!: Phaser.GameObjects.Graphics;
  private pieces!: Phaser.GameObjects.Graphics;
  private levelName!: Phaser.GameObjects.Text;
  private effects!: Phaser.GameObjects.Text;
  private pickupMarks: Phaser.GameObjects.Text[] = [];

  public constructor() {
    super(MOONLIGHT_MAZE_CONTRACT.key, {
      id: MINI_GAME_IDS.moonlightMaze,
      title: 'Moonlight Maze',
      instructions:
        'Swipe or use the arrows or WASD to collect critters and guide them to the lit stable.',
      introduction: 'Three mazes. Collect power-ups along the way.',
      accent: 0xac9bdd,
    });
  }

  protected createBoard(): void {
    this.board = this.add.graphics().setName('moonlight-maze-board');
    this.pieces = this.add.graphics().setDepth(2).setName('moonlight-maze-pieces');
    this.levelName = this.text(CONTROL_X, 214, '', 20).setName('moonlight-maze-level');
    this.effects = this.text(CONTROL_X, 530, '', 17).setName('moonlight-maze-power');
    this.pickupMarks = Array.from(
      { length: Math.max(...MOONLIGHT_LEVELS.map(({ pickups }) => pickups.length)) },
      () => this.text(0, 0, '', 20, '#342743').setDepth(3),
    );
    for (const [label, y, color] of [
      ['+  Extra time', 423, '#f8d483'],
      ['◇  Moon Shield', 450, '#dba2e4'],
      ['✦  Freeze clouds', 477, '#8bdbe4'],
    ] as const) {
      this.text(CONTROL_X, y, label, 18, color);
    }
    this.add
      .rectangle(BOARD_CENTRE, TOP + BOARD_HEIGHT / 2, BOARD_WIDTH, BOARD_HEIGHT, 0, 0)
      .setName('moonlight-maze-swipe')
      .setDepth(3)
      .setInteractive()
      .on('pointerup', (pointer: Phaser.Input.Pointer) => {
        const dx = pointer.x - pointer.downX;
        const dy = pointer.y - pointer.downY;
        if (Math.hypot(dx, dy) > 16) {
          this.queue(directionFrom(dx, dy));
          return;
        }
        const player = this.cell(this.round.player);
        const tx = pointer.x - player.x;
        const ty = pointer.y - player.y;
        if (Math.hypot(tx, ty) > this.tile / 2) this.queue(directionFrom(tx, ty));
      });
    for (const [direction, x, y, arrow] of [
      ['up', CONTROL_X, 280, '↑'],
      ['left', CONTROL_X - 65, 344, '←'],
      ['down', CONTROL_X, 344, '↓'],
      ['right', CONTROL_X + 65, 344, '→'],
    ] as const)
      this.button(x, y, direction, arrow, () => this.queue(direction), 'secondary', 5, 58);
  }

  protected resetGame(): void {
    this.levelIndex = 0;
    this.carriedScore = 0;
    this.broughtHome = 0;
    this.setupLevel();
  }

  private setupLevel(): void {
    this.round = createMazeRound(MOONLIGHT_LEVELS[this.levelIndex]);
    const { level } = this.round;
    this.remainingMs = (level.seconds + (this.isPaid ? 0 : 12)) * 1000;
    this.stepMs = 0;
    this.tile = Math.floor(
      Math.min(BOARD_WIDTH / level.board[0].length, BOARD_HEIGHT / level.board.length),
    );
    this.left = BOARD_CENTRE - (this.tile * level.board[0].length) / 2;
    this.levelName.setText(level.name);
    this.drawBoard();
    this.paint();
  }

  protected startGame(): void {
    this.status.setText('Find every critter and return home. Watch the drifting clouds.');
    this.action.label.setText('Pause');
    this.showTally();
  }

  protected onAction(): void {
    if (this.round.home) {
      this.levelIndex++;
      this.setupLevel();
      this.startGame();
    } else {
      this.pause();
    }
  }

  protected override onDirection(direction: ArcadeDirection): void {
    this.queue(direction);
  }

  private queue(direction: ArcadeDirection): void {
    if (this.phase === 'playing' && !this.round.home) this.round.turn = direction;
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing' || this.round.home) return;
    const elapsed = Math.min(delta, 100);
    const previousSecond = Math.ceil(this.remainingMs / 1000);
    this.remainingMs = Math.max(0, this.remainingMs - elapsed);
    this.stepMs += elapsed;
    if (this.stepMs >= this.round.level.stepMs && this.remainingMs > 0) {
      this.stepMs -= this.round.level.stepMs;
      this.move();
    }
    if (Math.ceil(this.remainingMs / 1000) !== previousSecond) this.showTally();
    if (this.remainingMs === 0 && !this.round.home) {
      this.finish(
        this.carriedScore + this.round.collected.size,
        'The lanterns went out',
        `${this.levelIndex} of ${MOONLIGHT_LEVELS.length} mazes cleared`,
      );
    }
  }

  private move(): void {
    const { outcome, power } = advanceMaze(this.round);
    if (power === 'time') this.remainingMs += MOONLIGHT_TIME_PICKUP_MS;
    if (outcome === 'bumped') {
      this.remainingMs = Math.max(0, this.remainingMs - 3500);
      this.status.setText('A cloud sent you home. Your critters stayed with you.');
    } else if (outcome === 'shielded') {
      this.status.setText('Your Moon Shield blocked the cloud!');
    } else if (power) {
      this.status.setText(POWER_DISPLAY[power].message);
    } else if (outcome === 'collected') {
      this.status.setText(
        this.round.collected.size === this.round.level.critters.length
          ? 'All found! Return to the lit stable.'
          : 'A critter joined you!',
      );
    }
    if (outcome !== 'moving' || power) this.showTally();
    this.paint();
    if (outcome === 'home') this.completeLevel();
  }

  private completeLevel(): void {
    const count = this.round.collected.size;
    this.broughtHome += count;
    this.carriedScore += count + MOONLIGHT_HOME_BONUS;
    if (this.levelIndex === MOONLIGHT_LEVELS.length - 1) {
      this.finish(
        this.carriedScore,
        'Everyone is home!',
        `${this.broughtHome} critters rescued across all three mazes`,
      );
      return;
    }
    this.status.setText(
      `${count} critters home! Ready for ${MOONLIGHT_LEVELS[this.levelIndex + 1].name}?`,
    );
    this.action.label.setText('Next maze');
  }

  private showTally(): void {
    const tally = `Maze ${this.levelIndex + 1} of ${MOONLIGHT_LEVELS.length}   ·   ${Math.ceil(this.remainingMs / 1000)} seconds   ·   ${this.round.collected.size} of ${this.round.level.critters.length} critters`;
    if (this.tally.text !== tally) this.tally.setText(tally);
  }

  private cell({ x, y }: TablePoint): TablePoint {
    return { x: this.left + (x + 0.5) * this.tile, y: TOP + (y + 0.5) * this.tile };
  }

  private drawBoard(): void {
    const art = this.board.clear();
    const { board, stable } = this.round.level;
    const width = board[0].length * this.tile;
    const height = board.length * this.tile;
    art.fillStyle(0x211939).fillRoundedRect(this.left - 20, TOP - 15, width + 40, height + 32, 24);
    art.fillStyle(0x8979b1).fillRoundedRect(this.left - 11, TOP - 8, width + 22, height + 19, 18);
    board.forEach((row, y) => {
      [...row].forEach((letter, x) => {
        const px = this.left + x * this.tile;
        const py = TOP + y * this.tile;
        if (letter === '#') {
          art.fillStyle(0x58527e).fillRoundedRect(px + 1, py + 1, this.tile - 2, this.tile - 2, 5);
          art.fillStyle(0x746a9e).fillRoundedRect(px + 3, py + 3, this.tile - 6, 6, 3);
        } else {
          art.fillStyle((x + y) % 2 ? 0x353258 : 0x3b385d).fillRect(px, py, this.tile, this.tile);
        }
      });
    });
    const { x, y } = this.cell(stable);
    art.fillStyle(0xf3cb8d).fillRoundedRect(x - 14, y - 7, 28, 21, 5);
    art.fillTriangle(x - 16, y - 6, x, y - 16, x + 16, y - 6);
    art.fillStyle(0x8f5c73).fillRoundedRect(x - 5, y + 1, 10, 12, 3);
  }

  private paint(): void {
    const art = this.pieces.clear();
    const { level } = this.round;
    for (const [index, critter] of level.critters.entries()) {
      if (this.round.collected.has(index)) continue;
      const { x, y } = this.cell(critter);
      art.fillStyle(0xffd387, 0.24).fillCircle(x, y, 15);
      art
        .fillStyle(0xffdca2)
        .fillEllipse(x, y + 2, 23, 16)
        .fillCircle(x - 6, y - 5, 4)
        .fillCircle(x + 6, y - 5, 4);
      art
        .fillStyle(0x6e5273)
        .fillCircle(x - 4, y, 1.8)
        .fillCircle(x + 4, y, 1.8);
    }
    this.pickupMarks.forEach((mark, index) => {
      const pickup = level.pickups[index];
      if (!pickup || this.round.usedPickups.has(index)) {
        mark.setVisible(false);
        return;
      }
      const { x, y } = this.cell(pickup);
      const power = POWER_DISPLAY[pickup.kind];
      art.fillStyle(power.colour).fillCircle(x, y, 12);
      mark.setPosition(x, y).setText(power.mark).setVisible(true);
    });
    const frozen = this.round.freezeTicks > 0;
    for (const cloud of mazeClouds(level, this.round.patrolTick)) {
      const { x, y } = this.cell(cloud);
      art
        .fillStyle(frozen ? 0x9ad3ef : 0x9b91bc)
        .fillCircle(x - 8, y + 2, 8)
        .fillCircle(x, y - 4, 10)
        .fillCircle(x + 8, y + 2, 8);
      art
        .fillStyle(0x4e416d)
        .fillCircle(x - 4, y + 1, 2)
        .fillCircle(x + 4, y + 1, 2);
    }
    const { x, y } = this.cell(this.round.player);
    if (this.round.shield) art.lineStyle(2, 0xdba2e4).strokeCircle(x, y, 16);
    art.fillStyle(0xffe7d2).fillEllipse(x + 1, y + 4, 23, 17);
    art.fillStyle(0xd398ca).fillEllipse(x - 7, y + 2, 8, 17);
    art.fillStyle(0xffe7d2).fillCircle(x + 7, y - 3, 9);
    art.fillStyle(0xffcb77).fillTriangle(x + 9, y - 16, x + 5, y - 8, x + 11, y - 8);
    art.fillStyle(0x453259).fillCircle(x + 11, y - 4, 1.7);
    const effects = [
      this.round.shield ? 'Shield ready' : '',
      frozen ? `Frozen ${Math.ceil((this.round.freezeTicks * level.stepMs) / 1000)}s` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    if (this.effects.text !== effects) this.effects.setText(effects);
  }
}
