import {
  bounceTableDisc,
  moveTableDisc,
  type TableDisc,
  type TablePoint,
} from './ArcadeTablePhysics';

export const PIER_PUCK_TABLE = { width: 720, height: 406, goalWidth: 198 } as const;
export const PIER_PUCK_GOALS_TO_WIN = 3;
export const PIER_PUCK_TICKETS_PER_GOAL = 2;
export const PIER_PUCK_MAX_TICKETS = PIER_PUCK_GOALS_TO_WIN * PIER_PUCK_TICKETS_PER_GOAL;
export const PIER_PUCK_STEP = 1 / 120;
const MALLET_SPEED = 820;
const PUCK_SPEED_LIMIT = 1_190;
const MALLET_RADIUS = 25;
const PUCK_RADIUS = 12;
const MID_X = PIER_PUCK_TABLE.width / 2;
const MID_Y = PIER_PUCK_TABLE.height / 2;
const PLAYER_START = { x: MID_X, y: PIER_PUCK_TABLE.height - 68 };
const KEEPER_START = { x: MID_X, y: 76 };

type Side = 'player' | 'keeper';

export interface PierPuckMatch {
  player: TableDisc;
  keeper: TableDisc;
  puck: TableDisc;
  goals: Record<Side, number>;
  scorer: Side | null;
  winner: Side | null;
  serveSeconds: number;
  slowSeconds: number;
  remainder: number;
  keeperThinkSeconds: number;
  keeperTarget: TablePoint;
  practice: boolean;
}

function disc(point: TablePoint, radius: number): TableDisc {
  return { ...point, radius, vx: 0, vy: 0 };
}

export function createPierPuckMatch(practice: boolean): PierPuckMatch {
  return {
    player: disc(PLAYER_START, MALLET_RADIUS),
    keeper: disc(KEEPER_START, MALLET_RADIUS),
    puck: disc({ x: MID_X, y: MID_Y }, PUCK_RADIUS),
    goals: { player: 0, keeper: 0 },
    scorer: null,
    winner: null,
    serveSeconds: 0.8,
    slowSeconds: 0,
    remainder: 0,
    keeperThinkSeconds: 0,
    keeperTarget: KEEPER_START,
    practice,
  };
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(value, high));
}

export function pierPuckPlayerTarget(point: TablePoint): TablePoint {
  return {
    x: clamp(point.x, MALLET_RADIUS, PIER_PUCK_TABLE.width - MALLET_RADIUS),
    y: clamp(point.y, MID_Y + MALLET_RADIUS, PIER_PUCK_TABLE.height - MALLET_RADIUS),
  };
}

/** Advance the puck and test the end-line crossing at its interpolated x position. */
export function movePierPuck(puck: TableDisc, dt: number): Side | null {
  const beforeX = puck.x;
  const beforeY = puck.y;
  const { radius } = puck;
  const endY = PIER_PUCK_TABLE.height - radius;
  puck.x += puck.vx * dt;
  puck.y += puck.vy * dt;
  if (puck.x < radius || puck.x > PIER_PUCK_TABLE.width - radius) {
    puck.x = clamp(puck.x, radius, PIER_PUCK_TABLE.width - radius);
    puck.vx *= -0.92;
  }

  if (puck.y < radius || puck.y > endY) {
    const top = puck.y < radius;
    const boundary = top ? radius : endY;
    const fraction = clamp((boundary - beforeY) / (puck.y - beforeY), 0, 1);
    const crossX = beforeX + (puck.x - beforeX) * fraction;
    if (Math.abs(crossX - MID_X) <= PIER_PUCK_TABLE.goalWidth / 2 - radius) {
      return top ? 'player' : 'keeper';
    }
    puck.y = boundary;
    puck.vy *= -0.92;
  }
  const drag = 1 - 0.43 * dt;
  puck.vx *= drag;
  puck.vy *= drag;
  return null;
}

function resetPierPuckServe(match: PierPuckMatch): void {
  match.puck = disc({ x: MID_X, y: MID_Y }, PUCK_RADIUS);
  match.serveSeconds = 0.95;
  match.slowSeconds = 0;
}

function setPierPuckGoal(match: PierPuckMatch, scorer: Side): void {
  match.goals[scorer]++;
  match.scorer = scorer;
  if (match.goals[scorer] === PIER_PUCK_GOALS_TO_WIN) {
    match.winner = scorer;
    return;
  }
  resetPierPuckServe(match);
}

function stepPierPuck(match: PierPuckMatch, target: TablePoint): void {
  const dt = PIER_PUCK_STEP;
  const { puck, player, keeper } = match;
  moveTableDisc(player, target, MALLET_SPEED, dt);
  match.keeperThinkSeconds -= dt;
  if (match.keeperThinkSeconds <= 0) {
    const attack = puck.y < MID_Y - 12 && puck.vy > -170;
    match.keeperTarget = {
      x: clamp(
        puck.y < MID_Y + 48 ? puck.x : MID_X,
        MALLET_RADIUS,
        PIER_PUCK_TABLE.width - MALLET_RADIUS,
      ),
      y: attack ? clamp(puck.y - 38, 62, MID_Y - MALLET_RADIUS) : KEEPER_START.y,
    };
    match.keeperThinkSeconds = match.practice ? 0.25 : 0.17;
  }
  moveTableDisc(keeper, match.keeperTarget, match.practice ? 300 : 420, dt);
  if (match.serveSeconds > 0) {
    match.serveSeconds = Math.max(0, match.serveSeconds - dt);
    if (match.serveSeconds === 0) {
      const alternating = (match.goals.player + match.goals.keeper) % 2 === 0 ? 1 : -1;
      puck.vx = 115 * alternating;
      puck.vy = match.scorer === 'player' ? -310 : 310;
    }
    return;
  }

  bounceTableDisc(puck, player, PUCK_SPEED_LIMIT);
  bounceTableDisc(puck, keeper, PUCK_SPEED_LIMIT);
  const scorer = movePierPuck(puck, dt);
  if (scorer) {
    setPierPuckGoal(match, scorer);
    return;
  }
  match.slowSeconds = Math.hypot(puck.vx, puck.vy) < 34 ? match.slowSeconds + dt : 0;
  if (match.slowSeconds >= 1.4) {
    match.scorer = null;
    resetPierPuckServe(match);
  }
}

export function advancePierPuck(match: PierPuckMatch, frameSeconds: number, aim: TablePoint): void {
  const target = pierPuckPlayerTarget(aim);
  match.remainder += clamp(frameSeconds, 0, 0.1);
  while (!match.winner && match.remainder + 1e-9 >= PIER_PUCK_STEP) {
    match.remainder -= PIER_PUCK_STEP;
    stepPierPuck(match, target);
  }
}
