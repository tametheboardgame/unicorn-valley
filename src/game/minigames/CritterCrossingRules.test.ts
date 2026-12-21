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

import { crossingLevels, levelNames } from './CritterCrossingLevels';
import { type Bridge, LEVEL_COUNT, reachesHome } from './CritterCrossingRules';

it('keeps the original six trips and ten distinct levels', () => {
  expect(crossingLevels).toHaveLength(LEVEL_COUNT);
  expect(crossingLevels[0]).toEqual(crossings);
  expect(new Set(levelNames).size).toBe(10);
  expect(new Set(crossingLevels.flat().map((t) => JSON.stringify(t))).size).toBe(60);
});

for (const [index, trips] of crossingLevels.entries()) {
  it('checks every layout for level ' + (index + 1) + ' and enforces its difficulty', () => {
    expect(trips).toHaveLength(6);
    expect(trips.map((t) => t.friend).sort()).toEqual([0, 0, 1, 1, 2, 2]);
    const rows = [3, 4, 4, 5, 5, 6, 6, 7, 7, 8][index];
    const stars = [0, 1, 2, 2, 3, 3, 4, 4, 5, 6][index];
    for (const puzzle of trips) {
      expect(puzzle.bridges).toHaveLength(rows);
      expect(puzzle.stars?.filter((lane) => lane >= 0).length ?? 0).toBe(stars);
      let minimum = Infinity;
      const tryLayout = (bridges: Bridge[], cost: number) => {
        if (bridges.length === rows) {
          const route = crossingRoute(puzzle.start, bridges);
          if (reachesHome(puzzle, route)) minimum = Math.min(minimum, cost);
          return;
        }
        for (const b of [-1, 0, 1] as const)
          tryLayout([...bridges, b], cost + Number(puzzle.bridges[bridges.length] !== b));
      };
      tryLayout([], 0);
      expect(minimum).toBeGreaterThan(0);
      expect(minimum).toBeLessThanOrEqual(rows);
      if (index > 0) expect(minimum).toBe(2 + Math.floor((index - 1) / 2));
    }
  });
}
it('requires a star even if the correct den is reached', () => {
  const puzzle = crossingLevels[1][0];
  expect(reachesHome(puzzle, [2, 1, 0, 0, 0])).toBe(false);
  expect(reachesHome(puzzle, [2, 2, 2, 1, 0])).toBe(true);
});
