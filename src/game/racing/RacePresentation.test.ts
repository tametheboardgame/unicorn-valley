import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { PETAL_PARADE_RACE_ID } from '../../content/r65RaceExpansion';
import { raceIncline, raceRise } from './RaceTerrain';
import { CRYSTAL_CASCADE_PRISM_CURRENT_SHORTCUT as prism } from './RaceShortcut';
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { REGULAR_RACE_COURSES } from './RaceCourse';
import { GAME_WIDTH } from '../config/gameConstants';
import { describe, expect, it } from 'vitest';
import {
  landscapeWidth,
  raceLandscape,
  RACE_COUNTDOWN_INTERVAL_MS,
  resolveRaceCountdown,
} from './RacePresentation';

describe('resolveRaceCountdown', () => {
  it('moves through 3, 2, 1 and GO before the race is released', () => {
    expect(resolveRaceCountdown(0)).toEqual({ cue: '3', cueIndex: 0, readyToRace: false });
    expect(resolveRaceCountdown(RACE_COUNTDOWN_INTERVAL_MS)).toEqual({
      cue: '2',
      cueIndex: 1,
      readyToRace: false,
    });
    expect(resolveRaceCountdown(RACE_COUNTDOWN_INTERVAL_MS * 2)).toEqual({
      cue: '1',
      cueIndex: 2,
      readyToRace: false,
    });
    expect(resolveRaceCountdown(RACE_COUNTDOWN_INTERVAL_MS * 3)).toEqual({
      cue: 'GO!',
      cueIndex: 3,
      readyToRace: true,
    });
  });

  it('clamps negative and very large elapsed times safely', () => {
    expect(resolveRaceCountdown(-500).cue).toBe('3');
    expect(resolveRaceCountdown(60_000)).toEqual({ cue: 'GO!', cueIndex: 3, readyToRace: true });
  });
});

describe('regional race views', () => {
  it('covers the full camera range of twelve regular events and the first run', () => {
    const seen = new Set<string>();
    for (const course of REGULAR_RACE_COURSES) {
      seen.add(raceLandscape(course.id));
      const width = course.length + 760;
      expect(landscapeWidth(width) - 0.12 * (width - GAME_WIDTH)).toBeGreaterThan(GAME_WIDTH);
    }
    expect(seen).toEqual(new Set(['meadow', 'woods', 'brook', 'shore']));
    expect(raceLandscape(NOVA_TUTORIAL_RACE_ID)).toBe('meadow');
  });
});

describe('course elevation', () => {
  it('rolls only Petal Parade and Crystal Cascade between a level start and finish', () => {
    const peaks = new Map<string, number>([
      [PETAL_PARADE_RACE_ID, 63],
      [CRYSTAL_CASCADE_RACE_ID, 88],
    ]);
    for (const { id, length } of [
      ...REGULAR_RACE_COURSES,
      { id: NOVA_TUTORIAL_RACE_ID, length: 3600 },
    ]) {
      const samples = Array.from({ length: length + 1 }, (_, x) => raceRise(id, x));
      expect(Math.max(...samples), id).toBe(peaks.get(id) ?? 0);
      expect(Math.min(...samples), id).toBeGreaterThanOrEqual(peaks.has(id) ? -12 : 0);
      expect(samples.slice(0, 201).every((y) => y === 0)).toBe(true);
      expect(samples.slice(-81).every((y) => y === 0)).toBe(true);
      expect(samples.every((y, x) => Math.abs(y - raceRise(id, x - 1)) < 0.31)).toBe(true);
      expect(raceRise(id, length + 1)).toBe(0);
    }
  });

  it('keeps both ends of every Prism Current jump at the same height', () => {
    const id = CRYSTAL_CASCADE_RACE_ID;
    expect(raceIncline(id, 400)).toBeLessThan(0);
    expect(raceIncline(id, 900)).toBeGreaterThan(0);
    for (let x = prism.entryStartProgress; x <= prism.entryEndProgress; x++) {
      expect(raceRise(id, x)).toBe(65);
      expect(raceRise(id, x + prism.progressSkip)).toBe(65);
    }
  });
});
