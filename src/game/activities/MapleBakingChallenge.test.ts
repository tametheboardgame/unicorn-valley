import { describe, expect, it } from 'vitest';
import { advanceIcing, BAKING_CHALLENGES, BAKING_LEVELS, bakingTip } from './MapleBakingChallenge';
import { judgeMapleCake } from './MapleBakingActivity';
describe('Maple’s accessible and precision bakes', () => {
  it.each(BAKING_LEVELS)(
    'keeps the trace continuous across lifts and rejects a finish tap on %s',
    (level) => {
      expect(advanceIcing(0, 1, 0, level)).toBeNull();
      expect(advanceIcing(0.8, 0.4, 0, level)).toBeNull();
      expect(advanceIcing(0.8, 0.8, 0, level)).toBeNull();
      let current = 0;
      for (let n = 1; n <= 20; n++) {
        const p = advanceIcing(current, n / 20, 0, level);
        expect(p?.quality).toBe(1);
        current = p?.progress ?? -1;
      }
      expect(current).toBe(1);
    },
  );
  it('changes gesture complexity and drop precision, leaving Classic intact', () => {
    expect(BAKING_LEVELS.map((l) => BAKING_CHALLENGES[l].turns)).toEqual([1, 2, 3]);
    expect(BAKING_LEVELS.map((l) => BAKING_CHALLENGES[l].waves)).toEqual([3, 5, 7]);
    expect(BAKING_LEVELS.map((l) => BAKING_CHALLENGES[l].dropX)).toEqual([150, 132, 60]);
    expect(advanceIcing(0, 0.1, 55, 'Guided')!.quality).toBeGreaterThan(
      advanceIcing(0, 0.1, 55, 'Expert')!.quality,
    );
  });
  it('coaches the actual weakest station and preserves all three original payouts', () => {
    const scores = { ingredients: 94, stacking: 92, icing: 100, mixing: 46 };
    expect(bakingTip(scores)).toContain('ring');
    expect(bakingTip({ ...scores, icing: 0 })).toContain('bead');
    expect(
      [54, 55, 79, 80].map(
        (n) => judgeMapleCake({ ingredients: n, stacking: n, mixing: n, icing: n }).shimmerPayout,
      ),
    ).toEqual([1, 2, 2, 3]);
  });
});
