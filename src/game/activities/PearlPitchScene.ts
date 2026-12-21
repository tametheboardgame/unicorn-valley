import Phaser from 'phaser';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { PEARLS_PER_ROUND, pearlRingX, scorePearlPitch } from '../minigames/PearlPitchRules';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { type Brush, dot, box, jewel, line, shell, gradient, halo, star } from './ArcadeArt';
import { reef, border } from './CabinetArt';

export const PEARL_PITCH_CONTRACT = arcadeChallengeContract('PearlPitchScene');
export class PearlPitchScene extends ArcadeChallengeScene {
  private elapsed = 0;
  private flight = 0;
  private splash = 0;
  private aim = 640;
  private score = 0;
  private pitches = 0;
  private ring!: Phaser.GameObjects.Image;
  private pearl!: Phaser.GameObjects.Image;
  private trail!: Phaser.GameObjects.Graphics;
  private stock: Phaser.GameObjects.Image[] = [];
  public constructor() {
    super(PEARL_PITCH_CONTRACT.key, {
      id: MINI_GAME_IDS.pearlPitch,
      title: 'Pearl Pitch',
      introduction: 'Five pearls. Land in the ring for 1, the centre for 2.',
      instructions: 'Drag to aim or use A / D. Pitch with W or tap.',
      accent: 0x64d2f4,
      actionName: 'throw',
      primaryDirection: 'up',
      autoPractice: true,
    });
  }
  private get frame() {
    const { cx, cy, bw, bh } = this.view;
    const width = Math.min(bw - 36, bh * 2.58),
      height = bh - 40,
      s = width / 960;
    return {
      width,
      height,
      s,
      x: (u: number) => cx + (u - 640) * s,
      ringY: cy - height * 0.29,
      base: cy + height * 0.32,
    };
  }
  protected override backdrop(c: Brush) {
    const v = this.view;
    reef(c, v);
    const { width: w, height: h, s, ringY, base } = this.frame;
    const left = v.cx - w / 2,
      top = v.cy - h / 2;
    border(c, left, top, w, h, '#197eab');
    c.save();
    c.beginPath();
    c.roundRect(left, top, w, h, 18);
    c.clip();
    c.fillStyle = gradient(c, top, h, '#084888', '#1096ac', '#4acfbe', '#176195');
    c.fillRect(left, top, w, h);
    for (let i = 0; i < 18; i++) {
      const x = left + (w * i) / 17;
      line(c, x, top, x - 86 * s, top + h, '#94fff214', 27 * s);
    }
    for (let i = 0; i < 140; i++) {
      const x = left + ((i * 103.6) % w),
        y = top + ((i * i * 5.4) % h);
      line(c, x, y, x + 29 * s, y - 1, '#cbffff50', 2 * s);
      if (i % 4 === 0) {
        dot(c, x, y, 6 * s, '#9ef9ff52');
        dot(c, x - 2 * s, y - 2 * s, 2 * s, '#ffffffaa');
      }
    }
    for (const d of [-1, 1]) {
      const x = v.cx + d * w * 0.43;
      c.save();
      c.translate(x, top + h * 0.72);
      c.scale(-d * s, s);
      c.globalAlpha = 0.68;
      for (let j = 0; j < 5; j++) {
        const xj = 7 * j - 21,
          peak = 38 + ((j * 37) % 64);
        c.beginPath();
        c.moveTo(xj, 9);
        c.bezierCurveTo(xj - 32, -24, xj + 21, -peak * 0.7, xj, -peak);
        c.quadraticCurveTo(xj - 5, -peak * 0.43, xj + 23, 8);
        c.fillStyle = gradient(c, -peak, peak, '#79ffd9', '#12659c');
        c.fill();
      }
      shell(c, 28, 10, 54, '#e69ccf');
      jewel(c, 28, -6, 13, '#fff6cf', '#f9e7f9', '#7a71c2');
      shell(c, 91, 6, 35, '#ffc09e');
      star(c, 127, -17, 22, '#ffc95f', 5);
      star(c, 127, -17, 13, '#fff1a9', 5);
      for (let j = 0; j < 5; j++) {
        const r = 6 + (j % 3) * 3,
          xj = 33 + Math.sin(j * 3.9) * 12,
          yj = -42 - j * 19;
        dot(c, xj, yj, r, '#ffffff44');
        dot(c, xj - 2, yj - 2, 2.7, '#fffbea');
      }
      c.restore();
    }
    c.restore();
    box(c, v.cx - w * 0.46, ringY - 25 * s, w * 0.92, 50 * s, 23 * s, '#102b6580', '#a8ffff69', 2);
    box(c, v.cx - w * 0.47, base - 12 * s, w * 0.94, 24 * s, 12 * s, '#0d2755', '#ffd09a', 3);
    for (let i = 0; i < 20; i++) dot(c, v.cx + (i - 9.5) * 43 * s, base, 2.5 * s, '#ffe8a7');
  }
  protected createBoard() {
    const { cx, cy } = this.view,
      { width, height, s } = this.frame;
    this.ring = this.add
      .image(
        0,
        0,
        this.texture('target', 180, 116, (c) => {
          c.translate(90, 58);
          c.scale(1, 0.58);
          for (const [r, col] of [
            [78, '#172044'],
            [76, '#ffad57'],
            [68, '#fff3b1'],
            [58, '#075576'],
            [27, '#fff3b1'],
            [24, '#ed4884'],
          ] as const)
            dot(c, 0, 0, r, col);
          for (let i = 0; i < 10; i++)
            dot(c, 67 * Math.cos(i * 0.628), 67 * Math.sin(i * 0.628), 5, '#ff8a61');
          star(c, 0, 0, 18, '#fffbb1', 5);
        }),
      )
      .setScale(s)
      .setName('pearl-pitch-ring');
    const key = this.texture('pearl', 64, 64, (c) => {
      halo(c, 32, 32, 32, '#fff4cf99');
      jewel(c, 32, 32, 23, 'white', '#fff5df', '#b583ca');
    });
    this.pearl = this.add.image(0, 0, key).setDepth(3).setName('pearl-pitch-pearl');
    this.stock = Array.from({ length: PEARLS_PER_ROUND }, (_, i) =>
      this.add.image(cx + (i - 2) * 38 * s, cy + height * 0.438, key).setScale(0.57 * s),
    );
    this.trail = this.add.graphics().setDepth(2);
    this.dragArea('aim', cx, cy, width, height, (p) => this.setAim(640 + (p.x - cx) / s));
  }
  private setAim(x: number) {
    if (!this.flight) {
      this.aim = Phaser.Math.Clamp(x, 222, 1058);
      this.repaint();
    }
  }
  protected override onDirection(d: ArcadeDirection) {
    if (d === 'left' || d === 'right') this.setAim(this.aim + (d === 'left' ? -28 : 28));
  }
  protected resetGame() {
    this.pitches = this.score = this.elapsed = this.flight = this.splash = 0;
    this.aim = 640;
    this.repaint();
  }
  protected startGame() {
    this.action.label.setText('Pitch');
    this.totals();
  }
  private totals() {
    this.tally.setText(
      `${PEARLS_PER_ROUND - this.pitches} pearls left   ·   ${this.score} ${this.isPaid ? 'tickets' : 'points'}`,
    );
  }
  protected onAction() {
    if (!this.flight) this.flight = 360;
  }
  public update(_time: number, delta: number) {
    if (this.phase !== 'playing') return;
    this.splash = Math.max(0, this.splash - delta);
    if (!this.flight) this.elapsed += delta;
    else {
      this.flight = Math.max(0, this.flight - delta);
      if (this.flight === 0) {
        const points = scorePearlPitch(this.aim, pearlRingX(this.elapsed));
        this.splash = 370;
        this.score += points;
        this.pitches++;
        this.totals();
        this.status.setText(
          points === 2
            ? 'Bullseye! +2'
            : points
              ? 'In the ring! +1'
              : 'Splash! Try lining up the next pearl.',
        );
        if (this.pitches === PEARLS_PER_ROUND)
          this.finish(
            this.score,
            'Round complete',
            this.isPaid ? 'Spend your tickets at the prize counter.' : 'A bullseye is worth two.',
          );
      }
    }
    this.repaint();
  }
  protected repaint() {
    const { s, x, base, ringY } = this.frame;
    const pos = x(this.aim),
      t = this.flight ? 1 - this.flight / 360 : 0,
      arc = this.reduced ? 0 : Math.sin(Math.PI * t);
    this.ring.setPosition(x(pearlRingX(this.elapsed)), ringY);
    this.pearl
      .setPosition(pos, base + (ringY - base) * t - 45 * s * arc)
      .setScale(s * (1 + 0.55 * arc - 0.3 * t));
    for (const [i, p] of this.stock.entries())
      p.setAlpha(i < PEARLS_PER_ROUND - this.pitches ? 1 : 0.15);
    const a = this.trail.clear();
    if (!this.flight)
      for (let y = base - 28 * s; y > ringY + 42 * s; y -= 16 * s)
        a.fillStyle(0xfff8d0, 0.95).fillCircle(pos, y, 3 * s);
    if (this.splash && !this.reduced) {
      const k = 1 - this.splash / 370;
      a.lineStyle(4 * s, 0xcaffff, 1 - k).strokeEllipse(pos, ringY, 112 * s * k, 44 * s * k);
      for (let i = 0; i < 7; i++)
        a.fillStyle(0xd7ffff, 1 - k).fillCircle(
          pos + (i - 3) * 25 * k * s,
          ringY - (30 + 11 * (i % 3)) * Math.sin(k * Math.PI) * s,
          4 * s,
        );
    }
  }
}
