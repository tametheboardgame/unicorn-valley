import { expect, it } from 'vitest';
import { MoonbeamMatch, strokeLimit } from './MoonbeamMatch';

it.each([
  [2, 3, 'Player 1 wins!'],
  [strokeLimit, 1, 'Player 2 wins!'],
  [3, 3, 'It’s a tie!'],
] as const)('scores a complete match with %i and %i strokes per hole', (a, b, result) => {
  const match = new MoonbeamMatch();
  for (let i = 0; i < 6; i++) {
    expect(match.finished).toBe(false);
    expect([match.hole, match.player]).toEqual([i, 0]);
    match.record(a);
    expect([match.hole, match.player]).toEqual([i, 1]);
    expect(match.result).toBe('');
    match.record(b);
  }
  expect(match.finished).toBe(true);
  expect(match.result).toBe(result);
  expect(match.total(0)).toBe(6 * a);
  expect(match.total(1)).toBe(6 * b);
  expect(() => match.record(1)).toThrow();
  expect(new MoonbeamMatch().total(0)).toBe(0);
});
it('rejects invalid turns without handing over', () => {
  const match = new MoonbeamMatch();
  for (const score of [0, 1.5, strokeLimit + 1]) expect(() => match.record(score)).toThrow();
  expect(match.player).toBe(0);
});
