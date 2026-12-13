import type Phaser from 'phaser';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  createPierPulseChart,
  hitPulseNote,
  PIER_PULSE_LEAD_MS,
  type PierPulseNote,
} from '../minigames/PierPulseRules';
import { ArcadeChallengeScene, arcadeChallengeContract } from './ArcadeChallengeScene';

export const PIER_PULSE_CONTRACT = arcadeChallengeContract('PierPulseScene');
const PADS = [
  { direction: 'left', mark: '←', key: 'A', colour: 0xd897df },
  { direction: 'down', mark: '↓', key: 'S', colour: 0x82cbd9 },
  { direction: 'up', mark: '↑', key: 'W', colour: 0xf5a898 },
  { direction: 'right', mark: '→', key: 'D', colour: 0xa1d6a9 },
] as const;
const TOP = 203;
const HIT_LINE = 474;
const PAD_Y = 515;
const LANE_WIDTH = 168;
const LEFT = 640 - LANE_WIDTH * 1.5;

export class PierPulseScene extends ArcadeChallengeScene {
  private elapsed = -PIER_PULSE_LEAD_MS;
  private notes: PierPulseNote[] = [];
  private flash = [0, 0, 0, 0];
  private hits = 0;
  private streak = 0;
  private best = 0;
  private art!: Phaser.GameObjects.Graphics;
  private cue!: Phaser.GameObjects.Text;
  private tokens: Phaser.GameObjects.Text[] = [];

  public constructor() {
    super(PIER_PULSE_CONTRACT.key, {
      id: MINI_GAME_IDS.pierPulse,
      title: 'Pier Pulse',
      instructions: 'Tap a pad or press its arrow or WASD key as the note reaches the gold line.',
      introduction: 'Follow the incoming notes. Every two hits earn a reward.',
      accent: 0xc384b1,
    });
  }

  private get hitWindow(): number {
    return this.isPaid ? 155 : 225;
  }

  protected createBoard(): void {
    const frame = this.add.graphics().setName('pier-pulse-board');
    frame.fillStyle(0x261d39).fillRoundedRect(273, 170, 734, 408, 24);
    frame.fillStyle(0x514063).fillRoundedRect(282, 178, 716, 389, 21);
    for (const [lane, pad] of PADS.entries()) {
      const x = LEFT + lane * LANE_WIDTH;
      frame
        .fillStyle(lane % 2 ? 0x332b4c : 0x3c3053)
        .fillRoundedRect(x - 78, TOP - 8, 156, HIT_LINE - TOP + 11, 10);
      frame.lineStyle(2, pad.colour, 0.45).lineBetween(x - 76, TOP, x - 76, HIT_LINE);
      this.add
        .rectangle(x, PAD_Y, 150, 74, 0, 0)
        .setDepth(3)
        .setName(`pier-pulse-pad:${pad.key}`)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.playPad(lane));
      this.text(x, PAD_Y, `${pad.mark}  ${pad.key}`, 32).setDepth(2);
    }
    frame.lineStyle(5, 0xffdc91).lineBetween(301, HIT_LINE, 979, HIT_LINE);
    this.art = this.add.graphics().setDepth(1).setName('pier-pulse-lights');
    this.cue = this.text(1100, 300, '', 24).setName('pier-pulse-cue');
    this.tokens = createPierPulseChart(true).map(({ lane }) =>
      this.text(0, 0, PADS[lane].mark, 31, '#32253d').setDepth(2).setVisible(false),
    );
  }

  protected resetGame(): void {
    this.notes = createPierPulseChart(!this.isPaid);
    this.elapsed = -PIER_PULSE_LEAD_MS;
    this.hits = 0;
    this.streak = 0;
    this.best = 0;
    this.flash.fill(0);
    this.cue.setText('');
    this.paint();
  }

  protected startGame(): void {
    this.cue.setText('Ready…');
    this.action.label.setText('Pause');
    this.status.setText('Hit the matching pad at the gold line.');
    this.showTally();
  }

  protected onAction(): void {
    this.pause();
  }

  protected override onDirection(direction: ArcadeDirection): void {
    this.playPad(PADS.findIndex((pad) => pad.direction === direction));
  }

  public update(_time: number, delta: number): void {
    if (this.phase !== 'playing') return;
    const before = this.elapsed;
    this.elapsed += Math.min(delta, 85);
    if (before < 0 && this.elapsed >= 0) this.cue.setText('Go!');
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
    if (last && this.elapsed > last.at + 550) {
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
    for (const [lane, pad] of PADS.entries()) {
      const x = LEFT + lane * LANE_WIDTH;
      const approach = this.notes.some(
        (note) =>
          note.lane === lane &&
          note.state === 'waiting' &&
          Math.abs(note.at - this.elapsed) <= this.hitWindow,
      );
      const glow =
        this.phase === 'playing' &&
        (approach || (this.flash[lane] !== 0 && this.flash[lane] > this.elapsed));
      art.fillStyle(glow ? pad.colour : 0x5b496d).fillRoundedRect(x - 74, PAD_Y - 30, 148, 62, 13);
      art
        .lineStyle(3, pad.colour, glow ? 1 : 0.7)
        .strokeRoundedRect(x - 74, PAD_Y - 30, 148, 62, 13);
    }
    for (const [index, note] of this.notes.entries()) {
      const time = note.at - this.elapsed;
      const y = HIT_LINE - (time / PIER_PULSE_LEAD_MS) * (HIT_LINE - TOP);
      const visible =
        this.phase !== 'ready' && note.state === 'waiting' && y >= TOP && y <= HIT_LINE + 18;
      const x = LEFT + note.lane * LANE_WIDTH;
      this.tokens[index].setVisible(visible);
      if (!visible) continue;
      art.fillStyle(PADS[note.lane].colour).fillRoundedRect(x - 38, y - 17, 76, 34, 11);
      art.lineStyle(2, 0xffefcb, 0.7).strokeRoundedRect(x - 38, y - 17, 76, 34, 11);
      this.tokens[index].setPosition(x, y);
    }
  }
}
