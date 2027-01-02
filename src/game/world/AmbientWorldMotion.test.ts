import { describe, expect, it } from 'vitest';
import { ambientMotionInView, butterflyMotionPose, fountainWaterPose } from './AmbientWorldMotion';

describe('bounded ambient world motion', () => {
  it('culls decorations outside the visible world rectangle, including zero-width boundary contact', () => {
    const bounds = { left: 120, top: 120, right: 220, bottom: 220 };
    expect(ambientMotionInView(bounds, { left: 0, top: 0, right: 120, bottom: 150 })).toBe(true);
    expect(ambientMotionInView(bounds, { left: 230, top: 0, right: 500, bottom: 500 })).toBe(false);
  });

  it('varies wing and position without leaving a tight anchor bound', () => {
    for (let i = 0; i < 5; i++) {
      const frames = Array.from({ length: 120 }, (_, t) => butterflyMotionPose(t / 10, i));
      expect(new Set(frames.map((p) => p.x)).size).toBeGreaterThan(100);
      expect(
        frames.every(
          (p) => Math.abs(p.x) <= 28 && Math.abs(p.y) <= 18 && p.wing >= 0.76 && p.wing <= 1,
        ),
      ).toBe(true);
    }
  });

  it('animates falling highlights and fading basin ripples only inside the painted flow', () => {
    for (let index = 0; index < 6; index++) {
      const frames = Array.from({ length: 70 }, (_, t) => fountainWaterPose(t / 10, index));
      expect(new Set(frames.map((p) => p.y)).size).toBeGreaterThan(10);
      expect(
        frames.every(
          (p) =>
            p.y >= -55 &&
            p.y <= 10 &&
            p.alpha >= 0 &&
            p.alpha <= 1 &&
            p.rippleScale >= 0.35 &&
            p.rippleScale <= 1.25,
        ),
      ).toBe(true);
    }
  });
});
