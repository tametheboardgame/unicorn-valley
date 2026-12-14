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

it.each([2, 3, 4, 5, 6, 7, 8, 9, 10])('rotates all %i players on every green', (count) => {
  const m = new MoonbeamMatch(count);
  for (let hole = 0; hole < 6; hole++) {
    for (let i = 0; i < count; i++) {
      expect([m.player, m.hole, m.finished]).toEqual([i, hole, false]);
      m.record(i === count - 1 ? 1 : 3);
    }
  }
  expect(m.result).toBe(`Player ${count} wins!`);
  expect(m.cards.every((row) => row.length === 6)).toBe(true);
  expect(m.total(count - 1)).toBe(6);
  expect(() => m.record(1)).toThrow();
});
it('recognises a tie for first without including the other players', () => {
  const m = new MoonbeamMatch(10);
  for (let i = 0; i < 60; i++) m.record([2, 6, 9].includes(i % 10) ? 1 : 2);
  expect(m.winners).toEqual([3, 7, 10]);
  expect(m.result).toBe('It’s a tie!');
});
it('rejects invalid player counts', () => {
  for (const n of [1, 2.5, 11, NaN]) expect(() => new MoonbeamMatch(n)).toThrow();
});
