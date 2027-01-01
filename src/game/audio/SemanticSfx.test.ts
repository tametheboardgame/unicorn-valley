import { afterEach, describe, expect, it, vi } from 'vitest';
import * as bindings from '../../content/audioBindings';
import { type GameEventMap, TypedEventBus } from '../events/GameEventBus';
import { AudioSettingsStore } from './AudioSettings';
import {
  bindRewardSfxEvents,
  SemanticSfxCoalescer,
  withCrystalNoteRewardAudio,
} from './SemanticSfx';
import { VerticalSliceAudio } from './VerticalSliceAudio';

describe('SOUND-03 semantic cue ownership and asset selection', () => {
  it('routes each real reward event once, including suppressed visual feedback', () => {
    const bus = new TypedEventBus<GameEventMap>();
    const play = vi.fn();
    const stop = bindRewardSfxEvents(bus, play);
    bus.emit('ITEM_COLLECTED', {
      itemId: 'item:pebble',
      quantity: 1,
      suppressRewardFeedback: true,
    });
    bus.emit('ITEM_COLLECTED', { itemId: 'item:flower', quantity: 1 });
    bus.emit('DISCOVERY_UNLOCKED', {
      discoveryId: 'discovery:glade',
      suppressRewardFeedback: true,
    });
    bus.emit('SHIMMER_REWARDED', { amount: 2, balance: 20, labels: [] });
    bus.emit('QUEST_COMPLETED', { questId: 'quest:welcome' });
    expect(play.mock.calls.map(([cue]) => cue)).toEqual([
      'collect',
      'collect',
      'discovery',
      'collect',
      'quest-complete',
    ]);
    stop();
    bus.emit('ITEM_COLLECTED', { itemId: 'item:later', quantity: 1 });
    expect(play).toHaveBeenCalledTimes(5);
  });

  it('lets a Grotto note replace its synchronous reward chimes without dropping events or later audio', () => {
    const bus = new TypedEventBus<GameEventMap>();
    const play = vi.fn();
    const visual = vi.fn();
    bindRewardSfxEvents(bus, play);
    bus.on('DISCOVERY_UNLOCKED', visual);
    withCrystalNoteRewardAudio(() => {
      bus.emit('DISCOVERY_UNLOCKED', { discoveryId: 'discovery:crystal-grotto-bell-note' });
      bus.emit('SHIMMER_REWARDED', { amount: 2, balance: 20, labels: [] });
      bus.emit('ITEM_COLLECTED', { itemId: 'item:echo-crystal-chime', quantity: 1 });
      bus.emit('QUEST_COMPLETED', { questId: 'quest:echo-crystal-song' });
    });
    expect(play).not.toHaveBeenCalled();
    expect(visual).toHaveBeenCalledTimes(1);
    expect(() =>
      withCrystalNoteRewardAudio(() => {
        throw Error('test');
      }),
    ).toThrow('test');
    bus.emit('DISCOVERY_UNLOCKED', { discoveryId: 'discovery:elsewhere' });
    expect(play).toHaveBeenCalledExactlyOnceWith('discovery');
  });

  it('pairs same-kind opposite-source calls without suppressing other same-kind events', () => {
    const cues = new SemanticSfxCoalescer();
    expect(cues.accept('collect', 'event', 100)).toBe(true);
    expect(cues.accept('discovery', 'event', 101)).toBe(true);
    expect(cues.accept('quest-complete', 'event', 102)).toBe(true);
    expect(cues.accept('collect', 'direct', 103)).toBe(false);
    expect(cues.accept('collect', 'event', 104)).toBe(true);
    expect(cues.accept('collect', 'event', 105)).toBe(true);
    expect(cues.accept('collect', 'direct', 106)).toBe(false);
    expect(cues.accept('collect', 'direct', 107)).toBe(true);
    expect(cues.accept('quest-complete', 'direct', 108)).toBe(false);
    expect(cues.accept('collect', 'event', 300)).toBe(true);
    cues.clear();
    expect(cues.accept('collect', 'direct', 301)).toBe(true);
  });

  it('does not throttle timing-sensitive race effects or different cue kinds', () => {
    const cues = new SemanticSfxCoalescer();
    for (const cue of [
      'race-countdown',
      'race-go',
      'race-jump',
      'race-boost',
      'race-impact',
      'race-finish',
    ] as const) {
      expect(cues.accept(cue, 'direct', 8)).toBe(true);
      expect(cues.accept(cue, 'event', 9)).toBe(true);
      expect(cues.accept(cue, 'direct', 10)).toBe(true);
    }
    expect(cues.accept('dialogue', 'direct', 11)).toBe(true);
    expect(cues.accept('dialogue', 'event', 12)).toBe(false);
    expect(cues.accept('friendship', 'event', 13)).toBe(true);
  });

  it('binds only exact local authored catalogue entries and retains approved existing cues', () => {
    const complete = bindings.WORLD_SFX_CUES.map((cue) => ({
      id: `sfx:world/${cue}`,
      path: `/audio/sfx/world/${cue}.mp3`,
    }));
    expect(bindings.availableWorldSfxBindings(complete)).toEqual(
      Object.fromEntries(bindings.WORLD_SFX_CUES.map((cue) => [cue, `sfx:world/${cue}`])),
    );
    expect(
      bindings.availableWorldSfxBindings([
        { id: 'sfx:world/dialogue', path: '/audio/sfx/world/dialogue.mp3' },
        { id: 'sfx:world/door', path: '/audio/sfx/wrong/door.mp3' },
        { id: 'music:world/friendship', path: '/audio/sfx/world/friendship.mp3' },
      ]),
    ).toEqual({ dialogue: 'sfx:world/dialogue' });
    expect(bindings.availableWorldSfxBindings([])).toEqual({});
    expect(bindings.resolveSfxAsset('collect')?.id).toBe('sfx:pilot/collect');
    expect(bindings.resolveSfxAsset('discovery')?.id).toBe('sfx:discoveries/discovery');
    expect(bindings.resolveSfxAsset('pip-appears')?.id).toBe('sfx:pilot/pip-poof');
    expect(bindings.validateAudioBindings()).toEqual([]);
  });
});

class ProbeAudio extends EventTarget {
  public static instances: ProbeAudio[] = [];
  public static onPlay = (_element: ProbeAudio): Promise<void> => Promise.resolve();
  public paused = true;
  public volume = 1;
  public constructor(public readonly src: string) {
    super();
    ProbeAudio.instances.push(this);
  }
  public play(): Promise<void> {
    this.paused = false;
    return ProbeAudio.onPlay(this);
  }
  public pause(): void {
    this.paused = true;
  }
}

function playbackProbe(): VerticalSliceAudio {
  vi.stubGlobal('Audio', ProbeAudio);
  // Simulate the intended exact catalogue paths without creating fake assets in
  // the checkout: real catalogue presence is independently asserted above.
  const resolveAsset = bindings.resolveSfxAsset;
  vi.spyOn(bindings, 'resolveSfxAsset').mockImplementation((cue) =>
    bindings.WORLD_SFX_CUES.includes(cue as (typeof bindings.WORLD_SFX_CUES)[number])
      ? { id: `sfx:world/${cue}`, path: `/audio/sfx/world/${cue}.mp3` }
      : resolveAsset(cue),
  );
  return new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
}

describe('SOUND-03 authored SFX playback', () => {
  afterEach(() => {
    ProbeAudio.instances = [];
    ProbeAudio.onPlay = () => Promise.resolve();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  it('coalesces duplicate reward sources through the real audio owner and follows live gain settings', async () => {
    const audio = playbackProbe();
    audio.playSfx('collect', 'event');
    audio.playSfx('collect', 'direct');
    audio.playSfx('discovery', 'event');
    expect(ProbeAudio.instances).toHaveLength(2);
    expect(ProbeAudio.instances[0]?.src).toContain('collect');
    expect(ProbeAudio.instances[1]?.src).toContain('discovery');
    expect(ProbeAudio.instances[0]?.volume).toBeCloseTo(0.62 * 0.68);
    audio.updateSettings({ masterVolume: 0.4, sfxVolume: 0.5 });
    expect(
      ProbeAudio.instances.every((element) => Math.abs(element.volume - 0.4 * 0.5 * 0.68) < 1e-6),
    ).toBe(true);
    audio.updateSettings({ sfxVolume: 0 });
    expect(ProbeAudio.instances.every((element) => element.paused)).toBe(true);
    audio.playSfx('race-go');
    expect(ProbeAudio.instances).toHaveLength(2);
    audio.updateSettings({ sfxVolume: 0.5 });
    audio.playSfx('race-jump');
    audio.playSfx('race-jump');
    expect(ProbeAudio.instances).toHaveLength(4);
    expect(ProbeAudio.instances[2]?.volume).toBeCloseTo(0.4 * 0.5);
    expect(ProbeAudio.instances[3]?.volume).toBeCloseTo(0.4 * 0.5);
    audio.updateSettings({ masterVolume: 0.8, sfxVolume: 0.75 });
    expect(ProbeAudio.instances[2]?.volume).toBeCloseTo(0.8 * 0.75);
    expect(ProbeAudio.instances[3]?.volume).toBeCloseTo(0.8 * 0.75);
    audio.updateSettings({ muted: true });
    expect(ProbeAudio.instances.every((element) => element.paused)).toBe(true);
    await Promise.resolve();
  });

  it('stops an existing dialogue effect for speech, suppresses late dialogue cues, but permits unrelated effects', async () => {
    const audio = playbackProbe();
    audio.playSfx('dialogue', 'event');
    audio.playSfx('discovery', 'event');
    expect(audio.playVoice('/audio/voice/pip/welcome-hello.mp3')).toBe(true);
    expect(ProbeAudio.instances[0]?.paused).toBe(true);
    expect(ProbeAudio.instances[1]?.paused).toBe(false);
    audio.playSfx('dialogue');
    audio.playSfx('door', 'event');
    expect(ProbeAudio.instances).toHaveLength(4);
    expect(ProbeAudio.instances[3]?.src).toBe('/audio/sfx/world/door.mp3');
    audio.stopVoice();
    audio.playSfx('dialogue');
    // The paired event from before playback must not suppress a new line.
    expect(ProbeAudio.instances).toHaveLength(5);
    await Promise.resolve();
  });

  it('falls back after an actual failed authored play, but not when deliberately cancelled', async () => {
    const audio = playbackProbe();
    const unlock = vi.spyOn(audio, 'unlock').mockResolvedValue();
    ProbeAudio.onPlay = async (element) => {
      element.dispatchEvent(new Event('error'));
      throw new Error('unavailable media');
    };
    audio.playSfx('race-jump');
    await vi.waitFor(() => expect(unlock).toHaveBeenCalledTimes(1));
    let reject: (error: Error) => void = () => {};
    ProbeAudio.onPlay = () =>
      new Promise((_, fail) => {
        reject = fail;
      });
    audio.playSfx('door');
    audio.updateSettings({ sfxEnabled: false });
    audio.updateSettings({ sfxEnabled: true });
    reject(new Error('deliberately paused'));
    await Promise.resolve();
    await Promise.resolve();
    expect(unlock).toHaveBeenCalledTimes(1);
  });

  it('stops authored effects on hidden visibility and does not replay them when visible', async () => {
    let visibilityChange = () => {};
    const document = {
      hidden: false,
      addEventListener: (type: string, listener: () => void) => {
        if (type === 'visibilitychange') visibilityChange = listener;
      },
    };
    vi.stubGlobal('document', document);
    const audio = playbackProbe();
    audio.playSfx('door');
    document.hidden = true;
    visibilityChange();
    expect(ProbeAudio.instances[0]?.paused).toBe(true);
    audio.playSfx('collect');
    expect(ProbeAudio.instances).toHaveLength(1);
    document.hidden = false;
    visibilityChange();
    expect(ProbeAudio.instances).toHaveLength(1);
    await Promise.resolve();
  });
});
