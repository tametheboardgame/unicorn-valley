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
  { direction: 'left', mark: '←', key: 'A', colour: 0xff79c7 },
  { direction: 'down', mark: '↓', key: 'S', colour: 0x65efff },
  { direction: 'up', mark: '↑', key: 'W', colour: 0xffb856 },
  { direction: 'right', mark: '→', key: 'D', colour: 0x72f5b5 },
] as const;
const MODES = { 2: [0, 3], 3: [0, 1, 3], 4: [0, 1, 2, 3] } as const;
const SPEEDS = ['Slow', 'Normal', 'Fast'] as const satisfies readonly PierPulseSpeed[];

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
      pauseAction: true,
    });
  }

  private get timing() {
    return PIER_PULSE_SPEEDS[this.speed];
  }

  private get hitWindow(): number {
    return this.timing.window + (4 - this.buttons) * 35 + (this.isPaid ? 0 : 45);
  }

  protected override prepare() {
    this.buttons = 2;
    this.speed = 'Slow';
  }
  private get track() {
    const { header, bw, bh, cx, touch, tall } = this.view;
    const ready = this.phase === 'ready',
      optionHeight = Math.max(touch, 52) + 12;
    const sessions = ready ? optionHeight * (tall ? 2 : 1) : 0;
    const width = Math.min(bw - 50, Math.max(670, bh * 1.6));
    const top = header + sessions + 28,
      base = header + bh - 20;
    const padHeight = Math.max(touch, Math.min(100, bh * 0.16));
    const pad = base - padHeight / 2,
      hit = base - padHeight - 32;
    return { width, top, base, pad, padHeight, hit, lane: width / this.buttons, cx, optionHeight };
  }
  private get laneWidth() {
    return this.track.lane;
  }
  protected createBoard() {
    this.frame = this.add.graphics().setName('pier-pulse-board');
    this.options = this.add.container().setDepth(5);
    this.padTargets = PADS.map((pad, index) =>
      this.add
        .rectangle(0, 0, 150, 74, 0, 0)
        .setDepth(3)
        .setName(`pier-pulse-pad:${pad.key}`)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.playPad(MODES[this.buttons].findIndex((v) => v === index))),
    );
    this.padLabels = PADS.map((pad) => this.text(0, 0, `${pad.mark}  ${pad.key}`, 32).setDepth(2));
    this.art = this.add.graphics().setDepth(1).setName('pier-pulse-lights');
    this.cue = this.text(0, 0, '', 24)
      .setStroke('#160c37', 6)
      .setDepth(4)
      .setName('pier-pulse-cue');
    this.tokens = Array.from({ length: PIER_PULSE_MAX_SCORE * 2 }, () =>
      this.text(0, 0, '', 30, '#231932').setDepth(2).setVisible(false),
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
    this.repaint();
  }

  protected repaint() {
    this.options.removeAll(true).setVisible(this.phase === 'ready');
    const { width, top, base, hit, pad, padHeight, cx, lane, optionHeight } = this.track;
    const { header, bw, tall } = this.view;
    if (this.phase === 'ready') {
      const span = (bw - 16) / (tall ? 3 : 6),
        y = header + optionHeight / 2;
      const start = cx - bw / 2 + 8 + span / 2;
      PIER_PULSE_BUTTONS.forEach((n, i) => {
        this.options.add(
          this.button(
            start + span * i,
            y,
            `buttons-${n}`,
            `${n} pads`,
            () => {
              if (this.phase === 'ready') {
                this.buttons = n;
                this.resetGame();
              }
            },
            this.buttons === n ? 'primary' : 'secondary',
            0,
            span - 10,
            optionHeight - 12,
          ).objects,
        );
      });
      SPEEDS.forEach((speed, i) => {
        this.options.add(
          this.button(
            start + span * (i + (tall ? 0 : 3)),
            y + (tall ? optionHeight : 0),
            `speed-${speed.toLowerCase()}`,
            speed,
            () => {
              if (this.phase === 'ready') {
                this.speed = speed;
                this.resetGame();
              }
            },
            this.speed === speed ? 'primary' : 'secondary',
            0,
            span - 10,
            optionHeight - 12,
          ).objects,
        );
      });
    }
    const art = this.frame.clear(),
      left = cx - width / 2;
    art
      .fillStyle(0x120d31)
      .fillRoundedRect(left - 14, top - 19, width + 28, base - top + 31, 20)
      .lineStyle(3, 0xdc92fa)
      .strokeRoundedRect(left - 14, top - 19, width + 28, base - top + 31, 20);
    const active = MODES[this.buttons];
    PADS.forEach((p, index) => {
      const i = active.findIndex((v) => v === index),
        target = this.padTargets[index].setVisible(i >= 0),
        label = this.padLabels[index].setVisible(i >= 0);
      if (i < 0) return;
      const x = this.xFor(i);
      target.setPosition(x, pad).setDisplaySize(lane - 10, padHeight);
      label.setPosition(x, pad).setFontSize(Math.min(lane * 0.23, padHeight * 0.47));
      art
        .fillStyle(p.colour, 0.14)
        .fillRoundedRect(x - lane / 2 + 5, top - 10, lane - 10, hit - top + 35, 13);
      for (const edge of [-1, 1])
        art
          .lineStyle(3, p.colour, 0.7)
          .lineBetween(x + edge * (lane / 2 - 6), top, x + edge * (lane / 2 - 6), hit + 19);
      for (let y = top + 12; y < hit - 20; y += 36) {
        art.lineStyle(1, p.colour, 0.19).lineBetween(x - lane * 0.46, y, x + lane * 0.46, y);
        for (const d of [-1, 1])
          art.fillStyle(p.colour, 0.6).fillCircle(x + d * (lane * 0.5 - 13), y, 2);
      }
    });
    const zone = (this.hitWindow * (hit - top)) / this.timing.lead;
    art.fillStyle(0xffdf8e, 0.18).fillRect(left, hit - zone, width, zone + 19);
    art
      .lineStyle(10, 0xffb452, 0.3)
      .lineBetween(left, hit, cx + width / 2, hit)
      .lineStyle(4, 0xffe28b)
      .lineBetween(left, hit, cx + width / 2, hit);
    this.cue.setPosition(cx, top + 18);
    this.paintPlayfield(this.frame);
    this.paint();
  }
  private xFor(i: number) {
    return this.view.cx + (i - (this.buttons - 1) / 2) * this.laneWidth;
  }
  protected startGame(): void {
    this.repaint();
    this.cue.setText('Ready…');
    this.action.label.setText('Pause');
    this.status.setText('Press when the pad lights up.');
    this.showTally();
  }

  protected onAction(): void {
    this.pause();
  }

  protected override onDirection(direction: ArcadeDirection, repeat: boolean): void {
    if (repeat) return;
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
    const { pad: PAD_Y, top: TOP, hit: HIT_LINE, padHeight } = this.track;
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
      art
        .fillStyle(glow ? pad.colour : 0x352d57)
        .fillRoundedRect(x, PAD_Y - padHeight / 2, width, padHeight, 13);
      art
        .lineStyle(3, pad.colour, glow ? 1 : 0.7)
        .strokeRoundedRect(x, PAD_Y - padHeight / 2, width, padHeight, 13);
      this.padLabels[index].setColor(glow ? '#32253d' : '#fff1d7');
    }
    for (const [index, note] of this.notes.entries()) {
      const progress = (note.at - this.elapsed) / this.timing.lead;
      const y =
        this.phase === 'ready'
          ? index < this.buttons
            ? TOP + (HIT_LINE - TOP) * (0.22 + index * 0.16)
            : -1
          : Math.min(HIT_LINE + 9, HIT_LINE - progress * (HIT_LINE - TOP));
      const visible = note.state === 'waiting' && y >= TOP;
      this.tokens[index].setVisible(visible);
      if (!visible) continue;
      const lane = this.phase === 'ready' ? index : note.lane;
      const x = this.xFor(lane);
      const pad = PADS[active[lane]];
      const half = Math.min(78, width * 0.36);
      art.fillStyle(pad.colour, 0.23).fillRoundedRect(x - half - 5, y - 23, half * 2 + 10, 46, 20);
      art.fillStyle(pad.colour).fillRoundedRect(x - half, y - 19, half * 2, 38, 16);
      art.lineStyle(2, 0xffefcb, 0.7).strokeRoundedRect(x - half, y - 19, half * 2, 38, 16);
      this.tokens[index].setPosition(x, y).setText(pad.mark);
    }
  }
}
