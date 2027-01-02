import { describe, expect, it, vi } from 'vitest';
import { availableWorldSfxBindings, resolveInteractionSfxCue } from '../../content/audioBindings';
import { FootstepCadence } from './FootstepCadence';
import { worldFootstepSurface } from './WorldFootstepSurface';
import {
  ENVIRONMENT_CUES,
  HOOF_CUES,
  HoofPlayback,
  LOOKOUT_CHIME_CUES,
  lookoutChimeCue,
} from './WorldSoundEffects';

describe('actual world movement audio cadence and surfaces', () => {
  it('uses distance, rather than idle time or input, and has no catch-up burst', () => {
    const cadence = new FootstepCadence();
    const player = {};
    const sample = (x: number, now: number, moving = true) =>
      cadence.sample(player, { x, y: 0 }, now, moving);
    expect(sample(0, 0)).toBe(false);
    expect(sample(30, 100)).toBe(false);
    expect(sample(60, 200)).toBe(false);
    expect(sample(90, 300)).toBe(true);
    // Framerate irregularity still cannot create overlapping steps.
    expect(sample(130, 400)).toBe(false);
    expect(sample(170, 500)).toBe(false);
    expect(sample(210, 600)).toBe(true);
    // Pushing into a wall and sitting still produce no contacts.
    expect(sample(210, 700)).toBe(false);
    expect(sample(210, 800)).toBe(false);
    expect(sample(210, 900, false)).toBe(false);
    // A teleport or tab stall cannot generate a backlog.
    expect(sample(3000, 1000)).toBe(false);
    expect(sample(3020, 2200)).toBe(false);
    expect(sample(3040, 2300)).toBe(false);
    expect(cadence.sample({}, { x: 3070, y: 0 }, 2400, true)).toBe(false);
    cadence.reset();
    expect(sample(3100, 2500)).toBe(false);
  });

  it('accumulates legitimate slow-rendered world movement instead of using wall-rate as an idle proxy', () => {
    const cadence = new FootstepCadence();
    const player = {};
    expect(cadence.sample(player, { x: 0, y: 0 }, 0, true)).toBe(false);
    for (let i = 1; i < 8; i++)
      expect(cadence.sample(player, { x: i * 10, y: 0 }, i * 600, true)).toBe(false);
    expect(cadence.sample(player, { x: 80, y: 0 }, 8 * 600, true)).toBe(true);
  });

  it('distinguishes canonical terrain while unknown/racing scenes stay silent', () => {
    expect(worldFootstepSurface('MoonflowerGladeScene', { x: 700, y: 800 })).toBe('hoof-grass');
    expect(worldFootstepSurface('SunbeamVillageScene', { x: 420, y: 950 })).toBe('hoof-stone');
    expect(worldFootstepSurface('SunbeamVillageScene', { x: 300, y: 1400 })).toBe('hoof-grass');
    expect(worldFootstepSurface('CrystalGrottoScene', { x: 480, y: 361 })).toBe('hoof-stone');
    expect(worldFootstepSurface('CottageInteriorScene', { x: 640, y: 420 })).toBe('hoof-wood');
    expect(worldFootstepSurface('StarlightBeachScene', { x: 650, y: 1120 })).toBe('hoof-wood');
    expect(worldFootstepSurface('StarlightBeachScene', { x: 600, y: 1450 })).toBe('hoof-sand');
    expect(worldFootstepSurface('RaceScene', { x: 640, y: 420 })).toBeNull();
  });

  it('makes all ten Lookout chimes reachable using uniform draws without immediate repeats', () => {
    expect(LOOKOUT_CHIME_CUES).toHaveLength(10);
    expect(new Set(LOOKOUT_CHIME_CUES).size).toBe(10);
    for (const last of [null, ...LOOKOUT_CHIME_CUES]) {
      const eligible = LOOKOUT_CHIME_CUES.filter((cue) => cue !== last);
      const drawn = eligible.map((_, index) =>
        lookoutChimeCue(last, () => (index + 0.5) / eligible.length),
      );
      expect(drawn).toEqual(eligible);
      expect(drawn).not.toContain(last);
    }
  });

  it('uses wet hooves in traversable Brook water and leaves bridges dry', () => {
    expect(worldFootstepSurface('RainbowMeadowScene', { x: 3040, y: 1260 })).toBe('hoof-water');
    expect(worldFootstepSurface('RainbowMeadowScene', { x: 2965, y: 1132 })).toBe('hoof-stone');
    expect(worldFootstepSurface('CrystalBrookScene', { x: 1900, y: 1110 })).toBe('hoof-water');
    expect(worldFootstepSurface('CrystalBrookScene', { x: 2350, y: 1235 })).toBe('hoof-stone');
    expect(worldFootstepSurface('CrystalBrookScene', { x: 500, y: 1450 })).toBe('hoof-grass');
  });

  it('binds only exact optional local asset IDs and existing practical interaction targets', () => {
    const cues = [...HOOF_CUES, ...ENVIRONMENT_CUES];
    const fake = cues.map((cue) => ({
      id: `sfx:world/${cue}`,
      path: `/audio/sfx/world/${cue}.mp3`,
    }));
    expect(Object.keys(availableWorldSfxBindings(fake as never))).toEqual(cues);
    expect(availableWorldSfxBindings([])).toEqual({});
    expect(availableWorldSfxBindings([{ ...fake[0], path: '/wrong.mp3' }] as never)).toEqual({});
    expect(resolveInteractionSfxCue('interaction:village-life:fountain-splash')).toBe(
      'fountain-splash',
    );
    expect(resolveInteractionSfxCue('interaction:village-life:bench')).toBe('bench-sit');
    expect(resolveInteractionSfxCue('world-interaction:r6-5:village-chime')).toBe('village-chime');
    expect(resolveInteractionSfxCue('world-interaction:r6-5:village-playground-slide')).toBe(
      'playground-slide',
    );
    expect(resolveInteractionSfxCue('world-interaction:r6-5:village-playground-seesaw')).toBe(
      'playground-seesaw',
    );
    expect(
      resolveInteractionSfxCue('world-interaction:r6-5:village-playground-climbing-frame'),
    ).toBe('playground-climb');
    expect(resolveInteractionSfxCue('world-interaction:r6-5:meadow-puddle')).toBe(
      'fountain-splash',
    );
    expect(resolveInteractionSfxCue('world-interaction:r6-5:beach-driftwood-chime')).toBe(
      'village-chime',
    );
    expect(resolveInteractionSfxCue('world-interaction:r6-5:beach-tide-pool-peek')).toBeNull();
    expect(resolveInteractionSfxCue('interaction:meadow-depth:windmill-bell')).toBe('lookout-bell');
    expect(resolveInteractionSfxCue('interaction:brook-depth:singing-crystals')).toBe(
      'brook-crystal-tap',
    );
    expect(resolveInteractionSfxCue('interaction:grotto-note-bell')).toBe('crystal-note-bell');
  });

  it('reuses one cached clip per surface, does not overlap, and responds immediately to mute/volume', async () => {
    class Clip {
      static instances: Clip[] = [];
      public paused = true;
      public ended = false;
      public volume = 1;
      public preload = '';
      public currentTime = 0;
      public constructor(public src: string) {
        Clip.instances.push(this);
      }
      public play = vi.fn(async () => {
        this.paused = false;
      });
      public pause = vi.fn(() => {
        this.paused = true;
      });
    }
    vi.stubGlobal('Audio', Clip);
    try {
      const hoof = new HoofPlayback();
      hoof.play('/grass.mp3', 0.2);
      hoof.play('/stone.mp3', 0.2);
      expect(Clip.instances).toHaveLength(1);
      hoof.setVolume(0.1);
      expect(Clip.instances[0].volume).toBe(0.1);
      hoof.stop();
      expect(Clip.instances[0].paused).toBe(true);
      hoof.play('/grass.mp3', 0.3);
      expect(Clip.instances).toHaveLength(1);
      expect(Clip.instances[0].play).toHaveBeenCalledTimes(2);
      hoof.stop();
      hoof.play('/stone.mp3', 0.3);
      expect(Clip.instances).toHaveLength(2);
      hoof.stop();
      hoof.play('/wood.mp3', 0);
      expect(Clip.instances).toHaveLength(2);
      await Promise.resolve();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
