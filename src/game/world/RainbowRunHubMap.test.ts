import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import {
  RAINBOW_RUN_HUB_LAYOUT as hub,
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_CLUBHOUSE_MAP,
  RAINBOW_RUN_HUB_MAP,
} from './RainbowRunHubMap';

describe('Rainbow Run Race Hub map', () => {
  it('covers the reachable solid clubhouse face while leaving the return outside', () => {
    const { walkThrough, returnPoint } = hub.clubhouse;
    expect(walkThrough.y - 900).toBeGreaterThan(38);
    expect(Math.abs(walkThrough.y - 910)).toBeLessThanOrEqual(34);
    expect(
      Math.hypot(walkThrough.x - returnPoint.x, walkThrough.y - returnPoint.y),
    ).toBeGreaterThan(34);
    expect(findClickNavigationPath(RAINBOW_RUN_HUB_MAP, returnPoint, walkThrough).at(-1)).toEqual(
      walkThrough,
    );
  });
  it('keeps a walk-through route south to Meadow', () => {
    expect(RAINBOW_RUN_HUB_MAP.playerSpawn).toEqual(hub.playerSpawn);
    expect(hub.meadowExit.walkThroughPosition.y).toBeGreaterThan(hub.meadowExit.approach.y);
    expect(hub.meadowExit.walkThroughPosition.y).toBeLessThan(
      hub.bounds.height - hub.bounds.margin,
    );
  });

  it('arranges four distinct approaches in a northern arc', () => {
    const gates = [
      hub.tutorialGate.approach,
      hub.raceGate.approach,
      hub.expandedRaceEntries.petalParade,
      hub.expandedRaceEntries.meadowTrial,
    ];
    expect(gates.map(({ x }) => x)).toEqual(gates.map(({ x }) => x).sort((a, b) => a - b));
    expect(gates[0].y).toBeGreaterThan(gates[1].y);
    expect(gates[3].y).toBeGreaterThan(gates[2].y);
    expect(gates.every(({ y }) => y < hub.clubhouse.position.y)).toBe(true);
  });

  it('keeps the clubhouse door, race approaches and room floor walkable', () => {
    const points = [
      hub.clubhouse.approach,
      hub.clubhouse.returnPoint,
      hub.host,
      hub.tutorialGate.approach,
      hub.raceGate.approach,
      hub.expandedRaceEntries.petalParade,
      hub.expandedRaceEntries.meadowTrial,
    ];
    const collides = (
      point: { x: number; y: number },
      { x, y, width, height }: (typeof RAINBOW_RUN_HUB_MAP.colliders)[number],
    ) => Math.abs(point.x - x) <= width / 2 && Math.abs(point.y - y) <= height / 2;
    for (const point of points) {
      expect(RAINBOW_RUN_HUB_MAP.colliders.some((collider) => collides(point, collider))).toBe(
        false,
      );
    }
    for (const point of [
      RAINBOW_RUN_CLUBHOUSE.entrance,
      RAINBOW_RUN_CLUBHOUSE.playerSpawn,
      RAINBOW_RUN_CLUBHOUSE.records,
      RAINBOW_RUN_CLUBHOUSE.host,
    ]) {
      expect(
        RAINBOW_RUN_CLUBHOUSE_MAP.colliders.some((collider) => collides(point, collider)),
      ).toBe(false);
    }
  });
});
