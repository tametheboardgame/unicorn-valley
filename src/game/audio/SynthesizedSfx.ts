interface TonePartial {
  frequency: number;
  wave: OscillatorType;
  offset: number;
  duration: number;
  gain: number;
  hold?: number;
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
    { frequency: 220, wave: 'sine', offset: 0, duration: 0.9, gain: 0.48, hold: 0.2 },
    { frequency: 440, wave: 'sine', offset: 0, duration: 0.56, gain: 0.16, hold: 0.1 },
  ],
  'crystal-note-bright': [
    { frequency: 523.25, wave: 'triangle', offset: 0, duration: 0.85, gain: 0.47, hold: 0.18 },
    { frequency: 1046.5, wave: 'sine', offset: 0, duration: 0.5, gain: 0.14, hold: 0.09 },
  ],
  'crystal-note-bell': [
    { frequency: 783.99, wave: 'sine', offset: 0, duration: 0.95, gain: 0.46, hold: 0.21 },
    { frequency: 1250, wave: 'sine', offset: 0, duration: 0.55, gain: 0.16, hold: 0.1 },
  ],
} as const satisfies Readonly<Record<string, readonly TonePartial[]>>;

export type SynthesizedSfx = keyof typeof SYNTHESIZED_SFX;
export function isSynthesizedSfx(cue: string): cue is SynthesizedSfx {
  return Object.hasOwn(SYNTHESIZED_SFX, cue);
}
export function raceFinishCue(place: number | undefined): 'race-finish' | 'race-finish-first' {
  return place === 1 ? 'race-finish-first' : 'race-finish';
}

export class SynthesizedEffects {
  private readonly active = new Set<{ mix: GainNode; oscillators: Set<OscillatorNode> }>();

  public play(context: AudioContext, output: GainNode, cue: SynthesizedSfx, volume: number): void {
    const mix = context.createGain();
    mix.gain.value = volume;
    mix.connect(output);
    const entry = { mix, oscillators: new Set<OscillatorNode>() };
    this.active.add(entry);
    for (const partial of SYNTHESIZED_SFX[cue] as readonly TonePartial[]) {
      const start = context.currentTime + partial.offset;
      const end = start + partial.duration;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = partial.wave;
      oscillator.frequency.value = partial.frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(partial.gain, start + 0.008);
      if (partial.hold)
        envelope.gain.exponentialRampToValueAtTime(partial.gain * 0.65, start + partial.hold);
      envelope.gain.exponentialRampToValueAtTime(0.001, end - 0.008);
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
    for (const { mix } of this.active) mix.gain.value = volume;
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
