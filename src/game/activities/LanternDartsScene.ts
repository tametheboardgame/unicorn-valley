import { type Brush, box, dot, line, star, tau, gradient, halo, night } from './ArcadeArt';
import type Phaser from 'phaser';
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
      introduction: 'Five darts. Stop both markers in the green.',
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
    const { x, y, r, meterX, mid, meterWidth, gap } = this.boardLayout;
    night(c, this.view, '#963863');
    c.save();
    c.translate(x, y);
    c.scale(r / 176, r / 176);
    halo(c, 0, 0, 227, '#ff935783');
    dot(c, 0, 0, 200, '#210e32');
    dot(c, 0, 0, 195, gradient(c, -195, 390, '#fff4bb', '#ed9c47', '#9d3b46', '#ffd26b'));
    dot(c, 0, 0, 190, '#481e43');
    for (let i = 0; i < 48; i++)
      dot(
        c,
        184 * Math.cos((i * tau) / 48),
        184 * Math.sin((i * tau) / 48),
        2.8,
        i % 2 ? '#fff3ba' : '#ff9c93',
      );
    for (const [size, a, b] of [
      [176, '#26526e', '#497b8e'],
      [137, '#852c68', '#b74477'],
      [119, '#482462', '#744286'],
      [80, '#21556d', '#378786'],
      [61, '#922b5a', '#d34f72'],
    ] as const) {
      for (let i = 0; i < 16; i++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, size, ((i - 0.5) * tau) / 16, ((i + 0.5) * tau) / 16);
        c.closePath();
        c.fillStyle = i % 2 ? a : b;
        c.fill();
        c.strokeStyle = '#ffdda77a';
        c.lineWidth = 1.4;
        c.stroke();
      }
    }
    for (let i = 0; i < 16; i++)
      star(
        c,
        155 * Math.cos((i * tau) / 16),
        155 * Math.sin((i * tau) / 16),
        i % 2 ? 7 : 11,
        '#fff7ba',
      );
    dot(c, 0, 0, BOARD.bull, '#ffdd81');
    dot(c, 0, 0, 21, '#f25159');
    star(c, 0, 0, 17, '#fff49f', 5);
    c.restore();
    for (const side of [-1, 1]) {
      const my = mid + (side * gap) / 2,
        ideal = side === -1 ? 0.5 : LANTERN_IDEAL_FORCE;
      box(
        c,
        meterX - meterWidth / 2 - 18,
        my - gap * 0.46,
        meterWidth + 36,
        gap * 0.92,
        20,
        '#160e33f2',
        '#cf80a8',
        2,
      );
      const my2 = my + gap * 0.16;
      box(
        c,
        meterX - meterWidth / 2,
        my2 - 11,
        meterWidth,
        22,
        11,
        gradient(c, my2 - 11, 22, '#a84a69', '#562444'),
      );
      box(c, meterX + meterWidth * (ideal - 0.565), my2 - 12, meterWidth * 0.13, 24, 5, '#77efaf');
      const goal = meterX + meterWidth * (ideal - 0.5);
      line(c, goal, my2 - 10, goal, my2 + 10, '#20655c', 2);
    }
  }
  private labels: Phaser.GameObjects.Text[] = [];
  protected createBoard() {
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
    this.score = 0;
    this.elapsed = 0;
    this.tosses = [];
    this.flying = null;
    this.angle = null;
    this.force = null;
    this.repaint();
  }

  protected startGame(): void {
    this.beginThrow('Set the angle in the green zone.');
    this.showTally();
  }

  protected onAction(): void {
    if (this.flying) return;
    if (this.angle === null) {
      this.angle = this.sweepingAngle();
      this.elapsed = 0;
      this.action.label.setText('Throw');
      this.status.setText('Now stop the force marker in the green.');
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

  protected repaint() {
    const { x, y, r, meterX, mid, meterWidth, gap } = this.boardLayout;
    const a = this.marker.clear(),
      s = r / 176;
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
      a.lineStyle(3, 0xfff7bf)
        .lineBetween(guide, y - 23 * s, guide, y + 23 * s)
        .strokeCircle(guide, y, 7 * s);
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
