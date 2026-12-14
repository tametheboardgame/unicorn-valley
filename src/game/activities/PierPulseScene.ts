import type Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  createPierPulseChart,
  hitPulseNote,
  PIER_PULSE_BUTTONS,
  PIER_PULSE_MAX_SCORE,
  PIER_PULSE_SPEEDS,
  type PierPulseButtons,
  type PierPulseNote,
  type PierPulseSpeed,
} from '../minigames/PierPulseRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const PIER_PULSE_CONTRACT = arcadeChallengeContract('PierPulseScene');
const PADS = [
  { direction: 'left', mark: '←', key: 'A', colour: 0xd897df },
  { direction: 'down', mark: '↓', key: 'S', colour: 0x82cbd9 },
  { direction: 'up', mark: '↑', key: 'W', colour: 0xf5a898 },
  { direction: 'right', mark: '→', key: 'D', colour: 0xa1d6a9 },
] as const;
const MODES = { 2: [0, 3], 3: [0, 1, 3], 4: [0, 1, 2, 3] } as const;
const SPEEDS = ['Slow', 'Normal', 'Fast'] as const satisfies readonly PierPulseSpeed[];
const TOP = 203;
const HIT_LINE = 461;
const PAD_Y = 523;

export class PierPulseScene extends ArcadeChallengeScene {
  private elapsed = 0;
  private buttons: PierPulseButtons = 2;
  private speed: PierPulseSpeed = 'Slow';
  private notes: PierPulseNote[] = [];
  private flash = [0, 0, 0, 0];
  private hits = 0;
  private streak = 0;
  private best = 0;
  private frame!: Phaser.GameObjects.Graphics;
  private art!: Phaser.GameObjects.Graphics;
  private cue!: Phaser.GameObjects.Text;
  private options!: Phaser.GameObjects.Container;
  private padTargets: Phaser.GameObjects.Rectangle[] = [];
  private padLabels: Phaser.GameObjects.Text[] = [];
  private tokens: Phaser.GameObjects.Text[] = [];

  public constructor() {
    super(PIER_PULSE_CONTRACT.key, {
      id: MINI_GAME_IDS.pierPulse,
      title: 'Pier Pulse',
      instructions:
        'Tap the matching pad or press its key when the note lights up at the gold line.',
      introduction: 'Choose your buttons and speed, then follow the notes.',
      accent: 0xc384b1,
    });
  }

  private get timing() {
    return PIER_PULSE_SPEEDS[this.speed];
  }

  private get hitWindow(): number {
    return this.timing.window + (4 - this.buttons) * 35 + (this.isPaid ? 0 : 45);
  }

  private get laneWidth(): number {
    return Math.min(272, 672 / this.buttons);
  }

  protected createBoard(): void {
    this.buttons = 2;
    this.speed = 'Slow';
    this.frame = this.add.graphics().setName('pier-pulse-board');
    this.options = this.add.container().setDepth(5);
    this.padTargets = PADS.map((pad, index) =>
      this.add
        .rectangle(0, PAD_Y, 150, 74, 0, 0)
        .setDepth(3)
        .setName(`pier-pulse-pad:${pad.key}`)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () =>
          this.playPad(MODES[this.buttons].findIndex((value) => value === index)),
        ),
    );
    this.padLabels = PADS.map((pad) =>
      this.text(0, PAD_Y, `${pad.mark}  ${pad.key}`, 32).setDepth(2),
    );
    this.art = this.add.graphics().setDepth(1).setName('pier-pulse-lights');
    this.cue = this.text(1120, 300, '', 26).setName('pier-pulse-cue');
    this.tokens = Array.from({ length: PIER_PULSE_MAX_SCORE * 2 }, () =>
      this.text(0, 0, '', 30, '#32253d').setDepth(2).setVisible(false),
    );
  }

  protected resetGame(): void {
    this.notes = createPierPulseChart(this.buttons, this.speed);
    this.elapsed = -this.timing.lead;
    this.hits = 0;
    this.streak = 0;
    this.best = 0;
    this.flash.fill(0);
    this.cue.setText('');
    this.drawOptions();
    this.drawLanes();
    this.paint();
  }

  private drawOptions(): void {
    this.options.removeAll(true).setVisible(true);
    this.options.add([this.text(137, 198, 'Buttons', 22), this.text(137, 331, 'Speed', 22)]);
    PIER_PULSE_BUTTONS.forEach((buttons, index) => {
      this.options.add(
        this.button(
          57 + index * 80,
          253,
          `buttons-${buttons}`,
          String(buttons),
          () => {
            if (this.phase !== 'ready') return;
            this.buttons = buttons;
            this.resetGame();
          },
          this.buttons === buttons ? 'primary' : 'secondary',
          0,
          66,
          62,
        ).objects,
      );
    });
    SPEEDS.forEach((speed, index) => {
      this.options.add(
        this.button(
          137,
          378 + index * 57,
          `speed-${speed.toLowerCase()}`,
          speed,
          () => {
            if (this.phase !== 'ready') return;
            this.speed = speed;
            this.resetGame();
          },
          this.speed === speed ? 'primary' : 'secondary',
          0,
          188,
          50,
        ).objects,
      );
    });
  }

  private xFor(lane: number): number {
    return 640 + (lane - (this.buttons - 1) / 2) * this.laneWidth;
  }

  private drawLanes(): void {
    const art = this.frame.clear();
    const span = this.laneWidth * this.buttons;
    const half = this.laneWidth / 2 - 6;
    const width = span + 34;
    art.fillStyle(0x261d39).fillRoundedRect(640 - width / 2, 170, width, 408, 24);
    art.fillStyle(0x514063).fillRoundedRect(648 - width / 2, 178, width - 16, 389, 21);
    const active = MODES[this.buttons];
    for (const [index, pad] of PADS.entries()) {
      const lane = active.findIndex((value) => value === index);
      const target = this.padTargets[index];
      const label = this.padLabels[index];
      target.setVisible(lane >= 0);
      label.setVisible(lane >= 0);
      if (lane < 0) continue;
      const x = this.xFor(lane);
      target.setX(x).setDisplaySize(this.laneWidth - 10, 74);
      label.setX(x);
      art
        .fillStyle(lane % 2 ? 0x332b4c : 0x3c3053)
        .fillRoundedRect(x - half, TOP - 8, half * 2, HIT_LINE - TOP + 44, 10);
      art.lineStyle(2, pad.colour, 0.5).lineBetween(x - half, TOP, x - half, HIT_LINE + 22);
    }
    const zone = (this.hitWindow * (HIT_LINE - TOP)) / this.timing.lead;
    art.fillStyle(0xffdc91, 0.16).fillRect(644 - span / 2, HIT_LINE - zone, span - 8, zone + 22);
    art.lineStyle(5, 0xffdc91).lineBetween(644 - span / 2, HIT_LINE, 636 + span / 2, HIT_LINE);
  }

  protected startGame(): void {
    this.options.setVisible(false);
    this.cue.setText('Ready…');
    this.action.label.setText('Pause');
    this.status.setText('Press when the pad lights up.');
    this.showTally();
  }

  protected onAction(): void {
    this.pause();
  }

  protected override onDirection(direction: ArcadeDirection): void {
    this.playPad(MODES[this.buttons].findIndex((index) => PADS[index].direction === direction));
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing') return;
    const before = this.elapsed;
    this.elapsed += Math.min(delta, 85);
    if (before < 0 && this.elapsed >= 0 && this.cue.text === 'Ready…') this.cue.setText('Go!');
    if (before < 450 && this.elapsed >= 450 && this.cue.text === 'Go!') this.cue.setText('');
    for (const note of this.notes) {
      if (note.state === 'waiting' && this.elapsed > note.at + this.hitWindow) {
        note.state = 'missed';
        this.streak = 0;
        this.cue.setText('Miss');
        this.showTally();
      }
    }
    const last = this.notes.at(-1);
    if (last && this.elapsed > last.at + this.hitWindow + 260) {
      this.finish(
        Math.floor(this.hits / 2),
        this.hits === this.notes.length ? 'Perfect rhythm!' : 'Pier Pulse complete!',
        `${this.hits} of ${this.notes.length} notes hit  ·  Best streak ${this.best}`,
      );
      return;
    }
    this.paint();
  }

  private playPad(lane: number): void {
    if (this.phase !== 'playing' || lane < 0 || this.elapsed < -this.hitWindow) return;
    const hit = hitPulseNote(this.notes, lane, this.elapsed, this.hitWindow);
    this.flash[lane] = this.elapsed + 190;
    if (hit) {
      this.hits++;
      this.streak++;
      this.best = Math.max(this.best, this.streak);
      this.cue.setText('Hit!');
      getVerticalSliceAudio().playSfx('ui');
    } else {
      this.streak = 0;
      this.cue.setText('Off beat');
    }
    this.showTally();
    this.paint();
  }

  private showTally(): void {
    this.tally.setText(`${this.hits} of ${this.notes.length} hit  ·  Streak ${this.streak}`);
  }

  private paint(): void {
    const art = this.art.clear();
    const active = MODES[this.buttons];
    const width = this.laneWidth - 18;
    for (const [lane, index] of active.entries()) {
      const pad = PADS[index];
      const x = this.xFor(lane) - width / 2;
      const approach = this.notes.some(
        (note) =>
          note.lane === lane &&
          note.state === 'waiting' &&
          Math.abs(note.at - this.elapsed) <= this.hitWindow,
      );
      const glow =
        this.phase === 'playing' &&
        (approach || (this.flash[lane] !== 0 && this.flash[lane] > this.elapsed));
      art.fillStyle(glow ? pad.colour : 0x5b496d).fillRoundedRect(x, PAD_Y - 32, width, 64, 13);
      art.lineStyle(3, pad.colour, glow ? 1 : 0.7).strokeRoundedRect(x, PAD_Y - 32, width, 64, 13);
      this.padLabels[index].setColor(glow ? '#32253d' : '#fff1d7');
    }
    for (const [index, note] of this.notes.entries()) {
      const progress = (note.at - this.elapsed) / this.timing.lead;
      const y = Math.min(HIT_LINE + 18, HIT_LINE - progress * (HIT_LINE - TOP));
      const visible = this.phase !== 'ready' && note.state === 'waiting' && y >= TOP;
      this.tokens[index].setVisible(visible);
      if (!visible) continue;
      const x = this.xFor(note.lane);
      const pad = PADS[active[note.lane]];
      art.fillStyle(pad.colour).fillRoundedRect(x - 38, y - 17, 76, 34, 11);
      art.lineStyle(2, 0xffefcb, 0.7).strokeRoundedRect(x - 38, y - 17, 76, 34, 11);
      this.tokens[index].setPosition(x, y).setText(pad.mark);
    }
  }
}
