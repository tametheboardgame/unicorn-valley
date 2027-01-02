import type { TableDisc, TablePoint } from './ArcadeTablePhysics';

export const BILLIARD_TABLE = { width: 768, height: 336 } as const;
export const BILLIARD_SHOTS = 8;
export const BILLIARD_TARGETS = 3;
export const BILLIARD_TICKETS_PER_BALL = 2;
const BALL_RADIUS = 12;
const STEP = 1 / 120;
const POCKET_RADIUS = 27;
export const BILLIARD_POCKETS = [0, BILLIARD_TABLE.width / 2, BILLIARD_TABLE.width].flatMap((x) =>
  [0, BILLIARD_TABLE.height].map((y) => ({ x, y })),
);

interface PoolBall extends TableDisc {
  colour: number;
  sunk: boolean;
}

export interface BilliardRound {
  balls: PoolBall[];
  shots: number;
  remaining: number;
  moving: boolean;
  scratched: boolean;
  remainder: number;
}

function ball(x: number, y: number, colour: number): PoolBall {
  return { x, y, vx: 0, vy: 0, radius: BALL_RADIUS, colour, sunk: false };
}

export const RACKS = ['Harbour', 'Classic', 'Reef'] as const;
type Rack = (typeof RACKS)[number];
const starts: Record<Rack, [number, number][]> = {
  Harbour: [
    [384, 168],
    [384, 46],
    [713, 24],
    [55, 312],
  ],
  Classic: [
    [165, 250],
    [321, 180],
    [538, 104],
    [617, 228],
  ],
  Reef: [
    [185, 185],
    [355, 124],
    [397, 211],
    [541, 156],
  ],
};
export function createBilliardRound(rack: Rack = 'Classic'): BilliardRound {
  const [cue, pink, gold, violet] = starts[rack];
  return {
    balls: [
      ball(...cue, 0xfff1cd),
      ball(...pink, 0xf2a7a3),
      ball(...gold, 0xffd68a),
      ball(...violet, 0xbbade6),
    ],
    shots: 0,
    remaining: BILLIARD_TARGETS,
    moving: false,
    scratched: false,
    remainder: 0,
  };
}

export function takeBilliardShot(round: BilliardRound, angle: number, power: number): boolean {
  if (round.moving || round.shots >= BILLIARD_SHOTS || !round.remaining) return false;
  const speed = 210 + 740 * Math.max(0, Math.min(power, 1));
  Object.assign(round.balls[0], { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
  round.shots++;
  round.moving = true;
  round.scratched = false;
  round.remainder = 0;
  return true;
}

function moveBall(ball: PoolBall): boolean {
  ball.x += ball.vx * STEP;
  ball.y += ball.vy * STEP;
  if (
    BILLIARD_POCKETS.some(
      (pocket) => Math.hypot(pocket.x - ball.x, pocket.y - ball.y) <= POCKET_RADIUS,
    )
  ) {
    ball.sunk = true;
    ball.vx = 0;
    ball.vy = 0;
    return true;
  }
  if (ball.x < ball.radius || ball.x > BILLIARD_TABLE.width - ball.radius) {
    ball.x = Math.max(ball.radius, Math.min(BILLIARD_TABLE.width - ball.radius, ball.x));
    ball.vx *= -0.8;
  }
  if (ball.y < ball.radius || ball.y > BILLIARD_TABLE.height - ball.radius) {
    ball.y = Math.max(ball.radius, Math.min(BILLIARD_TABLE.height - ball.radius, ball.y));
    ball.vy *= -0.8;
  }
  const speed = Math.hypot(ball.vx, ball.vy);
  const retained = speed > 8 ? Math.max(0, 1 - STEP * (0.72 + 90 / speed)) : 0;
  ball.vx *= retained;
  ball.vy *= retained;
  return false;
}

function resolveBallContact(a: PoolBall, b: PoolBall): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const gap = a.radius + b.radius - distance;
  if (gap <= 0) return false;
  const nx = distance ? dx / distance : 1;
  const ny = distance ? dy / distance : 0;
  a.x -= (nx * gap) / 2;
  a.y -= (ny * gap) / 2;
  b.x += (nx * gap) / 2;
  b.y += (ny * gap) / 2;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return false;
  const impulse = closing * 0.97;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
  return closing > 30;
}

function restoreCue(round: BilliardRound): void {
  const targets = round.balls.slice(1).filter((ball) => !ball.sunk);
  const spots = [165, 105, 225].flatMap((x) => [250, 168, 86].map((y) => ({ x, y })));
  const spot = spots.find(({ x, y }) =>
    targets.every((ball) => Math.hypot(ball.x - x, ball.y - y) > 2 * BALL_RADIUS),
  );
  if (spot) Object.assign(round.balls[0], spot, { sunk: false });
}

export function advanceBilliardRound(round: BilliardRound, seconds: number): boolean {
  let contact = false;
  round.remainder += Math.min(seconds, 0.075);
  while (round.moving && round.remainder >= STEP) {
    round.remainder -= STEP;
    const { balls } = round;
    for (let index = 0; index < balls.length; index++) {
      const ball = balls[index];
      if (ball.sunk) continue;
      const vx = ball.vx;
      const vy = ball.vy;
      if (!moveBall(ball)) {
        contact =
          contact ||
          (Math.abs(vx) > 30 && vx * ball.vx < 0) ||
          (Math.abs(vy) > 30 && vy * ball.vy < 0);
        continue;
      }
      if (index === 0) round.scratched = true;
      else round.remaining--;
    }
    for (let a = 0; a < balls.length; a++) {
      if (balls[a].sunk) continue;
      for (let b = a + 1; b < balls.length; b++) {
        if (!balls[b].sunk) contact = resolveBallContact(balls[a], balls[b]) || contact;
      }
    }
    round.moving = balls.some(({ vx, vy }) => vx !== 0 || vy !== 0);
    if (!round.moving && round.scratched) restoreCue(round);
  }
  return contact;
}

export function billiardGuideEnd(round: BilliardRound, angle: number): TablePoint {
  const cue = round.balls[0];
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const railX = dx >= 0 ? BILLIARD_TABLE.width - BALL_RADIUS : BALL_RADIUS;
  const railY = dy >= 0 ? BILLIARD_TABLE.height - BALL_RADIUS : BALL_RADIUS;
  let distance = Math.min(
    Math.abs(dx) > 0.0001 ? (railX - cue.x) / dx : Infinity,
    Math.abs(dy) > 0.0001 ? (railY - cue.y) / dy : Infinity,
    380,
  );
  for (const ball of round.balls.slice(1)) {
    if (ball.sunk) continue;
    const x = ball.x - cue.x;
    const y = ball.y - cue.y;
    const along = x * dx + y * dy;
    const sideways = Math.abs(x * dy - y * dx);
    if (along > 0 && sideways < 2 * BALL_RADIUS) {
      distance = Math.min(distance, along - Math.sqrt((2 * BALL_RADIUS) ** 2 - sideways ** 2));
    }
  }
  return { x: cue.x + dx * distance, y: cue.y + dy * distance };
}
