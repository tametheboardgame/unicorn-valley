import Phaser from 'phaser';
import { ActivityAudio, playActivitySfx } from '../audio/ActivityAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { billiardLayout } from '../minigames/ArcadeLayout';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  advanceBilliardRound,
  BILLIARD_SHOTS,
  BILLIARD_TABLE,
  BILLIARD_TARGETS,
  BILLIARD_TICKETS_PER_BALL,
  createBilliardRound,
  RACKS,
  takeBilliardShot,
} from '../minigames/TidepoolBilliardsRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';
import { nextStep, type PracticeStep, practiceRow } from './TablePractice';
import { cueGuide, poolBall, tidepool } from './TidepoolArt';

export const TIDEPOOL_BILLIARDS_CONTRACT = arcadeChallengeContract('TidepoolBilliardsScene');
export class TidepoolBilliardsScene extends ArcadeChallengeScene {
  private readonly effectsAudio = new ActivityAudio();
  private balls: Phaser.GameObjects.Image[] = [];
  private round = createBilliardRound();
  private angle = 0;
  private power = 0.57;
  private pieces!: Phaser.GameObjects.Graphics;
  private powerText!: Phaser.GameObjects.Text;

  private step: PracticeStep = 1;
  private options: Phaser.GameObjects.GameObject[] = [];
  protected override prepare() {
    this.step = 1;
  }
  protected override onReadyDirection(d: ArcadeDirection) {
    this.choose(nextStep(this.step, d));
  }
  private choose(i: PracticeStep) {
    if (this.isPaid || this.phase !== 'ready') return;
    this.step = i;
    this.resetGame();
    this.tally.setText(
      [
        'Aim straight for the nearest pocket.',
        'Pocket all 3 colours in 8 shots.',
        'Split the group. Look for angled shots.',
      ][i],
    );
  }
  private showOptions() {
    for (const object of this.options) object.destroy();
    const { width, touch, stacked, actionWidth, margin, ratio } = this.view;
    const free = this.phase === 'ready' && !this.isPaid;
    this.status.setVisible(!free);
    this.options =
      this.isPaid || this.phase !== 'ready'
        ? []
        : practiceRow(
            { width: stacked ? width : width - actionWidth - margin, touch, ratio },
            this.action.label.y - (stacked ? touch + 8 : 0),
            this.step,
            RACKS,
            (x, y, w, h, label, i, selected) =>
              this.button(
                x,
                y,
                'rack-' + i,
                label,
                () => this.choose(i),
                selected ? 'primary' : 'secondary',
                8,
                w,
                h,
              ).objects,
          );
  }
  public constructor() {
    super(TIDEPOOL_BILLIARDS_CONTRACT.key, {
      id: MINI_GAME_IDS.tidepoolBilliards,
      title: 'Tidepool Billiards',
      instructions: 'Drag to aim, slide for power, then shoot.',
      introduction: 'Pocket all 3 colours in 8 shots.',
      accent: 0x6bafa4,
      gameplayAudio: true,
    });
  }

  protected override backdrop(c: CanvasRenderingContext2D) {
    tidepool(c, this.view);
  }
  protected createBoard() {
    this.options = [];
    this.showOptions();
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
    this.showOptions();
    this.round = createBilliardRound(RACKS[this.step]);
    this.effectsAudio.reset();
    this.angle = this.step === 0 ? -Math.PI / 2 : -0.43;
    this.power = this.step === 0 ? 0.35 : 0.57;
    this.repaint();
  }

  protected startGame(): void {
    this.showOptions();
    if (this.step === 0) this.status.setText('Shoot straight ahead. Aim along the dotted line.');
    this.showTally();
    this.action.label.setText('Shoot');
  }

  protected onAction(): void {
    if (!takeBilliardShot(this.round, this.angle, this.power)) return;
    this.effectsAudio.contact(this.time.now);
    this.showTally();
    this.status.setText('Let the balls settle…');
    this.action.label.setText('Balls rolling…');
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing') return;
    const seconds = Math.min(delta, 75) / 1000;
    if (this.round.moving) {
      const before = this.round.remaining;
      const contact = advanceBilliardRound(this.round, seconds);
      if (this.round.remaining < before) playActivitySfx('table-score');
      else if (contact) this.effectsAudio.contact(_time);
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
      `${this.isPaid ? '' : RACKS[this.step] + ' · '}${BILLIARD_SHOTS - this.round.shots} shots left  ·  ${BILLIARD_TARGETS - this.round.remaining} of ${BILLIARD_TARGETS} pocketed`,
    );
  }

  protected repaint() {
    const { map, slider } = billiardLayout(this.view);
    const art = this.pieces.clear();

    cueGuide(art, this.view, this.round, this.angle, this.power, this.step === 0);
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
