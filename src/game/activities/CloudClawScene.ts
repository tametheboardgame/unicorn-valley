import Phaser from 'phaser';
import {
  CLAW_RAIL,
  CLAW_TOYS,
  CLAW_TRIES,
  type ClawMotion,
  clawGripX,
  clawSlipChance,
  driveClaw,
  findClawToy,
} from '../minigames/CloudClawRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';

import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { type Brush, box, dot, gradient, star, line, night } from './ArcadeArt';
import { border, plush } from './CabinetArt';

export const CLOUD_CLAW_CONTRACT = arcadeChallengeContract('CloudClawScene');
const CHUTE = { x: 1000, y: 462 };
const START_X = 650,
  REST_Y = 264;
type Toy = { x: number; y: number; angle: number };

export class CloudClawScene extends ArcadeChallengeScene {
  private motion: ClawMotion = { x: START_X, velocity: 0 };
  private claw = { x: START_X, y: REST_Y };
  private caught = new Set<number>();
  private toys: Toy[] = [];
  private sprites: Phaser.GameObjects.Image[] = [];
  private hardware!: Phaser.GameObjects.Graphics;
  private grip!: Phaser.GameObjects.Graphics;
  private lever!: Phaser.GameObjects.Graphics;
  private tries = 0;
  private grabbing = false;
  private heldToy: Toy | null = null;
  private jawsClosed = false;
  private leverDeflection: number | null = null;

  public constructor() {
    super(CLOUD_CLAW_CONTRACT.key, {
      id: MINI_GAME_IDS.cloudClaw,
      title: 'Cloud Claw',
      introduction: 'Three grabs. Let the claw settle before you drop.',
      instructions: 'Slide the lever or hold A / D to move.',
      startLabel: 'Start grabbing',
      accent: 0x7748aa,
      primaryDirection: 'down',
      inlineResult: true,
    });
  }
  private get frame() {
    const { cx, cy, bw, bh, touch, tall } = this.view;
    const lh = Math.max(touch * 1.35, 82),
      space = bh - lh - 58;
    const sx = Math.min((bw - 38) / 836, space / 280),
      sy = Math.min(space / 332, sx * (tall ? 2.25 : 1.35));
    const centre = cy - lh / 2 - 6;
    const x = (u: number) => cx + (u - 640) * sx,
      y = (v: number) => centre + (v - 355) * sy;
    return { x, y, sx, sy, leverY: cy + bh / 2 - lh / 2 - 5, lh, travel: Math.min(bw * 0.24, 185) };
  }
  protected override backdrop(c: Brush) {
    const v = this.view;
    night(c, v, '#a74895');
    const { x, y, sx, sy, leverY, lh, travel } = this.frame;
    border(c, x(222), y(189), 836 * sx, 332 * sy, '#a74da0');
    c.save();
    c.translate(x(0), y(0));
    c.scale(sx, sy);
    box(c, 233, 199, 814, 310, 13, gradient(c, 200, 310, '#404187', '#c18ad7', '#ffceca'));
    for (let i = 0; i < 42; i++)
      star(c, 260 + ((i * 132) % 765), 238 + ((i * 83) % 155), i % 3 ? 3 : 7, '#fff2b1');
    for (const [a, b] of [
      [305, 345],
      [593, 315],
      [879, 351],
    ]) {
      c.save();
      c.translate(a, b);
      c.scale(1, sx / sy);
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const r = [17, 24, 29, 21, 15][i];
        c.moveTo(i * 21 + r, 0);
        c.arc(i * 21, -r + 17, r, 0, 2 * Math.PI);
      }
      c.fillStyle = gradient(c, -37, 60, '#fff5e5bb', '#e7c7ff72');
      c.fill();
      c.restore();
    }
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 25; i++)
        dot(
          c,
          250 + 29 * i,
          418 + row * 34 + 9 * Math.sin(i),
          22,
          ['#7863ac', '#8d72c0', '#a481ce'][row],
        );
    box(c, 238, 205, 801, 18, 8, '#341b53');
    line(c, 250, 210, 1020, 210, '#d4f9ff', 4);
    box(c, 960, 416, 80, 85, 12, '#381a51', '#ffcf7e', 4);
    box(c, 967, 449, 66, 45, 7, '#0f1334');
    for (const d of [-1, 1]) line(c, 1000, 439, 1000 + d * 12, 427, '#9dfff1', 5);
    for (const offset of [0, 30]) line(c, 269 + offset, 312, 318 + offset, 241, '#fffaff40', 9);
    c.restore();
    box(
      c,
      v.cx - travel - 66,
      leverY - lh * 0.38,
      2 * travel + 132,
      lh * 0.76,
      lh * 0.36,
      '#211438',
      '#ffb7b3',
      3,
    );
    box(c, v.cx - travel - 8, leverY - 6, travel * 2 + 16, 12, 6, '#a971bd');
    for (const d of [-1, 1])
      for (const e of [-1, 1])
        line(
          c,
          v.cx + d * (travel + 48),
          leverY,
          v.cx + d * (travel + 33),
          leverY + e * 12,
          '#fff1c3',
          5,
        );
  }
  protected createBoard() {
    const { sx, leverY, lh, travel } = this.frame;
    const sheet = this.atlas('toys', CLAW_TOYS.length, (c, i) =>
      plush(c, CLAW_TOYS[i].shape, '#' + CLAW_TOYS[i].colour.toString(16)),
    );
    this.sprites = CLAW_TOYS.map((_, i) =>
      this.add
        .image(0, 0, sheet, String(i))
        .setScale(sx * 0.79)
        .setName(`cloud-claw-toy:${i}`),
    );
    this.hardware = this.add.graphics().setDepth(2);
    this.grip = this.add.graphics().setDepth(4).setName('cloud-claw-gantry');
    this.lever = this.add.graphics().setDepth(3);
    this.dragArea(
      'lever',
      this.view.cx,
      leverY,
      travel * 2 + 128,
      lh,
      (p) => {
        if (!this.grabbing)
          this.leverDeflection = Phaser.Math.Clamp((p.x - this.view.cx) / travel, -1, 1);
      },
      () => {
        this.leverDeflection = null;
      },
    );
  }
  protected resetGame() {
    this.tries = 0;
    this.motion = { x: START_X, velocity: 0 };
    this.claw = { x: START_X, y: REST_Y };
    this.jawsClosed = false;
    this.grabbing = false;
    this.heldToy = null;
    this.leverDeflection = null;
    this.toys = CLAW_TOYS.map((t) => ({ x: t.x, y: t.y, angle: t.turn }));
    this.caught.clear();
    this.repaint();
  }
  protected startGame() {
    this.tally.setText(
      `Grabs left: ${CLAW_TRIES - this.tries}   ·   Plushies caught: ${this.caught.size}`,
    );
    this.action.label.setText('Drop claw');
  }
  public update(_time: number, delta: number) {
    if (this.phase !== 'playing') return;
    if (!this.grabbing) {
      this.motion = driveClaw(this.motion, this.leverDeflection ?? this.controls.horizontal, delta);
      this.claw.x = clawGripX(this.motion);
    }
    if (this.heldToy) {
      this.heldToy.x = this.claw.x;
      this.heldToy.y = this.claw.y + 29;
    }
    this.repaint();
  }
  protected repaint() {
    const { x, y, sx, leverY, travel, lh } = this.frame;
    const gx = x(this.claw.x),
      gy = y(this.claw.y),
      rx = this.grabbing ? gx : x(this.motion.x),
      ry = y(CLAW_RAIL.y);
    this.sprites.forEach((s, i) => {
      const t = this.toys[i];
      s.setPosition(x(t.x), y(t.y))
        .setAngle(t.angle)
        .setVisible(!this.caught.has(i))
        .setDepth(t === this.heldToy ? 3 : i / 10);
    });
    this.hardware
      .clear()
      .lineStyle(6 * sx, 0x312445)
      .lineBetween(rx, ry, gx, gy)
      .lineStyle(2 * sx, 0xbce4ff)
      .lineBetween(rx, ry, gx, gy)
      .fillStyle(0x402155)
      .fillRoundedRect(rx - 28 * sx, ry - 11 * sx, 56 * sx, 23 * sx, 6)
      .fillStyle(0xffbc65)
      .fillRoundedRect(rx - 23 * sx, ry - 8 * sx, 46 * sx, 15 * sx, 6);
    const grip = this.grip.clear().setPosition(gx, gy).setScale(sx),
      jaw = this.jawsClosed ? 13 : 29;
    for (const side of [-1, 1])
      for (const [width, col] of [
        [10, 0x301b40],
        [6, 0xffd997],
      ]) {
        grip
          .lineStyle(width, col)
          .lineBetween(0, 0, jaw * side, 19)
          .lineBetween(jaw * side, 19, 12 * side, 35);
      }
    grip
      .fillStyle(0x46235a)
      .fillRoundedRect(-21, -18, 42, 35, 9)
      .fillStyle(0xf2619b)
      .fillRoundedRect(-18, -15, 36, 28, 8)
      .fillStyle(0xffeb9f)
      .fillCircle(0, -1, 7);
    const handle =
        this.view.cx +
        (this.grabbing ? 0 : (this.leverDeflection ?? this.controls.horizontal)) * travel,
      r = lh * 0.34;
    this.lever
      .clear()
      .lineStyle(10, 0xffbe6c)
      .lineBetween(this.view.cx, leverY + 12, handle, leverY)
      .fillStyle(0x261733)
      .fillCircle(handle, leverY + 3, r + 3)
      .fillStyle(0xd94189)
      .fillCircle(handle, leverY, r)
      .fillStyle(0xff7aab)
      .fillCircle(handle, leverY - r * 0.15, r * 0.82)
      .fillStyle(0xffefd5)
      .fillCircle(handle - r * 0.25, leverY - r * 0.5, r * 0.23);
  }
  protected onAction() {
    if (this.grabbing) return;
    this.grabbing = true;
    this.leverDeflection = null;
    this.controls.clear();
    this.action.label.setText('Grabbing…');
    const targets = this.toys.map(({ x }, index) => ({ x, radius: CLAW_TOYS[index].radius }));
    const picked = findClawToy(this.claw.x, this.caught, targets);
    const plush = this.toys[picked];
    const slips =
      plush && Math.random() < clawSlipChance(this.claw.x, this.motion.velocity, targets[picked]);
    const reachY = plush ? plush.y - 29 : 441;
    this.moveClaw(this.claw.x, reachY, 460, () => {
      this.jawsClosed = true;
      if (plush) this.heldToy = plush;
      this.moveClaw(this.claw.x, REST_Y, 370, () => {
        if (!plush) {
          this.afterGrab('The claw missed. Aim above the middle of a plush.');
          return;
        }
        if (slips) {
          const releaseX = Phaser.Math.Linear(this.claw.x, CHUTE.x, 0.26);
          this.moveClaw(releaseX, REST_Y, 190, () => this.dropToy(picked, false));
        } else {
          this.moveClaw(CHUTE.x, REST_Y, 440, () => this.dropToy(picked, true));
        }
      });
    });
  }

  private dropToy(index: number, inChute: boolean): void {
    const plush = this.toys[index];
    this.heldToy = null;
    this.jawsClosed = false;
    const landingX = inChute ? CHUTE.x : Phaser.Math.Clamp(this.claw.x + 18, 290, 920);
    if (!inChute) this.status.setText('It slipped!');
    this.tweens.add({
      targets: plush,
      x: landingX,
      y: inChute ? CHUTE.y : CLAW_TOYS[index].y,
      angle: inChute ? 0 : -plush.angle - 12,
      duration: 340,
      ease: inChute ? 'Quad.In' : 'Bounce.Out',
      onComplete: () => {
        if (inChute) {
          this.caught.add(index);
        }
        this.afterGrab(inChute ? 'Plush caught! +2' : 'It slipped back into the pile!');
      },
    });
  }

  private moveClaw(x: number, y: number, duration: number, onComplete: () => void): void {
    this.tweens.add({ targets: this.claw, x, y, duration, ease: 'Sine.InOut', onComplete });
  }

  private afterGrab(message: string): void {
    this.grabbing = false;
    this.status.setText(message);
    this.tries++;
    this.jawsClosed = false;
    this.motion = {
      x: Phaser.Math.Clamp(this.claw.x, CLAW_RAIL.left, CLAW_RAIL.right),
      velocity: 0,
    };
    this.claw = { x: this.motion.x, y: REST_Y };
    this.repaint();
    if (this.tries < CLAW_TRIES) this.startGame();
    else {
      const score = this.caught.size * 2;
      this.finish(
        score,
        `${score} ${this.isPaid ? 'tickets' : 'points'} earned`,
        `${message}   ·   Plushies caught: ${this.caught.size} of ${CLAW_TRIES}`,
      );
    }
  }
}
