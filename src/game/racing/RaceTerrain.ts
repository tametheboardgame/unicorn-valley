import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { PETAL_PARADE_RACE_ID } from '../../content/r65RaceExpansion';

// Distance and rise in course pixels. The grid, finish and Prism Current
// traversal are level. Movement and collision heights remain relative to the path.
const PROFILES: Readonly<Record<string, readonly [number, number][]>> = {
  [PETAL_PARADE_RACE_ID]: [
    [220, 0],
    [750, 61],
    [1190, -9],
    [1590, 39],
    [1990, -8],
    [2420, 63],
    [2870, -9],
    [3260, 34],
    [3510, 0],
  ],
  [CRYSTAL_CASCADE_RACE_ID]: [
    [200, 0],
    [680, 88],
    [1190, -12],
    [1550, 55],
    [2060, -10],
    [2450, 65],
    [2880, 65],
    [3260, -8],
    [3500, 0],
  ],
};

export function raceRise(id: string, progress: number): number {
  const knots = PROFILES[id];
  if (!knots || progress <= knots[0][0]) return 0;
  for (let i = 1; i < knots.length; i++) {
    const [end, b] = knots[i];
    if (progress > end) continue;
    const [start, a] = knots[i - 1];
    const t = (progress - start) / (end - start);
    return a + (b - a) * t * t * (3 - 2 * t);
  }
  return 0;
}

// Follow the tangent between the front and back hooves. Phaser uses screen Y.
export function raceIncline(id: string, progress: number) {
  return Math.atan2(raceRise(id, progress - 40) - raceRise(id, progress + 40), 80);
}
