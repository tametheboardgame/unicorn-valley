import type Phaser from 'phaser';
import { playActivitySfx } from '../audio/ActivityAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import type { TablePoint } from '../minigames/ArcadeTablePhysics';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  advanceMaze,
  createMazeRound,
  type MazePower,
  MOONLIGHT_HOME_BONUS,
  MOONLIGHT_LEVELS,
  MOONLIGHT_TIME_PICKUP_MS,
  mazeClouds,
} from '../minigames/MoonlightMazeRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { plush } from './CabinetArt';

export const MOONLIGHT_MAZE_CONTRACT = arcadeChallengeContract('MoonlightMazeScene');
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
      pauseAction: true,
    });
  }

  private top = 0;
  private friends: Phaser.GameObjects.Image[] = [];
  private get grid() {
    const { tall, bw, bh, cx, cy, header, touch, margin, font } = this.view;
    const size = Math.min(Math.max(tall ? 82 : 64, touch + 4), bw / 4);
    const controls = tall
      ? Math.min(bh * 0.42, Math.max(size * 2 + 95, bh * 0.32))
      : Math.max(size * 3 + 40, bw * 0.218);
    const w = bw - (tall ? 0 : controls) - 36;
    const h = bh - (tall ? controls : 0) - 38;
    return {
      x: margin + 18 + w / 2,
      y: header + 19 + h / 2,
      w,
      h,
      size,
      controls,
      px: tall ? cx : margin + bw - controls / 2,
      py: tall ? header + bh - controls / 2 : cy,
      font,
    };
  }
  protected createBoard() {
    const { x, y, w, h, px, py, size, controls, font } = this.grid;
    const { tall, bw, bh } = this.view;
    this.board = this.add.graphics().setName('moonlight-maze-board');
    this.pieces = this.add.graphics().setDepth(2).setName('moonlight-maze-pieces');
    const sheet = this.atlas('friends', 3, (c, i) =>
      plush(c, ['bear', 'bunny', 'star'][i], ['#ffbb61', '#ff9dc9', '#ffe462'][i]),
    );
    this.friends = Array.from(
      { length: Math.max(...MOONLIGHT_LEVELS.map((l) => l.critters.length)) },
      (_, i) => this.add.image(0, 0, sheet, String(i % 3)).setDepth(1),
    );
    this.pickupMarks = Array.from(
      { length: Math.max(...MOONLIGHT_LEVELS.map((l) => l.pickups.length)) },
      () => this.text(0, 0, '', 20, '#292344').setDepth(3),
    );
    const area = tall ? controls : Math.min(bh - 20, 420),
      across = tall ? bw : controls - 4;
    const low = py + area * 0.5;
    this.add
      .graphics()
      .fillStyle(0x140e34, 0.86)
      .fillRoundedRect(px - across / 2 + 6, py - area / 2 + 4, across - 12, area - 8, 22);
    this.levelName = this.text(px, py - area * 0.39, '', font * 1.13, '#ffdf85').setName(
      'moonlight-maze-level',
    );
    this.effects = this.text(px, low - 22, '', font, '#ffecab').setName('moonlight-maze-power');
    const step = Math.min(size + 7, area * 0.275, across / 3.4),
      row = py - area * 0.05;
    for (const [direction, ax, ay, arrow] of [
      ['up', px, row - step * 0.52, '↑'],
      ['left', px - step, row + step * 0.52, '←'],
      ['down', px, row + step * 0.52, '↓'],
      ['right', px + step, row + step * 0.52, '→'],
    ] as const)
      this.button(
        ax,
        ay,
        direction,
        arrow,
        () => this.queue(direction),
        'secondary',
        5,
        step - 5,
        step - 5,
      );
    const labels = ['+ Time', '◇ Shield', '✦ Freeze'];
    for (let i = 0; i < 3; i++) {
      const lx = tall ? px + (i - 1) * across * 0.29 : px;
      const ly = tall ? py + area * 0.265 : py + area * (0.21 + i * 0.084);
      const name = this.text(
        lx,
        ly,
        labels[i],
        Math.min(font, area * 0.079),
        ['#ffe590', '#fface9', '#8effff'][i],
      );
      this.fitLabel(name, across * (tall ? 0.26 : 0.8));
    }
    this.add
      .rectangle(x, y, w, h, 0, 0)
      .setName('moonlight-maze-swipe')
      .setDepth(3)
      .setInteractive()
      .on('pointerup', (p: Phaser.Input.Pointer) => {
        const dx = p.x - p.downX,
          dy = p.y - p.downY;
        if (Math.hypot(dx, dy) > 16) {
          this.queue(directionFrom(dx, dy));
          return;
        }
        const player = this.cell(this.round.player);
        if (Math.hypot(p.x - player.x, p.y - player.y) > this.tile / 2)
          this.queue(directionFrom(p.x - player.x, p.y - player.y));
      });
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
    this.repaint();
  }
  protected repaint() {
    const { x, y, w, h, controls } = this.grid;
    const { level } = this.round;
    this.tile = Math.min(w / level.board[0].length, h / level.board.length);
    this.left = x - (this.tile * level.board[0].length) / 2;
    this.top = y - (this.tile * level.board.length) / 2;
    this.fitLabel(
      this.levelName.setText(level.name),
      this.view.tall ? this.view.bw - 24 : controls - 30,
    );
    this.drawBoard();
    this.paintPlayfield(this.board);
    this.paint();
  }

  protected startGame(): void {
    this.status.setText('Collect critters, dodge clouds, return home.');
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
    if (power || outcome === 'collected') playActivitySfx('puzzle-step');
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
    if (outcome === 'home') {
      playActivitySfx('activity-success');
      this.completeLevel();
    }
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
    return { x: this.left + (x + 0.5) * this.tile, y: this.top + (y + 0.5) * this.tile };
  }

  private drawBoard(): void {
    const art = this.board.clear();
    const { board, stable } = this.round.level;
    const width = board[0].length * this.tile;
    const height = board.length * this.tile;

    const t = this.tile;
    art
      .fillStyle(0x151436)
      .fillRoundedRect(this.left - 13, this.top - 13, width + 26, height + 26, 19)
      .lineStyle(3, 0xffcc89)
      .strokeRoundedRect(this.left - 13, this.top - 13, width + 26, height + 26, 19);
    const colour = [0x544fbc, 0x256b87, 0x853d8f][this.levelIndex];
    for (const [j, row] of board.entries()) {
      [...row].forEach((ch, i) => {
        const px = this.left + i * t,
          py = this.top + j * t;
        if (ch === '#') {
          const wall = (dx: number, dy: number) => board[j + dy]?.[i + dx] === '#';
          art.fillStyle(colour).fillRect(px, py, t + 0.5, t + 0.5);
          const edge = (x: number, y: number, u: number, v: number, col: number) =>
            art
              .lineStyle(t * 0.09, col)
              .lineBetween(px + x * t, py + y * t, px + u * t, py + v * t);
          if (!wall(0, -1)) edge(0, 0.08, 1, 0.08, 0xa8e1ff);
          if (!wall(0, 1)) edge(0, 0.92, 1, 0.92, 0xad95ff);
          if (!wall(-1, 0)) edge(0.08, 0, 0.08, 1, 0x82dffb);
          if (!wall(1, 0)) edge(0.92, 0, 0.92, 1, 0xc5aaff);
          if ((i + j * 3) % 5 === 0)
            art.fillStyle(0xece1ff, 0.57).fillCircle(px + t * 0.5, py + t * 0.5, t * 0.055);
        } else if (ch === '.')
          art.fillStyle(0xc7bbfa, 0.35).fillCircle(px + t / 2, py + t / 2, t * 0.065);
      });
    }
    const { x, y } = this.cell(stable);
    art.fillStyle(0xffc65c, 0.24).fillCircle(x, y, 0.57 * t);
    art.fillStyle(0xffd087).fillRoundedRect(x - 0.38 * t, y - 0.2 * t, 0.76 * t, 0.62 * t, 4);
    art
      .fillStyle(0xf8598e)
      .fillTriangle(x - 0.49 * t, y - 0.12 * t, x, y - 0.5 * t, x + 0.49 * t, y - 0.12 * t);
    art.fillStyle(0x683454).fillRoundedRect(x - 0.15 * t, y, 0.3 * t, 0.42 * t, 4);
  }
  private paint() {
    const art = this.pieces.clear(),
      { level } = this.round;
    this.friends.forEach((f, i) => {
      const critter = level.critters[i];
      f.setVisible(!!critter && !this.round.collected.has(i));
      if (critter) {
        const p = this.cell(critter);
        f.setPosition(p.x, p.y).setDisplaySize(this.tile * 1.21, this.tile * 1.21);
      }
    });
    const size = this.tile / 38;
    art.setScale(size);
    this.pickupMarks.forEach((mark, index) => {
      const pickup = level.pickups[index];
      if (!pickup || this.round.usedPickups.has(index)) {
        mark.setVisible(false);
        return;
      }
      const { x, y } = this.cell(pickup);
      const power = POWER_DISPLAY[pickup.kind];
      art.fillStyle(power.colour).fillCircle(x / size, y / size, 14);
      mark
        .setFontSize(21 * size)
        .setPosition(x, y)
        .setText(power.mark)
        .setVisible(true);
    });
    const frozen = this.round.freezeTicks > 0;
    for (const cloud of mazeClouds(level, this.round.patrolTick)) {
      const p = this.cell(cloud),
        x = p.x / size,
        y = p.y / size;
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
    const pos = this.cell(this.round.player),
      x = pos.x / size,
      y = pos.y / size;
    art.fillStyle(0x7dffec, 0.22).fillCircle(x, y, 19);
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
    if (this.effects.text !== effects)
      this.fitLabel(
        this.effects.setText(effects),
        this.view.tall ? this.view.bw - 26 : this.grid.controls - 25,
      );
  }
}
