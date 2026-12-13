import type { TablePoint } from './ArcadeTablePhysics';

export const LANTERN_TOSSES = 5;
export const LANTERN_MAX_PER_TOSS = 2;
export const LANTERN_DART_BOARD = { x: 476, y: 364, radius: 176, bull: 49 } as const;

export function lanternDartPower(elapsed: number): number {
  return 1 - Math.abs((elapsed % 2400) / 1200 - 1);
}

export function lanternDartLanding(aim: TablePoint, power: number): TablePoint {
  return { x: aim.x, y: aim.y + (0.55 - power) * 260 };
}

export function scoreLanternDart(landing: TablePoint): number {
  const { x, y, radius, bull } = LANTERN_DART_BOARD;
  const distance = Math.hypot(landing.x - x, landing.y - y);
  return distance <= bull ? 2 : distance <= radius ? 1 : 0;
}
