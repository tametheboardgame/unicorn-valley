import Phaser from 'phaser';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { ArcadeKeyboardControls } from '../minigames/ArcadeKeyboardControls';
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
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import {
  type ConfirmationButtonPresentation,
  createConfirmationButton,
} from '../ui/ConfirmationModalStyle';
import { createUiText } from '../ui/UiPrimitives';

export const CLOUD_CLAW_CONTRACT = defineSceneContract({
  key: 'CloudClawScene',
  category: 'activity',
  loadBoundary: 'on-demand',
  audioContext: 'activity',
  persistence: 'none',
  spawnReturn: 'return-payload',
  shell: 'none',
  interaction: 'scene-owned',
  responsive: 'touch-adaptive',
  teardown: 'scene-lifecycle-scope',
  testTags: ['mini-game', 'touch'],
});

const LEVER = { x: 398, y: 634, travel: 78 } as const;
const CHUTE = { x: 1000, y: 462 } as const;
const START_X = 650;
const REST_Y = 264;

export class CloudClawScene extends Phaser.Scene {
  private session!: MiniGameSession;
  private cabinet!: ArcadeCabinetRound;
  private state: 'ready' | 'aiming' | 'grabbing' | 'result' | 'save-retry' = 'ready';
  private readonly caught = new Set<number>();
  private toys: Phaser.GameObjects.Container[] = [];
  private tries = 0;
  private claw!: Phaser.GameObjects.Graphics;
  private hardware!: Phaser.GameObjects.Graphics;
  private leverArt!: Phaser.GameObjects.Graphics;
  private motion: ClawMotion = { x: START_X, velocity: 0 };
  private jawsClosed = false;
  private heldToy: Phaser.GameObjects.Container | null = null;
  private grabStatus = '';
  private leverPointer: number | null = null;
  private leverDeflection = 0;
  private controls!: ArcadeKeyboardControls;
  private action!: ConfirmationButtonPresentation;
  private status!: Phaser.GameObjects.Text;
  private tally!: Phaser.GameObjects.Text;

  public constructor() {
    super(CLOUD_CLAW_CONTRACT.key);
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== MINI_GAME_IDS.cloudClaw) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    this.cabinet = new ArcadeCabinetRound(session);
    this.controls = new ArcadeKeyboardControls(this, {
      action: () => this.activate(),
      back: () => returnFromMiniGame(this, this.session),
      primaryDirection: 'down',
    });
    this.makeBoard();
    this.reset();
    this.input.on('pointermove', this.moveLever, this);
    this.input.on('pointerup', this.releaseLever, this);
    this.input.on('pointerupoutside', this.releaseLever, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.releaseControls, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', this.moveLever, this);
      this.input.off('pointerup', this.releaseLever, this);
      this.input.off('pointerupoutside', this.releaseLever, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.releaseControls, this);
    });
  }

  public update(_time: number, delta: number): void {
    if (this.state === 'aiming') {
      this.motion = driveClaw(
        this.motion,
        this.leverPointer === null ? this.controls.horizontal : this.leverDeflection,
        delta,
      );
      this.claw.x = clawGripX(this.motion);
    }
    if (this.heldToy) this.heldToy.setPosition(this.claw.x, this.claw.y + 29);
    this.drawControls();
  }

  private makeBoard(): void {
    this.cameras.main.setBackgroundColor('#332846');
    this.text(640, 53, 'Cloud Claw', 46);
    this.text(640, 105, 'Aim with the lever, A / D or ← / →. Tap Drop or press S / ↓.', 23);
    const board = this.add.graphics();
    board.fillStyle(0xa483a5).fillRoundedRect(184, 155, 912, 409, 39);
    board.fillStyle(0xffd998).fillRoundedRect(197, 165, 886, 389, 33);
    board.fillStyle(0x586b90).fillRoundedRect(211, 179, 858, 351, 24);
    board.fillStyle(0x829db5).fillRoundedRect(246, 207, 794, 283, 16);
    board.fillStyle(0x627b91).fillRect(246, 404, 794, 86);
    board.fillStyle(0xe4bb92).fillRoundedRect(246, 493, 794, 24, 7);
    board.lineStyle(6, 0x47405f).lineBetween(269, CLAW_RAIL.y, 1002, CLAW_RAIL.y);
    board.lineStyle(3, 0xebebda, 0.33).lineBetween(250, 235, 330, 221);
    board.lineBetween(868, 404, 1004, 302);
    board.fillStyle(0x36314e).fillRoundedRect(965, 449, 70, 62, 8);
    board.fillStyle(0xcdacc2).fillRoundedRect(969, 503, 61, 13, 4);
    this.text(CHUTE.x, 540, 'Chute', 18);

    this.toys = CLAW_TOYS.map((toy, index) => {
      const plush = this.add.graphics();
      plush.fillStyle(toy.colour);
      if (toy.shape === 'star') {
        plush.fillTriangle(0, -37, -30, 19, 30, 19).fillTriangle(0, 31, -31, -11, 31, -11);
        plush.fillCircle(0, 0, 24);
      } else {
        plush.fillEllipse(0, 0, 76, 55);
        if (toy.shape === 'bear') plush.fillCircle(-23, -22, 14).fillCircle(23, -22, 14);
        else plush.fillEllipse(-14, -25, 16, 42).fillEllipse(14, -25, 16, 42);
        plush.lineStyle(2, 0xffffff, 0.48).strokeEllipse(0, 0, 57, 34);
      }
      const mark = this.text(0, 0, toy.symbol, 26).setColor('#443758');
      return this.add.container(toy.x, toy.y, [plush, mark]).setName(`cloud-claw-toy:${index}`);
    });

    this.hardware = this.add.graphics().setDepth(2);
    this.claw = this.add.graphics().setDepth(4).setName('cloud-claw-gantry');
    this.leverArt = this.add.graphics().setDepth(3).setName('cloud-claw-lever-handle');
    board.fillStyle(0x76577d).fillRoundedRect(LEVER.x - 135, LEVER.y - 40, 270, 93, 24);
    board.fillStyle(0x493952).fillRoundedRect(LEVER.x - 101, LEVER.y - 11, 202, 37, 18);
    this.text(LEVER.x - 103, LEVER.y + 10, '←', 24);
    this.text(LEVER.x + 103, LEVER.y + 10, '→', 24);
    this.add
      .rectangle(LEVER.x, LEVER.y + 3, 252, 93, 0, 0)
      .setName('cloud-claw-lever')
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.state !== 'aiming' || this.leverPointer !== null) return;
        this.leverPointer = pointer.id;
        this.moveLever(pointer);
      });

    this.status = this.text(640, 580, '', 22).setName('cloud-claw-status');
    this.tally = this.text(640, 139, '', 19).setName('cloud-claw-tally');
    this.action = this.button(827, 642, 'cloud-claw-action', '', () => this.activate());
    this.button(
      1117,
      65,
      'cloud-claw-back',
      this.cabinet.isPaid ? 'Back to Arcade' : 'Back to Games',
      () => returnFromMiniGame(this, this.session),
    );
  }

  private drawControls(): void {
    this.hardware.clear();
    const railX = this.state === 'grabbing' ? this.claw.x : this.motion.x;
    this.hardware.fillStyle(0x987993).fillRoundedRect(railX - 24, CLAW_RAIL.y - 9, 48, 22, 6);
    this.hardware
      .lineStyle(5, 0x473b56)
      .lineBetween(railX, CLAW_RAIL.y + 9, this.claw.x, this.claw.y - 12);
    this.claw.clear();
    this.claw.fillStyle(0xffdb96).fillRoundedRect(-14, -15, 28, 24, 5);
    const clawWidth = this.jawsClosed ? 12 : 28;
    this.claw.lineStyle(6, 0xffe7b5);
    this.claw.lineBetween(-9, 7, -clawWidth, 19).lineBetween(-clawWidth, 19, -12, 35);
    this.claw.lineBetween(9, 7, clawWidth, 19).lineBetween(clawWidth, 19, 12, 35);
    this.leverArt.clear();
    const handleX = LEVER.x + this.leverDeflection * LEVER.travel;
    this.leverArt.lineStyle(10, 0xffe3ae).lineBetween(LEVER.x, LEVER.y + 23, handleX, LEVER.y - 3);
    this.leverArt.fillStyle(0x462e50).fillCircle(handleX, LEVER.y - 7, 26);
    this.leverArt.fillStyle(0xd493ad).fillCircle(handleX, LEVER.y - 8, 20);
    this.leverArt.fillStyle(0xffe4d6, 0.62).fillCircle(handleX - 6, LEVER.y - 15, 6);
  }

  private reset(): void {
    this.state = 'ready';
    this.caught.clear();
    this.tries = 0;
    this.motion = { x: START_X, velocity: 0 };
    this.claw.setPosition(this.motion.x, REST_Y);
    this.jawsClosed = false;
    this.heldToy = null;
    this.grabStatus = '';
    this.releaseControls();
    this.toys.forEach((object, index) => {
      const toy = CLAW_TOYS[index];
      object
        .setPosition(toy.x, toy.y)
        .setAngle(toy.turn)
        .setDepth(index / 10)
        .setVisible(true);
    });
    const entry = this.cabinet.entry;
    this.tally.setText(this.cabinet.isPaid ? entry.balance : 'Practice round');
    this.action.label.setText(this.cabinet.isPaid ? entry.label : 'Start grabbing');
    this.status.setText('Three grabs. Centre the claw and let it settle for a better grip.');
  }

  private moveLever(pointer: Phaser.Input.Pointer): void {
    if (this.leverPointer !== pointer.id) return;
    this.leverDeflection = Phaser.Math.Clamp((pointer.x - LEVER.x) / LEVER.travel, -1, 1);
  }

  private releaseLever(pointer: Phaser.Input.Pointer): void {
    if (this.leverPointer !== pointer.id) return;
    this.leverPointer = null;
    this.leverDeflection = 0;
  }

  private releaseControls(): void {
    this.leverPointer = null;
    this.leverDeflection = 0;
    this.controls.clear();
  }

  private activate(): void {
    switch (this.state) {
      case 'ready': {
        const error = this.cabinet.start();
        if (error) {
          this.tally.setText(error);
          return;
        }
        this.prepareGrab();
        return;
      }
      case 'aiming':
        this.grab();
        return;
      case 'result':
        this.reset();
        return;
      case 'save-retry':
        this.finish();
    }
  }

  private prepareGrab(): void {
    this.state = 'aiming';
    this.tally.setText(
      `Grabs left: ${CLAW_TRIES - this.tries}   ·   Plushies caught: ${this.caught.size}`,
    );
    this.action.label.setText('Drop claw');
  }

  private grab(): void {
    this.state = 'grabbing';
    this.releaseControls();
    this.action.label.setText('Grabbing…');
    const targets = this.toys.map(({ x }, index) => ({ x, radius: CLAW_TOYS[index].radius }));
    const picked = findClawToy(this.claw.x, this.caught, targets);
    const plush = this.toys[picked];
    const slips =
      plush && Math.random() < clawSlipChance(this.claw.x, this.motion.velocity, targets[picked]);
    const reachY = plush ? plush.y - 29 : 441;
    this.moveClaw(this.claw.x, reachY, 460, () => {
      this.jawsClosed = true;
      if (plush) this.heldToy = plush.setDepth(3);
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
        plush.setDepth(index / 10);
        if (inChute) {
          this.caught.add(index);
          plush.setVisible(false);
        }
        this.afterGrab(inChute ? 'Plush caught! +2' : 'It slipped back into the pile!');
      },
    });
  }

  private moveClaw(x: number, y: number, duration: number, onComplete: () => void): void {
    this.tweens.add({ targets: this.claw, x, y, duration, ease: 'Sine.InOut', onComplete });
  }

  private afterGrab(message: string): void {
    this.grabStatus = message;
    this.status.setText(message);
    this.tries++;
    this.jawsClosed = false;
    this.motion = {
      x: Phaser.Math.Clamp(this.claw.x, CLAW_RAIL.left, CLAW_RAIL.right),
      velocity: 0,
    };
    this.claw.setPosition(this.motion.x, REST_Y);
    if (this.tries >= CLAW_TRIES) this.finish();
    else this.prepareGrab();
  }

  private finish(): void {
    const score = this.caught.size * 2;
    const saved = this.cabinet.settle(score);
    this.state = saved ? 'result' : 'save-retry';
    this.status.setText(
      saved
        ? `${score} ${this.cabinet.isPaid ? 'tickets' : 'points'} earned`
        : 'Tickets could not be saved.',
    );
    this.tally.setText(
      `${this.grabStatus}   ·   Plushies caught: ${this.caught.size} of ${CLAW_TRIES}`,
    );
    this.action.label.setText(saved ? 'Play again' : 'Save tickets');
  }

  private text(x: number, y: number, value: string, size: number): Phaser.GameObjects.Text {
    return createUiText(this, x, y, value, {
      color: '#fff1d5',
      fontSize: `${size}px`,
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  private button(x: number, y: number, name: string, label: string, onActivate: () => void) {
    return createConfirmationButton(this, {
      x,
      y,
      name,
      label,
      width: 269,
      height: 55,
      depth: 3,
      variant: 'primary',
      onActivate,
    });
  }
}
