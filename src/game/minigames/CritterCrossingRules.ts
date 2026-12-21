export type Bridge = -1 | 0 | 1;
export interface Crossing {
  friend: number;
  start: number;
  bridges: readonly Bridge[];
  // Each star sits in a lane between two bridge rows. -1 marks an empty gap.
  stars?: readonly number[];
}
export const crossings: readonly Crossing[] = [
  { friend: 0, start: 1, bridges: [-1, -1, -1] },
  { friend: 2, start: 1, bridges: [0, -1, -1] },
  { friend: 1, start: 2, bridges: [-1, 0, 0] },
  { friend: 0, start: 2, bridges: [0, -1, 1] },
  { friend: 2, start: 0, bridges: [1, 0, -1] },
  { friend: 1, start: 0, bridges: [0, 1, 0] },
];
export const LEVEL_COUNT = 10;
export function reachesHome(puzzle: Crossing, route: readonly number[]) {
  return (
    route.at(-1) === puzzle.friend &&
    (puzzle.stars ?? []).every((lane, i) => lane < 0 || route[i + 1] === lane)
  );
}
export const CROSSING_MAX_TICKETS = crossings.length * 2;
export function crossingRoute(start: number, bridges: readonly Bridge[]) {
  const lanes = [start];
  for (const bridge of bridges) {
    const lane = lanes[lanes.length - 1];
    lanes.push(
      bridge < 0 ? lane : lane === bridge ? lane + 1 : lane === bridge + 1 ? lane - 1 : lane,
    );
  }
  return lanes;
}
