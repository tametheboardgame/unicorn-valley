import { describe, expect, it } from 'vitest';
import { COTTAGE_EXIT_WALK_THROUGH, COTTAGE_INTERIOR_MAP } from '../world/CottageInteriorMap';
import {
  CRYSTAL_GROTTO_MAP,
  FIREFLY_GROVE_EXIT_THRESHOLD,
  FIREFLY_GROVE_MAP,
  GROTTO_WORKSHOP,
} from '../world/MicroLocationTraversalMaps';
import { MOONFLOWER_COTTAGE_WALK_THROUGH, MOONFLOWER_GLADE_MAP } from '../world/MoonflowerGladeMap';
import { RAINBOW_RUN_HUB_LAYOUT, RAINBOW_RUN_HUB_MAP } from '../world/RainbowRunHubMap';
import { findDoorNavigationPath } from './DoorNavigationPath';

describe('direct painted door navigation', () => {
  it('approaches a real clubhouse from the south before completing an intentional lateral tap', () => {
    const target = RAINBOW_RUN_HUB_LAYOUT.clubhouse.walkThrough;
    const path = findDoorNavigationPath(RAINBOW_RUN_HUB_MAP, { x: 950, y: 940 }, target, 'up', 34);
    expect(path).toContainEqual({ x: target.x, y: target.y + 84 });
    expect(path.at(-1)).toEqual(target);
  });

  it('preserves physically reachable arrival thresholds through narrow real interiors', () => {
    for (const [map, start, target, direction] of [
      [FIREFLY_GROVE_MAP, { x: 450, y: 600 }, FIREFLY_GROVE_EXIT_THRESHOLD, 'down'],
      [CRYSTAL_GROTTO_MAP, { x: 350, y: 335 }, GROTTO_WORKSHOP.approachPosition, 'up'],
      [COTTAGE_INTERIOR_MAP, { x: 550, y: 930 }, COTTAGE_EXIT_WALK_THROUGH, 'down'],
      [MOONFLOWER_GLADE_MAP, { x: 750, y: 720 }, MOONFLOWER_COTTAGE_WALK_THROUGH.threshold, 'up'],
    ] as const) {
      const arrival = findDoorNavigationPath(map, start, target, direction, 34).at(-1);
      expect(arrival).toBeDefined();
      if (!arrival) throw new Error('Missing physical arrival');
      expect(Math.hypot(arrival.x - target.x, arrival.y - target.y)).toBeLessThan(34);
    }
  });
});
