interface TonePartial {
  frequency: number;
  wave: OscillatorType;
  offset: number;
  duration: number;
  gain: number;
  // Crystal resonance stays audible through the body of the decay.
  resonance?: boolean;
}

export const SYNTHESIZED_SFX = {
  'race-countdown': [{ frequency: 740, wave: 'sine', offset: 0, duration: 0.13, gain: 0.42 }],
  'race-go': [{ frequency: 1040, wave: 'sine', offset: 0, duration: 0.23, gain: 0.44 }],
  'race-finish-first': [
    { frequency: 440, wave: 'triangle', offset: 0, duration: 0.25, gain: 0.22 },
    { frequency: 660, wave: 'sine', offset: 0.04, duration: 0.24, gain: 0.16 },
    { frequency: 587.33, wave: 'triangle', offset: 0.18, duration: 0.26, gain: 0.24 },
    { frequency: 880, wave: 'sine', offset: 0.18, duration: 0.33, gain: 0.15 },
    { frequency: 587.33, wave: 'triangle', offset: 0.36, duration: 0.75, gain: 0.18 },
    { frequency: 369.995, wave: 'sine', offset: 0.36, duration: 0.61, gain: 0.13 },
    { frequency: 880, wave: 'sine', offset: 0.36, duration: 0.69, gain: 0.16 },
    { frequency: 1174.66, wave: 'sine', offset: 0.42, duration: 0.69, gain: 0.1 },
    { frequency: 1760, wave: 'sine', offset: 0.55, duration: 0.55, gain: 0.04 },
  ],
  'crystal-note-low': [
    { frequency: 220, wave: 'sine', offset: 0, duration: 5.2, gain: 0.42, resonance: true },
    { frequency: 440, wave: 'sine', offset: 0.025, duration: 3.9, gain: 0.12, resonance: true },
    { frequency: 221.6, wave: 'sine', offset: 0.065, duration: 4.8, gain: 0.08, resonance: true },
  ],
  'crystal-note-bright': [
    { frequency: 523.25, wave: 'sine', offset: 0, duration: 5.2, gain: 0.41, resonance: true },
    { frequency: 1046.5, wave: 'sine', offset: 0.025, duration: 3.9, gain: 0.12, resonance: true },
    { frequency: 525.2, wave: 'sine', offset: 0.065, duration: 4.8, gain: 0.085, resonance: true },
  ],
  'crystal-note-bell': [
    { frequency: 783.99, wave: 'sine', offset: 0, duration: 5.4, gain: 0.4, resonance: true },
    { frequency: 1250, wave: 'sine', offset: 0.025, duration: 4.1, gain: 0.13, resonance: true },
    { frequency: 786.3, wave: 'sine', offset: 0.065, duration: 4.9, gain: 0.08, resonance: true },
  ],
} as const satisfies Readonly<Record<string, readonly TonePartial[]>>;

export type SynthesizedSfx = keyof typeof SYNTHESIZED_SFX;
export function isSynthesizedSfx(cue: string): cue is SynthesizedSfx {
  return Object.hasOwn(SYNTHESIZED_SFX, cue);
}
export function raceFinishCue(place: number | undefined): 'race-finish' | 'race-finish-first' {
  return place === 1 ? 'race-finish-first' : 'race-finish';
}

// At maximum settings three overlapping crystals must retain headroom.
// Normal/default volume is unchanged; race cues do not use this ceiling.
function cueVolume(cue: SynthesizedSfx, volume: number): number {
  return cue.startsWith('crystal-note-') ? Math.min(volume, 0.46) : volume;
}

export class SynthesizedEffects {
  private readonly active = new Set<{
    cue: SynthesizedSfx;
    mix: GainNode;
    oscillators: Set<OscillatorNode>;
    retiring: boolean;
  }>();

  public play(context: AudioContext, output: GainNode, cue: SynthesizedSfx, volume: number): void {
    // Permit the three different crystals to harmonise, but never stack
    // repetitions of one crystal. A short release avoids a retrigger click.
    if (cue.startsWith('crystal-note-')) {
      for (const previous of this.active) {
        if (previous.cue !== cue || previous.retiring) continue;
        previous.retiring = true;
        previous.mix.gain.setValueAtTime(previous.mix.gain.value, context.currentTime);
        previous.mix.gain.linearRampToValueAtTime(0, context.currentTime + 0.04);
        for (const oscillator of previous.oscillators) oscillator.stop(context.currentTime + 0.04);
      }
    }
    const mix = context.createGain();
    mix.gain.value = cueVolume(cue, volume);
    mix.connect(output);
    const entry = { cue, mix, oscillators: new Set<OscillatorNode>(), retiring: false };
    this.active.add(entry);
    for (const partial of SYNTHESIZED_SFX[cue] as readonly TonePartial[]) {
      const start = context.currentTime + partial.offset;
      const end = start + partial.duration;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = partial.wave;
      oscillator.frequency.value = partial.frequency;
      envelope.gain.setValueAtTime(0, start);
      if (partial.resonance) {
        // A gently struck, singing-bowl-like resonance: slow beating partials
        // and a full sustained body, then a soft, several-second release.
        envelope.gain.linearRampToValueAtTime(partial.gain, start + 0.065);
        envelope.gain.exponentialRampToValueAtTime(partial.gain * 0.86, start + 0.7);
        envelope.gain.exponentialRampToValueAtTime(
          partial.gain * 0.42,
          start + partial.duration * 0.58,
        );
        envelope.gain.exponentialRampToValueAtTime(
          partial.gain * 0.1,
          start + partial.duration * 0.85,
        );
        envelope.gain.exponentialRampToValueAtTime(0.001, end - 0.04);
      } else {
        envelope.gain.linearRampToValueAtTime(partial.gain, start + 0.008);
        envelope.gain.exponentialRampToValueAtTime(0.001, end - 0.008);
      }
      envelope.gain.linearRampToValueAtTime(0, end);
      oscillator.connect(envelope);
      envelope.connect(mix);
      entry.oscillators.add(oscillator);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
        entry.oscillators.delete(oscillator);
        if (entry.oscillators.size === 0) {
          mix.disconnect();
          this.active.delete(entry);
        }
      };
      oscillator.start(start);
      oscillator.stop(end);
    }
  }
  public setVolume(volume: number): void {
    for (const { cue, mix, retiring } of this.active) {
      if (!retiring) mix.gain.value = cueVolume(cue, volume);
    }
  }
  public stop(): void {
    for (const { mix, oscillators } of this.active) {
      mix.gain.value = 0;
      mix.disconnect();
      for (const oscillator of oscillators) oscillator.stop();
    }
    this.active.clear();
  }
}
