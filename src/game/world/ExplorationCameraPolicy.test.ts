import { describe, expect, it } from 'vitest';
import { GALLOP_LOOK_AHEAD_PX, stepExplorationCameraOffset } from './ExplorationCameraPolicy';

describe('exploration camera offset', () => {
  it('keeps walking centred regardless of speed', () => {
    expect(stepExplorationCameraOffset({ x: 0, y: 0 }, { x: 300, y: 0 }, false, 1, 16)).toEqual({
      x: 0,
      y: 0,
    });
  });

  it('bounds diagonal gallop lead in screen pixels even at a different zoom', () => {
    let offset = { x: 0, y: 0 };
    for (let frame = 0; frame < 120; frame++) {
      offset = stepExplorationCameraOffset(offset, { x: 900, y: 900 }, true, 0.8, 1000 / 60);
      expect(Math.hypot(offset.x, offset.y) * 0.8).toBeLessThanOrEqual(GALLOP_LOOK_AHEAD_PX + 1e-8);
    }
    expect(offset.x).toBeLessThan(0);
    expect(offset.y).toBeLessThan(0);
  });

  it('returns to centre after release and responds consistently at 30 and 60 Hz', () => {
    const run = (rate: number) => {
      let offset = { x: 0, y: 0 };
      for (let frame = 0; frame < rate; frame++) {
        offset = stepExplorationCameraOffset(offset, { x: 480, y: 0 }, true, 1, 1000 / rate);
      }
      return offset;
    };
    const sixty = run(60);
    expect(run(30).x).toBeCloseTo(sixty.x, 8);
    expect(sixty.x).toBeCloseTo(-GALLOP_LOOK_AHEAD_PX, 1);
    let offset = sixty;
    for (let frame = 0; frame < 60; frame++) {
      offset = stepExplorationCameraOffset(offset, { x: 0, y: 0 }, false, 1, 1000 / 60);
    }
    expect(Math.abs(offset.x)).toBeLessThan(0.01);
  });
});
