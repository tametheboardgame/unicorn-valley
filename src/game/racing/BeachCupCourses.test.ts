import { describe, expect, it } from 'vitest';
import {
  BEACH_CUP_LAND_COURSES,
  BEACH_CUP_SURF_COURSES,
  sampleSurfWaveHeight,
} from './BeachCupCourses';
import { validateRaceCourse } from './RaceCourse';

describe('Starlight Beach Cup authoring', () => {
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
      expect(validateRaceCourse({ ...course, obstacles: [] })).toEqual([]);
      expect(course.surface).toBe('surf');
      const ids = new Set<string>();
      for (const wave of course.waves) {
        expect(ids.has(wave.id)).toBe(false);
        ids.add(wave.id);
        expect(wave.width).toBeGreaterThan(0);
        expect(wave.progress - wave.width / 2).toBeGreaterThan(0);
        expect(wave.progress + wave.width / 2).toBeLessThan(course.length);
        expect(wave.profile.periodSeconds).toBeGreaterThan(0);
        expect(wave.profile.minHeight).toBeGreaterThanOrEqual(0);
        expect(wave.profile.maxHeight).toBeGreaterThan(wave.profile.minHeight);
        expect(wave.profile.maxHeight).toBeLessThanOrEqual(104);
      }
    }
    expect(BEACH_CUP_SURF_COURSES[1].waves.length).toBeGreaterThan(
      BEACH_CUP_SURF_COURSES[0].waves.length,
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
});
