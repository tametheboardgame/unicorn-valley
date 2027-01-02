import { describe, expect, it, vi } from 'vitest';
import { ACTIVITY_SFX_CUES } from '../../content/activityAudioCues';
import { availableActivitySfxBindings } from '../../content/audioBindings';
import { advancePierPuck, createPierPuckMatch, PIER_PUCK_STEP } from '../minigames/PierPuckRules';
import {
  advanceBilliardRound,
  createBilliardRound,
  takeBilliardShot,
} from '../minigames/TidepoolBilliardsRules';
import { ActivityAudio } from './ActivityAudio';
import { AudioSettingsStore } from './AudioSettings';
import { VerticalSliceAudio } from './VerticalSliceAudio';

describe('activity sound feedback', () => {
  it('binds only exact authored activity catalogue IDs and paths', () => {
    const catalogue = ACTIVITY_SFX_CUES.map((cue) => ({
      id: `sfx:activities/${cue}`,
      path: `/audio/sfx/activities/${cue}.mp3`,
    }));
    expect(Object.keys(availableActivitySfxBindings(catalogue))).toEqual(ACTIVITY_SFX_CUES);
    expect(availableActivitySfxBindings([])).toEqual({});
    expect(
      availableActivitySfxBindings([
        { id: 'sfx:activities/table-tap', path: '/audio/sfx/world/race-jump.mp3' },
      ]),
    ).toEqual({});
  });
  it('limits simultaneous physical contacts without queuing or affecting next round', () => {
    const play = vi.fn();
    const audio = new ActivityAudio(play);
    for (const tick of [0, 8, 16, 119, 120, 240]) audio.contact(tick);
    expect(play.mock.calls).toEqual([['table-tap'], ['table-tap'], ['table-tap']]);
    audio.reset();
    audio.contact(240);
    expect(play).toHaveBeenCalledTimes(4);
  });
  it('returns an actual puck impact, not a serve tick or a goal', () => {
    const match = createPierPuckMatch(true);
    const aim = { x: 360, y: 330 };
    expect(advancePierPuck(match, PIER_PUCK_STEP, aim)).toBe(false);
    match.serveSeconds = 0;
    Object.assign(match.puck, { x: 13, y: 240, vx: -520, vy: 40 });
    expect(advancePierPuck(match, PIER_PUCK_STEP, aim)).toBe(true);
    expect(match.puck.vx).toBeGreaterThan(0);
    Object.assign(match.puck, { x: 360, y: 14, vx: 0, vy: -820 });
    expect(advancePierPuck(match, PIER_PUCK_STEP, aim)).toBe(false);
    expect(match.goals.player).toBe(1);
  });
  it('reports physical billiards impacts but never confuses an idle frame with a collision', () => {
    const round = createBilliardRound('Harbour');
    expect(advanceBilliardRound(round, 1 / 60)).toBe(false);
    expect(takeBilliardShot(round, -Math.PI / 2, 0.35)).toBe(true);
    let observed = false;
    for (let frame = 0; frame < 300 && round.moving; frame++)
      observed = advanceBilliardRound(round, 1 / 60) || observed;
    expect(observed).toBe(true);
    expect(round.remaining).toBe(2);
  });
  it('plays optional unique effects only on request and stops the owning local cues without stopping another action', async () => {
    const elements: ProbeAudio[] = [];
    class ProbeAudio extends EventTarget {
      public volume = 1;
      public paused = true;
      constructor(public readonly src: string) {
        super();
        elements.push(this);
      }
      public play(): Promise<void> {
        this.paused = false;
        return Promise.resolve();
      }
      public pause(): void {
        this.paused = true;
      }
    }
    vi.stubGlobal('Audio', ProbeAudio);
    try {
      const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
      audio.playOptionalActivitySfx('crystal-grow');
      audio.playOptionalActivitySfx('kart-skid');
      expect(elements.map((e) => e.src)).toEqual([
        '/audio/sfx/activities/crystal-grow.mp3',
        '/audio/sfx/activities/kart-skid.mp3',
      ]);
      audio.stopOptionalActivitySfx(['crystal-grow']);
      expect(elements[0].paused).toBe(true);
      expect(elements[1].paused).toBe(false);
      audio.updateSettings({ sfxEnabled: false });
      expect(elements[1].paused).toBe(true);
      audio.playOptionalActivitySfx('crystal-wash');
      expect(elements).toHaveLength(2);
      await Promise.resolve();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('applies the activity gain independently and stops existing effects when switched off', async () => {
    const elements: ProbeAudio[] = [];
    class ProbeAudio extends EventTarget {
      public volume = 1;
      public paused = true;
      constructor(public readonly src: string) {
        super();
        elements.push(this);
      }
      public play(): Promise<void> {
        this.paused = false;
        return Promise.resolve();
      }
      public pause(): void {
        this.paused = true;
      }
    }
    vi.stubGlobal('Audio', ProbeAudio);
    try {
      const audio = new VerticalSliceAudio(new AudioSettingsStore(null), () => null);
      audio.playSfx('table-tap');
      audio.playSfx('ui');
      audio.playSfx('race-jump');
      expect(elements.map((element) => element.src)).toEqual([
        '/audio/sfx/activities/table-tap.mp3',
        '/audio/sfx/ui-soft-chime.mp3',
        '/audio/sfx/world/race-jump.mp3',
      ]);
      expect(elements[0].volume).toBeCloseTo(0.62 * 0.9);
      expect(elements[1].volume).toBeCloseTo(0.62 * 0.68);
      expect(elements[2].volume).toBeCloseTo(0.62);
      audio.updateSettings({ masterVolume: 0.5, sfxVolume: 0.4 });
      expect(elements[0].volume).toBeCloseTo(0.5 * 0.4 * 0.9);
      expect(elements[1].volume).toBeCloseTo(0.5 * 0.4 * 0.68);
      expect(elements[2].volume).toBeCloseTo(0.5 * 0.4);
      audio.updateSettings({ sfxEnabled: false });
      expect(elements.every((element) => element.paused)).toBe(true);
      audio.playSfx('activity-success');
      expect(elements).toHaveLength(3);
      await Promise.resolve();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
