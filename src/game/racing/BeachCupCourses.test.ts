import { describe, expect, it } from 'vitest';
import {
  BEACH_CUP_LAND_COURSES,
  BEACH_CUP_SURF_COURSES,
  sampleSurfWaveHeight,
} from './BeachCupCourses';
import { isBeachCupPlaytest } from '../world/StarlightBeachLocation';
import { validateRaceCourse } from './RaceCourse';
import { createRaceMovementState } from './RaceMovement';
import { createRaceRunState, stepRaceRun, type RaceRunState } from './RaceRun';

describe('Starlight Beach Cup authoring', () => {
  it('permits the temporary shortcut only on explicit Cloudflare preview URLs', () => {
    const search = '?scene=beach-race-hub&diagnostics=1';
    const hostname = '96425772.unicorn-valley.pages.dev';
    expect(isBeachCupPlaytest({ hostname, search })).toBe(true);
    expect(isBeachCupPlaytest({ hostname: 'unicorn-valley.pages.dev', search })).toBe(false);
    expect(isBeachCupPlaytest({ hostname, search: '?scene=beach-race-hub' })).toBe(false);
    expect(isBeachCupPlaytest({ hostname, search: '?scene=beach&diagnostics=1' })).toBe(false);
    expect(isBeachCupPlaytest({ hostname: 'other.example', search })).toBe(false);
  });

  it('retains Shoreline Surge and authors exactly two land and two surf races', () => {
    expect(BEACH_CUP_LAND_COURSES.map(({ name }) => name)).toEqual([
      'Shoreline Surge',
      'Star Dunes Dash',
    ]);
    expect(BEACH_CUP_SURF_COURSES.map(({ name }) => name)).toEqual([
      'Tide Pool Surf',
      'Moonlit Point Surf',
    ]);
    expect(
      new Set([...BEACH_CUP_LAND_COURSES, ...BEACH_CUP_SURF_COURSES].map(({ id }) => id)).size,
    ).toBe(4);
    for (const course of BEACH_CUP_LAND_COURSES) {
      expect(validateRaceCourse(course)).toEqual([]);
    }
  });

  it('keeps each wave inside its course and uses positive, reachable crest heights', () => {
    for (const course of BEACH_CUP_SURF_COURSES) {
      expect(validateRaceCourse(course)).toEqual([]);
      expect(course.surface).toBe('surf');
      const ids = new Set<string>();
      for (const wave of course.obstacles) {
        expect(ids.has(wave.id)).toBe(false);
        ids.add(wave.id);
        expect(wave.width).toBeGreaterThan(0);
        expect(wave.progress - wave.width / 2).toBeGreaterThan(0);
        expect(wave.progress + wave.width / 2).toBeLessThan(course.length);
        expect(wave.waveProfile.periodSeconds).toBeGreaterThan(0);
        expect(wave.waveProfile.minHeight).toBeGreaterThanOrEqual(0);
        expect(wave.waveProfile.maxHeight).toBeGreaterThan(wave.waveProfile.minHeight);
        expect(wave.waveProfile.maxHeight).toBeLessThanOrEqual(104);
      }
    }
    expect(BEACH_CUP_SURF_COURSES[1].obstacles.length).toBeGreaterThan(
      BEACH_CUP_SURF_COURSES[0].obstacles.length,
    );
  });

  it('samples an actual rising and falling crest using one deterministic clock', () => {
    const profile = { minHeight: 20, maxHeight: 80, periodSeconds: 4, phaseSeconds: 0 };
    expect(sampleSurfWaveHeight(profile, 0)).toBeCloseTo(20);
    expect(sampleSurfWaveHeight(profile, 1)).toBeCloseTo(50);
    expect(sampleSurfWaveHeight(profile, 2)).toBeCloseTo(80);
    expect(sampleSurfWaveHeight(profile, 3)).toBeCloseTo(50);
    expect(sampleSurfWaveHeight(profile, 4)).toBeCloseTo(20);
    expect(sampleSurfWaveHeight({ ...profile, phaseSeconds: 2 }, 0)).toBeCloseTo(80);
  });

  it('uses the current simulated crest for collision rather than a static maximum', () => {
    const course = BEACH_CUP_SURF_COURSES[0];
    const first = course.obstacles[0];
    const nearWave = (surfElapsedSeconds: number): RaceRunState => ({
      ...createRaceRunState(),
      surfElapsedSeconds,
      movement: {
        ...createRaceMovementState(),
        progress: first.progress - first.width / 2 - 1,
        jumpOffset: -40,
        grounded: false,
      },
    });
    const low = stepRaceRun(nearWave(0), course, 0.01, false);
    const high = stepRaceRun(nearWave(first.waveProfile.periodSeconds / 2), course, 0.01, false);
    expect(low.state.hitObstacleIds).not.toContain(first.id);
    expect(high.state.hitObstacleIds).toContain(first.id);
    expect(high.state.slowdownRemaining).toBeGreaterThan(0);
    expect(high.state.movement.finished).toBe(false);
    expect(low.state.surfElapsedSeconds).toBeCloseTo(0.01);
  });

  it('does not advance the wave clock beyond the clamped simulation frame', () => {
    const course = BEACH_CUP_SURF_COURSES[0];
    const initial = createRaceRunState();
    const next = stepRaceRun(initial, course, 10, false);
    expect(next.state.surfElapsedSeconds).toBeCloseTo(0.05);
    expect(
      stepRaceRun(initial, BEACH_CUP_LAND_COURSES[0], 0.05, false).state.surfElapsedSeconds,
    ).toBeUndefined();
  });
});
