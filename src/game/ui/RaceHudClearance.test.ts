import { expect, test } from 'vitest';
import { raceHudClearance } from './RaceHudClearance';

test('allows for letterboxing and live control height in the Grand Final', () => {
  expect(raceHudClearance(18, 60)).toBe(50);
  expect(raceHudClearance(0, 60)).toBe(68);
  expect(raceHudClearance(0, 84)).toBe(92);
  expect(raceHudClearance(90, 60)).toBe(0);
  expect(raceHudClearance(0)).toBe(0);
});
