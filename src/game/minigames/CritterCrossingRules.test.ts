import { expect, it } from 'vitest';
import { crossings, crossingRoute } from './CritterCrossingRules';

it('requires a change and has a solution for each friend on every trip', () => {
  for (const { start, friend, bridges } of crossings) {
    expect(crossingRoute(start, bridges).at(-1)).not.toBe(friend);
    const ends = new Set<number>();
    const choices = [-1, 0, 1] as const;
    for (const a of choices)
      for (const b of choices)
        for (const c of choices) ends.add(crossingRoute(start, [a, b, c])[3]);
    expect(ends).toContain(friend);
  }
  expect(new Set(crossings.map((t) => t.friend)).size).toBe(3);
});
it('crosses in both directions without taking a bridge twice', () => {
  expect(crossingRoute(2, [1, 0, 0])).toEqual([2, 1, 0, 1]);
  expect(crossingRoute(0, [-1, 1, 0])).toEqual([0, 0, 0, 1]);
});
