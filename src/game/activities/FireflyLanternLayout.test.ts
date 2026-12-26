import { it, expect } from 'vitest';
import { lanternLayout } from './FireflyLanternLayout';
it.each([
  [320, 568],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [820, 820],
])('keeps all four lantern patterns reachable at %ix%i', (w, h) => {
  const grid = lanternLayout(w, h);
  expect(grid.button / grid.unit).toBeGreaterThanOrEqual(48);
  expect(grid.minHit / grid.unit).toBeGreaterThanOrEqual(48);
  const loops = new Set<string>();
  for (let v = 0; v < 4; v++) {
    const points = Array.from({ length: 8 }, (_, i) => grid.field(i, v));
    expect(new Set(points.map((p) => JSON.stringify(p))).size).toBe(8);
    loops.add(JSON.stringify(points));
    for (const p of points) {
      expect(p.x).toBeGreaterThan(65);
      expect(p.x).toBeLessThan(grid.width - 65);
      expect(p.y).toBeGreaterThan(grid.band + 72);
      expect(p.y).toBeLessThan(grid.bottom - 60);
    }
  }
  expect(loops.size).toBe(4);
});
