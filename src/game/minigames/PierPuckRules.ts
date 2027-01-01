import {
  bounceTableDisc,
  moveTableDisc,
  type TableDisc,
  type TablePoint,
} from './ArcadeTablePhysics';

export const PIER_PUCK_TABLE = {
  width: 720,
  height: 406,
  keeperGoalWidth: 236,
  playerGoalWidth: 186,
} as const;
export const PIER_PUCK_MALLET_RADII = { player: 33, keeper: 22 } as const;
export const PIER_PUCK_GOALS_TO_WIN = 3;
export const PIER_PUCK_TICKETS_PER_GOAL = 2;
export const PIER_PUCK_MAX_TICKETS = PIER_PUCK_GOALS_TO_WIN * PIER_PUCK_TICKETS_PER_GOAL;
export const PIER_PUCK_STEP = 1 / 120;
const MALLET_SPEED = 820;
const PUCK_SPEED_LIMIT = 960;
const PUCK_RADIUS = 12;
const MID_X = PIER_PUCK_TABLE.width / 2;
const MID_Y = PIER_PUCK_TABLE.height / 2;
const PLAYER_START = { x: MID_X, y: PIER_PUCK_TABLE.height - 68 };
const KEEPER_START = { x: MID_X, y: 76 };

type Side = 'player' | 'keeper';

export const KEEPERS = ['Gentle', 'Classic', 'Striker'] as const;
type Keeper = (typeof KEEPERS)[number];
export interface PierPuckMatch {
  style: Keeper;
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

export function createPierPuckMatch(practice: boolean, style: Keeper = 'Classic'): PierPuckMatch {
  return {
    style: practice ? style : 'Classic',
    player: disc(PLAYER_START, PIER_PUCK_MALLET_RADII.player),
    keeper: disc(KEEPER_START, PIER_PUCK_MALLET_RADII.keeper),
    puck: disc({ x: MID_X, y: MID_Y }, PUCK_RADIUS),
    goals: { player: 0, keeper: 0 },
    scorer: null,
    winner: null,
    serveSeconds: 1.15,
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
  const radius = PIER_PUCK_MALLET_RADII.player;
  return {
    x: clamp(point.x, radius, PIER_PUCK_TABLE.width - radius),
    y: clamp(point.y, MID_Y + radius, PIER_PUCK_TABLE.height - radius),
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
    const goalWidth = top ? PIER_PUCK_TABLE.keeperGoalWidth : PIER_PUCK_TABLE.playerGoalWidth;
    if (Math.abs(crossX - MID_X) <= goalWidth / 2 - radius) {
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
  match.serveSeconds = 1.15;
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

function stepPierPuck(match: PierPuckMatch, target: TablePoint): boolean {
  const dt = PIER_PUCK_STEP;
  const { puck, player, keeper } = match;
  moveTableDisc(player, target, MALLET_SPEED, dt);
  match.keeperThinkSeconds -= dt;
  if (match.keeperThinkSeconds <= 0) {
    const gentle = match.style === 'Gentle',
      press = match.style === 'Striker';
    // The first keeper overcommits to the corners. The striker anticipates the pass and
    // challenges loose pucks, leaving space behind for a bank shot.
    const attack = puck.y < MID_Y - 12 && puck.vy > (press ? -280 : -170);
    const intercept = press ? puck.x + clamp(puck.vx * 0.14, -60, 60) : puck.x;
    match.keeperTarget = {
      x: clamp(
        puck.y < MID_Y + 48 ? (gentle ? MID_X + (puck.x - MID_X) * 1.6 : intercept) : MID_X,
        keeper.radius,
        PIER_PUCK_TABLE.width - keeper.radius,
      ),
      y: attack ? clamp(puck.y - (press ? 22 : 38), 62, MID_Y - keeper.radius) : KEEPER_START.y,
    };
    match.keeperThinkSeconds = gentle ? 0.47 : press ? 0.21 : match.practice ? 0.34 : 0.25;
  }
  moveTableDisc(
    keeper,
    match.keeperTarget,
    match.style === 'Striker' ? 305 : match.practice ? 230 : 310,
    dt,
  );
  if (match.serveSeconds > 0) {
    match.serveSeconds = Math.max(0, match.serveSeconds - dt);
    if (match.serveSeconds === 0) {
      const alternating = (match.goals.player + match.goals.keeper) % 2 === 0 ? 1 : -1;
      const speed = match.practice ? 235 : 260;
      puck.vx = speed * 0.3 * alternating;
      puck.vy = match.scorer === 'player' ? -speed : speed;
    }
    return false;
  }

  const playerContact = bounceTableDisc(puck, player, PUCK_SPEED_LIMIT);
  const keeperContact = bounceTableDisc(puck, keeper, PUCK_SPEED_LIMIT);
  const vx = puck.vx;
  const vy = puck.vy;
  const scorer = movePierPuck(puck, dt);
  if (scorer) {
    setPierPuckGoal(match, scorer);
    return false;
  }
  match.slowSeconds = Math.hypot(puck.vx, puck.vy) < 34 ? match.slowSeconds + dt : 0;
  if (match.slowSeconds >= 1.4) {
    match.scorer = null;
    resetPierPuckServe(match);
  }
  return (
    playerContact ||
    keeperContact ||
    (Math.abs(vx) > 30 && vx * puck.vx < 0) ||
    (Math.abs(vy) > 30 && vy * puck.vy < 0)
  );
}

export function advancePierPuck(
  match: PierPuckMatch,
  frameSeconds: number,
  aim: TablePoint,
): boolean {
  let contact = false;
  const target = pierPuckPlayerTarget(aim);
  match.remainder += clamp(frameSeconds, 0, 0.1);
  while (!match.winner && match.remainder + 1e-9 >= PIER_PUCK_STEP) {
    match.remainder -= PIER_PUCK_STEP;
    contact = stepPierPuck(match, target) || contact;
  }
  return contact;
}
