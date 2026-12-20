import { describe, expect, it } from 'vitest';
import { arcadeLayout, billiardLayout } from './ArcadeLayout';
import { BILLIARD_POCKETS, BILLIARD_TABLE, createBilliardRound } from './TidepoolBilliardsRules';

describe.each([
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [1024, 1024],
  [1180, 820],
  [844, 390],
  [390, 844],
  [360, 800],
  [915, 412],
  [1920, 1080],
])('arcade surface at %i × %i', (width, height) => {
  const v = arcadeLayout(width, height);
  const { map, unmap, scale, slider } = billiardLayout(v);
  it('uses the viewport and preserves the play and control budgets', () => {
    expect(v.width * v.height).toBeLessThanOrEqual(1280 * 720);
    expect(Math.abs(v.width - width * v.unit)).toBeLessThan(1);
    expect(Math.abs(v.height - height * v.unit)).toBeLessThan(1);
    expect(v.touch / v.unit).toBeGreaterThanOrEqual(44);
    expect(slider.x - slider.width / 2).toBeGreaterThan(v.margin);
    expect(slider.x + slider.width / 2).toBeLessThan(v.width - v.margin);
    for (const power of [0, 0.01, 0.25, 0.57, 0.99, 1]) {
      const p = slider.at(power);
      expect(slider.power(p.x, p.y)).toBeCloseTo(power, 6);
    }
    expect(slider.y + slider.height / 2).toBeLessThanOrEqual(v.height - v.footer);
    expect(scale).toBeGreaterThan(0);
  });
  it('keeps all six pockets clear of the power control and maps touches back to the cloth', () => {
    for (const point of [...BILLIARD_POCKETS, ...createBilliardRound().balls]) {
      const { x, y } = map(point.x, point.y);
      expect(x - 27 * scale).toBeGreaterThan(v.margin);
      expect(x + 27 * scale).toBeLessThan(v.width - v.margin);
      expect(y - 27 * scale).toBeGreaterThan(v.header);
      if (slider.vertical) expect(x + 27 * scale).toBeLessThan(slider.x - slider.width / 2);
      else expect(y + 27 * scale).toBeLessThan(slider.y - slider.height / 2);
      expect(unmap(x, y).x).toBeCloseTo(point.x, 6);
      expect(unmap(x, y).y).toBeCloseTo(point.y, 6);
    }
    const origin = map(0, 0),
      end = map(BILLIARD_TABLE.width, 0),
      side = map(0, BILLIARD_TABLE.height);
    const span = (p: typeof origin) => Math.hypot(p.x - origin.x, p.y - origin.y);
    expect(span(end) / span(side)).toBeCloseTo(BILLIARD_TABLE.width / BILLIARD_TABLE.height);
    if (v.tall) expect(end.y).toBeLessThan(origin.y);
    else expect(end.x).toBeGreaterThan(origin.x);
  });
});
