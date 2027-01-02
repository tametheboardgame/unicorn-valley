import { playActivitySfx } from '../audio/ActivityAudio';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import Phaser from 'phaser';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  PEARLS_PER_ROUND,
  PEARL_COURSES,
  type PearlCourse,
  pitchTarget,
  scorePearlPitch,
} from '../minigames/PearlPitchRules';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { type Brush, dot, jewel, halo, star } from './ArcadeArt';
import { pearlBackdrop, practiceChoices, practiceStrip } from './CabinetArt';

export const PEARL_PITCH_CONTRACT = arcadeChallengeContract('PearlPitchScene');
export class PearlPitchScene extends ArcadeChallengeScene {
  private course: PearlCourse = 'Classic';
  private choices!: Phaser.GameObjects.Container;
  private shots!: Phaser.GameObjects.Text;
  private results: number[] = [];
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
  protected override prepare() {
    this.course = 'Classic';
  }
  private get target() {
    return pitchTarget(this.course, this.elapsed, Math.min(this.pitches, PEARLS_PER_ROUND - 1));
  }
  private showCourses() {
    this.choices.removeAll(true);
    if (this.isPaid) return;
    if (!this.pitches && !this.flight) {
      practiceChoices(
        this.choices,
        this.view,
        PEARL_COURSES,
        this.course,
        (mode) => this.choose(mode),
        this.button.bind(this),
      );
    }
  }
  private choose(course: PearlCourse) {
    if (this.isPaid || this.phase !== 'playing' || this.pitches || this.flight) return;
    this.course = course;
    this.elapsed = 0;
    this.showCourses();
    this.startGame();
    this.repaint();
  }
  private get frame() {
    const { cx, bw } = this.view;
    const strip = this.isPaid ? 0 : practiceStrip(this.view);
    const cy = this.view.cy + strip / 2,
      bh = this.view.bh - strip;
    const width = Math.min(bw - 36, bh * 2.58),
      height = bh - 40,
      s = width / 960;
    return {
      cy,
      width,
      height,
      s,
      x: (u: number) => cx + (u - 640) * s,
      ringY: cy - height * 0.29,
      base: cy + height * 0.32,
    };
  }
  protected override backdrop(c: Brush) {
    pearlBackdrop(c, this.view, this.frame);
  }
  protected createBoard() {
    const { cx } = this.view,
      { cy, width, height, s } = this.frame;
    this.choices = this.add.container().setDepth(8);
    this.shots = this.text(
      cx,
      this.view.header + practiceStrip(this.view) / 2,
      '',
      this.view.font * 1.14,
      '#ffefaa',
    )
      .setStroke('#160d3c', 5)
      .setName('pearl-pitch-shots')
      .setVisible(false);
    this.showCourses();
    this.updateShots();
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
  protected override onDirection(d: ArcadeDirection, repeat: boolean) {
    if (d === 'down' && !repeat)
      this.choose(PEARL_COURSES[(PEARL_COURSES.indexOf(this.course) + 1) % PEARL_COURSES.length]);
    if (d === 'left' || d === 'right') this.setAim(this.aim + (d === 'left' ? -28 : 28));
  }
  protected resetGame() {
    this.pitches = this.score = this.elapsed = this.flight = this.splash = 0;
    this.results = [];
    this.updateShots();
    this.showCourses();
    this.aim = 640;
    this.repaint();
  }
  protected startGame() {
    if (!this.isPaid)
      this.status.setText(
        this.course === 'Calm'
          ? 'Drag to the star. The last two rings drift.'
          : this.course === 'Cross tide'
            ? 'Watch the wave change direction after each pitch.'
            : 'Drag to aim. Tap Pitch when the star lines up.',
      );
    this.action.label.setText('Pitch');
    this.totals();
  }
  private totals() {
    this.tally.setText(
      `${PEARLS_PER_ROUND - this.pitches} pearls left   ·   ${this.score} ${this.isPaid ? 'tickets' : 'points'}`,
    );
  }
  protected onAction() {
    if (!this.flight) {
      this.flight = 360;
      this.showCourses();
      this.updateShots();
    }
  }
  public update(_time: number, delta: number) {
    if (this.phase !== 'playing') return;
    this.splash = Math.max(0, this.splash - delta);
    if (!this.flight) this.elapsed += delta;
    else {
      this.flight = Math.max(0, this.flight - delta);
      if (this.flight === 0) {
        const points = scorePearlPitch(this.aim, this.target);
        this.splash = 370;
        this.score += points;
        if (points > 0) playActivitySfx('table-score');
        else getVerticalSliceAudio().playOptionalActivitySfx('surf-splash');
        this.pitches++;
        this.results.push(points);
        this.updateShots();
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
            this.isPaid
              ? 'Spend your tickets at the prize counter.'
              : this.course +
                  '   ·   ' +
                  this.results.filter((p) => p === 2).length +
                  ' of 5 bullseyes',
          );
      }
    }
    this.repaint();
  }
  private updateShots() {
    this.shots.setVisible(!this.isPaid && !!(this.pitches || this.flight));
    if (!this.shots.visible) return;
    const marks = Array.from({ length: PEARLS_PER_ROUND }, (_, i) => this.results[i] ?? '·').join(
      '    ',
    );
    this.fitLabel(this.shots.setText(this.course + '     ' + marks), this.view.bw - 12);
  }
  protected repaint() {
    const { s, x, base, ringY } = this.frame;
    const pos = x(this.aim),
      t = this.flight ? 1 - this.flight / 360 : 0,
      arc = this.reduced ? 0 : Math.sin(Math.PI * t);
    this.ring.setPosition(x(this.target), ringY);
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
