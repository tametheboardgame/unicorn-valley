import { billiardLayout } from '../minigames/ArcadeLayout';
import { poolBall, tidepool } from './TidepoolArt';
import Phaser from 'phaser';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  advanceBilliardRound,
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
export class TidepoolBilliardsScene extends ArcadeChallengeScene {
  private balls: Phaser.GameObjects.Image[] = [];
  private round = createBilliardRound();
  private angle = 0;
  private power = 0.57;
  private pieces!: Phaser.GameObjects.Graphics;
  private powerText!: Phaser.GameObjects.Text;

  public constructor() {
    super(TIDEPOOL_BILLIARDS_CONTRACT.key, {
      id: MINI_GAME_IDS.tidepoolBilliards,
      title: 'Tidepool Billiards',
      instructions: 'Drag to aim, slide for power, then shoot.',
      introduction: 'Pocket all 3 colours in 8 shots.',
      accent: 0x6bafa4,
    });
  }

  protected override backdrop(c: CanvasRenderingContext2D) {
    tidepool(c, this.view);
  }
  protected createBoard() {
    const v = this.view;
    const { middle, cx, scale, slider, unmap } = billiardLayout(v);
    this.pieces = this.add.graphics().setDepth(1).setName('tidepool-billiards-pieces');
    this.balls = [0, 1, 2, 3].map((i) =>
      this.add
        .image(
          0,
          0,
          this.texture('ball' + i, 96, 96, (c) => poolBall(c, i)),
        )
        .setScale((12 / 38) * scale)
        .setDepth(2)
        .setName('tidepool-billiards-ball-' + i),
    );
    this.powerText = this.text(
      slider.vertical ? slider.x : slider.at(0).x - 34,
      slider.vertical ? v.header + 1.5 * v.font : slider.y,
      '',
      v.font * 1.1,
      '#ffdc93',
    )
      .setOrigin(slider.vertical ? 0.5 : 1, 0.5)
      .setAlign('center')
      .setName('tidepool-billiards-power-value');
    const { width, height } = BILLIARD_TABLE;
    this.dragArea(
      'aim',
      cx,
      middle,
      (v.tall ? height : width) * scale,
      (v.tall ? width : height) * scale,
      (p) => {
        if (this.round.moving) return;
        const { x, y } = unmap(p.x, p.y),
          cue = this.round.balls[0];
        if (Math.hypot(x - cue.x, y - cue.y) >= 12) this.angle = Math.atan2(y - cue.y, x - cue.x);
        this.repaint();
      },
    ).setData('table', true);
    this.add
      .rectangle(
        cx,
        middle,
        (v.tall ? height : width) * scale,
        (v.tall ? width : height) * scale,
        0,
        0,
      )
      .setName('tidepool-billiards-board');
    this.dragArea('power', slider.x, slider.y, slider.width, slider.height, (p) => {
      if (this.round.moving) return;
      this.power = Phaser.Math.Clamp(slider.power(p.x, p.y), 0, 1);
      this.repaint();
    });
  }

  protected resetGame(): void {
    this.round = createBilliardRound();
    this.angle = -0.43;
    this.power = 0.57;
    this.repaint();
  }

  protected startGame(): void {
    this.showTally();
    this.action.label.setText('Shoot');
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
      this.repaint();
    } else if (this.controls.horizontal || this.controls.vertical) {
      this.angle += this.controls.horizontal * seconds * 2;
      this.power = Phaser.Math.Clamp(this.power - this.controls.vertical * seconds * 0.65, 0, 1);
      this.repaint();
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

  protected repaint() {
    const { map, scale: s, slider } = billiardLayout(this.view);
    const art = this.pieces.clear();
    const cue = this.round.balls[0],
      origin = map(cue.x, cue.y);
    if (!this.round.moving) {
      const end = billiardGuideEnd(this.round, this.angle),
        g = map(end.x, end.y);
      const length = Math.hypot(g.x - origin.x, g.y - origin.y);
      const angle = this.angle - (this.view.tall ? Math.PI / 2 : 0);
      const dx = Math.cos(angle),
        dy = Math.sin(angle);
      for (let i = 19 * s; i < length - 10 * s; i += 10 * s)
        art.fillStyle(0xfff6c7, 0.92).fillCircle(origin.x + dx * i, origin.y + dy * i, 1.9 * s);
      art.lineStyle(1.8 * s, 0xfff2ae, 0.9).strokeCircle(g.x, g.y, 12 * s);
      // Stop the cue at the rail, even when aiming from a corner.
      const back = billiardGuideEnd(this.round, this.angle + Math.PI);
      const reach = Math.min(162, Math.hypot(back.x - cue.x, back.y - cue.y) + 10) * s;
      const tip = (16 + this.power * 12) * s;
      if (reach > tip) {
        const shaft = (a: number, b: number, width: number, col: number) =>
          art
            .lineStyle(s * width, col)
            .lineBetween(
              origin.x - dx * a,
              origin.y - dy * a,
              origin.x - dx * b,
              origin.y - dy * b,
            );
        shaft(tip, reach, 8, 0x4b233d);
        shaft(tip, reach, 5, 0xffd592);
        shaft(tip, Math.min(reach, tip + 6 * s), 6, 0x63eafa);
        if (reach > tip + 54 * s) shaft(reach - 34 * s, reach, 7, 0xca575b);
      }
    }
    this.round.balls.forEach((b, i) => {
      const p = map(b.x, b.y);
      this.balls[i].setPosition(p.x, p.y).setVisible(!b.sunk);
    });
    const start = slider.at(0),
      { x, y } = slider.at(this.power);
    art.lineStyle(10, 0x59edce).lineBetween(start.x, start.y, x, y);
    art
      .fillStyle(0x633454)
      .fillCircle(x, y, 19)
      .fillStyle(0xffd372)
      .fillCircle(x, y - 2, 16)
      .fillStyle(0xfffbca)
      .fillCircle(x - 4, y - 7, 6);
    const percent = Math.round(this.power * 100) + '%';
    this.fitLabel(
      this.powerText.setText((slider.vertical ? 'Power\n' : 'Power ') + percent),
      slider.vertical ? slider.rail - 14 : start.x - 40,
    );
  }
}
