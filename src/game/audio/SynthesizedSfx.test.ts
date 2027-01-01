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
