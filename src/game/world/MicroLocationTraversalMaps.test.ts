import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import {
  CRYSTAL_GROTTO_MAP,
  CRYSTALARIUM_TABLE_APPROACH,
  FIREFLY_GROVE_MAP,
  GROVE_STOPS,
  GROTTO_ECHO,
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

it('connects the Grove steps, tree, flower and pool within tap arrival tolerance', () => {
  const map = FIREFLY_GROVE_MAP;
  const stops = Object.values(GROVE_STOPS);
  for (const { approachPosition: to, position, interactionRadius } of stops) {
    expect(Math.hypot(to.x - position.x, to.y - position.y) + 22).toBeLessThan(interactionRadius);
    for (const from of [map.playerSpawn, ...stops.map((stop) => stop.approachPosition)]) {
      if (from !== to) expect(findClickNavigationPath(map, from, to).at(-1)).toEqual(to);
    }
  }
});
