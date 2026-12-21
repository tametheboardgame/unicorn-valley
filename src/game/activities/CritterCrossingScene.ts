import type Phaser from 'phaser';
import { critters } from '../../content/valleyCritters';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { type Bridge, crossingRoute, crossings } from '../minigames/CritterCrossingRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import type { Brush } from './ArcadeArt';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { crossingLayout, loadCrossingArt, paintGarden } from './CritterCrossingArt';

export const CROSSING_CONTRACT = arcadeChallengeContract('CritterCrossingScene');
export class CritterCrossingScene extends ArcadeChallengeScene {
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
    return crossings[this.index];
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
    paintGarden(c, this.view);
  }
  protected createBoard() {
    const { gap, step, lane, row } = crossingLayout(this.view);
    this.board = this.add.graphics().setName('crossing-board');
    this.halo = this.add.graphics().setDepth(1);
    for (const [i, c] of critters.entries()) {
      const width = Math.min(gap * 0.89, step * 2.06);
      this.add
        .image(lane(i), row(4), 'critter-' + c.roof)
        .setDisplaySize(width, (width * 190) / 300)
        .setDepth(2)
        .setName('crossing-den-' + c.id);
    }
    for (let r = 0; r < 3; r++)
      for (const b of [0, 1] as const) {
        this.add
          .rectangle(lane(b + 0.5), row(r + 1), gap * 0.92, step * 0.96, 0, 0)
          .setName('crossing-bridge-' + r + '-' + b)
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
    this.setupTrip();
  }
  private setupTrip() {
    this.tried = false;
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
    this.tally.setText(`Trip ${this.index + 1} / ${crossings.length}   ·   ${name}   ·   ${score}`);
    this.status.setText(
      this.tried
        ? 'Try another route! Tap a bridge to remove it.'
        : 'Tap + to build or wood to remove. Arrows work too!',
    );
    this.action.label.setText('Go!');
  }
  private switchBridge(r: number, b: 0 | 1) {
    if (this.phase !== 'playing' || this.travel >= 0) return;
    this.bridges[r] = this.bridges[r] === b ? -1 : b;
    getVerticalSliceAudio().playSfx('ui');
    this.repaint();
  }
  protected override onDirection(d: ArcadeDirection, repeat: boolean) {
    if (repeat || this.travel >= 0) return;
    if (d === 'up' || d === 'down') {
      this.focus = this.focus < 0 ? 0 : (this.focus + (d === 'up' ? 2 : 1)) % 3;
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
    const { lane, row, step, gap } = crossingLayout(this.view);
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
    this.placeFriend();
  }
  private placeFriend() {
    const { lane, row, step, gap } = crossingLayout(this.view);
    const { friend, start } = this.puzzle;
    const t = Math.max(0, this.travel);
    const segment = Math.min(6, Math.floor(t)),
      f = Math.min(1, t - segment);
    const i = Math.floor(segment / 2);
    const horizontal = segment % 2 === 1;
    const a = this.route[i] ?? start,
      b = this.route[i + 1] ?? a;
    const col = this.travel < 0 ? start : horizontal ? a + (b - a) * f : a;
    const level = this.travel < 0 ? 0 : i + (horizontal ? 1 : f);
    const hop = this.reduced ? 0 : Math.sin(f * Math.PI);
    const size = Math.min(step * 0.98, gap * 0.43);
    const x = lane(col),
      y = row(level);
    this.friend
      .setTexture('critter-' + critters[friend].pose + (hop > 0.25 ? '-jump' : '-idle'))
      .setDisplaySize(size, size)
      .setPosition(x, y - size * (0.03 + hop * 0.25));
    const halo = this.halo.clear(),
      tx = lane(friend),
      ty = row(4);
    halo.fillStyle(0x102341, 0.35).fillEllipse(x, y + size * 0.36, size * 0.75, size * 0.22);
    for (let j = 3; j >= 1; j--)
      halo
        .fillStyle(0xffdf61, 0.19)
        .fillEllipse(
          tx,
          ty,
          Math.min(gap * 0.95, step * (1.8 + j * 0.21)),
          Math.min(gap * 0.74, step * (1 + j * 0.16)),
        );
    halo
      .lineStyle(4, 0xffec83)
      .strokeEllipse(tx, ty, Math.min(gap * 0.94, step * 2.23), Math.min(gap * 0.69, step * 1.36));
  }
  public update(_time: number, delta: number) {
    if (this.phase !== 'playing' || this.travel < 0) return;
    this.travel += Math.min(delta, 85) / (this.reduced && this.travel < 7 ? 140 : 300);
    this.placeFriend();
    if (this.travel < 7) return;
    const hit = this.route[3] === this.puzzle.friend;
    this.status.setText(
      hit
        ? critters[this.puzzle.friend].name + ' is home!  +' + (this.tried ? 1 : 2)
        : 'Oops! That’s another den.',
    );
    if (this.travel < 9.25) return;
    this.travel = -1;
    if (!hit) {
      this.tried = true;
      this.guide();
      this.repaint();
      return;
    }
    this.points += this.tried ? 1 : 2;
    getVerticalSliceAudio().playSfx('ui');
    if (this.index + 1 === crossings.length) {
      this.finish(this.points, 'Everyone is home!', 'Six safe crossings');
      return;
    }
    this.index++;
    this.setupTrip();
  }
}
