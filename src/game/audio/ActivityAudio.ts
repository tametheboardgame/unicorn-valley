import type { ActivitySfxCue } from '../../content/activityAudioCues';
import { getVerticalSliceAudio } from './VerticalSliceAudio';

// Physics can resolve several contacts per 120Hz frame. Bound only rapid
// same-action contacts, never goals, pockets or results.
export class ActivityAudio {
  private lastContact = -Infinity;
  public constructor(private readonly play: (cue: ActivitySfxCue) => void = playActivitySfx) {}
  public contact(time: number): void {
    if (time - this.lastContact < 120 && time >= this.lastContact) return;
    this.lastContact = time;
    this.play('table-tap');
  }
  public reset(): void {
    this.lastContact = -Infinity;
  }
}
export function playActivitySfx(cue: ActivitySfxCue): void {
  getVerticalSliceAudio().playSfx(cue);
}
