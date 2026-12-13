import type { ArcadeDirection } from './ArcadeKeyboardControls';
import type { TablePoint } from './ArcadeTablePhysics';

export const MOONLIGHT_BOARD = [
  '#################',
  '#S....#....C....#',
  '#.###.#.#####.#.#',
  '#...#.........#.#',
  '###.#.###.###.#.#',
  '#C..#...#...#...#',
  '#.#####.#.#.###.#',
  '#.....C...#....C#',
  '#################',
] as const;
export const MOONLIGHT_STABLE = { x: 1, y: 1 };
export const MOONLIGHT_CRITTERS = MOONLIGHT_BOARD.flatMap((row, y) =>
  [...row].flatMap((tile, x) => (tile === 'C' ? [{ x, y }] : [])),
);
export const MOONLIGHT_HOME_BONUS = 2;
export const MOONLIGHT_SECONDS = 64;
export const MOONLIGHT_STEP_MS = 175;
const PATROLS = [
  [
    { x: 7, y: 3 },
    { x: 8, y: 3 },
    { x: 9, y: 3 },
    { x: 10, y: 3 },
    { x: 9, y: 3 },
    { x: 8, y: 3 },
  ],
  [
    { x: 12, y: 7 },
    { x: 13, y: 7 },
    { x: 14, y: 7 },
    { x: 13, y: 7 },
  ],
];
const SHIFTS: Readonly<Record<ArcadeDirection, TablePoint>> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

export interface MazeRound {
  player: TablePoint;
  heading: ArcadeDirection | null;
  turn: ArcadeDirection | null;
  collected: Set<number>;
  tick: number;
  graceTicks: number;
  home: boolean;
}

export function createMazeRound(): MazeRound {
  return {
    player: MOONLIGHT_STABLE,
    heading: null,
    turn: null,
    collected: new Set(),
    tick: 0,
    graceTicks: 8,
    home: false,
  };
}

export function mazeClouds(tick: number): TablePoint[] {
  return PATROLS.map((path) => path[Math.floor(tick / 3) % path.length]);
}

function sameTile(a: TablePoint, b: TablePoint): boolean {
  return a.x === b.x && a.y === b.y;
}

function step(point: TablePoint, direction: ArcadeDirection | null): TablePoint | null {
  if (!direction) return null;
  const { x, y } = SHIFTS[direction];
  const next = { x: point.x + x, y: point.y + y };
  const tile = MOONLIGHT_BOARD[next.y]?.[next.x];
  return tile && tile !== '#' ? next : null;
}

export function advanceMaze(round: MazeRound): 'bumped' | 'collected' | 'home' | 'moving' {
  round.tick++;
  round.graceTicks = Math.max(0, round.graceTicks - 1);
  const previous = round.player;
  const nextTurn = step(previous, round.turn);
  if (nextTurn) {
    round.heading = round.turn;
    round.turn = null;
  }
  round.player = nextTurn ?? step(previous, round.heading) ?? previous;
  if (round.player === previous) round.heading = null;
  const clouds = mazeClouds(round.tick);
  const formerClouds = mazeClouds(round.tick - 1);
  if (
    round.graceTicks === 0 &&
    clouds.some(
      (cloud, index) =>
        sameTile(cloud, round.player) ||
        (sameTile(cloud, previous) && sameTile(formerClouds[index], round.player)),
    )
  ) {
    round.player = MOONLIGHT_STABLE;
    round.heading = null;
    round.turn = null;
    round.graceTicks = 10;
    return 'bumped';
  }
  if (
    round.collected.size === MOONLIGHT_CRITTERS.length &&
    sameTile(round.player, MOONLIGHT_STABLE) &&
    round.player !== previous
  ) {
    round.home = true;
    return 'home';
  }
  const critter = MOONLIGHT_CRITTERS.findIndex((point) => sameTile(point, round.player));
  if (critter < 0 || round.collected.has(critter)) return 'moving';
  round.collected.add(critter);
  return 'collected';
}
