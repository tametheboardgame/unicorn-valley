import type { ArcadeDirection } from './ArcadeKeyboardControls';
import type { TablePoint } from './ArcadeTablePhysics';

export type MazePower = 'time' | 'shield' | 'freeze';
interface MazePickup extends TablePoint {
  kind: MazePower;
}

export interface MazeLevel {
  name: string;
  board: readonly string[];
  stable: TablePoint;
  critters: TablePoint[];
  pickups: MazePickup[];
  seconds: number;
  stepMs: number;
  cloudStride: number;
  patrols: TablePoint[][];
}

const POWERS: Readonly<Record<string, MazePower>> = { T: 'time', H: 'shield', F: 'freeze' };
const SHIFTS: Readonly<Record<ArcadeDirection, TablePoint>> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

function patrol(y: number, from: number, to: number): TablePoint[] {
  const outbound = Array.from({ length: to - from + 1 }, (_, index) => ({ x: from + index, y }));
  return [...outbound, ...outbound.slice(1, -1).reverse()];
}

function level(
  name: string,
  board: readonly string[],
  seconds: number,
  stepMs: number,
  cloudStride: number,
  patrols: TablePoint[][],
): MazeLevel {
  const critters: TablePoint[] = [];
  const pickups: MazePickup[] = [];
  let stable = { x: 1, y: 1 };
  board.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (letter === 'S') stable = { x, y };
      if (letter === 'C') critters.push({ x, y });
      if (POWERS[letter]) pickups.push({ x, y, kind: POWERS[letter] });
    });
  });
  return { name, board, stable, critters, pickups, seconds, stepMs, cloudStride, patrols };
}

export const MOONLIGHT_LEVELS = [
  level(
    'Moonflower Paths',
    [
      '#################',
      '#S....#....C....#',
      '#.###.#.#####.#.#',
      '#...#...T.....#.#',
      '###.#.###.###.#.#',
      '#C..#...#...#...#',
      '#.#####.#.#.###.#',
      '#.....C...#....C#',
      '#################',
    ],
    60,
    180,
    3,
    [patrol(3, 7, 10), patrol(7, 12, 14)],
  ),
  level(
    'Cloudberry Crossings',
    [
      '###################',
      '#S....#...C..#...C#',
      '#.##..#.####.#.#..#',
      '#....T......#...#.#',
      '###.###.###.#.###.#',
      '#C..#...#.........#',
      '#.#.#.#.#.###.##..#',
      '#.#...#.......#...#',
      '#.#.###.###.#.#.###',
      '#....C...H..#...C.#',
      '###################',
    ],
    55,
    173,
    3,
    [patrol(3, 5, 10), patrol(5, 10, 15), patrol(9, 4, 8)],
  ),
  level(
    'Midnight Labyrinth',
    [
      '#####################',
      '#S....#...C.....#..C#',
      '#.###.#.###.###.#.#.#',
      '#...#.....#.......#.#',
      '###.###.#.#####.#.#.#',
      '#C..#..T#.....#.#...#',
      '#.#.#.#####.#.#.###.#',
      '#.#...#...F.#.......#',
      '#.#.###.#.#####.#.#.#',
      '#....C..#C...H..#C..#',
      '#####################',
    ],
    49,
    165,
    2,
    [patrol(1, 8, 14), patrol(3, 12, 16), patrol(7, 13, 18), patrol(9, 10, 14)],
  ),
] as const;
export const MOONLIGHT_HOME_BONUS = 2;
export const MOONLIGHT_TIME_PICKUP_MS = 8000;
export const MOONLIGHT_FREEZE_TICKS = 30;
export const MOONLIGHT_MAX_SCORE = MOONLIGHT_LEVELS.reduce(
  (sum, board) => sum + board.critters.length + MOONLIGHT_HOME_BONUS,
  0,
);

export interface MazeRound {
  level: MazeLevel;
  player: TablePoint;
  heading: ArcadeDirection | null;
  turn: ArcadeDirection | null;
  collected: Set<number>;
  usedPickups: Set<number>;
  patrolTick: number;
  graceTicks: number;
  freezeTicks: number;
  shield: boolean;
  home: boolean;
}

export interface MazeMove {
  outcome: 'bumped' | 'shielded' | 'collected' | 'home' | 'moving';
  power?: MazePower;
}

export function createMazeRound(level: MazeLevel = MOONLIGHT_LEVELS[0]): MazeRound {
  return {
    level,
    player: level.stable,
    heading: null,
    turn: null,
    collected: new Set(),
    usedPickups: new Set(),
    patrolTick: 0,
    graceTicks: 8,
    freezeTicks: 0,
    shield: false,
    home: false,
  };
}

export function mazeClouds(level: MazeLevel, tick: number): TablePoint[] {
  return level.patrols.map(
    (path, index) => path[(Math.floor(tick / level.cloudStride) + index) % path.length],
  );
}

function sameTile(a: TablePoint, b: TablePoint): boolean {
  return a.x === b.x && a.y === b.y;
}

function step(
  board: readonly string[],
  point: TablePoint,
  direction: ArcadeDirection | null,
): TablePoint | null {
  if (!direction) return null;
  const { x, y } = SHIFTS[direction];
  const next = { x: point.x + x, y: point.y + y };
  const tile = board[next.y]?.[next.x];
  return tile && tile !== '#' ? next : null;
}

export function advanceMaze(round: MazeRound): MazeMove {
  const { level } = round;
  const oldPatrolTick = round.patrolTick;
  if (round.freezeTicks > 0) round.freezeTicks--;
  else round.patrolTick++;
  round.graceTicks = Math.max(0, round.graceTicks - 1);
  const previous = round.player;
  const nextTurn = step(level.board, previous, round.turn);
  if (nextTurn) {
    round.heading = round.turn;
    round.turn = null;
  }
  round.player = nextTurn ?? step(level.board, previous, round.heading) ?? previous;
  if (round.player === previous) round.heading = null;

  const item = level.pickups.findIndex((pickup) => sameTile(pickup, round.player));
  const power = item >= 0 && !round.usedPickups.has(item) ? level.pickups[item].kind : undefined;
  if (power) round.usedPickups.add(item);
  if (power === 'shield') round.shield = true;
  if (power === 'freeze') round.freezeTicks = MOONLIGHT_FREEZE_TICKS;

  if (round.patrolTick !== oldPatrolTick && !round.freezeTicks && round.graceTicks === 0) {
    const clouds = mazeClouds(level, round.patrolTick);
    const prior = mazeClouds(level, oldPatrolTick);
    if (
      clouds.some(
        (cloud, index) =>
          sameTile(cloud, round.player) ||
          (sameTile(cloud, previous) && sameTile(prior[index], round.player)),
      )
    ) {
      round.graceTicks = 10;
      if (round.shield) {
        round.shield = false;
        return { outcome: 'shielded', power };
      }
      round.player = level.stable;
      round.heading = null;
      round.turn = null;
      return { outcome: 'bumped', power };
    }
  }
  if (
    round.collected.size === level.critters.length &&
    sameTile(round.player, level.stable) &&
    round.player !== previous
  ) {
    round.home = true;
    return { outcome: 'home', power };
  }
  const critter = level.critters.findIndex((point) => sameTile(point, round.player));
  if (critter < 0 || round.collected.has(critter)) return { outcome: 'moving', power };
  round.collected.add(critter);
  return { outcome: 'collected', power };
}
