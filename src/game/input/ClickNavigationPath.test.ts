import { describe, expect, it } from 'vitest';
import { isPointInsideWalkableBounds, type TraversalMapDefinition } from '../world/MapTraversal';
import { findClickNavigationPath } from './ClickNavigationPath';

const map: TraversalMapDefinition = {
  width: 600,
  height: 420,
  margin: 20,
  playerSpawn: { x: 90, y: 210 },
  colliders: [
    { id: 'wall-top', x: 300, y: 105, width: 50, height: 170 },
    { id: 'wall-bottom', x: 300, y: 335, width: 50, height: 130 },
  ],
};

describe('findClickNavigationPath', () => {
  it('walks around a stationary resident without modifying physical colliders', () => {
    const resident = { id: 'keeper', x: 300, y: 210, width: 116, height: 116 };
    const route = { ...map, colliders: [], clickObstacles: [resident] };
    const points = findClickNavigationPath(route, route.playerSpawn, { x: 510, y: 210 });
    expect(points.at(-1)).toEqual({ x: 510, y: 210 });
    for (const point of points)
      expect(Math.hypot(point.x - resident.x, point.y - resident.y)).toBeGreaterThan(96);
    expect(route.colliders).toEqual([]);
  });

  it('routes through a safe gap instead of walking straight into collision geometry', () => {
    const path = findClickNavigationPath(
      map,
      { x: 90, y: 150 },
      { x: 510, y: 230 },
      { cellSize: 28, clearance: 18 },
    );

    expect(path.length).toBeGreaterThan(2);
    expect(
      path.some((point) => point.x > 260 && point.x < 340 && point.y > 185 && point.y < 280),
    ).toBe(true);
    expect(path.at(-1)).toEqual({ x: 510, y: 230 });
  });

  it('moves a blocked click to the nearest safe destination', () => {
    const path = findClickNavigationPath(
      map,
      { x: 90, y: 210 },
      { x: 300, y: 105 },
      { cellSize: 28, clearance: 18 },
    );

    expect(path.length).toBeGreaterThan(0);
    expect(path.at(-1)).not.toEqual({ x: 300, y: 105 });
  });

  it('keeps clicks within the real room bounds and elliptical floor', () => {
    const floor: TraversalMapDefinition = {
      ...map,
      walkableBounds: { x: 40, y: 100, width: 500, height: 240 },
      walkableEllipse: { x: 290, y: 220, radiusX: 220, radiusY: 110 },
      colliders: [],
    };
    const path = findClickNavigationPath(floor, { x: 260, y: 260 }, { x: 470, y: 105 });
    expect(path.length).toBeGreaterThan(0);
    expect(path.every((point) => isPointInsideWalkableBounds(floor, point, 38))).toBe(true);
  });

  it('uses a clear exact target even when it shares the start grid cell', () => {
    expect(findClickNavigationPath(map, { x: 131, y: 210 }, { x: 138, y: 219 })).toEqual([
      { x: 138, y: 219 },
    ]);
  });

  it('returns no route when the walkable area is fully divided', () => {
    const sealedMap: TraversalMapDefinition = {
      ...map,
      colliders: [{ id: 'sealed-wall', x: 300, y: 210, width: 70, height: 380 }],
    };

    expect(
      findClickNavigationPath(
        sealedMap,
        { x: 90, y: 210 },
        { x: 510, y: 210 },
        { cellSize: 28, clearance: 18 },
      ),
    ).toEqual([]);
  });
});
