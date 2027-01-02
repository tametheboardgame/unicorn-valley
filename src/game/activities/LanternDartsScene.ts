import { playActivitySfx } from '../audio/ActivityAudio';
import { nextStep, practiceRow, type PracticeStep } from './TablePractice';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { type Brush, dartBoard } from './ArcadeArt';
import type Phaser from 'phaser';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import {
  LANTERN_DART_BOARD,
  DART_ROUNDS,
  dartGoal,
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

const FLIGHT_MS = 375;

export class LanternDartsScene extends ArcadeChallengeScene {
  private angle: number | null = null;
  private force: number | null = null;
  private marker!: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private tosses: TablePoint[] = [];
  private flying: { target: TablePoint; elapsed: number } | null = null;
  private score = 0;

  private step: PracticeStep = 1;
  private options: Phaser.GameObjects.GameObject[] = [];
  protected override prepare() {
    this.step = 1;
  }
  protected override onReadyDirection(d: ArcadeDirection) {
    this.choose(nextStep(this.step, d));
  }
  private choose(i: PracticeStep) {
    if (this.isPaid || this.phase !== 'ready') return;
    this.step = i;
    this.resetGame();
    this.tally.setText(
      [
        'Follow the sight to the wide circle.',
        'Line up the two notches for a bullseye.',
        'Chase five stars. The target changes each throw.',
      ][i],
    );
  }
  private showOptions() {
    for (const object of this.options) object.destroy();
    const { width, touch, stacked, actionWidth, margin, ratio } = this.view;
    const free = this.phase === 'ready' && !this.isPaid;
    this.status.setVisible(!free);
    this.options =
      this.isPaid || this.phase !== 'ready'
        ? []
        : practiceRow(
            { width: stacked ? width : width - actionWidth - margin, touch, ratio },
            this.action.label.y - (stacked ? touch + 8 : 0),
            this.step,
            DART_ROUNDS,
            (x, y, w, h, label, i, selected) =>
              this.button(
                x,
                y,
                'round-' + i,
                label,
                () => this.choose(i),
                selected ? 'primary' : 'secondary',
                8,
                w,
                h,
              ).objects,
          );
  }
  public constructor() {
    super(LANTERN_DARTS_CONTRACT.key, {
      id: MINI_GAME_IDS.lanternDarts,
      title: 'Lantern Darts',
      instructions:
        'Lock your angle first, then set the force. Tap the buttons or press Space or Enter.',
      introduction: 'Five darts. Stop each marker between the arrows.',
      accent: 0xda9b65,
    });
  }

  private get boardLayout() {
    const { bh, bw, cx, cy, tall, font } = this.view;
    const strip = tall ? Math.min(238, bh * 0.32) : 0;
    const width = tall ? bw : Math.min(bw * 0.38, bh * 0.91);
    const r = Math.min((tall ? bw : bw - width - 45) / 2.36, (bh - strip) / 2.37);
    const x = tall ? cx : cx - width * 0.52,
      y = cy - strip / 2 - 11;
    const meterX = tall ? cx : cx + r * 1.05,
      mid = tall ? cy + bh / 2 - strip * 0.47 : cy;
    const meterWidth = tall ? bw * 0.8 : width * 0.82;
    const gap = tall ? strip * 0.46 : Math.min(bh * 0.34, 132);
    return { x, y, r, meterX, mid, meterWidth, gap, font };
  }
  protected override backdrop(c: Brush) {
    dartBoard(c, this.view, this.boardLayout, BOARD.bull);
  }
  private labels: Phaser.GameObjects.Text[] = [];
  protected createBoard() {
    this.options = [];
    this.showOptions();
    const { x, y, r, mid, gap, meterX, meterWidth, font } = this.boardLayout;
    this.add.circle(x, y, r, 0, 0).setName('lantern-darts-board');
    this.labels = ['1. Angle', '2. Force'].map((label, i) =>
      this.fitLabel(
        this.text(
          meterX,
          mid + (i - 0.5) * gap - gap * 0.19,
          label,
          Math.min(gap * 0.29, font * 1.4),
        ),
        meterWidth,
      ),
    );
    this.marker = this.add.graphics().setDepth(2).setName('lantern-darts-aim-marker');
  }
  protected resetGame(): void {
    this.showOptions();
    this.score = 0;
    this.elapsed = 0;
    this.tosses = [];
    this.flying = null;
    this.angle = null;
    this.force = null;
    this.repaint();
  }

  protected startGame(): void {
    this.showOptions();
    this.beginThrow(
      this.step === 2
        ? 'Aim for the star. Set the angle first.'
        : 'Set the angle between the arrows.',
    );
    this.showTally();
  }

  protected onAction(): void {
    if (this.flying) return;
    if (this.angle === null) {
      this.angle = this.sweepingAngle();
      this.elapsed = 0;
      this.action.label.setText('Throw');
      this.status.setText('Now match the force to its arrows.');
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
    this.repaint();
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
    const gained = scoreLanternDart(target, DART_ROUNDS[this.step], this.tosses.length - 1);
    this.score += gained;
    playActivitySfx(gained > 0 ? 'table-score' : 'table-tap');
    if (this.tosses.length >= LANTERN_TOSSES) {
      this.finish(
        this.score,
        this.score === 10
          ? this.step === 2
            ? 'Five stars!'
            : 'Five bullseyes!'
          : 'All darts thrown!',
        `${this.score} of 10 possible points`,
      );
      return;
    }
    this.showTally();
    this.beginThrow(
      gained === 2
        ? this.step === 2
          ? 'Star! +2. Find the next star.'
          : 'Bullseye! +2. Set your next angle.'
        : gained === 1
          ? 'On the board! +1. Set your next angle.'
          : 'Miss. Aim between both pairs of arrows.',
    );
  }

  private showTally(): void {
    this.tally.setText(
      `${this.isPaid ? '' : DART_ROUNDS[this.step] + ' · '}${LANTERN_TOSSES - this.tosses.length} darts left  ·  ${this.score} ${this.isPaid ? 'tickets' : 'points'}`,
    );
  }

  protected repaint() {
    const { x, y, r, meterX, mid, meterWidth, gap } = this.boardLayout;
    const a = this.marker.clear(),
      s = r / 176;
    const goal = dartGoal(DART_ROUNDS[this.step], this.tosses.length);
    const gx = x + (goal.x - BOARD.x) * s,
      gy = y + (goal.y - BOARD.y) * s;
    if (this.step === 2) a.fillStyle(0x8b265a).fillCircle(x, y, 28 * s);
    if (this.step !== 1 && this.phase !== 'result') {
      a.lineStyle(5 * s, 0x391c53)
        .strokeCircle(gx, gy, goal.radius * s)
        .lineStyle(3 * s, 0xfff6ac)
        .strokeCircle(gx, gy, goal.radius * s);
      if (this.step === 2) {
        a.fillStyle(0xffee8a)
          .beginPath()
          .moveTo(gx, gy - 20 * s);
        for (let i = 1; i < 10; i++) {
          const length = s * (i % 2 ? 8 : 20);
          a.lineTo(
            gx + Math.sin((i * Math.PI) / 5) * length,
            gy - Math.cos((i * Math.PI) / 5) * length,
          );
        }
        a.closePath().fillPath();
      }
    }
    const draw = (target: TablePoint, t: number, latest: boolean) => {
      const px = x + (target.x - BOARD.x) * s * t,
        py =
          y +
          (target.y - BOARD.y) * s * t +
          r * 0.96 * (1 - t) -
          (this.reduced ? 0 : Math.sin(Math.PI * t) * r * 0.34);
      const q = s * (1.55 - 0.55 * t);
      if (latest) a.lineStyle(2, 0xfff6ba).strokeCircle(px, py, 10 * s);
      a.lineStyle(7 * q, 0x32173f).lineBetween(px, py, px + 23 * q, py + 30 * q);
      a.lineStyle(3 * q, 0xffeca4).lineBetween(px, py, px + 23 * q, py + 30 * q);
      a.fillStyle(latest ? 0x64ffdb : 0xff87a2)
        .fillTriangle(px + 11 * q, py + 18 * q, px + 34 * q, py + 23 * q, px + 20 * q, py + 38 * q)
        .fillCircle(px, py, 4 * q);
    };
    for (const [i, point] of this.tosses.entries()) draw(point, 1, i === this.tosses.length - 1);
    const angle = this.angle ?? this.sweepingAngle();
    if (this.flying) draw(this.flying.target, this.flying.elapsed / FLIGHT_MS, true);
    else {
      const guide = x + (lanternDartLanding(angle, LANTERN_IDEAL_FORCE).x - BOARD.x) * s;
      const aimY =
        this.step === 0 && this.angle !== null
          ? y + (LANTERN_IDEAL_FORCE - this.sweepingForce()) * 390 * s
          : gy;
      a.lineStyle(3, 0xfff7bf)
        .lineBetween(guide, aimY - 23 * s, guide, aimY + 23 * s)
        .strokeCircle(guide, aimY, 7 * s);
    }
    this.labels.forEach((label, i) => {
      const active = (i === 0) === (this.angle === null);
      label.setColor(active ? '#ffe191' : '#dfbbdf');
      const yy = mid + (i - 0.5) * gap;
      if (active)
        a.lineStyle(3, 0xffda82).strokeRoundedRect(
          meterX - meterWidth / 2 - 18,
          yy - gap * 0.46,
          meterWidth + 36,
          gap * 0.92,
          20,
        );
      const ideal = i === 0 ? (goal.angle / LANTERN_MAX_ANGLE + 1) * 0.5 : goal.force;
      const bx = meterX + (ideal - 0.5) * meterWidth,
        by = yy + gap * 0.16;
      const half = meterWidth * (this.step === 0 ? 0.085 : 0.05);
      a.fillStyle(0x77efaf).fillRoundedRect(bx - half, by - 12, half * 2, 24, 4);
      for (const side of [-1, 1]) {
        const edge = bx + side * half;
        a.fillStyle(0xfff4b2).fillTriangle(
          edge,
          by,
          edge + side * 11,
          by - 9,
          edge + side * 11,
          by + 9,
        );
      }
      if (i === 1 && this.angle === null) return;
      const u =
        i === 0 ? (angle / LANTERN_MAX_ANGLE + 1) * 0.5 : (this.force ?? this.sweepingForce());
      const px = meterX + (u - 0.5) * meterWidth,
        py = yy + gap * 0.16;
      a.fillStyle(0x160e39)
        .fillRoundedRect(px - 7, py - 19, 14, 38, 6)
        .fillStyle(active ? 0xffeead : 0x70e8b4)
        .fillRoundedRect(px - 5, py - 17, 10, 34, 4);
    });
  }
}
