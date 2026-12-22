import { expect, it } from 'vitest';
import { CELL, COLS, ROWS, makePicture, PICTURES } from './CoralPictureHunt';

it('keeps every requested object unique and inside a separate touch area as the beach fills up', () => {
  expect(PICTURES).toHaveLength(10);
  for (const level of PICTURES.keys()) {
    for (const fixed of [0, 0.51, 0.9999]) {
      const { items, targets } = makePicture(level, () => fixed);
      expect(items).toHaveLength(16 + level * 6);
      expect(targets).toHaveLength(4 + Math.floor(level / 2));
      expect(new Set(items.map((o) => o.cell)).size).toBe(items.length);
      for (const { size, cell, dx, dy } of items) {
        expect(cell).toBeGreaterThanOrEqual(0);
        expect(cell).toBeLessThan(COLS * ROWS);
        expect(Math.max(Math.abs(dx), Math.abs(dy)) + size / 2).toBeLessThan(CELL / 2);
      }
      for (const [index, target] of targets.entries()) {
        expect(items.filter((o) => o.icon === target).map((o) => o.target)).toEqual([index]);
      }
    }
  }
});
