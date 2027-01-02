import { describe, expect, it } from 'vitest';
import { frames } from '../../../public/art/moonflower/interior.json';
import { createDefaultSave } from '../save/createDefaultSave';
import { cottageFrames } from './CottageArt';
import { COTTAGE_DECORATION_PROFILES } from './CottageDecorationCatalogue';
import { COTTAGE_PALETTES } from './CottageFurnitureVariantCatalogue';

describe('Moonflower Cottage paintings', () => {
  it('can show every decoration and furniture finish, including the occupied table', () => {
    const required = new Set(Object.keys(COTTAGE_DECORATION_PROFILES));
    const style = createDefaultSave('2026-01-01T00:00:00.000Z').home.style;
    for (const [key, palette] of Object.entries(COTTAGE_PALETTES)) {
      for (const finish of Object.keys(palette)) {
        const furnitureVariants = { ...style.furnitureVariants, [key]: finish };
        const pictures = cottageFrames({ ...style, furnitureVariants });
        for (const name of Object.values(pictures)) required.add(name);
        if (key === 'teaSet') required.add(`clear-${finish}`);
      }
    }
    expect([...required].filter((id) => !Object.hasOwn(frames, id))).toEqual([]);
  });

  it('leaves a sampling margin between untrimmed frames', () => {
    const entries = Object.entries(frames);
    for (const [index, [name, { frame: a, sourceSize }]] of entries.entries()) {
      expect(sourceSize).toEqual({ w: a.w, h: a.h });
      expect(Math.min(a.w, a.h)).toBeGreaterThan(0);
      expect(Math.min(a.x, a.y)).toBeGreaterThanOrEqual(2);
      expect(Math.max(a.x + a.w, a.y + a.h)).toBeLessThanOrEqual(2046);
      const neighbours = entries
        .slice(index + 1)
        .filter(
          ([, { frame: b }]) =>
            a.x < b.x + b.w + 4 &&
            b.x < a.x + a.w + 4 &&
            a.y < b.y + b.h + 4 &&
            b.y < a.y + a.h + 4,
        );
      expect(
        neighbours.map(([other]) => other),
        name,
      ).toEqual([]);
    }
  });
});
