export type Bridge = -1 | 0 | 1;
export interface Crossing {
  friend: number;
  start: number;
  bridges: readonly Bridge[];
}
export const crossings: readonly Crossing[] = [
  { friend: 0, start: 1, bridges: [-1, -1, -1] },
  { friend: 2, start: 1, bridges: [0, -1, -1] },
  { friend: 1, start: 2, bridges: [-1, 0, 0] },
  { friend: 0, start: 2, bridges: [0, -1, 1] },
  { friend: 2, start: 0, bridges: [1, 0, -1] },
  { friend: 1, start: 0, bridges: [0, 1, 0] },
];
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
