import Phaser from 'phaser';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import {
  LANTERN_DART_BOARD,
  LANTERN_TOSSES,
  lanternDartLanding,
  lanternDartPower,
  scoreLanternDart,
} from '../minigames/LanternDartsRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const LANTERN_DARTS_CONTRACT = arcadeChallengeContract('LanternDartsScene');
const BOARD = LANTERN_DART_BOARD;
const METER = { x: 794, y: 346, width: 288 };
const FLIGHT_MS = 375;

export class LanternDartsScene extends ArcadeChallengeScene {
  private aim: TablePoint = { x: BOARD.x, y: BOARD.y };
  private marker!: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private tosses: TablePoint[] = [];
  private flying: { target: TablePoint; elapsed: number } | null = null;
  private score = 0;

  public constructor() {
    super(LANTERN_DARTS_CONTRACT.key, {
      id: MINI_GAME_IDS.lanternDarts,
      title: 'Lantern Darts',
      instructions:
        'Drag to aim, or use the arrows or WASD. Tap Toss when the marker reaches the green band.',
      introduction: 'Five soft darts. The centre earns two and the outer rings earn one.',
      accent: 0xda9b65,
    });
  }

  protected createBoard(): void {
    const art = this.add.graphics().setName('lantern-darts-board');
    art.fillStyle(0x241c38).fillRoundedRect(244, 166, 906, 410, 32);
    art.fillStyle(0x574368).fillRoundedRect(256, 175, 884, 390, 28);
    art.fillStyle(0xdfaa77).fillCircle(BOARD.x, BOARD.y + 2, 188);
    for (const [radius, colour] of [
      [176, 0x557987],
      [132, 0x765589],
      [89, 0xc88891],
      [49, 0xfbe1a1],
    ]) {
      art.fillStyle(colour).fillCircle(BOARD.x, BOARD.y, radius);
      art.lineStyle(3, 0xffe2ae, 0.75).strokeCircle(BOARD.x, BOARD.y, radius);
    }
    for (let index = 0; index < 8; index++) {
      const angle = (index * Math.PI) / 4;
      art
        .lineStyle(2, 0xffe4c3, 0.45)
        .lineBetween(
          BOARD.x + Math.cos(angle) * 49,
          BOARD.y + Math.sin(angle) * 49,
          BOARD.x + Math.cos(angle) * 176,
          BOARD.y + Math.sin(angle) * 176,
        );
    }
    art.fillStyle(0xfff0b8).fillCircle(BOARD.x, BOARD.y, 13);
    art.fillStyle(0x312341).fillRoundedRect(748, 244, 377, 223, 24);
    this.text(936, 282, 'Toss power', 26);
    art.fillStyle(0xb57c9d).fillRoundedRect(METER.x, METER.y - 16, METER.width, 32, 13);
    art
      .fillStyle(0x99d5b8)
      .fillRoundedRect(METER.x + METER.width * 0.43, METER.y - 16, METER.width * 0.24, 32, 6);
    this.text(936, 400, 'Green gives a straight toss', 19);
    this.marker = this.add.graphics().setDepth(2).setName('lantern-darts-aim-marker');
    this.dragArea('aim', BOARD.x, BOARD.y, 396, 380, ({ x, y }) => {
      if (!this.flying) {
        this.setAim(x, y);
        this.paint();
      }
    });
  }

  protected resetGame(): void {
    this.score = 0;
    this.elapsed = 0;
    this.tosses = [];
    this.flying = null;
    this.setAim(BOARD.x, BOARD.y);
    this.paint();
  }

  protected startGame(): void {
    this.action.label.setText('Toss');
    this.showTally();
    this.status.setText('Aim, then toss as the marker crosses the green band.');
  }

  protected onAction(): void {
    if (this.flying) return;
    this.flying = {
      target: lanternDartLanding(this.aim, lanternDartPower(this.elapsed)),
      elapsed: 0,
    };
    this.action.label.setText('Dart flying…');
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing') return;
    const step = Math.min(delta, 80);
    if (this.flying) {
      this.flying.elapsed += step;
      if (this.flying.elapsed >= FLIGHT_MS) this.land();
    } else {
      this.elapsed += step;
      this.setAim(
        this.aim.x + this.controls.horizontal * step * 0.31,
        this.aim.y + this.controls.vertical * step * 0.31,
      );
    }
    this.paint();
  }

  private setAim(x: number, y: number): void {
    this.aim = {
      x: Phaser.Math.Clamp(x, BOARD.x - 183, BOARD.x + 183),
      y: Phaser.Math.Clamp(y, BOARD.y - 183, BOARD.y + 183),
    };
  }

  private land(): void {
    if (!this.flying) return;
    const target = this.flying.target;
    this.flying = null;
    this.tosses.push(target);
    const gained = scoreLanternDart(target);
    this.score += gained;
    if (this.tosses.length >= LANTERN_TOSSES) {
      this.finish(
        this.score,
        this.score === 10 ? 'Five bullseyes!' : 'All darts thrown!',
        `${this.score} of 10 possible points`,
      );
      return;
    }
    this.elapsed = 0;
    this.showTally();
    this.action.label.setText('Toss');
    this.status.setText(
      gained === 2
        ? 'Bullseye! +2'
        : gained === 1
          ? 'On the board! +1'
          : 'Just outside. Try the green band.',
    );
  }

  private showTally(): void {
    this.tally.setText(
      `${LANTERN_TOSSES - this.tosses.length} darts left  ·  ${this.score} ${this.isPaid ? 'tickets' : 'points'}`,
    );
  }

  private paint(): void {
    const art = this.marker.clear();
    for (const point of this.tosses) {
      if (scoreLanternDart(point) > 0) this.drawDart(art, point.x, point.y, 1);
    }
    if (this.flying) {
      const t = Math.min(this.flying.elapsed / FLIGHT_MS, 1);
      this.drawDart(
        art,
        Phaser.Math.Linear(718, this.flying.target.x, t),
        Phaser.Math.Linear(514, this.flying.target.y, t) - Math.sin(t * Math.PI) * 70,
        1.6 - 0.6 * t,
      );
    } else {
      const { x, y } = this.aim;
      art.lineStyle(5, 0x332540).strokeCircle(x, y, 14);
      art
        .lineStyle(3, 0xfff2c9)
        .strokeCircle(x, y, 14)
        .lineBetween(x - 20, y, x + 20, y)
        .lineBetween(x, y - 20, x, y + 20);
    }
    const marker = METER.x + lanternDartPower(this.elapsed) * METER.width;
    art.fillStyle(0xffedbc).fillRoundedRect(marker - 5, METER.y - 23, 10, 46, 4);
  }

  private drawDart(art: Phaser.GameObjects.Graphics, x: number, y: number, scale: number): void {
    art.lineStyle(4 * scale, 0x392e48).lineBetween(x, y, x + 15 * scale, y + 15 * scale);
    art.fillStyle(0x9ae0d0).fillCircle(x, y, 6 * scale);
    art
      .fillStyle(0xffb4c1)
      .fillTriangle(
        x + 11 * scale,
        y + 8 * scale,
        x + 23 * scale,
        y + 12 * scale,
        x + 14 * scale,
        y + 22 * scale,
      );
  }
}
