import Phaser from 'phaser';
import { playActivitySfx } from '../audio/ActivityAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import {
  CLAW_MODES,
  CLAW_RAIL,
  CLAW_TOYS,
  CLAW_TRIES,
  type ClawMode,
  type ClawMotion,
  clawAttempt,
  clawGripX,
  driveClaw,
  trioTarget,
} from '../minigames/CloudClawRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import type { Brush } from './ArcadeArt';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import {
  clawBackdrop,
  drawClaw,
  drawLever,
  dropMarker,
  plush,
  practiceChoices,
  practiceStrip,
} from './CabinetArt';

export const CLOUD_CLAW_CONTRACT = arcadeChallengeContract('CloudClawScene');
const CHUTE = { x: 1000, y: 462 };
const START_X = 650,
  REST_Y = 264;
type Toy = { x: number; y: number; angle: number };

export class CloudClawScene extends ArcadeChallengeScene {
  private mode: ClawMode = 'Classic';
  private round = 0;
  private choices!: Phaser.GameObjects.Container;
  private guide!: Phaser.GameObjects.Text;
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
      gameplayAudio: true,
      primaryDirection: 'down',
      inlineResult: true,
    });
  }
  protected override prepare() {
    this.mode = 'Classic';
    this.round = 0;
  }
  protected override onReadyDirection(direction: ArcadeDirection) {
    if (direction === 'left' || direction === 'right')
      this.choose(CLAW_MODES[(CLAW_MODES.indexOf(this.mode) + (direction === 'left' ? 2 : 1)) % 3]);
  }
  private choose(mode: ClawMode) {
    if (this.isPaid || this.phase !== 'ready') return;
    this.mode = mode;
    this.status.setText(
      mode === 'Steady'
        ? 'Line up the arrow. A good grip always holds.'
        : mode === 'Trio'
          ? 'Catch the named shape on each drop. No slips.'
          : 'Three grabs. Let the claw settle. Toys can slip.',
    );
    this.showChoices();
  }
  // On shallow phones the mode buttons cover the inactive lever until Start.
  private get compact() {
    return this.view.bh - practiceStrip(this.view) < 400 && this.view.width >= 960;
  }
  private showChoices() {
    this.choices.removeAll(true);
    this.guide.setVisible(!this.isPaid && this.phase !== 'ready');
    if (this.isPaid) return;
    if (this.phase === 'ready')
      practiceChoices(
        this.choices,
        this.view,
        CLAW_MODES,
        this.mode,
        (mode) => this.choose(mode),
        this.button.bind(this),
        this.compact ? this.frame.leverY : undefined,
      );
    else {
      const label =
        this.mode === 'Classic'
          ? 'Classic   ·   Toys can slip'
          : this.mode === 'Steady'
            ? 'Steady   ·   Line up the arrow'
            : this.phase === 'result'
              ? 'Trio   ·   ' + this.caught.size + ' of 3 shapes'
              : 'Trio   ·   Catch a ' + trioTarget(this.tries, this.round);
      this.fitLabel(
        this.guide.setText(label),
        this.compact ? this.guide.x * 2 - 16 : this.view.bw - 16,
      );
    }
  }
  private get frame() {
    const { cx, bw, touch, tall } = this.view;
    const strip = this.isPaid || this.compact ? 0 : practiceStrip(this.view);
    const cy = this.view.cy + strip / 2,
      bh = this.view.bh - strip;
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
    clawBackdrop(c, this.view, this.frame);
  }
  protected createBoard() {
    this.choices = this.add.container().setDepth(8);
    this.guide = this.text(
      this.compact ? (this.view.cx - this.frame.travel - 78) / 2 : this.view.cx,
      this.compact ? this.frame.leverY : this.view.header + practiceStrip(this.view) / 2,
      '',
      this.view.font * 1.22,
      '#fff2c3',
    )
      .setStroke('#251138', 5)
      .setName('cloud-claw-guide');
    this.showChoices();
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
    this.showChoices();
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
    this.showChoices();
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
    drawClaw(this.hardware, this.grip, gx, gy, rx, ry, sx, this.jawsClosed);
    if (this.phase === 'playing' && !this.grabbing && this.mode !== 'Classic') {
      const lineTop = gy + 42 * sx;
      if (this.mode === 'Steady') {
        this.hardware
          .lineStyle(6 * sx, 0x361743)
          .lineBetween(gx, lineTop, gx, y(375))
          .lineStyle(3 * sx, 0xfff8b8)
          .lineBetween(gx, lineTop, gx, y(375));
        dropMarker(this.hardware, gx, y(383), sx);
      } else {
        CLAW_TOYS.forEach((toy, i) => {
          if (toy.shape !== trioTarget(this.tries, this.round) || this.caught.has(i)) return;
          const tx = x(this.toys[i].x),
            ty = y(this.toys[i].y) - 45 * sx;
          dropMarker(this.hardware, tx, ty, sx);
        });
      }
    }
    const handle =
        this.view.cx +
        (this.grabbing ? 0 : (this.leverDeflection ?? this.controls.horizontal)) * travel,
      r = lh * 0.34;
    drawLever(this.lever, this.view.cx, leverY, handle, r);
  }
  protected onAction() {
    if (this.grabbing) return;
    this.grabbing = true;
    this.leverDeflection = null;
    this.controls.clear();
    this.action.label.setText('Grabbing…');
    const { picked, wrongShape, slipChance } = clawAttempt(
      this.mode,
      this.claw.x,
      this.motion.velocity,
      this.caught,
      this.toys,
      this.tries,
      this.round,
    );
    const plush = this.toys[picked];
    const slips = slipChance > 0 && Math.random() < slipChance;
    const reachY = plush ? plush.y - 29 : 441;
    this.moveClaw(this.claw.x, reachY, 460, () => {
      this.jawsClosed = true;
      playActivitySfx('claw-grab');
      if (plush) this.heldToy = plush;
      this.moveClaw(this.claw.x, REST_Y, 370, () => {
        if (!plush) {
          this.afterGrab(
            wrongShape
              ? 'Another shape! Try a marked toy.'
              : 'The claw missed. Aim above the middle of a plush.',
          );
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
          if (this.tries + 1 < CLAW_TRIES) playActivitySfx('table-score');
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
      this.showChoices();
      this.repaint();
      if (this.mode === 'Trio') this.round++;
    }
  }
}
