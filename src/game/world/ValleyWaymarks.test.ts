import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import {
  BROOK_NURSERY_APPROACH,
  BROOK_POOL_APPROACH,
  BROOK_WAYMARKS,
  CRYSTAL_BROOK_CRYSTALARIUM_NURSERY,
  CRYSTAL_BROOK_ECHO_WAYPOINTS,
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
  CRYSTAL_BROOK_ICE_BRIDGES,
  CRYSTAL_BROOK_MAP,
  CRYSTAL_BROOK_REFLECTION_POOL,
  CRYSTAL_BROOK_REFLECTION_STONES,
} from './CrystalBrookMap';
import { isPointBlocked, type TraversalMapDefinition } from './MapTraversal';
import { MOONFLOWER_GLADE_MAP } from './MoonflowerGladeMap';
import { RAINBOW_MEADOW_MAP } from './RainbowMeadowMap';
import { STARLIGHT_BEACH_MAP } from './StarlightBeachMap';
import { WHISPERING_WOODS_MAP } from './WhisperingWoodsMap';

describe('solid waymarks and open paths', () => {
  const brook = CRYSTAL_BROOK_MAP;
  it.each(Object.entries(BROOK_WAYMARKS))(
    'routes around both ends of the %s plinth',
    (_, { x, y }) => {
      for (const offset of [-118, 0, 118])
        expect(isPointBlocked({ x: x + offset, y: y + 12 }, brook.colliders)).toBe(true);
      for (const offset of [-185, 185])
        expect(isPointBlocked({ x: x + offset, y: y + 12 }, brook.colliders, 38)).toBe(false);
      const beyond = { x, y: y + 121 };
      const route = findClickNavigationPath(brook, { x, y: y - 124 }, beyond);
      expect(route.at(-1)).toEqual(beyond);
      expect(route.some((p) => Math.abs(p.x - x) > 150)).toBe(true);
    },
  );
  it('keeps bridge landings, stones, shell, Echo and both archways clear', () => {
    for (const site of [
      ...CRYSTAL_BROOK_ICE_BRIDGES.flatMap((b) => [b.startLanding, b.centre, b.endLanding]),
      ...CRYSTAL_BROOK_REFLECTION_STONES,
      ...CRYSTAL_BROOK_ECHO_WAYPOINTS,
      { x: 2790, y: 1510 },
      CRYSTAL_BROOK_GROTTO_THRESHOLD.approach,
      CRYSTAL_BROOK_GROTTO_THRESHOLD.walkThrough,
      { x: 2860, y: 230 },
    ])
      expect(isPointBlocked(site, brook.colliders, 42), JSON.stringify(site)).toBe(false);
    const grotto = CRYSTAL_BROOK_GROTTO_THRESHOLD;
    expect(findClickNavigationPath(brook, grotto.approach, grotto.walkThrough).at(-1)).toEqual(
      grotto.walkThrough,
    );
    // The new front threshold is reachable before the rear facade stops the
    // player's body. The former centre is no longer a valid standing point.
    expect(
      isPointBlocked({ x: grotto.position.x, y: grotto.position.y - 41 }, brook.colliders, 42),
    ).toBe(true);
    for (const side of [-1, 1]) {
      expect(
        isPointBlocked(
          { x: grotto.position.x + side * 122, y: grotto.position.y - 41 },
          brook.colliders,
        ),
      ).toBe(true);
      expect(isPointBlocked({ x: 2860 + side * 141, y: 230 }, brook.colliders)).toBe(true);
    }
  });
  it('has a reachable bank within interaction range for each solid centre', () => {
    for (const [centre, bank, radius] of [
      [CRYSTAL_BROOK_REFLECTION_POOL, BROOK_POOL_APPROACH, 120],
      [CRYSTAL_BROOK_CRYSTALARIUM_NURSERY, BROOK_NURSERY_APPROACH, 160],
    ] as const) {
      expect(isPointBlocked(centre, brook.colliders)).toBe(true);
      expect(Math.hypot(bank.x - centre.x, bank.y - centre.y)).toBeLessThan(radius);
      expect(findClickNavigationPath(brook, brook.playerSpawn, bank).at(-1)).toEqual(bank);
    }
  });
  it('matches the painted post bases on adjoining routes without sealing either end of the beach path', () => {
    const blocked = (map: TraversalMapDefinition, x: number, y: number) =>
      expect(isPointBlocked({ x, y }, map.colliders), x + ',' + y).toBe(true);
    for (const [x, y] of [
      [292, 936],
      [408, 936],
      [2445, 1293],
      [3088, 253],
    ])
      blocked(RAINBOW_MEADOW_MAP, x, y);
    blocked(MOONFLOWER_GLADE_MAP, 2050, 1048);
    blocked(WHISPERING_WOODS_MAP, 2310, 913);
    for (const [map, x, y, side] of [
      [WHISPERING_WOODS_MAP, 3180, 1690, -1],
      [STARLIGHT_BEACH_MAP, 120, 1140, 1],
    ] as const) {
      for (const end of [-1, 1]) {
        blocked(map, x + side * 112 + 82 * end, y - 94);
        blocked(map, x, y + 102 * end - 9);
      }
      for (let offset = 0; offset <= 216; offset += 12)
        expect(isPointBlocked({ x: x + offset * side, y }, map.colliders, 42)).toBe(false);
    }
  });
});
