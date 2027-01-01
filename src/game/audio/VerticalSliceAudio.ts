import {
  getAudioAsset,
  type MusicContextId,
  resolveAmbiencePath,
  resolveContextPlaylist,
  resolveMusicContext,
  resolveSfxAsset,
} from '../../content/audioBindings';
import { type AudioCatalogueEntry, MUSIC_CATALOGUE } from '../../generated/audioCatalogue';
import {
  type AudioSettings,
  type AudioSettingsStore,
  getBrowserAudioSettingsStore,
} from './AudioSettings';

export type VerticalSliceSfx =
  | 'ui'
  | 'ui-back'
  | 'dialogue'
  | 'pip-appears'
  | 'collect'
  | 'discovery'
  | 'quest-complete'
  | 'friendship'
  | 'door'
  | 'decoration'
  | 'race-countdown'
  | 'race-go'
  | 'race-jump'
  | 'race-boost'
  | 'race-impact'
  | 'race-finish';
export type AudioSceneProfile =
  | 'menu'
  | 'glade'
  | 'village'
  | 'meadow'
  | 'brook'
  | 'woods'
  | 'cottage'
  | 'race';

export const AUDIO_SCENE_PROFILES: readonly AudioSceneProfile[] = [
  'menu',
  'glade',
  'village',
  'meadow',
  'brook',
  'woods',
  'cottage',
  'race',
];
export const PRODUCTION_AUDIO_LOOP_MINIMUM_MS = 10_000;

const PROFILE_BY_CONTEXT: Readonly<Record<MusicContextId, AudioSceneProfile>> = {
  'title-creator': 'menu',
  'glade-cottage': 'glade',
  'village-interiors': 'village',
  meadow: 'meadow',
  'brook-grotto': 'brook',
  grotto: 'brook',
  arcade: 'village',
  championship: 'meadow',
  'woods-nook-grove': 'woods',
  beach: 'meadow',
  race: 'race',
};

export function resolveAudioSceneProfile(sceneKey: string): AudioSceneProfile | null {
  if (sceneKey === 'CottageInteriorScene') return 'cottage';
  const context = resolveMusicContext(sceneKey);
  return context ? PROFILE_BY_CONTEXT[context] : null;
}

export function getAudioSceneLoopDurationMs(_profile: AudioSceneProfile): number {
  return 11_000;
}

export class VerticalSliceAudio {
  private settings: AudioSettings;
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private proceduralMusicTimer: number | null = null;
  private ambienceTimer: number | null = null;
  private currentSceneKey: string | null = null;
  private raceActive = true;
  private musicElement: HTMLAudioElement | null = null;
  private musicTrackId: string | null = null;
  private musicPlaylistKey: string | null = null;
  private ambienceElement: HTMLAudioElement | null = null;
  private ambiencePath: string | null = null;
  private activeVoice: HTMLAudioElement | null = null;
  private readonly fadingTracks = new Set<HTMLAudioElement>();
  private readonly activeEffects = new Set<HTMLAudioElement>();
  private readonly settingsListeners = new Set<(settings: AudioSettings) => void>();

  public constructor(
    private readonly settingsStore: AudioSettingsStore = getBrowserAudioSettingsStore(),
    private readonly resolveAmbience = resolveAmbiencePath,
  ) {
    this.settings = settingsStore.load();
    this.installVisibilityListener();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public setSettings(settings: AudioSettings): AudioSettings {
    const previous = this.settings;
    this.settings = this.settingsStore.save(settings);
    if (this.output) this.output.gain.value = this.settings.muted ? 0 : 1;
    if (this.settings.muted || !this.settings.sfxEnabled) {
      for (const effect of this.activeEffects) effect.pause();
      this.activeEffects.clear();
    }
    if (this.settings.muted || !this.settings.voiceEnabled || this.settings.voiceVolume === 0) {
      this.stopVoice();
    } else if (this.activeVoice) {
      this.activeVoice.volume = this.voiceElementTargetVolume();
    }
    if (this.musicElement) this.musicElement.volume = this.musicElementTargetVolume();
    if (this.ambienceElement) this.ambienceElement.volume = this.ambienceTargetVolume();
    if (
      previous.muted !== this.settings.muted ||
      previous.musicEnabled !== this.settings.musicEnabled ||
      previous.ambienceEnabled !== this.settings.ambienceEnabled ||
      previous.ambienceVolume !== this.settings.ambienceVolume ||
      previous.selectedMusicTrackId !== this.settings.selectedMusicTrackId
    ) {
      this.restartSceneLoops();
    }
    for (const listener of this.settingsListeners) listener(this.getSettings());
    return this.getSettings();
  }

  public subscribeSettings(listener: (settings: AudioSettings) => void): () => void {
    this.settingsListeners.add(listener);
    listener(this.getSettings());
    return () => this.settingsListeners.delete(listener);
  }

  public updateSettings(patch: Partial<AudioSettings>): AudioSettings {
    return this.setSettings({ ...this.settings, ...patch });
  }

  public enterScene(sceneKey: string, raceActive = true): void {
    if (this.currentSceneKey === sceneKey && this.raceActive === raceActive) return;
    this.currentSceneKey = sceneKey;
    this.raceActive = raceActive;
    this.restartSceneLoops();
  }

  public leaveScene(sceneKey: string): void {
    if (this.currentSceneKey === sceneKey) {
      this.currentSceneKey = null;
      this.stopAmbience();
    }
  }

  public async unlock(): Promise<void> {
    if (typeof window === 'undefined') return;
    void this.musicElement?.play().catch(() => undefined);
    void this.ambienceElement?.play().catch(() => undefined);
    let restart = false;
    if (!this.context) {
      this.context = new AudioContext();
      this.output = this.context.createGain();
      this.output.gain.value = this.settings.muted ? 0 : 1;
      this.output.connect(this.context.destination);
      restart = true;
    }
    if (this.context.state === 'suspended') {
      try {
        await this.context.resume();
        restart = true;
      } catch {
        return;
      }
    }
    if (restart) this.restartSceneLoops();
  }

  public playSfx(kind: VerticalSliceSfx): void {
    if (this.settings.muted || !this.settings.sfxEnabled) return;
    void this.playAuthoredSfx(kind).then((played) => {
      if (!played) void this.unlock().then(() => this.playProceduralSfx(kind));
    });
  }

  /** Play only a locally catalogued voice clip. No provider calls or dynamic speech. */
  public playVoice(path: string): boolean {
    this.stopVoice();
    if (
      typeof Audio === 'undefined' ||
      this.settings.muted ||
      !this.settings.voiceEnabled ||
      this.settings.voiceVolume === 0 ||
      (typeof document !== 'undefined' && document.hidden) ||
      !/^\/audio\/voice\/[a-z0-9/-]+\.mp3$/.test(path)
    )
      return false;
    const voice = new Audio(path);
    voice.volume = this.voiceElementTargetVolume();
    const release = () => {
      if (this.activeVoice === voice) this.stopVoice();
    };
    this.activeVoice = voice;
    voice.addEventListener('ended', release, { once: true });
    voice.addEventListener('error', release, { once: true });
    void voice.play().then(() => {
      if (this.activeVoice !== voice) {
        voice.pause();
        return;
      }
      if (this.musicElement) this.musicElement.volume = this.musicElementTargetVolume();
    }, release);
    return true;
  }

  public stopVoice(): void {
    const voice = this.activeVoice;
    if (!voice) return;
    this.activeVoice = null;
    voice.pause();
    if (this.musicElement) this.musicElement.volume = this.musicElementTargetVolume();
  }

  private voiceElementTargetVolume(): number {
    return this.settings.muted || !this.settings.voiceEnabled
      ? 0
      : this.settings.masterVolume * this.settings.voiceVolume;
  }

  public playNpcReaction(_characterId: string, _reaction?: string): void {
    this.playSfx('dialogue');
  }

  private restartSceneLoops(): void {
    this.stopProceduralLoops();
    const context = resolveMusicContext(this.currentSceneKey ?? '', this.raceActive);
    if (!context || this.settings.muted) {
      this.stopMusic();
      this.stopAmbience();
      return;
    }

    const selected = getAudioAsset(this.settings.selectedMusicTrackId);
    const chosen = selected?.id[0] === 'm' ? selected : MUSIC_CATALOGUE[0];
    const tracks = this.settings.musicEnabled
      ? resolveContextPlaylist(context)
      : chosen
        ? [chosen]
        : [];
    const key = this.settings.musicEnabled ? context : 'chosen-track';
    const track =
      this.musicPlaylistKey === key
        ? (tracks.find(({ id }) => id === this.musicTrackId) ?? tracks[0])
        : tracks[0];
    if (track) this.playTrack(track, tracks, key);
    else {
      this.stopMusic();
      this.startProceduralMusic();
    }
    const path = this.resolveAmbience(this.currentSceneKey ?? '');
    if (!this.settings.ambienceEnabled || this.settings.ambienceVolume === 0) {
      this.stopAmbience();
    } else if (!path || !this.playAmbience(path)) {
      this.stopAmbience();
      this.startProceduralAmbience();
    }
  }

  private playTrack(
    track: AudioCatalogueEntry,
    playlist: readonly AudioCatalogueEntry[],
    key: string,
  ): void {
    if (typeof Audio === 'undefined') return;
    if (this.musicElement && this.musicTrackId === track.id && this.musicPlaylistKey === key) {
      this.musicElement.volume = this.musicElementTargetVolume();
      void this.musicElement.play().catch(() => undefined);
      return;
    }

    // Do not fade from an ended or already paused track. Short-lived callbacks
    // are guarded by the active element, never by the scene's frame loop.
    const previous = this.musicElement;
    const previousId = this.musicTrackId;
    const previousKey = this.musicPlaylistKey;
    const fade = previous && !previous.paused && !previous.ended ? previous : null;
    const next = new Audio(track.path);
    next.loop = playlist.length === 1;
    next.volume = fade ? 0 : this.musicElementTargetVolume();
    this.musicElement = next;
    this.musicTrackId = track.id;
    this.musicPlaylistKey = key;
    if (fade) this.fadingTracks.add(fade);
    if (playlist.length > 1) {
      next.addEventListener('ended', () => {
        if (
          this.musicElement !== next ||
          this.musicPlaylistKey !== key ||
          this.settings.muted ||
          (typeof document !== 'undefined' && document.hidden)
        )
          return;
        const index = playlist.findIndex(({ id }) => id === track.id);
        const following = playlist[(index + 1) % playlist.length];
        if (following) this.playTrack(following, playlist, key);
      });
    }

    void next.play().then(
      () => {
        if (!fade) return;
        if (this.musicElement !== next) {
          fade.pause();
          this.fadingTracks.delete(fade);
          return;
        }
        const startVolume = fade.volume;
        for (let step = 1; step <= 6; step += 1) {
          window.setTimeout(() => {
            if (
              this.musicElement !== next ||
              this.settings.muted ||
              (typeof document !== 'undefined' && document.hidden)
            ) {
              fade.pause();
              this.fadingTracks.delete(fade);
              return;
            }
            const mix = step / 6;
            fade.volume = startVolume * (1 - mix);
            next.volume = this.musicElementTargetVolume() * mix;
            if (step === 6) {
              fade.pause();
              this.fadingTracks.delete(fade);
            }
          }, step * 100);
        }
      },
      () => {
        if (this.musicElement !== next) return;
        if (fade) {
          this.fadingTracks.delete(fade);
          this.musicElement = fade;
          this.musicTrackId = previousId;
          this.musicPlaylistKey = previousKey;
          fade.volume = this.musicElementTargetVolume();
        } else {
          // A denied autoplay can recover through unlock; do not spin the playlist.
          next.volume = this.musicElementTargetVolume();
        }
      },
    );
  }

  private pauseMusicForVisibility(): void {
    this.musicElement?.pause();
    for (const track of this.fadingTracks) track.pause();
    this.fadingTracks.clear();
  }

  private stopMusic(): void {
    this.pauseMusicForVisibility();
    this.musicElement = null;
    this.musicTrackId = null;
    this.musicPlaylistKey = null;
  }

  private musicElementTargetVolume(): number {
    return this.settings.muted
      ? 0
      : this.settings.masterVolume *
          this.settings.musicVolume *
          0.72 *
          (this.activeVoice && !this.activeVoice.paused ? 0.35 : 1);
  }

  private async playAuthoredSfx(kind: VerticalSliceSfx): Promise<boolean> {
    const asset = resolveSfxAsset(kind);
    if (!asset || typeof Audio === 'undefined') return false;
    const element = new Audio(asset.path);
    const release = () => this.activeEffects.delete(element);
    try {
      element.volume = this.settings.masterVolume * this.settings.sfxVolume * 0.68;
      element.addEventListener('ended', release, { once: true });
      element.addEventListener('error', release, { once: true });
      this.activeEffects.add(element);
      await element.play();
      return true;
    } catch {
      release();
      return false;
    }
  }

  private playProceduralSfx(kind: VerticalSliceSfx): void {
    if (this.context?.state !== 'running' || this.settings.muted || !this.settings.sfxEnabled)
      return;
    const frequency =
      kind === 'race-impact'
        ? 220
        : kind === 'dialogue' || kind === 'door'
          ? 440
          : kind[0] === 'r'
            ? 1046.5
            : 783.99;
    const duration = kind === 'quest-complete' || kind === 'race-finish' ? 0.22 : 0.12;
    this.playTone(
      frequency,
      duration,
      kind[0] === 'r' ? 'triangle' : 'sine',
      0.09 * this.settings.masterVolume * this.settings.sfxVolume,
    );
  }

  private startProceduralMusic(): void {
    if (this.context?.state !== 'running') return;
    const play = () =>
      this.playTone(
        523.25,
        0.5,
        'triangle',
        0.007 * this.settings.masterVolume * this.settings.musicVolume,
      );
    play();
    this.proceduralMusicTimer = window.setInterval(play, 11_000);
  }

  private ambienceTargetVolume(): number {
    return this.settings.muted || !this.settings.ambienceEnabled
      ? 0
      : this.settings.masterVolume * this.settings.ambienceVolume * 0.24;
  }

  private playAmbience(path: string): boolean {
    if (
      typeof Audio === 'undefined' ||
      (typeof document !== 'undefined' && document.hidden) ||
      !/^\/audio\/ambience\/[a-z0-9/-]+\.mp3$/.test(path)
    )
      return false;
    if (this.ambiencePath === path && this.ambienceElement) {
      this.ambienceElement.volume = this.ambienceTargetVolume();
      void this.ambienceElement.play().catch(() => undefined);
      return true;
    }
    this.stopAmbience();
    const element = new Audio(path);
    element.loop = true;
    element.volume = this.ambienceTargetVolume();
    this.ambienceElement = element;
    this.ambiencePath = path;
    element.addEventListener(
      'error',
      () => {
        if (this.ambienceElement !== element) return;
        this.stopAmbience();
        if (
          this.currentSceneKey &&
          this.settings.ambienceEnabled &&
          !this.settings.muted &&
          !(typeof document !== 'undefined' && document.hidden)
        )
          this.startProceduralAmbience();
      },
      { once: true },
    );
    void element.play().then(
      () => {
        if (
          this.ambienceElement !== element ||
          this.settings.muted ||
          (typeof document !== 'undefined' && document.hidden)
        )
          element.pause();
      },
      () => undefined,
    ); // Autoplay denial can recover on unlock.
    return true;
  }

  private stopAmbience(): void {
    this.ambienceElement?.pause();
    this.ambienceElement = null;
    this.ambiencePath = null;
  }

  private startProceduralAmbience(): void {
    if (this.context?.state !== 'running') return;
    const play = () =>
      this.playTone(
        698.46,
        0.28,
        'sine',
        0.002 * this.settings.masterVolume * this.settings.ambienceVolume,
      );
    play();
    this.ambienceTimer = window.setInterval(play, 5_500);
  }

  private stopProceduralLoops(): void {
    if (this.proceduralMusicTimer !== null) window.clearInterval(this.proceduralMusicTimer);
    if (this.ambienceTimer !== null) window.clearInterval(this.ambienceTimer);
    this.proceduralMusicTimer = null;
    this.ambienceTimer = null;
  }

  private playTone(
    frequency: number,
    durationSeconds: number,
    wave: OscillatorType,
    volume: number,
  ): void {
    if (!this.context || !this.output) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const start = this.context.currentTime;
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(this.output);
    oscillator.start(start);
    oscillator.stop(start + durationSeconds);
  }

  private installVisibilityListener(): void {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopVoice();
        this.ambienceElement?.pause();
        this.stopProceduralLoops();
        this.pauseMusicForVisibility();
        if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
      } else if (this.currentSceneKey && !this.settings.muted) {
        this.restartSceneLoops();
      }
    });
  }
}

let verticalSliceAudio: VerticalSliceAudio | null = null;

export function getVerticalSliceAudio(): VerticalSliceAudio {
  verticalSliceAudio ??= new VerticalSliceAudio();
  return verticalSliceAudio;
}
