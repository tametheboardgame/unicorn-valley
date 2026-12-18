import { describe, expect, it } from 'vitest';
import {
  findUnreachableTargets,
  isPointBlocked,
  isPointInsideWalkableBounds,
} from './MapTraversal';
import { RAINBOW_MEADOW_LAYOUT, RAINBOW_MEADOW_MAP } from './RainbowMeadowMap';

const PLAYER_CLEARANCE = 42;

describe('Rainbow Meadow map', () => {
  it('keeps the village, Race Hub gateway, Crystal Brook and discoveries reachable', () => {
    expect(
      isPointInsideWalkableBounds(
        RAINBOW_MEADOW_MAP,
        RAINBOW_MEADOW_MAP.playerSpawn,
        PLAYER_CLEARANCE,
      ),
    ).toBe(true);
    expect(
      isPointBlocked(
        RAINBOW_MEADOW_MAP.playerSpawn,
        RAINBOW_MEADOW_MAP.colliders,
        PLAYER_CLEARANCE,
      ),
    ).toBe(false);

    const targets = [
      ...RAINBOW_MEADOW_MAP.entrances.map((entrance) => ({
        id: `entrance:${entrance.id}`,
        position: entrance.approach,
      })),
      ...RAINBOW_MEADOW_MAP.hubFeatures.map((feature) => ({
        id: `hub:${feature.id}`,
        position: feature.approach,
      })),
      ...RAINBOW_MEADOW_MAP.discoverySpots.map((spot) => ({
        id: `discovery:${spot.id}`,
        position: spot.position,
      })),
    ];

    expect(findUnreachableTargets(RAINBOW_MEADOW_MAP, targets)).toEqual([]);
  });

  it('connects the salon to the shared road with a clear approach', () => {
    const paths = RAINBOW_MEADOW_LAYOUT.structuralPaths;
    const spur = paths.find((path) => path.id === 'mane-attraction-spur');
    const road = paths.find((path) => path.id === 'main-route');
    if (!spur || !road) throw new Error('Missing salon path or main road');
    const junction = spur.points[0];
    expect(road.points).toContainEqual(junction);
    expect(spur.points).toContainEqual({ x: 425, y: 669 });
    for (const point of spur.points.slice(0, -1)) {
      expect(isPointBlocked(point, RAINBOW_MEADOW_MAP.colliders, PLAYER_CLEARANCE)).toBe(false);
    }
  });

  it('does not add collision for Crystal Brook water', () => {
    expect(
      RAINBOW_MEADOW_MAP.colliders.some(({ id }) =>
        id.startsWith('collision:crystal-brook-deep-water:'),
      ),
    ).toBe(false);
  });

  it('keeps interaction and discovery IDs unique', () => {
    const ids = [
      ...RAINBOW_MEADOW_MAP.entrances.map((entrance) => entrance.id),
      ...RAINBOW_MEADOW_MAP.hubFeatures.map((feature) => feature.id),
      ...RAINBOW_MEADOW_MAP.discoverySpots.map((spot) => spot.id),
    ];

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('provides at least two persistent Meadow secrets away from the Race Hub gateway', () => {
    expect(RAINBOW_MEADOW_MAP.discoverySpots.length).toBeGreaterThanOrEqual(2);
    const raceHubGateway = RAINBOW_MEADOW_MAP.hubFeatures.find(
      (feature) => feature.id === 'rainbow-run-entrance',
    );
    expect(raceHubGateway).toBeDefined();
    if (!raceHubGateway) {
      return;
    }
    for (const spot of RAINBOW_MEADOW_MAP.discoverySpots) {
      expect(spot.position.x).toBeLessThan(raceHubGateway.position.x - 300);
    }
  });
});
