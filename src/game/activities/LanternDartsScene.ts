import Phaser from 'phaser';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import {
  LANTERN_DART_BOARD,
  LANTERN_IDEAL_FORCE,
  LANTERN_MAX_ANGLE,
  LANTERN_TOSSES,
  lanternDartAngle,
  lanternDartLanding,
  lanternDartPower,
  scoreLanternDart,
} from '../minigames/LanternDartsRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const LANTERN_DARTS_CONTRACT = arcadeChallengeContract('LanternDartsScene');
const BOARD = LANTERN_DART_BOARD;
const METER = { x: 794, angleY: 310, powerY: 420, width: 288 };
const FLIGHT_MS = 375;

export class LanternDartsScene extends ArcadeChallengeScene {
  private angle: number | null = null;
  private force: number | null = null;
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
        'Lock your angle first, then set the force. Tap the buttons or press Space or Enter.',
      introduction:
        'Five darts. A bullseye needs both markers near the centre of their green zones.',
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
      [BOARD.bull, 0xfbe1a1],
    ]) {
      art.fillStyle(colour).fillCircle(BOARD.x, BOARD.y, radius);
      art.lineStyle(3, 0xffe2ae, 0.75).strokeCircle(BOARD.x, BOARD.y, radius);
    }
    for (let index = 0; index < 8; index++) {
      const angle = (index * Math.PI) / 4;
      art
        .lineStyle(2, 0xffe4c3, 0.45)
        .lineBetween(
          BOARD.x + Math.cos(angle) * BOARD.bull,
          BOARD.y + Math.sin(angle) * BOARD.bull,
          BOARD.x + Math.cos(angle) * 176,
          BOARD.y + Math.sin(angle) * 176,
        );
    }
    art.fillStyle(0xfff0b8).fillCircle(BOARD.x, BOARD.y, 13);
    art.fillStyle(0x312341).fillRoundedRect(748, 218, 377, 286, 24);
    this.text(936, 265, '1. Angle', 25);
    this.text(936, 376, '2. Force', 25);
    for (const [y, ideal] of [
      [METER.angleY, 0.5],
      [METER.powerY, LANTERN_IDEAL_FORCE],
    ]) {
      art.fillStyle(0xa47a9e).fillRoundedRect(METER.x, y - 13, METER.width, 26, 11);
      art
        .fillStyle(0xa7d8bc)
        .fillRoundedRect(
          METER.x + METER.width * (ideal - 0.065),
          y - 13,
          METER.width * 0.13,
          26,
          4,
        );
    }
    this.text(936, 465, 'Aim for both green zones', 18);
    this.marker = this.add.graphics().setDepth(2).setName('lantern-darts-aim-marker');
  }

  protected resetGame(): void {
    this.score = 0;
    this.elapsed = 0;
    this.tosses = [];
    this.flying = null;
    this.angle = null;
    this.force = null;
    this.paint();
  }

  protected startGame(): void {
    this.beginThrow('Lock the angle when the first marker crosses the green zone.');
    this.showTally();
  }

  protected onAction(): void {
    if (this.flying) return;
    if (this.angle === null) {
      this.angle = this.sweepingAngle();
      this.elapsed = 0;
      this.action.label.setText('Throw');
      this.status.setText('Angle locked. Throw when the force marker reaches the green zone.');
      return;
    }
    this.force = this.sweepingForce();
    this.flying = { target: lanternDartLanding(this.angle, this.force), elapsed: 0 };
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
    }
    this.paint();
  }

  private sweepingAngle(): number {
    return lanternDartAngle(this.elapsed, this.tosses.length, !this.isPaid);
  }

  private sweepingForce(): number {
    return lanternDartPower(this.elapsed, this.tosses.length, !this.isPaid);
  }

  private beginThrow(message: string): void {
    this.angle = null;
    this.force = null;
    this.elapsed = 0;
    this.action.label.setText('Set angle');
    this.status.setText(message);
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
    this.showTally();
    this.beginThrow(
      gained === 2
        ? 'Bullseye! +2. Set your next angle.'
        : gained === 1
          ? 'On the board! +1. Set your next angle.'
          : 'Miss. Try to line up both green zones.',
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
      const angle = this.angle ?? this.sweepingAngle();
      const { x } = lanternDartLanding(angle, LANTERN_IDEAL_FORCE);
      const guideX = Phaser.Math.Clamp(x, BOARD.x - BOARD.radius - 22, BOARD.x + BOARD.radius + 22);
      art.lineStyle(3, 0xfff2c9, 0.92).lineBetween(guideX, BOARD.y - 24, guideX, BOARD.y + 24);
      art.fillStyle(0xffd691).fillCircle(guideX, BOARD.y, 5);
    }
    const direction = this.angle ?? this.sweepingAngle();
    const angleX = METER.x + (direction / LANTERN_MAX_ANGLE + 1) * 0.5 * METER.width;
    art
      .fillStyle(this.angle === null ? 0xffedbc : 0xa5e3bc)
      .fillRoundedRect(angleX - 4, METER.angleY - 19, 8, 38, 4);
    if (this.angle !== null) {
      const powerX = METER.x + (this.force ?? this.sweepingForce()) * METER.width;
      art.fillStyle(0xffedbc).fillRoundedRect(powerX - 4, METER.powerY - 19, 8, 38, 4);
    }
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
