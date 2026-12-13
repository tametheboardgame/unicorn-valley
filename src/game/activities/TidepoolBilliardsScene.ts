import Phaser from 'phaser';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  advanceBilliardRound,
  BILLIARD_POCKETS,
  BILLIARD_SHOTS,
  BILLIARD_TABLE,
  BILLIARD_TARGETS,
  BILLIARD_TICKETS_PER_BALL,
  billiardGuideEnd,
  createBilliardRound,
  takeBilliardShot,
} from '../minigames/TidepoolBilliardsRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const TIDEPOOL_BILLIARDS_CONTRACT = arcadeChallengeContract('TidepoolBilliardsScene');
const LEFT = 256;
const TOP = 186;
const POWER = { left: 780, top: 541, width: 238, height: 34 };

export class TidepoolBilliardsScene extends ArcadeChallengeScene {
  private round = createBilliardRound();
  private angle = 0;
  private power = 0.57;
  private pieces!: Phaser.GameObjects.Graphics;
  private powerText!: Phaser.GameObjects.Text;

  public constructor() {
    super(TIDEPOOL_BILLIARDS_CONTRACT.key, {
      id: MINI_GAME_IDS.tidepoolBilliards,
      title: 'Tidepool Billiards',
      instructions: 'Drag on the table to aim. Set power with the slider, then tap Shoot.',
      introduction:
        'Sink the three coloured balls in eight shots. Arrows or WASD aim and set power.',
      accent: 0x6bafa4,
    });
  }

  protected createBoard(): void {
    const { width, height } = BILLIARD_TABLE;
    const frame = this.add.graphics().setName('tidepool-billiards-board');
    frame.fillStyle(0x231a34).fillRoundedRect(LEFT - 32, TOP - 23, width + 64, height + 52, 36);
    frame.fillStyle(0xc49475).fillRoundedRect(LEFT - 27, TOP - 24, width + 54, height + 46, 31);
    frame.fillStyle(0xf4d39e).fillRoundedRect(LEFT - 20, TOP - 18, width + 40, height + 34, 25);
    frame.fillStyle(0x315d60).fillRoundedRect(LEFT - 11, TOP - 9, width + 22, height + 18, 19);
    frame.fillStyle(0x4f847b).fillRoundedRect(LEFT, TOP, width, height, 10);
    frame
      .lineStyle(2, 0xb6cd9e, 0.5)
      .strokeRoundedRect(LEFT + 12, TOP + 12, width - 24, height - 24, 11);
    for (const { x, y } of BILLIARD_POCKETS) {
      frame.fillStyle(0xa17175).fillCircle(LEFT + x, TOP + y, 29);
      frame.fillStyle(0x273044).fillCircle(LEFT + x, TOP + y, 25);
    }
    this.pieces = this.add.graphics().setDepth(2).setName('tidepool-billiards-pieces');
    this.text(427, 555, '← / → aim    ·    ↑ / ↓ power', 18);
    this.powerText = this.text(POWER.left - 10, 557, '', 18)
      .setOrigin(1, 0.5)
      .setName('tidepool-billiards-power-value');
    this.dragArea('aim', LEFT + width / 2, TOP + height / 2, width, height, ({ x, y }) => {
      if (this.round.moving) return;
      const cue = this.round.balls[0];
      const dx = x - LEFT - cue.x;
      const dy = y - TOP - cue.y;
      if (Math.hypot(dx, dy) >= 12) this.angle = Math.atan2(dy, dx);
      this.paint();
    });
    this.dragArea(
      'power',
      POWER.left + POWER.width / 2,
      POWER.top + POWER.height / 2,
      POWER.width + 20,
      54,
      ({ x }) => {
        if (this.round.moving) return;
        this.power = Phaser.Math.Clamp((x - POWER.left) / POWER.width, 0, 1);
        this.paint();
      },
    );
  }

  protected resetGame(): void {
    this.round = createBilliardRound();
    this.angle = -0.43;
    this.power = 0.57;
    this.paint();
  }

  protected startGame(): void {
    this.showTally();
    this.action.label.setText('Shoot');
    this.status.setText('Line up a coloured ball with a pocket.');
  }

  protected onAction(): void {
    if (!takeBilliardShot(this.round, this.angle, this.power)) return;
    this.showTally();
    this.status.setText('Let the balls settle…');
    this.action.label.setText('Balls rolling…');
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing') return;
    const seconds = Math.min(delta, 75) / 1000;
    if (this.round.moving) {
      advanceBilliardRound(this.round, seconds);
      if (!this.round.moving) this.settled();
      this.paint();
    } else if (this.controls.horizontal || this.controls.vertical) {
      this.angle += this.controls.horizontal * seconds * 2;
      this.power = Phaser.Math.Clamp(this.power - this.controls.vertical * seconds * 0.65, 0, 1);
      this.paint();
    }
  }

  private settled(): void {
    this.showTally();
    const sunk = BILLIARD_TARGETS - this.round.remaining;
    if (!this.round.remaining || this.round.shots === BILLIARD_SHOTS) {
      this.finish(
        sunk * BILLIARD_TICKETS_PER_BALL,
        sunk === BILLIARD_TARGETS ? 'Table cleared!' : 'Last shot played',
        `${sunk} of ${BILLIARD_TARGETS} coloured balls pocketed`,
      );
      return;
    }
    this.status.setText(
      this.round.scratched ? 'The cue ball is back on the table.' : 'Line up your next shot.',
    );
    this.action.label.setText('Shoot');
  }

  private showTally(): void {
    this.tally.setText(
      `${BILLIARD_SHOTS - this.round.shots} shots left  ·  ${BILLIARD_TARGETS - this.round.remaining} of ${BILLIARD_TARGETS} pocketed`,
    );
  }

  private paint(): void {
    const art = this.pieces.clear();
    const cue = this.round.balls[0];
    if (!this.round.moving && !cue.sunk) {
      const guide = billiardGuideEnd(this.round, this.angle);
      const length = Math.hypot(guide.x - cue.x, guide.y - cue.y);
      for (let d = 19; d < length; d += 13) {
        art
          .fillStyle(0xffeead, 0.9)
          .fillCircle(
            LEFT + cue.x + Math.cos(this.angle) * d,
            TOP + cue.y + Math.sin(this.angle) * d,
            2.6,
          );
      }
      art.lineStyle(2, 0xffeead, 0.9).strokeCircle(LEFT + guide.x, TOP + guide.y, 10);
    }
    for (const { x, y, radius, colour, sunk } of this.round.balls) {
      if (sunk) continue;
      art.fillStyle(0x25464c, 0.55).fillCircle(LEFT + x + 3, TOP + y + 4, radius + 1);
      art.fillStyle(colour).fillCircle(LEFT + x, TOP + y, radius);
      art.fillStyle(0xffffff, 0.63).fillCircle(LEFT + x - 3, TOP + y - 4, 3);
    }
    art.fillStyle(0x4b385e).fillRoundedRect(POWER.left, POWER.top, POWER.width, POWER.height, 16);
    const knob = POWER.left + 14 + (POWER.width - 28) * this.power;
    art
      .lineStyle(7, 0xcfb0d6)
      .lineBetween(POWER.left + 14, POWER.top + 17, POWER.left + POWER.width - 14, POWER.top + 17);
    art.fillStyle(0xffdb9c).fillCircle(knob, POWER.top + 17, 12);
    this.powerText.setText(`Power ${Math.round(this.power * 100)}%`);
  }
}
