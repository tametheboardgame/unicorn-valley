import { describe, expect, it } from 'vitest';
import {
  GRAND_FINAL_VENUE_LAYOUT as layout,
  GRAND_FINAL_VENUE_MAP as map,
} from './GrandFinalLocation';
import { GRAND_FINAL_VISITOR_ROUTES } from './GrandFinalVillageRoutes';
import {
  findUnreachableTargets,
  isPointBlocked,
  isPointInsideWalkableBounds,
} from './MapTraversal';

describe('Grand Final championship village', () => {
  const targets = [
    { id: 'station', position: layout.returnTrain },
    { id: 'stadium', position: layout.startGate },
    { id: 'trophy', position: layout.trophyApproach },
    { id: 'showroom', position: layout.showroom },
    { id: 'welcome', position: layout.information },
    { id: 'cafe', position: layout.cafe },
    { id: 'clubhouse', position: layout.athletes },
  ];

  it('arrives south and reaches every landmark through the same walkable map', () => {
    expect(layout.spawn.y).toBeGreaterThan(layout.trophy.y);
    expect(layout.trophy.y).toBeGreaterThan(layout.startGate.y);
    expect(isPointInsideWalkableBounds(map, layout.spawn, 42)).toBe(true);
    expect(isPointBlocked(layout.spawn, map.colliders, 42)).toBe(false);
    expect(findUnreachableTargets(map, targets)).toEqual([]);
  });

  it('keeps all nineteen walking circuits clear for their complete length', () => {
    expect(Object.keys(GRAND_FINAL_VISITOR_ROUTES)).toHaveLength(19);
    for (const route of Object.values(GRAND_FINAL_VISITOR_ROUTES)) {
      expect(route.length).toBeGreaterThan(1);
      for (const [index, start] of route.entries()) {
        const end = route[(index + 1) % route.length];
        const samples = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 4));
        for (let sample = 0; sample <= samples; sample++) {
          const fraction = sample / samples;
          const point = {
            x: start.x + (end.x - start.x) * fraction,
            y: start.y + (end.y - start.y) * fraction,
          };
          expect(isPointInsideWalkableBounds(map, point, 42)).toBe(true);
          expect(isPointBlocked(point, map.colliders, 42)).toBe(false);
        }
      }
    }
  });

  it('protects the railway, showroom display and trophy from walk-through', () => {
    expect(isPointBlocked({ x: 960, y: 1435 }, map.colliders)).toBe(true);
    expect(isPointBlocked({ x: 1560, y: 579 }, map.colliders)).toBe(true);
    expect(isPointBlocked(layout.trophy, map.colliders)).toBe(true);
    for (const target of targets) {
      expect(isPointBlocked(target.position, map.colliders, 38)).toBe(false);
    }
  });
});
