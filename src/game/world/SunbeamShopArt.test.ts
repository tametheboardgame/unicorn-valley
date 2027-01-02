import { describe, expect, it } from 'vitest';
import { frames } from '../../../public/art/moonflower/shops.json';
import { frames as meadow } from '../../../public/art/moonflower/meadow.json';
import { frames as salon } from '../../../public/art/moonflower/salon.json';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';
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
});

describe('Rainbow Meadow paintings', () => {
  it('fits the path network to the playable map and paints every frog', () => {
    const { bounds, natureFeatures } = RAINBOW_MEADOW_LAYOUT;
    expect(meadow.paths.sourceSize).toEqual({ w: bounds.width / 2, h: bounds.height / 2 });
    for (const frog of natureFeatures.pond.frogs) {
      expect(meadow).toHaveProperty(['frog-' + frog.id, 'sourceSize'], { w: 44, h: 40 });
    }
  });

  it('covers all picnic themes, boundary spans and gorge formations in the Meadow texture', () => {
    const { boundaries, crystalBrookGatewayArea: gorge } = RAINBOW_MEADOW_LAYOUT;
    for (const prop of ['bun', 'card', 'trail-flag', 'butterfly-1', 'glint'])
      expect(meadow).toHaveProperty(prop);
    for (const theme of ['sunshine', 'moonflower', 'rainbow']) {
      for (const prop of ['blanket', 'bunting', 'pillow', 'bouquet'])
        expect(meadow).toHaveProperty(prop + '-' + theme);
    }
    for (const rock of [...boundaries.crystalRocks, ...gorge.rocks])
      expect(meadow).toHaveProperty('crag-' + rock.kind);
    for (const rail of boundaries.raceFence)
      expect(meadow).toHaveProperty('rail-' + (rail.x2 - rail.x1 + 28));
    expect(meadow['spray-light'].sourceSize.h).toEqual(gorge.waterfall.height + 72);
    expect(meadow.basin.sourceSize.h * 2 + 880).toBeGreaterThanOrEqual(
      RAINBOW_MEADOW_LAYOUT.bounds.height,
    );
  });

  it('keeps the salon wall aligned with the walkable room and the mirrors behind it', () => {
    expect(salon.salon.sourceSize).toEqual({ w: 1280, h: 720 });
    expect(salon.glass.sourceSize.w).toBeLessThan(310);
    expect(salon.glass.sourceSize.h).toBeLessThan(360);
  });
});

for (const [name, atlas] of Object.entries({ shops: frames, meadow, salon })) {
  it(`${name} leaves a sampling margin between untrimmed frames`, () => {
    const entries = Object.entries(atlas);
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
}
