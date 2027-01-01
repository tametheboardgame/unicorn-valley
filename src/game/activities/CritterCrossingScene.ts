import type Phaser from 'phaser';
import { critters } from '../../content/valleyCritters';
import { playActivitySfx } from '../audio/ActivityAudio';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { crossingLevels, levelNames } from '../minigames/CritterCrossingLevels';
import {
  type Bridge,
  crossingRoute,
  LEVEL_COUNT,
  reachesHome,
} from '../minigames/CritterCrossingRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { drawEnamel } from '../ui/UiEnamel';
import type { Brush } from './ArcadeArt';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { crossingLayout, loadCrossingArt, paintGarden } from './CritterCrossingArt';

export const CROSSING_CONTRACT = arcadeChallengeContract('CritterCrossingScene');
export class CritterCrossingScene extends ArcadeChallengeScene {
  private level = 1;
  private cleared = 0;
  private readonly practised = new Set<number>();
  private resume: number | null = null;
  private picker: Phaser.GameObjects.GameObject[] = [];
  private stars: Phaser.GameObjects.Graphics[] = [];
  private missedStar = false;
  private get trips() {
    return crossingLevels[this.level - 1];
  }
  private get rows() {
    return this.trips[0].bridges.length;
  }
  private get end() {
    return this.rows * 2 + 1;
  }
  private get limit() {
    return this.isPaid ? Math.min(LEVEL_COUNT, this.cleared + 1) : LEVEL_COUNT;
  }
  protected override get roundLevel() {
    return this.level;
  }
  protected override get replayLabel() {
    return this.level < LEVEL_COUNT ? 'Next level' : 'Choose level';
  }
  protected override prepare() {
    const state = this.cabinet.crossingSelection;
    this.practised.clear();
    this.cleared = state?.cleared ?? 0;
    this.resume = state?.resume ?? null;
    this.level = this.resume ?? Math.min(LEVEL_COUNT, this.cleared + 1);
    this.index = 0;
  }
  protected override replay() {
    if (this.isPaid) this.cleared = Math.max(this.cleared, this.level);
    else this.practised.add(this.level);
    this.resume = null;
    this.level = Math.min(LEVEL_COUNT, this.level + 1);
    this.index = 0;
    this.refreshReady();
  }
  protected override onReadyDirection(direction: ArcadeDirection) {
    const shift = { left: -1, right: 1, up: -5, down: 5 }[direction];
    this.choose(this.level + shift);
  }
  private choose(level: number) {
    if (
      this.phase !== 'ready' ||
      this.resume !== null ||
      level === this.level ||
      level < 1 ||
      level > this.limit
    )
      return;
    this.level = level;
    getVerticalSliceAudio().playSfx('ui');
    this.refreshReady();
  }
  private drawPicker() {
    const { cx, cy, bw, bh, touch, font } = this.view;
    const pitch = Math.min((bw - 40) / 5, Math.max(110, touch * 1.3)),
      h = Math.min(bh * 0.225, touch * 1.15);
    const width = pitch * 5 + 28,
      height = Math.min(bh * 0.94, 2 * h + font * 5.5 + 36);
    const bg = this.add.graphics().setDepth(7);
    drawEnamel(bg, cx, cy, width, height, 'panel', 26);
    const title = this.text(
      cx,
      cy - height / 2 + font * 1.5,
      `Level ${this.level}  ·  ${levelNames[this.level - 1]}`,
      font * 1.6,
      '#ffe8a6',
    )
      .setDepth(8)
      .setName('crossing-level');
    this.fitLabel(title, width - 30);
    const stars = this.puzzle.stars?.filter((lane) => lane >= 0).length ?? 0;
    const detail = this.text(
      cx,
      cy + height / 2 - font * 1.15,
      this.resume
        ? 'Resume this level at no extra cost'
        : `${this.rows} rows   ·   ${stars ? stars + (stars === 1 ? ' star' : ' stars') + ' per trip' : 'Six trips, no timer'}`,
      font,
      '#abfff1',
    ).setDepth(8);
    this.fitLabel(detail, width - 26);
    this.picker.push(bg, title, detail);
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      const x = cx + (((n - 1) % 5) - 2) * pitch,
        y = cy + (n <= 5 ? -0.5 : 0.5) * (h + 9) + font * 0.25;
      const locked = n > this.limit || (this.resume !== null && n !== this.resume);
      const button = this.button(
        x,
        y,
        'level-' + n,
        String(n),
        () => this.choose(n),
        n === this.level ? 'primary' : 'secondary',
        8,
        pitch - 9,
        h,
      );
      this.picker.push(...button.objects);
      if (locked) {
        button.hitTarget.disableInteractive();
        button.label.setAlpha(0.44);
        button.objects[0].setAlpha(0.48);
      } else if (n <= this.cleared || this.practised.has(n)) {
        const check = this.add
          .graphics()
          .setDepth(11)
          .lineStyle(3, n === this.level ? 0x467563 : 0x98ffcd)
          .beginPath()
          .moveTo(x + pitch * 0.18, y)
          .lineTo(x + pitch * 0.23, y + 4)
          .lineTo(x + pitch * 0.31, y - 5)
          .strokePath();
        this.picker.push(check);
      }
    }
  }
  private index = 0;
  private bridges: Bridge[] = [];
  private focus = -1;
  private points = 0;
  private tried = false;
  private travel = -1;
  private route: number[] = [];
  private board!: Phaser.GameObjects.Graphics;
  private friend!: Phaser.GameObjects.Image;
  private halo!: Phaser.GameObjects.Graphics;
  private get puzzle() {
    return this.trips[this.index];
  }
  public constructor() {
    super(CROSSING_CONTRACT.key, {
      id: MINI_GAME_IDS.critterCrossing,
      title: 'Critter Crossing',
      accent: 0x6bdabc,
      instructions: 'Tap to build or remove a bridge. Your friend crosses every bridge they meet.',
      introduction: 'Cross every bridge you meet. Reach the glowing den!',
      pauseAction: true,
    });
  }
  public preload() {
    loadCrossingArt(this);
  }
  protected override backdrop(c: Brush) {
    super.backdrop(c);
    paintGarden(c, this.view, this.rows, this.level);
  }
  protected createBoard() {
    const { gap, step, point, across } = crossingLayout(this.view, this.rows);
    this.stars = [];
    this.picker = [];
    if (this.phase === 'ready') this.drawPicker();
    this.board = this.add.graphics().setName('crossing-board');
    if (across) this.board.setRotation(Math.PI / 2).setScale(1, -1);
    this.halo = this.add.graphics().setDepth(1);
    for (const [i, c] of critters.entries()) {
      const width = Math.min(gap * 0.89, step * (across ? 1.36 : 2.06));
      this.add
        .image(...point(i, this.rows + 1), 'critter-' + c.roof)
        .setDisplaySize(width, (width * 190) / 300)
        .setDepth(2)
        .setName('crossing-den-' + c.id);
    }
    for (let r = 0; r < this.rows; r++)
      for (const b of [0, 1] as const) {
        this.add
          .rectangle(
            ...point(b + 0.5, r + 1),
            across ? step * 0.96 : gap * 0.92,
            across ? gap * 0.92 : step * 0.96,
            0,
            0,
          )
          .setName('crossing-bridge-' + r + '-' + b)
          .setData('activity-owned-audio', true)
          .setDepth(4)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.switchBridge(r, b));
      }
    this.friend = this.add.image(0, 0, 'critter-mint-idle').setDepth(3).setName('crossing-friend');
  }
  protected resetGame() {
    this.points = 0;
    this.index = 0;
    this.setupTrip();
  }
  protected startGame() {
    for (const object of this.picker.splice(0)) object.destroy();
    this.setupTrip();
  }
  private setupTrip() {
    this.tried = false;
    this.missedStar = false;
    this.route = [];
    this.travel = -1;
    this.focus = -1;
    this.bridges = [...this.puzzle.bridges];
    this.repaint();
    if (this.phase === 'playing') this.guide();
  }
  private guide() {
    const name = critters[this.puzzle.friend].name;
    const unit = this.isPaid ? 'ticket' : 'point';
    const score = `${this.points} ${unit}${this.points === 1 ? '' : 's'}`;
    this.tally.setText(
      `L${this.level}   ·   Trip ${this.index + 1} / ${this.trips.length}   ·   ${name}   ·   ${score}`,
    );
    this.status.setText(
      this.puzzle.stars
        ? this.missedStar
          ? 'You missed a star! Try a different bridge.'
          : 'Collect every star, then reach the glowing den.'
        : this.tried
          ? 'Try another route! Tap a bridge to remove it.'
          : 'Tap + to build or wood to remove. Arrows work too!',
    );
    this.action.label.setText('Go!');
  }
  private switchBridge(r: number, b: 0 | 1) {
    if (this.phase !== 'playing' || this.travel >= 0) return;
    this.bridges[r] = this.bridges[r] === b ? -1 : b;
    playActivitySfx('puzzle-step');
    this.repaint();
  }
  protected override onDirection(d: ArcadeDirection, repeat: boolean) {
    if (repeat || this.travel >= 0) return;
    if (crossingLayout(this.view, this.rows).across) {
      d = ({ left: 'up', right: 'down', up: 'left', down: 'right' } as const)[d];
    }
    if (d === 'up' || d === 'down') {
      this.focus = this.focus < 0 ? 0 : (this.focus + (d === 'up' ? this.rows - 1 : 1)) % this.rows;
      this.repaint();
    } else {
      if (this.focus < 0) this.focus = 0;
      this.switchBridge(this.focus, d === 'left' ? 0 : 1);
    }
  }
  protected onAction() {
    if (this.travel >= 0) return;
    this.route = crossingRoute(this.puzzle.start, this.bridges);
    this.travel = 0;
    this.status.setText('Follow ' + critters[this.puzzle.friend].name + ' across the stream!');
    this.action.label.setText('Crossing…');
  }
  protected repaint() {
    const { lane, row, step, gap, point } = crossingLayout(this.view, this.rows);
    const g = this.board.clear();
    for (const [r, bridge] of this.bridges.entries()) {
      const y = row(r + 1),
        h = Math.min(step * 0.48, gap * 0.26);
      if (r === this.focus)
        g.lineStyle(3, 0xffe69a).strokeRoundedRect(
          lane(0) - 10,
          y - step * 0.42,
          gap * 2 + 20,
          step * 0.84,
          18,
        );
      for (const b of [0, 1]) {
        const x = lane(b + 0.5),
          w = gap * 0.83;
        if (b === bridge) {
          g.fillStyle(0x30243a).fillRoundedRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 10, 9);
          for (let i = 0; i < 9; i++) {
            const px = x - w / 2 + (i * w) / 9;
            g.fillStyle(i % 2 ? 0xfab579 : 0xffd28a).fillRoundedRect(
              px,
              y - h / 2,
              w / 9 - 2,
              h,
              4,
            );
            g.fillStyle(0x945047)
              .fillCircle(px + w / 18, y - h * 0.29, 2)
              .fillCircle(px + w / 18, y + h * 0.29, 2);
          }
        } else {
          for (let j = -4; j <= 4; j++)
            g.fillStyle(0xb6fff6, 0.6).fillCircle(x + (j * w) / 10, y, 2.8);
          const radius = h * 0.57;
          g.fillStyle(0x1c3c56)
            .fillCircle(x, y, radius)
            .lineStyle(2.5, 0xacffea)
            .strokeCircle(x, y, radius);
          g.lineStyle(4, 0xf4ffdd)
            .lineBetween(x - radius * 0.5, y, x + radius * 0.5, y)
            .lineBetween(x, y - radius * 0.5, x, y + radius * 0.5);
        }
      }
    }
    for (const star of this.stars) star.destroy();
    this.stars = [];
    for (const [i, col] of (this.puzzle.stars ?? []).entries()) {
      if (col < 0) continue;
      const [x, y] = point(col, i + 1.5),
        radius = Math.min(step * 0.26, gap * 0.115);
      const star = this.add
        .graphics({ x, y })
        .setName('crossing-star-' + i)
        .setDepth(2);
      star.fillStyle(0xffd253, 0.25).fillCircle(0, 0, radius * 1.28);
      star.lineStyle(2, 0x994419).fillStyle(0xffdf44).beginPath();
      for (let n = 0; n < 10; n++) {
        const a = (n * Math.PI) / 5,
          r = n % 2 === 0 ? radius : radius * 0.5;
        if (n === 0) star.moveTo(0, -radius);
        else star.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
      }
      star
        .closePath()
        .fillPath()
        .strokePath()
        .fillStyle(0xfffccc)
        .fillCircle(-radius * 0.13, -radius * 0.19, radius * 0.21);
      this.stars.push(star);
    }
    this.placeFriend();
  }
  private placeFriend() {
    const { step, gap, point, across } = crossingLayout(this.view, this.rows);
    const { friend, start } = this.puzzle;
    const t = Math.max(0, this.travel);
    const segment = Math.min(this.end - 1, Math.floor(t)),
      f = Math.min(1, t - segment);
    const i = Math.floor(segment / 2);
    const horizontal = segment % 2 === 1;
    const a = this.route[i] ?? start,
      b = this.route[i + 1] ?? a;
    const col = this.travel < 0 ? start : horizontal ? a + (b - a) * f : a;
    const level = this.travel < 0 ? 0 : i + (horizontal ? 1 : f);
    let next = 0;
    for (const [j, col] of (this.puzzle.stars ?? []).entries()) {
      if (col < 0) continue;
      const passed = level >= j + 1.5;
      const star = this.stars[next++];
      star.setVisible(!passed || this.route[j + 1] !== col).setScale(passed ? 1.16 : 1);
    }
    const hop = this.reduced ? 0 : Math.sin(f * Math.PI);
    const size = Math.min(step * 0.98, gap * 0.43);
    const [x, y] = point(col, level);
    this.friend
      .setTexture('critter-' + critters[friend].pose + (hop > 0.25 ? '-jump' : '-idle'))
      .setDisplaySize(size, size)
      .setPosition(x, y - size * (0.03 + hop * 0.25));
    const halo = this.halo.clear(),
      [tx, ty] = point(friend, this.rows + 1),
      sizeLimit = across ? step * 0.66 : step;
    halo.fillStyle(0x102341, 0.35).fillEllipse(x, y + size * 0.36, size * 0.75, size * 0.22);
    for (let j = 3; j >= 1; j--)
      halo
        .fillStyle(0xffdf61, 0.19)
        .fillEllipse(
          tx,
          ty,
          Math.min(gap * 0.95, sizeLimit * (1.8 + j * 0.21)),
          Math.min(gap * 0.74, sizeLimit * (1 + j * 0.16)),
        );
    halo
      .lineStyle(4, 0xffec83)
      .strokeEllipse(
        tx,
        ty,
        Math.min(gap * 0.94, sizeLimit * 2.23),
        Math.min(gap * 0.69, sizeLimit * 1.36),
      );
  }
  public update(_time: number, delta: number) {
    if (this.phase !== 'playing' || this.travel < 0) return;
    this.travel +=
      Math.min(delta, 85) /
      (this.travel < this.end
        ? this.reduced
          ? 110
          : Math.max(190, 300 - (this.rows - 3) * 22)
        : 300);
    this.placeFriend();
    if (this.travel < this.end) return;
    const hit = reachesHome(this.puzzle, this.route);
    this.missedStar =
      this.puzzle.stars?.some((lane, j) => lane >= 0 && this.route[j + 1] !== lane) ?? false;
    this.status.setText(
      hit
        ? critters[this.puzzle.friend].name + ' is home!  +' + (this.tried ? 1 : 2)
        : this.missedStar
          ? 'A star is still shining!'
          : 'Oops! That’s another den.',
    );
    if (this.travel < this.end + 2.25) return;
    this.travel = -1;
    if (!hit) {
      this.tried = true;
      this.guide();
      this.repaint();
      return;
    }
    this.points += this.tried ? 1 : 2;
    playActivitySfx('activity-success');
    if (this.index + 1 === this.trips.length) {
      this.finish(
        this.points,
        this.level === LEVEL_COUNT ? 'Starfall champion!' : `Level ${this.level} complete!`,
        this.level === LEVEL_COUNT
          ? 'Six safe crossings at the summit!'
          : `Next stop · ${levelNames[this.level]}`,
      );
      return;
    }
    this.index++;
    this.setupTrip();
  }
}
