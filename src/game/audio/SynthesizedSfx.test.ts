import { describe, expect, it, vi } from 'vitest';
import { resolveInteractionSfxCue, resolveSfxAsset } from '../../content/audioBindings';
import { raceFinishCue, SYNTHESIZED_SFX, SynthesizedEffects } from './SynthesizedSfx';

describe('timed race and grotto sound effects', () => {
  it('chooses celebratory effect exclusively for a confirmed first place', () => {
    expect(raceFinishCue(1)).toBe('race-finish-first');
    for (const place of [2, 3, 4, 0, undefined, NaN])
      expect(raceFinishCue(place)).toBe('race-finish');
    expect(resolveSfxAsset('race-finish')?.path).toBe('/audio/sfx/world/race-finish.mp3');
  });
  it('uses short synthesized countdown beeps rather than overlapping authored clips', () => {
    const [count] = SYNTHESIZED_SFX['race-countdown'];
    const [go] = SYNTHESIZED_SFX['race-go'];
    expect(count.frequency).toBeLessThan(go.frequency);
    expect(count.duration).toBeLessThan(go.duration);
    expect(go.duration).toBeLessThan(0.25);
    expect(resolveSfxAsset('race-countdown')).toBeNull();
    expect(resolveSfxAsset('race-go')).toBeNull();
  });
  it('maps three exact crystal interactions to distinct physical pitches', () => {
    const ids = ['low', 'bright', 'bell'] as const;
    for (const id of ids)
      expect(resolveInteractionSfxCue(`interaction:grotto-note-${id}`)).toBe(`crystal-note-${id}`);
    expect(new Set(ids.map((id) => SYNTHESIZED_SFX[`crystal-note-${id}`][0].frequency)).size).toBe(
      3,
    );
  });
  it('rings each crystal for several seconds with a sustained main partial', () => {
    for (const cue of ['crystal-note-low', 'crystal-note-bright', 'crystal-note-bell'] as const) {
      const [fundamental, overtone, shimmer] = SYNTHESIZED_SFX[cue];
      expect(fundamental.duration).toBeGreaterThanOrEqual(5);
      expect(overtone.duration).toBeGreaterThan(3.8);
      expect(shimmer.duration).toBeGreaterThan(4);
      expect(shimmer.frequency - fundamental.frequency).toBeLessThan(3);
      expect(SYNTHESIZED_SFX[cue].every((partial) => partial.resonance)).toBe(true);
    }
  });
  it('releases a repeated crystal without cutting a different crystal or reviving fading voices', () => {
    const makeGain = () => ({
      gain: {
        value: 0,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    });
    const makeOscillator = () => ({
      frequency: { value: 0 },
      type: '',
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    });
    const context = {
      currentTime: 10,
      createGain: vi.fn(makeGain),
      createOscillator: vi.fn(makeOscillator),
    };
    const effects = new SynthesizedEffects();
    const audio = context as unknown as AudioContext;
    const output = {} as GainNode;
    effects.play(audio, output, 'crystal-note-low', 0.5);
    const lowEnvelope = context.createGain.mock.results[1].value.gain;
    expect(lowEnvelope.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.42 * 0.42,
      10 + 5.2 * 0.58,
    );
    expect(lowEnvelope.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.42 * 0.1,
      10 + 5.2 * 0.85,
    );
    effects.play(audio, output, 'crystal-note-bright', 0.5);
    context.currentTime = 11;
    effects.play(audio, output, 'crystal-note-low', 0.5);
    const gains = context.createGain.mock.results.map(({ value }) => value);
    const tones = context.createOscillator.mock.results.map(({ value }) => value);
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 11.04);
    expect(tones.slice(0, 3).every((tone) => tone.stop.mock.calls.length === 2)).toBe(true);
    expect(tones.slice(3).every((tone) => tone.stop.mock.calls.length === 1)).toBe(true);
    effects.setVolume(0.2);
    expect(gains[0].gain.value).toBe(0.46);
    expect(gains[4].gain.value).toBe(0.2);
    expect(gains[8].gain.value).toBe(0.2);
    effects.stop();
    expect([gains[0], gains[4], gains[8]].every(({ gain }) => gain.value === 0)).toBe(true);
  });
  it('schedules the fanfare and immediately silences all partials on mute', () => {
    const gains = Array.from({ length: 10 }, () => ({
      gain: {
        value: 0,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    }));
    const oscillators = Array.from({ length: 9 }, () => ({
      frequency: { value: 0 },
      type: '',
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }));
    const context = {
      currentTime: 10,
      createGain: vi.fn().mockImplementation(() => gains[context.createGain.mock.calls.length - 1]),
      createOscillator: vi
        .fn()
        .mockImplementation(() => oscillators[context.createOscillator.mock.calls.length - 1]),
    };
    const effects = new SynthesizedEffects();
    effects.play(context as unknown as AudioContext, {} as GainNode, 'race-finish-first', 0.5);
    expect(context.createOscillator).toHaveBeenCalledTimes(9);
    expect(oscillators[0].start).toHaveBeenCalledWith(10);
    expect(oscillators[7].start).toHaveBeenCalledWith(10.42);
    effects.setVolume(0.3);
    expect(gains[0].gain.value).toBe(0.3);
    effects.stop();
    expect(gains[0].gain.value).toBe(0);
    expect(oscillators.every((oscillator) => oscillator.stop.mock.calls.length === 2)).toBe(true);
  });
});
