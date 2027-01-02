export const HOOF_CUES = [
  'hoof-grass',
  'hoof-stone',
  'hoof-wood',
  'hoof-sand',
  'hoof-water',
] as const;
export type HoofCue = (typeof HOOF_CUES)[number];
export const LOOKOUT_CHIME_CUES = [
  'lookout-chime-low',
  'lookout-chime-mid',
  'lookout-chime-high',
  'lookout-chime-04',
  'lookout-chime-05',
  'lookout-chime-06',
  'lookout-chime-07',
  'lookout-chime-08',
  'lookout-chime-09',
  'lookout-chime-10',
] as const;
export type LookoutChimeCue = (typeof LOOKOUT_CHIME_CUES)[number];

export function isLookoutChimeCue(cue: string): cue is LookoutChimeCue {
  return LOOKOUT_CHIME_CUES.some((candidate) => candidate === cue);
}

/** Uniform random selection from the pool, excluding only the last chime. */
export function lookoutChimeCue(
  previous: LookoutChimeCue | null,
  random: () => number = Math.random,
): LookoutChimeCue {
  const choices = LOOKOUT_CHIME_CUES.filter((cue) => cue !== previous);
  return (
    choices[Math.floor(random() * choices.length)] ??
    (previous === LOOKOUT_CHIME_CUES[0] ? LOOKOUT_CHIME_CUES[1] : LOOKOUT_CHIME_CUES[0])
  );
}
export const ENVIRONMENT_CUES = [
  'fountain-splash',
  'village-chime',
  'playground-slide',
  'playground-seesaw',
  'playground-climb',
  'bench-sit',
  'lookout-bell',
  ...LOOKOUT_CHIME_CUES,
  'brook-crystal-tap',
] as const;
export type EnvironmentCue = (typeof ENVIRONMENT_CUES)[number];

export function isHoofCue(cue: string): cue is HoofCue {
  return HOOF_CUES.some((candidate) => candidate === cue);
}

export function isEnvironmentCue(cue: string): cue is EnvironmentCue {
  return ENVIRONMENT_CUES.some((candidate) => candidate === cue);
}

/** One lazily allocated, reusable clip per surface; never queue or layer hooves. */
export class HoofPlayback {
  private readonly clips = new Map<string, HTMLAudioElement>();
  private active: HTMLAudioElement | null = null;
  private request = 0;

  public play(path: string, volume: number): void {
    if (typeof Audio === 'undefined' || volume <= 0) return;
    if (this.active && !this.active.paused && !this.active.ended) return;

    let clip = this.clips.get(path);
    if (!clip) {
      clip = new Audio(path);
      clip.preload = 'auto';
      this.clips.set(path, clip);
    }
    this.active = clip;
    const request = ++this.request;
    const requestedAt = Date.now();
    try {
      clip.volume = volume;
      clip.currentTime = 0;
      void clip.play().then(
        () => {
          if (request === this.request && Date.now() - requestedAt > 200) this.stop();
        },
        () => {
          if (request === this.request) this.stop();
        },
      );
    } catch {
      if (request === this.request) this.stop();
    }
  }

  public setVolume(volume: number): void {
    if (this.active) this.active.volume = volume;
  }

  public stop(): void {
    this.request += 1;
    this.active?.pause();
    this.active = null;
  }
}
