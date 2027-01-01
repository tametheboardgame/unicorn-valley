import { describe, expect, it } from 'vitest';
import { frames } from '../../../public/art/moonflower/shops.json';
import { R4_SHOP_STOCK } from '../../content/r4ShopContent';
import { R65_STARLIGHT_BEACH_SHOP_STOCK } from '../../content/r65StarlightBeach';
import { R6_BAKERY_STOCK } from '../../content/r6VillageContent';

describe('Sunbeam shop paintings', () => {
  it('illustrates every bakery and boutique product, including quest rewards', () => {
    const stock = [...R6_BAKERY_STOCK, ...R4_SHOP_STOCK, ...R65_STARLIGHT_BEACH_SHOP_STOCK];
    const pictures = Object.keys(frames).filter((key) => key.startsWith('item:'));
    expect(pictures.sort()).toEqual(stock.map((item) => item.itemId).sort());
  });

  it('packs a complete oven cycle with a fixed base for the flames', () => {
    for (let i = 0; i < 20; i++) {
      const key = `hearth-${String(i).padStart(2, '0')}`;
      expect(frames).toHaveProperty([key, 'sourceSize'], { w: 144, h: 88 });
    }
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
