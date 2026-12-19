import { describe, expect, it } from 'vitest';
import { bloomAt, bloomDelay } from './MoonflowerCycle';

describe('Moonflower Glade', () => {
  it('holds each shape for 24 seconds, then blends into the next over six', () => {
    for (const [i, from] of ['A', 'B', 'C'].entries()) {
      const to = ['B', 'C', 'A'][i];
      expect(bloomAt(i * 30 + 24, 0)).toEqual({ from, to, blend: 0 });
      expect(bloomAt(i * 30 + 27, 0)).toEqual({ from, to, blend: 0.5 });
      expect(bloomAt(i * 30 + 30, 0).from).toBe(to);
    }
  });
  it('sweeps east with stable variation and no drift after ten thousand cycles', () => {
    const west = bloomDelay(1950, 0);
    const east = bloomDelay(2520, 30);
    expect(east - west).toBeGreaterThanOrEqual(29);
    expect(east - west).toBeLessThanOrEqual(35);
    expect(bloomDelay(2200, 1)).not.toBe(bloomDelay(2200, 2));
    for (const delay of [west, east]) {
      expect(bloomAt(0, delay)).toEqual(bloomAt(900000, delay));
      expect(bloomAt(27 + delay, delay).blend).toBeCloseTo(0.5);
    }
  });
});
