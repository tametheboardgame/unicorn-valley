import type Phaser from 'phaser';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  advanceMaze,
  createMazeRound,
  mazeClouds,
  MOONLIGHT_BOARD,
  MOONLIGHT_CRITTERS,
  MOONLIGHT_HOME_BONUS,
  MOONLIGHT_SECONDS,
  MOONLIGHT_STABLE,
  MOONLIGHT_STEP_MS,
} from '../minigames/MoonlightMazeRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const MOONLIGHT_MAZE_CONTRACT = arcadeChallengeContract('MoonlightMazeScene');
const TILE = 44;
const LEFT = 185;
const TOP = 171;
const BOARD_WIDTH = MOONLIGHT_BOARD[0].length * TILE;
const BOARD_HEIGHT = MOONLIGHT_BOARD.length * TILE;
const CONTROL_X = 1094;

function tileX(x: number): number {
  return LEFT + (x + 0.5) * TILE;
}

function tileY(y: number): number {
  return TOP + (y + 0.5) * TILE;
}

function directionFrom(dx: number, dy: number): ArcadeDirection {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export class MoonlightMazeScene extends ArcadeChallengeScene {
  private round = createMazeRound();
  private remainingMs = MOONLIGHT_SECONDS * 1000;
  private stepMs = 0;
  private pieces!: Phaser.GameObjects.Graphics;

  public constructor() {
    super(MOONLIGHT_MAZE_CONTRACT.key, {
      id: MINI_GAME_IDS.moonlightMaze,
      title: 'Moonlight Maze',
      instructions:
        'Use the arrows, WASD or a swipe to guide the unicorn. Find the critters and bring them home.',
      introduction: 'Collect the four cloud critters, then return to the lit stable.',
      accent: 0xac9bdd,
    });
  }

  protected createBoard(): void {
    const art = this.add.graphics().setName('moonlight-maze-board');
    art.fillStyle(0x211939).fillRoundedRect(164, 154, BOARD_WIDTH + 42, BOARD_HEIGHT + 33, 24);
    art.fillStyle(0x8979b1).fillRoundedRect(173, 160, BOARD_WIDTH + 24, BOARD_HEIGHT + 22, 18);
    art.fillStyle(0x262341).fillRoundedRect(LEFT, TOP, BOARD_WIDTH, BOARD_HEIGHT, 11);
    MOONLIGHT_BOARD.forEach((row, y) => {
      [...row].forEach((tile, x) => {
        const px = LEFT + x * TILE;
        const py = TOP + y * TILE;
        if (tile === '#') {
          art.fillStyle(0x58527e).fillRoundedRect(px + 1, py + 1, TILE - 2, TILE - 2, 5);
          art.fillStyle(0x746a9e).fillRoundedRect(px + 3, py + 3, TILE - 6, 7, 3);
        } else {
          art.fillStyle((x + y) % 2 ? 0x353258 : 0x3b385d).fillRect(px, py, TILE, TILE);
        }
      });
    });
    const stableX = tileX(MOONLIGHT_STABLE.x);
    const stableY = tileY(MOONLIGHT_STABLE.y);
    art.fillStyle(0xf3cb8d).fillRoundedRect(stableX - 17, stableY - 8, 34, 24, 5);
    art.fillTriangle(stableX - 20, stableY - 7, stableX, stableY - 19, stableX + 20, stableY - 7);
    art.fillStyle(0x8f5c73).fillRoundedRect(stableX - 6, stableY + 1, 12, 15, 4);
    this.pieces = this.add.graphics().setDepth(2).setName('moonlight-maze-pieces');
    this.text(CONTROL_X, 480, 'Tap or swipe', 17);
    this.add
      .rectangle(LEFT + BOARD_WIDTH / 2, TOP + BOARD_HEIGHT / 2, BOARD_WIDTH, BOARD_HEIGHT, 0, 0)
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
        const target = {
          x: pointer.x - tileX(this.round.player.x),
          y: pointer.y - tileY(this.round.player.y),
        };
        if (Math.hypot(target.x, target.y) > TILE / 2)
          this.queue(directionFrom(target.x, target.y));
      });
    for (const [direction, x, y, arrow] of [
      ['up', CONTROL_X, 291, '↑'],
      ['left', CONTROL_X - 65, 355, '←'],
      ['down', CONTROL_X, 355, '↓'],
      ['right', CONTROL_X + 65, 355, '→'],
    ] as const)
      this.button(x, y, direction, arrow, () => this.queue(direction), 'secondary', 5, 58);
  }

  protected resetGame(): void {
    this.round = createMazeRound();
    this.remainingMs = MOONLIGHT_SECONDS * 1000;
    this.stepMs = 0;
    this.paint();
  }

  protected startGame(): void {
    this.status.setText('Find all four critters. Look out for the drifting clouds.');
    this.action.label.setText('Pause');
    this.showTally();
  }

  protected onAction(): void {
    this.pause();
  }

  protected override onDirection(direction: ArcadeDirection): void {
    this.queue(direction);
  }

  private queue(direction: ArcadeDirection): void {
    if (this.phase === 'playing') this.round.turn = direction;
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing') return;
    const elapsed = Math.min(delta, 100);
    const previousSecond = Math.ceil(this.remainingMs / 1000);
    this.remainingMs = Math.max(0, this.remainingMs - elapsed);
    this.stepMs += elapsed;
    if (this.stepMs >= MOONLIGHT_STEP_MS) {
      this.stepMs -= MOONLIGHT_STEP_MS;
      const move = advanceMaze(this.round);
      if (move === 'bumped') {
        this.remainingMs = Math.max(0, this.remainingMs - 3500);
        this.status.setText('A cloud sent you back to the stable. Your critters stayed with you.');
      } else if (move === 'collected') {
        this.status.setText(
          this.round.collected.size === MOONLIGHT_CRITTERS.length
            ? 'All found! Guide them back to the lit stable.'
            : 'A critter joined you!',
        );
      }
      if (move !== 'moving') this.showTally();
      this.paint();
    }
    if (Math.ceil(this.remainingMs / 1000) !== previousSecond) this.showTally();
    if (this.round.home || this.remainingMs === 0) {
      this.finish(
        this.round.collected.size + (this.round.home ? MOONLIGHT_HOME_BONUS : 0),
        this.round.home ? 'Everyone is home!' : 'The lanterns went out',
        `${this.round.collected.size} of ${MOONLIGHT_CRITTERS.length} critters found`,
      );
    }
  }

  private showTally(): void {
    const tally = `${Math.ceil(this.remainingMs / 1000)} seconds  ·  ${this.round.collected.size} of ${MOONLIGHT_CRITTERS.length} critters`;
    if (this.tally.text !== tally) this.tally.setText(tally);
  }

  private paint(): void {
    const art = this.pieces.clear();
    for (const [index, critter] of MOONLIGHT_CRITTERS.entries()) {
      if (!this.round.collected.has(index)) this.critter(art, critter);
    }
    for (const cloud of mazeClouds(this.round.tick)) {
      const x = tileX(cloud.x);
      const y = tileY(cloud.y);
      art
        .fillStyle(0x9b91bc)
        .fillCircle(x - 9, y + 2, 9)
        .fillCircle(x, y - 5, 12)
        .fillCircle(x + 9, y + 2, 9);
      art
        .fillStyle(0x4e416d)
        .fillCircle(x - 5, y + 1, 2.3)
        .fillCircle(x + 5, y + 1, 2.3);
    }
    const x = tileX(this.round.player.x);
    const y = tileY(this.round.player.y);
    art.fillStyle(0xefd392, 0.22).fillCircle(x, y, 20);
    art.fillStyle(0xffe7d2).fillEllipse(x + 2, y + 5, 27, 20);
    art.fillStyle(0xd398ca).fillEllipse(x - 8, y + 3, 10, 20);
    art.fillStyle(0xffe7d2).fillCircle(x + 8, y - 4, 11);
    art.fillStyle(0xffcb77).fillTriangle(x + 10, y - 20, x + 6, y - 10, x + 13, y - 10);
    art.fillStyle(0x453259).fillCircle(x + 13, y - 5, 2);
    for (let index = 0; index < this.round.collected.size; index++) {
      art.fillStyle(0xffd589).fillCircle(CONTROL_X + (index - 1.5) * 19, 434, 6);
    }
  }

  private critter(art: Phaser.GameObjects.Graphics, point: TablePoint): void {
    const x = tileX(point.x);
    const y = tileY(point.y);
    art.fillStyle(0xffd387, 0.24).fillCircle(x, y, 17);
    art
      .fillStyle(0xffdca2)
      .fillEllipse(x, y + 2, 26, 18)
      .fillCircle(x - 7, y - 5, 5)
      .fillCircle(x + 7, y - 5, 5);
    art
      .fillStyle(0x6e5273)
      .fillCircle(x - 4, y + 1, 1.8)
      .fillCircle(x + 4, y + 1, 1.8);
  }
}
