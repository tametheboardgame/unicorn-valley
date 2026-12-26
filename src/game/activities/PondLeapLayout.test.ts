import { describe, expect, it } from 'vitest';
import { pondLayout } from './PondLeapLayout';
import { POND_LEAP_COURSES } from './PondLeapRules';

describe('Rainbow Pond touch layout', () => {
  it.each([
    [1280, 720],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [844, 390],
    [320, 568],
    [568, 320],
  ])('keeps all courses playable at %i × %i', (w, h) => {
    for (const course of Object.values(POND_LEAP_COURSES)) {
      const {
        width,
        height,
        optionsX,
        side,
        unit,
        button,
        header,
        footer,
        points,
        size,
        meterY,
        tall,
      } = pondLayout(w, h, course);
      expect(width * height).toBeLessThanOrEqual(1280 * 720);
      expect(optionsX + side / 2).toBeLessThanOrEqual(width - unit * 122);
      expect(button / unit).toBeGreaterThanOrEqual(48);
      expect(side / unit).toBeGreaterThanOrEqual(48);
      expect(optionsX - side / 2).toBeGreaterThan(side + 14);
      for (const { x, y } of points) {
        expect(x - 86 * size).toBeGreaterThan(0);
        expect(x + 86 * size).toBeLessThan(width);
        expect(y - 92 * size).toBeGreaterThan(header - 30);
        expect(y + 43 * size).toBeLessThan(footer + 5);
      }
      expect(meterY - 28).toBeGreaterThan(footer + 40);
      if (tall) expect(footer + 171).toBeLessThan(height - button - 29);
    }
  });
});
