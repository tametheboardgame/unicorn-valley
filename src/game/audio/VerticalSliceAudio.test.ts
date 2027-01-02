import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioSettingsStore } from './AudioSettings';
import { VerticalSliceAudio } from './VerticalSliceAudio';

class FakeVisibilityDocument {
  public hidden = false;
  private listener: (() => void) | null = null;

  public addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    if (type !== 'visibilitychange') {
      return;
    }
    this.listener =
      typeof listener === 'function'
        ? () => listener({ type: 'visibilitychange' } as Event)
        : () => listener.handleEvent({ type: 'visibilitychange' } as Event);
  }

  public setHidden(hidden: boolean): void {
    this.hidden = hidden;
    this.listener?.();
  }
}

class FakeAudioElement extends EventTarget {
  public static instances: FakeAudioElement[] = [];

  public loop = false;
  public volume = 1;
  public currentTime = 0;
  public paused = true;
  public ended = false;
  public playCount = 0;
  public pauseCount = 0;

  public constructor(public readonly src: string) {
    super();
    FakeAudioElement.instances.push(this);
  }

  public play(): Promise<void> {
    this.paused = false;
    this.ended = false;
    this.playCount += 1;
    return Promise.resolve();
  }

  public finish(): void {
    this.paused = true;
    this.ended = true;
    this.dispatchEvent(new Event('ended'));
  }

  public pause(): void {
    this.paused = true;
    this.pauseCount += 1;
  }
}

function requiredAudio(index: number): FakeAudioElement {
  const element = FakeAudioElement.instances[index];
  if (!element) throw new Error('Expected audio element at index ' + index);
  return element;
}

describe('VerticalSliceAudio visibility continuity', () => {
  afterEach(() => {
    FakeAudioElement.instances = [];
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('resumes the same music element at the existing playback position after tab visibility returns', async () => {
    const document = new FakeVisibilityDocument();
    vi.stubGlobal('document', document);
    vi.stubGlobal('Audio', FakeAudioElement);

    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    audio.enterScene('MoonflowerGladeScene');
    await Promise.resolve();

    expect(FakeAudioElement.instances).toHaveLength(1);
    const track = FakeAudioElement.instances[0];
    expect(track).toBeDefined();
    if (!track) {
      throw new Error('Expected the Glade music element to exist.');
    }

    track.currentTime = 41.25;
    document.setHidden(true);

    expect(track.paused).toBe(true);
    expect(track.pauseCount).toBe(1);
    expect(track.currentTime).toBe(41.25);

    document.setHidden(false);
    await Promise.resolve();

    expect(FakeAudioElement.instances).toHaveLength(1);
    expect(track.paused).toBe(false);
    expect(track.playCount).toBe(2);
    expect(track.currentTime).toBe(41.25);
  });

  it('replaces an earlier Lookout ring rather than layering tails or generic beeps', async () => {
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    audio.playSfx('lookout-bell');
    audio.playSfx('lookout-chime-low');
    audio.playSfx('lookout-chime-10');
    await Promise.resolve();
    expect(FakeAudioElement.instances).toHaveLength(3);
    expect(requiredAudio(0).paused).toBe(true);
    expect(requiredAudio(1).paused).toBe(true);
    expect(requiredAudio(2).paused).toBe(false);
    expect(requiredAudio(2).src).toContain('lookout-chime-10.mp3');
  });

  it('rotates all authored Glade tracks and preserves an active secondary track on Cottage entry', async () => {
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    audio.enterScene('MoonflowerGladeScene');
    const morning = requiredAudio(0);
    expect(morning.src).toContain('Morning by the Stream');
    expect(morning.loop).toBe(false);
    morning.finish();
    const night = requiredAudio(1);
    expect(night.src).toContain('Moonlit Garden Whispers');
    expect(night.loop).toBe(false);
    night.currentTime = 15;
    audio.enterScene('CottageInteriorScene');
    expect(FakeAudioElement.instances).toHaveLength(2);
    expect(night.currentTime).toBe(15);
    night.finish();
    expect(FakeAudioElement.instances[2]?.src).toContain('Morning by the Stream');
    await Promise.resolve();
  });

  it('does not let old playlist events change the newer scene or a chosen track', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { setTimeout, clearTimeout, setInterval, clearInterval });
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    audio.enterScene('MoonflowerGladeScene');
    const morning = requiredAudio(0);
    audio.enterScene('SunbeamVillageScene');
    expect(FakeAudioElement.instances[1]?.src).toContain('Bustling Village Square');
    morning.finish();
    expect(FakeAudioElement.instances).toHaveLength(2);
    audio.updateSettings({
      musicEnabled: false,
      selectedMusicTrackId: 'music:crystal-grotto/10-echoes-of-the-crystal-cave',
    });
    const chosen = requiredAudio(2);
    expect(chosen.src).toContain('Echoes of the Crystal Cave');
    expect(chosen.loop).toBe(true);
    audio.enterScene('RainbowMeadowScene');
    expect(FakeAudioElement.instances).toHaveLength(3);
    await Promise.resolve();
    await vi.runAllTimersAsync();
  });

  it('does not rotate when muted or on a hidden tab', async () => {
    const document = new FakeVisibilityDocument();
    vi.stubGlobal('document', document);
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    audio.enterScene('MoonflowerGladeScene');
    const morning = requiredAudio(0);
    document.setHidden(true);
    morning.finish();
    expect(FakeAudioElement.instances).toHaveLength(1);
    document.setHidden(false);
    audio.updateSettings({ muted: true });
    morning.finish();
    expect(FakeAudioElement.instances).toHaveLength(1);
    await Promise.resolve();
  });

  it('plays a local voice, ducks only music, restores on end, and cancels on mute or replacement', async () => {
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    audio.enterScene('TitleScene');
    const music = requiredAudio(0);
    const initial = music.volume;
    expect(audio.playVoice('/audio/voice/pip/first.mp3')).toBe(true);
    const first = requiredAudio(1);
    await Promise.resolve();
    expect(first.volume).toBeCloseTo(0.62 * 0.85);
    expect(music.volume).toBeCloseTo(initial * 0.35);
    first.finish();
    expect(music.volume).toBeCloseTo(initial);
    expect(audio.playVoice('/audio/voice/pip/second.mp3')).toBe(true);
    const second = requiredAudio(2);
    audio.updateSettings({ voiceVolume: 0.5 });
    expect(second.volume).toBeCloseTo(0.62 * 0.5);
    expect(audio.playVoice('/audio/voice/pip/third.mp3')).toBe(true);
    expect(second.paused).toBe(true);
    const third = requiredAudio(3);
    second.finish(); // stale event must not stop the replacement
    expect(third.paused).toBe(false);
    audio.updateSettings({ voiceEnabled: false });
    expect(third.paused).toBe(true);
    expect(music.volume).toBeCloseTo(initial);
    expect(audio.playVoice('/audio/voice/pip/first.mp3')).toBe(false);
    audio.updateSettings({ voiceEnabled: true });
    expect(audio.playVoice('https://example.com/voice.mp3')).toBe(false);
    expect(audio.playVoice('/audio/voice/pip/first.mp3')).toBe(true);
    const last = requiredAudio(4);
    audio.updateSettings({ muted: true });
    expect(last.paused).toBe(true);
    expect(music.paused).toBe(true);
    await Promise.resolve();
  });

  it('never lets expiring NPC feedback cancel a newer dialogue owner', () => {
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    const feedback = {};
    const otherFeedback = {};
    expect(audio.playVoice('/audio/voice/fern/first.mp3', feedback)).toBe(true);
    const first = requiredAudio(0);
    audio.stopVoice(otherFeedback);
    expect(first.paused).toBe(false);
    expect(audio.playVoice('/audio/voice/quill/second.mp3')).toBe(true);
    const next = requiredAudio(1);
    expect(first.paused).toBe(true);
    audio.stopVoice(feedback);
    expect(next.paused).toBe(false);
    audio.stopVoice();
    expect(next.paused).toBe(true);
    expect(audio.playVoice('/audio/voice/fern/third.mp3', feedback)).toBe(true);
    audio.stopVoice(feedback);
    expect(requiredAudio(2).paused).toBe(true);
  });

  it('waits for browser audio unlock before decoding spatial ambience', () => {
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), (scene) =>
      scene === 'MoonflowerGladeScene' ? '/audio/ambience/glade/stream.mp3' : null,
    );
    audio.enterScene('MoonflowerGladeScene');
    const music = requiredAudio(0);
    audio.setAmbienceSpatialGain('MoonflowerGladeScene', 1);
    expect(FakeAudioElement.instances).toHaveLength(1); // no gap-prone HTML ambience
    audio.updateSettings({ ambienceEnabled: false });
    expect(music.paused).toBe(false);
    audio.enterScene('CottageInteriorScene');
    expect(FakeAudioElement.instances).toHaveLength(1);
  });

  it('keeps global mute across world, hub and race music contexts until explicitly unmuted', () => {
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    audio.enterScene('MoonflowerGladeScene');
    audio.updateSettings({ muted: true });

    for (const scene of ['WhisperingWoodsScene', 'WoodsCupEntryScene', 'RaceScene', 'TitleScene']) {
      audio.enterScene(scene);
      expect(audio.getSettings().muted).toBe(true);
      expect(FakeAudioElement.instances).toHaveLength(1);
      expect(FakeAudioElement.instances[0]?.paused).toBe(true);
    }

    audio.updateSettings({ muted: false });
    expect(FakeAudioElement.instances[1]?.paused).toBe(false);
  });

  it('mutes the running track and keeps the existing channel preferences on unmute', () => {
    vi.stubGlobal('Audio', FakeAudioElement);
    const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
    const changes: boolean[] = [];
    const unsubscribe = audio.subscribeSettings(({ muted }) => {
      changes.push(muted);
    });
    audio.enterScene('TitleScene');
    const track = FakeAudioElement.instances[0];
    expect(track?.paused).toBe(false);

    audio.updateSettings({ masterVolume: 0.36, sfxEnabled: false, muted: true });
    expect(track?.paused).toBe(true);
    audio.updateSettings({ muted: false });
    expect(audio.getSettings()).toMatchObject({
      muted: false,
      masterVolume: 0.36,
      sfxEnabled: false,
    });
    expect(FakeAudioElement.instances[1]?.paused).toBe(false);
    expect(changes).toEqual([false, true, false]);
    unsubscribe();
  });
});
