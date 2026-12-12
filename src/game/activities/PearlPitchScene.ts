import Phaser from 'phaser';
import { ArcadeCabinetRound } from '../minigames/ArcadeCabinetRound';
import { ArcadeKeyboardControls } from '../minigames/ArcadeKeyboardControls';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { PEARLS_PER_ROUND, pearlRingX, scorePearlPitch } from '../minigames/PearlPitchRules';
import { defineSceneContract } from '../scenes/SceneCompositionContract';
import {
  type ConfirmationButtonPresentation,
  createConfirmationButton,
  createConfirmationPanel,
} from '../ui/ConfirmationModalStyle';
import { createUiText } from '../ui/UiPrimitives';

export const PEARL_PITCH_CONTRACT = defineSceneContract({
  key: 'PearlPitchScene',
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

const RING_Y = 250;
const START_Y = 522;
const CENTRE = 640;
const AIM_MIN = 222;
const AIM_MAX = 1058;

export class PearlPitchScene extends Phaser.Scene {
  private session: MiniGameSession | null = null;
  private cabinet!: ArcadeCabinetRound;
  private readonly result: Phaser.GameObjects.GameObject[] = [];
  private ring!: Phaser.GameObjects.Graphics;
  private aimGuide!: Phaser.GameObjects.Graphics;
  private pearl!: Phaser.GameObjects.Graphics;
  private status!: Phaser.GameObjects.Text;
  private tally!: Phaser.GameObjects.Text;
  private pitchButton!: ConfirmationButtonPresentation;
  private elapsed = 0;
  private aim = CENTRE;
  private score = 0;
  private pitches = 0;
  private pitching = false;
  private playing = false;
  private aimPointer: number | null = null;

  public constructor() {
    super(PEARL_PITCH_CONTRACT.key);
  }

  public create(data: unknown): void {
    const session = readMiniGameSession(data);
    if (!session || session.gameId !== MINI_GAME_IDS.pearlPitch) {
      this.scene.start('TitleScene');
      return;
    }
    this.session = session;
    this.cabinet = new ArcadeCabinetRound(session);
    this.createBoard();
    this.resetRound();
    new ArcadeKeyboardControls(this, {
      action: () => this.playOrPitch(),
      back: () => this.leave(),
      primaryDirection: 'up',
      direction: (direction) => {
        if (direction === 'left') this.setAim(this.aim - 28);
        if (direction === 'right') this.setAim(this.aim + 28);
      },
    });
    this.input.on('pointermove', this.moveAimPointer, this);
    this.input.on('pointerup', this.releaseAimPointer, this);
    this.input.on('pointerupoutside', this.releaseAimPointer, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', this.moveAimPointer, this);
      this.input.off('pointerup', this.releaseAimPointer, this);
      this.input.off('pointerupoutside', this.releaseAimPointer, this);
      this.aimPointer = null;
      this.result.length = 0;
      this.session = null;
    });
  }

  public update(_time: number, delta: number): void {
    if (!this.playing || this.pitching || this.pitches >= PEARLS_PER_ROUND) return;
    this.elapsed += delta;
    this.ring.setX(pearlRingX(this.elapsed));
  }

  private createBoard(): void {
    this.cameras.main.setBackgroundColor('#332846');
    const board = this.add.graphics();
    board.fillStyle(0xc69b8b).fillRoundedRect(100, 152, 1080, 429, 33);
    board.fillStyle(0xffdcaa).fillRoundedRect(110, 161, 1060, 410, 27);
    board.fillStyle(0x315e79).fillRoundedRect(129, 177, 1022, 375, 22);
    for (let lane = 0; lane < 10; lane++) {
      const y = 182 + lane * 36;
      board.fillStyle(lane % 2 ? 0x357389 : 0x3d8294).fillRect(146, y, 988, 36);
      board.lineStyle(2, 0xa1d9d4, 0.28);
      for (let x = 167; x < 1060; x += 150) {
        board.lineBetween(x, y + 17, x + 61, y + 17);
      }
    }
    board.fillStyle(0x244e6c, 0.78).fillRoundedRect(203, 222, 874, 56, 28);
    board.lineStyle(2, 0xbbd9c1, 0.8).lineBetween(227, RING_Y, 1053, RING_Y);
    board.fillStyle(0xe4ac80).fillRoundedRect(169, 504, 942, 43, 17);
    for (let x = AIM_MIN; x <= AIM_MAX; x += 76)
      board.fillStyle(0xffe5b4).fillCircle(x, START_Y, 3);

    this.text(CENTRE, 59, 'Pearl Pitch', 43);
    this.text(CENTRE, 103, 'Drag to aim or use A / D or ← / →. Tap Pitch or press W / ↑.', 23);
    this.tally = this.text(CENTRE, 135, '', 19).setName('pearl-pitch-tally');
    this.status = this.text(CENTRE, 600, '', 22).setName('pearl-pitch-status');
    this.button(
      1120,
      65,
      255,
      this.cabinet.isPaid ? 'Back to Arcade' : 'Back to Games',
      'pearl-pitch-back',
      () => this.leave(),
    );
    this.pitchButton = createConfirmationButton(this, {
      x: CENTRE,
      y: 653,
      width: 260,
      height: 55,
      label: 'Pitch',
      name: 'pearl-pitch-throw',
      depth: 3,
      variant: 'primary',
      onActivate: () => this.playOrPitch(),
    });
    this.add
      .rectangle(CENTRE, 365, 992, 350, 0, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (!this.playing || this.pitching || this.aimPointer !== null) return;
        this.aimPointer = pointer.id;
        this.setAim(pointer.x);
      });

    this.ring = this.add.graphics({ x: CENTRE, y: RING_Y }).setName('pearl-pitch-ring');
    this.ring.fillStyle(0x194a65).fillEllipse(0, 6, 160, 80);
    this.ring.fillStyle(0xffd18b).fillEllipse(0, 0, 152, 74);
    this.ring.fillStyle(0x476d7e).fillEllipse(0, 0, 132, 55);
    this.ring.lineStyle(3, 0xffe2b1).strokeEllipse(0, 0, 55, 40);
    this.ring.fillStyle(0xffe2b1).fillCircle(0, 0, 5);
    this.aimGuide = this.add.graphics().setDepth(1);
    this.pearl = this.add
      .graphics()
      .setDepth(2)
      .setPosition(CENTRE, START_Y)
      .setName('pearl-pitch-pearl');
    this.pearl.fillStyle(0xbcb0dd).fillCircle(0, 1, 16);
    this.pearl.fillStyle(0xfff0d6).fillCircle(-2, -2, 13);
    this.pearl.fillStyle(0xffffff).fillCircle(-6, -6, 5);
  }

  private setAim(x: number): void {
    if (!this.playing || this.pitching || this.pitches >= PEARLS_PER_ROUND) return;
    this.aim = Phaser.Math.Clamp(x, AIM_MIN, AIM_MAX);
    this.pearl.setPosition(this.aim, START_Y);
    this.aimGuide
      .clear()
      .lineStyle(3, 0xfff2c9, 0.7)
      .lineBetween(this.aim, RING_Y + 45, this.aim, START_Y - 17);
  }

  private moveAimPointer(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.aimPointer) this.setAim(pointer.x);
  }
  private releaseAimPointer(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.aimPointer) this.aimPointer = null;
  }

  private playOrPitch(): void {
    if (!this.playing) {
      const error = this.cabinet.start();
      if (error) {
        this.status.setText(error);
        return;
      }
      this.playing = true;
      this.pitchButton.label.setText('Pitch');
      this.refreshTally();
      this.setAim(CENTRE);
      this.status.setText('Ring +1 ticket. Bullseye +2 tickets.');
      return;
    }
    if (this.pitching || this.pitches >= PEARLS_PER_ROUND) return;
    this.pitching = true;
    this.aimPointer = null;
    this.aimGuide.clear();
    const points = scorePearlPitch(this.aim, this.ring.x);
    this.tweens.add({
      targets: this.pearl,
      y: RING_Y,
      scale: 0.65,
      duration: 360,
      ease: 'Sine.InOut',
      onComplete: () => {
        this.pitches++;
        this.score += points;
        this.pitching = false;
        this.pearl.setPosition(this.aim, START_Y).setScale(1);
        this.refreshTally();
        this.status.setText(
          points === 2
            ? 'Bullseye! +2'
            : points === 1
              ? 'In the ring! +1'
              : 'Splash! Try lining up the next pearl.',
        );
        if (this.pitches === PEARLS_PER_ROUND) this.showResult();
        else this.setAim(this.aim);
      },
    });
  }

  private resetRound(): void {
    for (const object of this.result.splice(0)) object.destroy();
    this.pitches = 0;
    this.score = 0;
    this.pitching = false;
    this.elapsed = 0;
    this.ring.setX(CENTRE);
    this.playing = !this.cabinet.isPaid;
    const entry = this.cabinet.entry;
    this.pearl.setPosition(CENTRE, START_Y).setScale(1);
    this.aimGuide.clear();
    this.pitchButton.label.setText(this.playing ? 'Pitch' : entry.label);
    this.setAim(CENTRE);
    if (this.playing) this.refreshTally();
    else this.tally.setText(entry.balance);
    this.status.setText(
      this.cabinet.isPaid
        ? 'Ring +1 ticket. Bullseye +2 tickets.'
        : 'Ring +1 point. Bullseye +2 points.',
    );
  }

  private refreshTally(): void {
    this.tally.setText(
      `${PEARLS_PER_ROUND - this.pitches} pearls left   ·   ${this.score} ${this.cabinet.isPaid ? 'tickets' : 'points'}`,
    );
  }

  private showResult(): void {
    for (const object of this.result.splice(0)) object.destroy();
    const retry = !this.cabinet.settle(this.score);
    this.result.push(
      this.add.rectangle(CENTRE, 360, 1280, 720, 0x211c38, 0.7).setDepth(9).setInteractive(),
      ...createConfirmationPanel(this, {
        name: 'pearl-pitch-result',
        x: CENTRE,
        y: 360,
        width: 690,
        height: 352,
        depth: 10,
      }),
      this.text(CENTRE, 244, 'Round complete', 38, '#456078').setDepth(14),
      this.text(
        CENTRE,
        311,
        retry
          ? 'Tickets could not be saved.'
          : this.cabinet.isPaid
            ? `${this.score} arcade tickets won`
            : `${this.score} practice points`,
        27,
        '#533c65',
      )
        .setName('pearl-pitch-result-score')
        .setDepth(14),
      this.text(
        CENTRE,
        359,
        retry
          ? 'Try saving your tickets again.'
          : this.cabinet.isPaid && this.score > 0
            ? 'Spend your tickets at the prize counter.'
            : 'A bullseye is worth two.',
        20,
        '#533c65',
      ).setDepth(14),
      ...this.button(
        492,
        448,
        206,
        retry ? 'Save tickets' : 'Play again',
        retry ? 'pearl-pitch-retry-save' : 'pearl-pitch-replay',
        () => (retry ? this.showResult() : this.resetRound()),
        15,
      ),
      ...this.button(
        788,
        448,
        222,
        this.cabinet.isPaid ? 'Back to Arcade' : 'Back to Games',
        'pearl-pitch-result-back',
        () => this.leave(),
        15,
      ),
    );
  }

  private leave(): void {
    if (this.session) returnFromMiniGame(this, this.session);
  }

  private text(
    x: number,
    y: number,
    value: string,
    size: number,
    color = '#ffefd7',
  ): Phaser.GameObjects.Text {
    return createUiText(this, x, y, value, {
      color,
      fontSize: `${size}px`,
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  private button(
    x: number,
    y: number,
    width: number,
    label: string,
    name: string,
    onActivate: () => void,
    depth = 3,
  ) {
    return createConfirmationButton(this, {
      x,
      y,
      width,
      height: 55,
      label,
      name,
      depth,
      onActivate,
      variant: 'primary',
    }).objects;
  }
}
