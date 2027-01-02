import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { isPointBlocked } from './MapTraversal';
import {
  CRYSTAL_GROTTO_MAP,
  CRYSTALARIUM_TABLE,
  CRYSTALARIUM_TABLE_APPROACH,
  FIREFLY_GROVE_MAP,
  FIREFLY_GROVE_EXIT_THRESHOLD,
  GROVE_STOPS,
  GROTTO_ECHO,
  GROTTO_ECHO_FOOTPRINT,
  GROTTO_EXIT,
  GROTTO_NOTES,
  GROTTO_POOL,
  GROTTO_WORKSHOP,
} from './MicroLocationTraversalMaps';

describe.each([
  ['Crystal Grotto', CRYSTAL_GROTTO_MAP],
  ['Firefly Grove', FIREFLY_GROVE_MAP],
] as const)('%s traversal map', (_label, map) => {
  it('routes taps around authored colliders and recovers blocked targets', () => {
    const openTarget = { x: 1080, y: 570 };
    const openPath = findClickNavigationPath(map, map.playerSpawn, openTarget);
    expect(openPath.length).toBeGreaterThan(0);
    expect(openPath.at(-1)?.x).toBeGreaterThan(900);

    const blocked = map.colliders.at(-1);
    expect(blocked).toBeDefined();
    const recoveredPath = findClickNavigationPath(map, map.playerSpawn, {
      x: blocked?.x ?? 0,
      y: blocked?.y ?? 0,
    });
    expect(recoveredPath.length).toBeGreaterThan(0);
    expect(recoveredPath.at(-1)).not.toEqual({ x: blocked?.x, y: blocked?.y });
  });
});

it('connects every grotto approach and the floor directly below the aqua crystal', () => {
  const map = CRYSTAL_GROTTO_MAP;
  const stops = [
    map.playerSpawn,
    { x: 640, y: 337 },
    // Keep routes behind, below and to the left of Echo as well as the pool side.
    { x: 264, y: 335 },
    { x: 264, y: 420 },
    { x: 264, y: 623 },
    { x: 108, y: 470 },
    ...Object.values(GROTTO_NOTES).map((note) => note.approachPosition),
    GROTTO_WORKSHOP.approachPosition,
    GROTTO_WORKSHOP.returnPosition,
    GROTTO_ECHO.approachPosition,
    GROTTO_POOL.approachPosition,
    GROTTO_EXIT.approachPosition,
    { x: GROTTO_EXIT.position.x, y: GROTTO_EXIT.position.y - 3 },
    CRYSTALARIUM_TABLE_APPROACH,
  ];
  for (const from of stops) {
    for (const to of stops) {
      if (from === to) continue;
      expect(findClickNavigationPath(map, from, to).at(-1)).toEqual(to);
    }
  }
});

it('keeps the Crystalarium return approach beside the table clear of its collider and exit', () => {
  const map = CRYSTAL_GROTTO_MAP;
  const returnPoint = CRYSTALARIUM_TABLE_APPROACH;
  expect(isPointBlocked(CRYSTALARIUM_TABLE, map.colliders)).toBe(true);
  expect(isPointBlocked(returnPoint, map.colliders, 42)).toBe(false);
  expect(
    Math.hypot(returnPoint.x - CRYSTALARIUM_TABLE.x, returnPoint.y - CRYSTALARIUM_TABLE.y),
  ).toBeLessThan(134);
  expect(
    Math.hypot(returnPoint.x - GROTTO_EXIT.position.x, returnPoint.y - GROTTO_EXIT.position.y),
  ).toBeGreaterThan(34);
  expect(findClickNavigationPath(map, returnPoint, GROTTO_EXIT.approachPosition).at(-1)).toEqual(
    GROTTO_EXIT.approachPosition,
  );
});

it('keeps Echo body solid without blocking the close bank behind or below her', () => {
  const map = CRYSTAL_GROTTO_MAP;
  expect(isPointBlocked(GROTTO_ECHO.position, [GROTTO_ECHO_FOOTPRINT])).toBe(true);
  for (const y of [420, 570]) {
    const start = { x: 108, y };
    const target = { x: 395, y };
    for (const x of [108, 160, 220, 262, 310, 395]) {
      expect(isPointBlocked({ x, y }, map.colliders, 38), `floor ${x},${y}`).toBe(false);
    }
    const path = findClickNavigationPath(map, start, target);
    expect(path.at(-1)).toEqual(target);
    expect(path.every((point) => Math.abs(point.y - y) <= 20)).toBe(true);
  }
  expect(isPointBlocked(GROTTO_ECHO.approachPosition, map.colliders, 38)).toBe(false);
});
it('connects the Grove steps, tree, flower and pool within tap arrival tolerance', () => {
  const map = FIREFLY_GROVE_MAP;
  const stops = Object.values(GROVE_STOPS);
  expect(
    Math.hypot(
      map.playerSpawn.x - FIREFLY_GROVE_EXIT_THRESHOLD.x,
      map.playerSpawn.y - FIREFLY_GROVE_EXIT_THRESHOLD.y,
    ),
  ).toBeGreaterThan(34);
  for (const from of [map.playerSpawn, ...stops.map((stop) => stop.approachPosition)]) {
    expect(findClickNavigationPath(map, from, FIREFLY_GROVE_EXIT_THRESHOLD).at(-1)).toEqual(
      FIREFLY_GROVE_EXIT_THRESHOLD,
    );
  }
  for (const { approachPosition: to, position, interactionRadius } of stops) {
    expect(Math.hypot(to.x - position.x, to.y - position.y) + 22).toBeLessThan(interactionRadius);
    for (const from of [map.playerSpawn, ...stops.map((stop) => stop.approachPosition)]) {
      if (from !== to) expect(findClickNavigationPath(map, from, to).at(-1)).toEqual(to);
    }
  }
});
