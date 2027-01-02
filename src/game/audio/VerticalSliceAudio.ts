import { ACTIVITY_SFX_CUES, type ActivitySfxCue } from '../../content/activityAudioCues';
import {
  AMBIENCE_ASSETS,
  type AmbienceAssetId,
  type AmbienceLayer,
  getAudioAsset,
  type MusicContextId,
  resolveAmbienceLayers,
  resolveContextPlaylist,
  resolveMusicContext,
  resolveSfxAsset,
} from '../../content/audioBindings';
import { type AudioCatalogueEntry, MUSIC_CATALOGUE } from '../../generated/worldAudioCatalogue';
import {
  type AudioSettings,
  type AudioSettingsStore,
  getBrowserAudioSettingsStore,
} from './AudioSettings';

import { SemanticSfxCoalescer, type SfxOrigin } from './SemanticSfx';
import { AmbienceMixer, allocateAmbienceMix } from './SpatialAmbience';
import { isSynthesizedSfx, raceFinishCue, SynthesizedEffects } from './SynthesizedSfx';
import {
  type EnvironmentCue,
  type HoofCue,
  HoofPlayback,
  isEnvironmentCue,
  isHoofCue,
  isLookoutChimeCue,
  LOOKOUT_CHIME_CUES,
} from './WorldSoundEffects';

export type VerticalSliceSfx =
  | ActivitySfxCue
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
  | 'race-finish'
  | 'race-finish-first'
  | 'crystal-note-low'
  | 'crystal-note-bright'
  | 'crystal-note-bell'
  | HoofCue
  | EnvironmentCue;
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
  private currentSceneKey: string | null = null;
  private raceActive = true;
  private musicElement: HTMLAudioElement | null = null;
  private musicTrackId: string | null = null;
  private musicPlaylistKey: string | null = null;
  private readonly ambienceMixer = new AmbienceMixer();
  private ambienceVariant: string | null = null;
  private ambienceSceneActive = false;
  private activeAmbience: readonly AmbienceLayer[] = [];
  private ambienceSpatialGains: Partial<Record<AmbienceAssetId, number>> = {};
  private activeVoice: HTMLAudioElement | null = null;
  private activeVoiceOwner: object | null = null;
  private readonly fadingTracks = new Set<HTMLAudioElement>();
  private readonly activeEffects = new Map<HTMLAudioElement, VerticalSliceSfx>();
  private readonly semanticSfx = new SemanticSfxCoalescer();
  private readonly cancelledEffects = new WeakSet<HTMLAudioElement>();
  private sfxGeneration = 0;
  private readonly synthesizedEffects = new SynthesizedEffects();
  private readonly hoofPlayback = new HoofPlayback();
  private readonly settingsListeners = new Set<(settings: AudioSettings) => void>();

  public constructor(
    private readonly settingsStore: AudioSettingsStore = getBrowserAudioSettingsStore(),
    private readonly resolveAmbience: (
      sceneKey: string,
      interiorId: string | null,
    ) => readonly AmbienceLayer[] | string | null = resolveAmbienceLayers,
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
    if (this.sfxChannelAudible()) {
      for (const [effect, kind] of this.activeEffects) effect.volume = this.sfxTargetVolume(kind);
      this.synthesizedEffects.setVolume(this.sfxTargetVolume());
      this.hoofPlayback.setVolume(this.hoofVolume());
    } else {
      this.stopEffects();
      this.semanticSfx.clear();
    }
    if (this.settings.muted || !this.settings.voiceEnabled || this.settings.voiceVolume === 0) {
      this.stopVoice();
    } else if (this.activeVoice) {
      this.activeVoice.volume = this.voiceElementTargetVolume();
    }
    if (this.musicElement) this.musicElement.volume = this.musicElementTargetVolume();
    this.ambienceMixer.setVolumes(this.ambienceMix());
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

  public enterScene(sceneKey: string, raceActive = true, interiorId: string | null = null): void {
    const changed = this.currentSceneKey !== sceneKey || this.ambienceVariant !== interiorId;
    if (!changed && this.raceActive === raceActive && this.ambienceSceneActive) return;
    this.ambienceSceneActive = true;
    if (changed) {
      this.hoofPlayback.stop();
      this.ambienceSpatialGains = {};
      this.ambienceVariant = interiorId;
      const resolved = this.resolveAmbience(sceneKey, interiorId);
      // Compatibility with the original single-stream injection contract.
      this.activeAmbience =
        typeof resolved === 'string'
          ? [{ id: AMBIENCE_ASSETS.stream, source: 'glade-stream', gain: 1, path: resolved }]
          : (resolved ?? []);
    }
    this.currentSceneKey = sceneKey;
    this.raceActive = raceActive;
    this.restartSceneLoops();
  }

  public getAmbienceLayers(sceneKey: string): readonly AmbienceLayer[] {
    return sceneKey === this.currentSceneKey ? this.activeAmbience : [];
  }

  public leaveScene(sceneKey: string): void {
    if (this.currentSceneKey === sceneKey) {
      this.currentSceneKey = null;
      this.ambienceSceneActive = false;
      this.ambienceVariant = null;
      this.activeAmbience = [];
      this.ambienceSpatialGains = {};
      this.stopAmbience();
    }
  }

  /** Context-free overlays can keep the music without a stale world emitter. */
  public suspendAmbience(sceneKey: string): void {
    if (sceneKey !== this.currentSceneKey) return;
    this.ambienceSceneActive = false;
    this.stopAmbience();
  }

  public async unlock(): Promise<void> {
    if (typeof window === 'undefined') return;
    void this.musicElement?.play().catch(() => undefined);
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

  public playSfx(kind: VerticalSliceSfx, origin: SfxOrigin = 'direct'): void {
    if (!this.sfxAllowed(kind) || !this.semanticSfx.accept(kind, origin)) return;
    if (isHoofCue(kind)) {
      const asset = resolveSfxAsset(kind);
      if (asset) this.hoofPlayback.play(asset.path, this.hoofVolume());
      return;
    }
    // Each new Lookout strike replaces the preceding ringing clip. Rapid taps
    // must not layer multiple long tails or leave a previously queued tone.
    const lookoutStrike = kind === 'lookout-bell' || isLookoutChimeCue(kind);
    if (lookoutStrike) {
      this.stopEffects('lookout-bell');
      for (const cue of LOOKOUT_CHIME_CUES) this.stopEffects(cue);
    }
    const generation = this.sfxGeneration;
    const stillAllowed = () => this.sfxGeneration === generation && this.sfxAllowed(kind);
    if (isSynthesizedSfx(kind)) {
      const requestedAt = Date.now();
      const play = () => {
        if (
          stillAllowed() &&
          Date.now() - requestedAt <= 200 &&
          this.context?.state === 'running' &&
          this.output
        ) {
          this.synthesizedEffects.play(this.context, this.output, kind, this.sfxTargetVolume());
        }
      };
      if (this.context?.state === 'running') play();
      else void this.unlock().then(play);
      return;
    }
    void this.playAuthoredSfx(kind).then((played) => {
      if (!played && stillAllowed()) {
        if (lookoutStrike) return; // Never substitute a generic beep for these authored rings.
        if (isEnvironmentCue(kind)) {
          this.playSfx('ui', origin);
          return;
        }
        void this.unlock().then(() => {
          if (stillAllowed()) this.playProceduralSfx(kind);
        });
      }
    });
  }

  /** Only a qualified optional sound file, never a generic procedural fallback. */
  public playOptionalActivitySfx(kind: ActivitySfxCue): void {
    if (this.sfxAllowed(kind)) void this.playAuthoredSfx(kind);
  }

  /** Scene-local sound controls may stop their own distinct effects, not other audio. */
  public stopOptionalActivitySfx(cues: readonly ActivitySfxCue[]): void {
    for (const cue of cues) this.stopEffects(cue);
  }

  public stopHoofsteps(): void {
    this.hoofPlayback.stop();
  }

  public playRaceFinish(place: number | undefined): void {
    this.playSfx(raceFinishCue(place));
  }

  /** Play only a locally catalogued voice clip. No provider calls or dynamic speech. */
  public playVoice(path: string, owner?: object): boolean {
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
    // The authored dialogue indicator is only a fallback for unvoiced lines;
    // stop any just-started event cue before speech, without muting other FX.
    this.stopEffects('dialogue');
    this.semanticSfx.clear('dialogue');
    const voice = new Audio(path);
    voice.volume = this.voiceElementTargetVolume();
    const release = () => {
      if (this.activeVoice === voice) this.stopVoice();
    };
    this.activeVoice = voice;
    this.activeVoiceOwner = owner ?? null;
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

  public stopVoice(owner?: object): void {
    if (owner && this.activeVoiceOwner !== owner) return;
    const voice = this.activeVoice;
    if (!voice) return;
    this.activeVoice = null;
    this.activeVoiceOwner = null;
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
    this.playAmbience();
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

  private sfxChannelAudible(): boolean {
    return (
      !this.settings.muted &&
      this.settings.sfxEnabled &&
      this.settings.masterVolume > 0 &&
      this.settings.sfxVolume > 0 &&
      !(typeof document !== 'undefined' && document.hidden)
    );
  }

  private sfxAllowed(kind: VerticalSliceSfx): boolean {
    return this.sfxChannelAudible() && !(kind === 'dialogue' && this.activeVoice);
  }

  private hoofVolume(): number {
    return this.settings.masterVolume * this.settings.sfxVolume * 0.36;
  }

  private sfxTargetVolume(kind?: VerticalSliceSfx): number {
    // Race action clips are short and should be heard over the running track.
    // The synthesized timing/finish cues retain their individually tuned gain.
    const raceClip =
      kind === 'race-jump' ||
      kind === 'race-boost' ||
      kind === 'race-impact' ||
      kind === 'race-finish';
    const activityClip = ACTIVITY_SFX_CUES.some((cue) => cue === kind);
    return (
      this.settings.masterVolume *
      this.settings.sfxVolume *
      (raceClip ? 1 : activityClip ? 0.9 : 0.68)
    );
  }

  private stopEffects(kind?: VerticalSliceSfx): void {
    if (!kind) {
      this.sfxGeneration += 1;
      this.synthesizedEffects.stop();
      this.hoofPlayback.stop();
    }
    for (const [effect, cue] of this.activeEffects) {
      if (kind && kind !== cue) continue;
      this.cancelledEffects.add(effect);
      effect.pause();
      this.activeEffects.delete(effect);
    }
  }

  private async playAuthoredSfx(kind: VerticalSliceSfx): Promise<boolean> {
    const asset = resolveSfxAsset(kind);
    if (!asset || typeof Audio === 'undefined') return false;
    const element = new Audio(asset.path);
    const release = () => this.activeEffects.delete(element);
    try {
      element.volume = this.sfxTargetVolume(kind);
      element.addEventListener('ended', release, { once: true });
      element.addEventListener('error', release, { once: true });
      this.activeEffects.set(element, kind);
      await element.play();
      if (!this.activeEffects.has(element) || !this.sfxAllowed(kind)) {
        element.pause();
        release();
      }
      return true;
    } catch {
      // An explicit mute, cancellation for speech, or hidden tab abort is not
      // a missing-asset failure and must not start a fallback tone.
      const cancelled = this.cancelledEffects.has(element) || !this.sfxAllowed(kind);
      release();
      return cancelled;
    }
  }

  private playProceduralSfx(kind: VerticalSliceSfx): void {
    if (this.context?.state !== 'running' || !this.sfxAllowed(kind)) return;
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

  public setAmbienceSpatialGain(sceneKey: string, gain: number): void {
    this.setAmbienceSpatialGains(sceneKey, { [AMBIENCE_ASSETS.stream]: gain });
  }

  public setAmbienceSpatialGains(
    sceneKey: string,
    gains: Partial<Record<AmbienceAssetId, number>>,
  ): void {
    if (this.currentSceneKey !== sceneKey) return;
    for (const layer of this.activeAmbience) {
      const gain = gains[layer.id];
      if (typeof gain === 'number' && Number.isFinite(gain))
        this.ambienceSpatialGains[layer.id] = Math.max(0, Math.min(1, gain));
    }
    this.ambienceMixer.setVolumes(this.ambienceMix());
  }

  private ambienceMix(): readonly { path: string; volume: number }[] {
    const master =
      this.settings.muted || !this.settings.ambienceEnabled
        ? 0
        : this.settings.masterVolume * this.settings.ambienceVolume * 0.5;
    return allocateAmbienceMix(this.activeAmbience, this.ambienceSpatialGains, master);
  }

  private playAmbience(): void {
    if (
      !this.ambienceSceneActive ||
      !this.settings.ambienceEnabled ||
      this.settings.ambienceVolume === 0 ||
      !this.context ||
      this.context.state !== 'running' ||
      !this.output ||
      (typeof document !== 'undefined' && document.hidden)
    ) {
      this.stopAmbience();
      return;
    }
    this.ambienceMixer.sync(this.context, this.output, this.ambienceMix());
  }

  private stopAmbience(): void {
    this.ambienceMixer.stop();
  }

  private stopProceduralLoops(): void {
    if (this.proceduralMusicTimer !== null) window.clearInterval(this.proceduralMusicTimer);
    this.proceduralMusicTimer = null;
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
        this.stopEffects();
        this.semanticSfx.clear();
        this.stopVoice();
        this.stopAmbience();
        this.stopProceduralLoops();
        this.pauseMusicForVisibility();
        if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
      } else if (this.currentSceneKey && !this.settings.muted) {
        this.restartSceneLoops();
        if (this.context?.state === 'suspended') void this.unlock();
      }
    });
  }
}

let verticalSliceAudio: VerticalSliceAudio | null = null;

export function getVerticalSliceAudio(): VerticalSliceAudio {
  verticalSliceAudio ??= new VerticalSliceAudio();
  return verticalSliceAudio;
}
