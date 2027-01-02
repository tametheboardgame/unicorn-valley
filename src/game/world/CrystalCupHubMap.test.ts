import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { CRYSTAL_CUP_CLUBHOUSE, CRYSTAL_CUP_CLUBHOUSE_MAP } from './CrystalCupClubhouseMap';
import {
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_HUB_MAP,
  CRYSTAL_CUP_RECORDS_POSITION,
} from './CrystalCupHubMap';
import { findUnreachableTargets, isPointBlocked } from './MapTraversal';

describe('Crystal Cup Raceway layout', () => {
  it('covers the reachable solid clubhouse face while leaving the return outside', () => {
    const { walkThrough, returnPoint } = CRYSTAL_CUP_HUB_LAYOUT.clubhouse;
    expect(walkThrough.y - 640.5).toBeGreaterThan(38);
    expect(Math.abs(walkThrough.y - 650.52)).toBeLessThanOrEqual(34);
    expect(
      Math.hypot(walkThrough.x - returnPoint.x, walkThrough.y - returnPoint.y),
    ).toBeGreaterThan(34);
    expect(findClickNavigationPath(CRYSTAL_CUP_HUB_MAP, returnPoint, walkThrough).at(-1)).toEqual(
      walkThrough,
    );
  });
  it('owns a distinct traversable space between Crystal Brook and Crystal Cascade', () => {
    expect(CRYSTAL_CUP_HUB_MAP.width).toBe(1800);
    expect(CRYSTAL_CUP_HUB_MAP.height).toBe(1100);
    expect(CRYSTAL_CUP_HUB_MAP.playerSpawn).toEqual(CRYSTAL_CUP_HUB_LAYOUT.playerSpawn);
    expect(CRYSTAL_CUP_HUB_LAYOUT.raceGate.position.y).toBeLessThan(
      CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach.y,
    );
    expect(CRYSTAL_CUP_HUB_LAYOUT.brookExit.position.y).toBeGreaterThan(
      CRYSTAL_CUP_HUB_LAYOUT.brookExit.approach.y,
    );
  });

  it('keeps the four gates, clubhouse and Crystal Brook exit reachable around the building', () => {
    const { brookExit, clubhouse, raceGate, regionalRaceGates } = CRYSTAL_CUP_HUB_LAYOUT;
    expect(isPointBlocked(clubhouse.position, CRYSTAL_CUP_HUB_MAP.colliders)).toBe(true);
    expect(isPointBlocked(clubhouse.returnPoint, CRYSTAL_CUP_HUB_MAP.colliders, 42)).toBe(false);
    expect(
      findUnreachableTargets(CRYSTAL_CUP_HUB_MAP, [
        { id: 'crystal-brook', position: brookExit.approach },
        { id: 'clubhouse', position: clubhouse.approach },
        { id: 'cascade', position: raceGate.approach },
        ...Object.entries(regionalRaceGates).map(([id, position]) => ({ id, position })),
      ]),
    ).toEqual([]);
  });

  it('leaves space to reach the indoor Cup board and exit', () => {
    const { exit } = CRYSTAL_CUP_CLUBHOUSE;
    expect(
      findUnreachableTargets(CRYSTAL_CUP_CLUBHOUSE_MAP, [
        { id: 'cup-board', position: CRYSTAL_CUP_RECORDS_POSITION },
        { id: 'exit', position: exit },
      ]),
    ).toEqual([]);
  });
});
