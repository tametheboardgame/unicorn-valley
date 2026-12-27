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
