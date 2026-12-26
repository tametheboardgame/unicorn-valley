import type { TablePoint } from './ArcadeTablePhysics';

export const LANTERN_TOSSES = 5;
export const LANTERN_MAX_PER_TOSS = 2;
export const LANTERN_DART_BOARD = { x: 476, y: 364, radius: 176, bull: 27 } as const;
export const LANTERN_IDEAL_FORCE = 0.57;
export const LANTERN_MAX_ANGLE = 0.57;

function sweep(elapsed: number, period: number): number {
  return 1 - Math.abs(((elapsed % period) / period) * 2 - 1);
}

export function lanternDartAngle(elapsed: number, toss: number, practice: boolean): number {
  return (sweep(elapsed + toss * 340, practice ? 2850 : 2100) * 2 - 1) * LANTERN_MAX_ANGLE;
}

export function lanternDartPower(elapsed: number, toss: number, practice: boolean): number {
  return sweep(elapsed + toss * 273, practice ? 2600 : 1780);
}

export function lanternDartLanding(angle: number, power: number): TablePoint {
  return {
    x: LANTERN_DART_BOARD.x + Math.tan(angle) * 314,
    y: LANTERN_DART_BOARD.y + (LANTERN_IDEAL_FORCE - power) * 390,
  };
}

export const DART_ROUNDS = ['Guided', 'Classic', 'Stars'] as const;
export type DartRound = (typeof DART_ROUNDS)[number];
export function dartGoal(mode: DartRound, toss: number) {
  const [dx, dy] =
    mode === 'Stars'
      ? [
          [-76, -62],
          [78, 34],
          [-42, 96],
          [60, -82],
          [0, 0],
        ][toss % LANTERN_TOSSES]
      : [0, 0];
  return {
    x: LANTERN_DART_BOARD.x + dx,
    y: LANTERN_DART_BOARD.y + dy,
    angle: Math.atan(dx / 314),
    force: LANTERN_IDEAL_FORCE - dy / 390,
    radius: mode === 'Guided' ? 45 : LANTERN_DART_BOARD.bull,
  };
}
export function scoreLanternDart(
  landing: TablePoint,
  mode: DartRound = 'Classic',
  toss = 0,
): number {
  const { x, y, radius } = LANTERN_DART_BOARD;
  const goal = dartGoal(mode, toss);
  const distance = Math.hypot(landing.x - x, landing.y - y);
  return Math.hypot(landing.x - goal.x, landing.y - goal.y) <= goal.radius
    ? 2
    : distance <= radius
      ? 1
      : 0;
}
