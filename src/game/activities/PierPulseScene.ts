import type Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  PIER_PULSE_BEAT,
  PIER_PULSE_MAX_SCORE,
  PIER_PULSE_PHRASES,
  pierPulseBeat,
} from '../minigames/PierPulseRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const PIER_PULSE_CONTRACT = arcadeChallengeContract('PierPulseScene');
const PADS = [
  { direction: 'left', mark: '←', key: 'A', base: 0x8b5e9b, bright: 0xe3a5e5 },
  { direction: 'down', mark: '↓', key: 'S', base: 0x4c7896, bright: 0x8ddce8 },
  { direction: 'up', mark: '↑', key: 'W', base: 0xa36c7d, bright: 0xf4adac },
  { direction: 'right', mark: '→', key: 'D', base: 0x517e76, bright: 0xa2e2b4 },
] as const;
const PAD_CENTRE = 294;
const PAD_SPACING = 230;
const PAD_Y = 388;

export class PierPulseScene extends ArcadeChallengeScene {
  private stage: 'call' | 'waiting' | 'echo' | 'between' = 'waiting';
  private beatMs = PIER_PULSE_BEAT;
  private phrase = 0;
  private elapsed = 0;
  private sounded = -1;
  private score = 0;
  private picked: (number | undefined)[] = [];
  private art!: Phaser.GameObjects.Graphics;
  private cue!: Phaser.GameObjects.Text;
  private labels: Phaser.GameObjects.Text[] = [];

  public constructor() {
    super(PIER_PULSE_CONTRACT.key, {
      id: MINI_GAME_IDS.pierPulse,
      title: 'Pier Pulse',
      instructions:
        'Watch the pads light up. Echo the beat by tapping a pad or pressing its arrow or WASD key.',
      introduction: 'Three short patterns. Each correct pad on its beat earns a point.',
      accent: 0xc384b1,
    });
  }

  protected createBoard(): void {
    const frame = this.add.graphics().setName('pier-pulse-board');
    frame.fillStyle(0x221a37).fillRoundedRect(137, 169, 1006, 398, 42);
    frame.fillStyle(0x875c87).fillRoundedRect(146, 172, 988, 384, 38);
    frame.fillStyle(0x45365e).fillRoundedRect(156, 183, 968, 359, 31);
    frame.fillStyle(0x312744).fillRoundedRect(370, 200, 540, 55, 17);
    this.art = this.add.graphics().setDepth(1).setName('pier-pulse-lights');
    this.cue = this.text(640, 227, '', 28).setName('pier-pulse-cue');
    this.labels = PADS.map(({ mark, key }, index) => {
      const x = PAD_CENTRE + index * PAD_SPACING;
      this.add
        .rectangle(x, PAD_Y, 180, 176, 0, 0)
        .setDepth(3)
        .setName(`pier-pulse-pad:${key}`)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.playPad(index));
      this.text(x, PAD_Y + 64, key, 21).setDepth(2);
      return this.text(x, PAD_Y - 4, mark, 66).setDepth(2);
    });
  }

  protected resetGame(): void {
    this.stage = 'waiting';
    this.beatMs = this.isPaid ? PIER_PULSE_BEAT : 900;
    this.phrase = 0;
    this.elapsed = 0;
    this.picked = [];
    this.score = 0;
    this.cue.setText('Watch, then echo');
    this.paint();
  }

  protected startGame(): void {
    this.beginCall();
  }

  protected onAction(): void {
    if (this.stage === 'waiting') {
      this.stage = 'echo';
      this.elapsed = -this.beatMs;
      this.sounded = -1;
      this.cue.setText('Get ready…');
      this.action.label.setText('Pause');
      this.status.setText('One pad for each beat.');
    } else if (this.stage === 'between') {
      this.phrase++;
      this.beginCall();
    } else {
      this.pause();
    }
  }

  protected override onDirection(direction: ArcadeDirection): void {
    this.playPad(PADS.findIndex((pad) => pad.direction === direction));
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing' || (this.stage !== 'call' && this.stage !== 'echo')) return;
    this.elapsed += Math.min(delta, 100);
    const notes = this.notes();
    if (this.elapsed >= notes.length * this.beatMs) {
      if (this.stage === 'call') {
        this.stage = 'waiting';
        this.cue.setText('Your turn');
        this.action.label.setText('Start your turn');
      } else {
        this.endPhrase();
      }
    } else if (this.elapsed >= 0) {
      const beat = this.beat();
      if (this.sounded !== beat) {
        this.sounded = beat;
        getVerticalSliceAudio().playSfx('ui');
        this.cue.setText(
          this.stage === 'call' ? `Watch beat ${beat + 1}` : `Play beat ${beat + 1}`,
        );
      }
    }
    this.paint();
  }

  private beginCall(): void {
    this.elapsed = 0;
    this.sounded = -1;
    this.picked = [];
    this.stage = 'call';
    this.cue.setText('Watch the pads');
    this.status.setText('Remember the order as each pad lights up.');
    this.action.label.setText('Pause');
    this.showTally();
  }

  private playPad(pad: number): void {
    if (this.phase !== 'playing' || this.stage !== 'echo' || this.elapsed < 0 || pad < 0) return;
    const beat = this.beat();
    if (this.picked[beat] !== undefined) return;
    this.picked[beat] = pad;
    if (this.notes()[beat] === pad) this.score++;
    this.showTally();
    this.paint();
  }

  private endPhrase(): void {
    const hits = this.notes().filter((pad, beat) => pad === this.picked[beat]).length;
    this.stage = 'between';
    if (this.phrase + 1 === PIER_PULSE_PHRASES.length) {
      this.finish(
        this.score,
        this.score === PIER_PULSE_MAX_SCORE ? 'Perfect rhythm!' : 'Pier Pulse complete!',
        `${this.score} of ${PIER_PULSE_MAX_SCORE} beats matched`,
      );
      return;
    }
    this.cue.setText(`${hits} of ${this.notes().length} beats matched`);
    this.status.setText('Get ready for the next pattern.');
    this.action.label.setText('Next pattern');
  }

  private notes(): readonly number[] {
    return PIER_PULSE_PHRASES[this.phrase];
  }

  private beat(): number {
    return pierPulseBeat(this.elapsed, this.beatMs, this.notes().length);
  }

  private showTally(): void {
    this.tally.setText(
      `Pattern ${this.phrase + 1} of ${PIER_PULSE_PHRASES.length}  ·  ${this.score} beats matched`,
    );
  }

  private paint(): void {
    const art = this.art.clear();
    const beat = this.beat();
    const pulse = this.elapsed >= 0 && this.elapsed % this.beatMs < this.beatMs * 0.72;
    const showing =
      this.phase === 'playing' && this.stage === 'call' && pulse ? this.notes()[beat] : -1;
    const chosen =
      this.phase === 'playing' && this.stage === 'echo' ? this.picked[beat] : undefined;
    for (const [index, pad] of PADS.entries()) {
      const x = PAD_CENTRE + index * PAD_SPACING;
      const lit = index === showing || index === chosen;
      art.fillStyle(0x28213c).fillRoundedRect(x - 96, PAD_Y - 86, 192, 188, 24);
      art.fillStyle(lit ? pad.bright : pad.base).fillRoundedRect(x - 88, PAD_Y - 86, 176, 175, 21);
      art
        .lineStyle(3, lit ? 0xfff2d0 : 0xf0c3aa, lit ? 1 : 0.6)
        .strokeRoundedRect(x - 82, PAD_Y - 80, 164, 163, 18);
      this.labels[index].setColor(lit ? '#3f2e55' : '#fff1d7');
    }
    const notes = this.notes();
    for (const [index, pad] of notes.entries()) {
      const picked = this.picked[index];
      const active = this.stage === 'echo' && this.elapsed >= 0 && index === beat;
      const fill =
        picked === undefined
          ? active && pulse
            ? 0xffdc92
            : 0x8d79a9
          : picked === pad
            ? 0x9bddbd
            : 0xe9a0aa;
      art
        .fillStyle(fill)
        .fillCircle(640 + (index - (notes.length - 1) / 2) * 36, 513, active ? 11 : 8);
    }
  }
}
