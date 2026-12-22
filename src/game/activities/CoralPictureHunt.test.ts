import { expect, it } from 'vitest';
import { WIDTH, HEIGHT, hitSize, makePicture, PICTURES } from './CoralPictureHunt';

it('keeps every find inside its own panorama and reachable on a touch screen', () => {
  expect(PICTURES).toHaveLength(10);
  for (const level of PICTURES.keys()) {
    const picture = makePicture(level, () => 0);
    const replay = makePicture(level, () => 0.9999);
    expect(picture.targets).not.toEqual(replay.targets);
    expect(picture.targets).toHaveLength(4 + Math.floor(level / 2));
    expect(new Set(picture.items.map((o) => o.label)).size).toBe(picture.items.length);
    for (const item of picture.items) {
      expect(item.x).toBeGreaterThan(0);
      expect(item.x).toBeLessThan(WIDTH);
      expect(item.y).toBeGreaterThan(0);
      expect(item.y).toBeLessThan(HEIGHT);
      expect(hitSize(item.size) * 0.7).toBeGreaterThanOrEqual(54);
      for (const other of picture.items) {
        if (item === other) continue;
        expect(Math.max(Math.abs(other.x - item.x), Math.abs(other.y - item.y))).toBeGreaterThan(
          hitSize(other.size) / 2,
        );
      }
    }
  }
});
