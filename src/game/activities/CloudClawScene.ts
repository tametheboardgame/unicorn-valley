import Phaser from 'phaser';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { CLAW_TOYS, CLAW_TRIES, findClawToy } from '../minigames/CloudClawRules';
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

export class CloudClawScene extends Phaser.Scene {
  private session!: MiniGameSession;
  private cabinet!: ArcadeCabinetRound;
  private state: 'ready' | 'aiming' | 'grabbing' | 'result' | 'save-retry' = 'ready';
  private readonly caught = new Set<number>();
  private toys: Phaser.GameObjects.Container[] = [];
  private tries = 0;
  private claw!: Phaser.GameObjects.Graphics;
  private aim = { x: 640, y: 385 };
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
    this.makeBoard();
    this.reset();
    const keyboard = this.input.keyboard;
    keyboard?.on('keydown', this.onKey, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard?.off('keydown', this.onKey, this);
    });
  }

  private makeBoard(): void {
    this.cameras.main.setBackgroundColor('#37294c');
    this.text(640, 53, 'Cloud Claw', 46);
    this.text(640, 105, 'Tap a plush to aim. Press Drop claw to grab it.', 25);
    const board = this.add.graphics();
    board.fillStyle(0xa483a5).fillRoundedRect(184, 148, 914, 440, 43);
    board.fillStyle(0xffd998).fillRoundedRect(197, 158, 888, 418, 34);
    board.fillStyle(0x586b90).fillRoundedRect(211, 172, 860, 379, 24);
    board.fillStyle(0x819abb).fillRoundedRect(241, 205, 733, 319, 22);
    board.lineStyle(9, 0x4b4971).lineBetween(256, 217, 953, 217);
    board.fillStyle(0x35304f).fillRoundedRect(966, 440, 86, 87, 18);
    this.text(1008, 547, 'Chute', 17);
    this.toys = CLAW_TOYS.map((toy, index) => {
      const pillow = this.add.graphics();
      pillow.fillStyle(0x435579, 0.55).fillEllipse(0, 15, 98, 43);
      pillow.fillStyle(toy.colour).fillRoundedRect(-45, -34, 90, 66, 27);
      pillow.lineStyle(2, 0xffffff, 0.55).strokeRoundedRect(-39, -28, 78, 53, 22);
      const mark = this.text(0, -1, toy.symbol, 41).setColor('#443758');
      return this.add.container(toy.x, toy.y, [pillow, mark]).setName(`cloud-claw-toy:${index}`);
    });
    this.claw = this.add.graphics().setDepth(2).setName('cloud-claw-gantry');
    this.claw.lineStyle(8, 0xffe3ac).lineBetween(0, -45, 0, -23);
    this.claw.lineBetween(0, -23, -25, -10).lineBetween(-25, -10, -17, 9);
    this.claw.lineBetween(0, -23, 25, -10).lineBetween(25, -10, 17, 9);
    this.claw.lineStyle(3, 0xfff2c7, 0.8).strokeCircle(0, 4, 34);
    this.add
      .rectangle(600, 375, 730, 313, 0, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (pointer: Phaser.Input.Pointer) => this.setAim(pointer.x, pointer.y));

    this.status = this.text(640, 603, '', 22).setName('cloud-claw-status');
    this.tally = this.text(640, 138, '', 19).setName('cloud-claw-tally');
    this.action = this.button(640, 655, 'cloud-claw-action', '', () => this.activate());
    this.button(
      1117,
      65,
      'cloud-claw-back',
      this.cabinet.isPaid ? 'Back to Arcade' : 'Back to Games',
      () => returnFromMiniGame(this, this.session),
    );
  }

  private reset(): void {
    this.state = 'ready';
    this.caught.clear();
    this.tries = 0;
    this.aim = { x: 640, y: 385 };
    this.claw.setPosition(this.aim.x, this.aim.y);
    this.toys.forEach((object, index) => {
      object.setPosition(CLAW_TOYS[index].x, CLAW_TOYS[index].y).setVisible(true);
    });
    const entry = this.cabinet.entry;
    this.tally.setText(this.cabinet.isPaid ? entry.balance : 'Practice round');
    this.action.label.setText(this.cabinet.isPaid ? entry.label : 'Start grabbing');
    this.status.setText('Three grabs. Take a moment to line up the claw.');
  }

  private onKey(event: KeyboardEvent): void {
    if (event.code === 'Escape') returnFromMiniGame(this, this.session);
    else if (event.code === 'ArrowLeft') this.setAim(this.aim.x - 18, this.aim.y);
    else if (event.code === 'ArrowRight') this.setAim(this.aim.x + 18, this.aim.y);
    else if (event.code === 'ArrowUp') this.setAim(this.aim.x, this.aim.y - 18);
    else if (event.code === 'ArrowDown') this.setAim(this.aim.x, this.aim.y + 18);
    else if (!event.repeat && (event.code === 'Space' || event.code === 'Enter')) this.activate();
  }

  private setAim(x: number, y: number): void {
    if (this.state !== 'aiming') return;
    this.aim = { x: Phaser.Math.Clamp(x, 252, 940), y: Phaser.Math.Clamp(y, 226, 501) };
    this.claw.setPosition(this.aim.x, this.aim.y);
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
    this.action.label.setText('Grabbing…');
    const picked = findClawToy(this.aim.x, this.aim.y, this.caught);
    this.tweens.add({
      targets: this.claw,
      y: this.aim.y + 24,
      duration: 180,
      yoyo: true,
      onComplete: () => {
        if (picked < 0) this.afterGrab();
        else {
          this.caught.add(picked);
          const plush = this.toys[picked];
          this.tweens.add({
            targets: [this.claw, plush],
            x: 1007,
            y: 484,
            duration: 520,
            onComplete: () => {
              plush.setVisible(false);
              this.afterGrab();
            },
          });
        }
      },
    });
  }

  private afterGrab(): void {
    this.tries++;
    this.claw.setPosition(this.aim.x, this.aim.y);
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
    this.tally.setText(`Plushies caught: ${this.caught.size} of ${CLAW_TRIES}`);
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
