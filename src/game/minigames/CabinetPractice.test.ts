import { describe, expect, it } from 'vitest';
import { CLAW_TOYS, clawAttempt, clawSlipChance, findClawToy, trioTarget } from './CloudClawRules';
import {
  pearlRingX,
  pitchTarget,
  PEARL_COURSES,
  PEARLS_PER_ROUND,
  scorePearlPitch,
} from './PearlPitchRules';
import {
  REEL_CABINETS,
  matchingReelRows,
  practiceReelGuide,
  reelWindow,
} from './StarlightReelsRules';

describe('Practice settings use the cabinet scoring boundaries', () => {
  it('keeps Classic on its exact path and every pitch inside the aim rail', () => {
    const cross = new Set<number>();
    for (let i = 0; i < PEARLS_PER_ROUND; i++) {
      cross.add(pitchTarget('Cross tide', 0, i));
      for (let t = 0; t < 8100; t += 77) {
        if (i < 3) expect(pitchTarget('Calm', t, i)).toBe(pitchTarget('Calm', 0, i));
        expect(pitchTarget('Classic', t, i)).toBe(pearlRingX(t));
        for (const course of PEARL_COURSES) {
          const x = pitchTarget(course, t, i);
          expect(x).toBeGreaterThanOrEqual(222);
          expect(x).toBeLessThanOrEqual(1058);
          expect(scorePearlPitch(x, x)).toBe(2);
          expect(scorePearlPitch(x + 52, x)).toBe(1);
          expect(scorePearlPitch(x - 90, x)).toBe(0);
        }
      }
    }
    expect(cross.size).toBe(PEARLS_PER_ROUND);
    expect(pitchTarget('Calm', 1000, 4)).not.toBe(pitchTarget('Calm', 0, 4));
  });
  it('keeps the real slip risk and grip bounds even if a plush has moved', () => {
    const moved = CLAW_TOYS.map(({ x }) => ({ x: x + 12 }));
    const caught = new Set([1]);
    for (let x = 289; x <= 949; x += 3) {
      const expected = findClawToy(
        x,
        caught,
        moved.map(({ x }, i) => ({ x, radius: CLAW_TOYS[i].radius })),
      );
      const actual = clawAttempt('Classic', x, -271, caught, moved, 0, 0);
      expect(actual.picked).toBe(expected);
      expect(actual.slipChance).toBe(
        expected === -1
          ? 0
          : clawSlipChance(x, -271, { x: moved[expected].x, radius: CLAW_TOYS[expected].radius }),
      );
    }
  });
  it('offers a steady grab on each shape, never repeats caught toys and changes the Trio order', () => {
    const first = new Set<string>();
    for (let round = 0; round < 3; round++) {
      const caught = new Set<number>();
      first.add(trioTarget(0, round));
      for (let turn = 0; turn < 3; turn++) {
        const shape = trioTarget(turn, round);
        const target = CLAW_TOYS.findIndex((t) => t.shape === shape);
        const wrong = CLAW_TOYS.find((t) => t.shape !== shape);
        if (!wrong) throw new Error('Trio needs more than one shape');
        const grab = (x: number) => clawAttempt('Trio', x, 0, caught, CLAW_TOYS, turn, round);
        expect(grab(CLAW_TOYS[target].x)).toEqual({
          picked: target,
          wrongShape: false,
          slipChance: 0,
        });
        expect(clawAttempt('Trio', wrong.x, 0, new Set(), CLAW_TOYS, turn, round)).toMatchObject({
          picked: -1,
          wrongShape: true,
        });
        expect(
          clawAttempt('Steady', CLAW_TOYS[target].x, 0, caught, CLAW_TOYS, turn, round),
        ).toMatchObject({ picked: target, slipChance: 0 });
        caught.add(target);
        expect(grab(CLAW_TOYS[target].x).picked).toBe(-1);
      }
      expect(caught.size).toBe(3);
    }
    expect(first.size).toBe(3);
  });
  it('shows only possible rows and never settles a pair as a triple', () => {
    const a = [1, 2, 0],
      b = [1, 0, 0],
      c = [1, 2, 3];
    expect(matchingReelRows([a, b])).toEqual([]);
    expect(practiceReelGuide('easy', [a], b)).toEqual([0, 2]);
    expect(practiceReelGuide('medium', [a], b)).toEqual([]);
    expect(practiceReelGuide('medium', [a, b], c)).toEqual([0, 2]);
    expect(practiceReelGuide('hard', [a, b], c)).toEqual([]);
    for (const { stepMs } of REEL_CABINETS) {
      const last = [0, 1, 2, 3, 4, 5].map((i) => reelWindow(i * (stepMs - 110), 2, stepMs));
      for (const window of last)
        expect(practiceReelGuide('easy', [a, b], window)).toEqual(matchingReelRows([a, b, window]));
      for (let i = 0; i < 6; i++) {
        const first = reelWindow(i * stepMs, 0, stepMs);
        const second = reelWindow(((i + 4) % 6) * (stepMs - 55), 1, stepMs);
        expect(matchingReelRows([first, second, last[(i + 2) % 6]])).toEqual([0, 1, 2]);
      }
    }
  });
});
