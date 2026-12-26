export const CLAW_TRIES = 3;
export const CLAW_RAIL = { left: 289, right: 949, y: 216 };
export const CLAW_TOYS = [
  { x: 349, y: 442, radius: 19, turn: -23, shape: 'bear', symbol: '☁', colour: 0xc9ddf2 },
  { x: 464, y: 439, radius: 16, turn: 23, shape: 'star', symbol: '✦', colour: 0xfad48d },
  { x: 575, y: 439, radius: 19, turn: -20, shape: 'bunny', symbol: '♥', colour: 0xefabc4 },
  { x: 688, y: 437, radius: 17, turn: 19, shape: 'star', symbol: '☾', colour: 0xd8b9e8 },
  { x: 826, y: 441, radius: 20, turn: 18, shape: 'bunny', symbol: '◈', colour: 0x9fdbca },
  { x: 923, y: 438, radius: 17, turn: -26, shape: 'bear', symbol: '☾', colour: 0xaba6df },
  { x: 307, y: 463, radius: 17, turn: 14, shape: 'bunny', symbol: '◈', colour: 0xa3d8cb },
  { x: 399, y: 472, radius: 18, turn: -27, shape: 'star', symbol: '✦', colour: 0xf4bc88 },
  { x: 505, y: 465, radius: 21, turn: 18, shape: 'bear', symbol: '☾', colour: 0xb7a3d3 },
  { x: 623, y: 471, radius: 21, turn: -12, shape: 'bear', symbol: '♥', colour: 0xef9ab3 },
  { x: 744, y: 464, radius: 19, turn: -27, shape: 'bunny', symbol: '☁', colour: 0xaac8e8 },
  { x: 877, y: 467, radius: 18, turn: 11, shape: 'star', symbol: '✦', colour: 0xf0d087 },
] as const;

interface ClawTarget {
  x: number;
  radius: number;
}

export interface ClawMotion {
  x: number;
  velocity: number;
}

export function driveClaw(motion: ClawMotion, lever: number, deltaMs: number): ClawMotion {
  const dt = Math.min(deltaMs, 40) / 1000;
  const throttle = Math.max(-1, Math.min(1, lever));
  const resistance = throttle === 0 ? 25 : 12;
  const velocity =
    motion.velocity + (throttle * 420 - motion.velocity) * (1 - Math.exp(-dt * resistance));
  const x = Math.max(CLAW_RAIL.left, Math.min(CLAW_RAIL.right, motion.x + velocity * dt));
  return { x, velocity: x === CLAW_RAIL.left || x === CLAW_RAIL.right ? 0 : velocity };
}

export function clawGripX(motion: ClawMotion): number {
  return motion.x + motion.velocity * 0.05;
}

export function findClawToy(x: number, caught: ReadonlySet<number>, toys: readonly ClawTarget[]) {
  let nearest = -1;
  let distance = Infinity;
  toys.forEach((toy, index) => {
    const offset = Math.abs(toy.x - x);
    if (caught.has(index) || offset > toy.radius || offset > distance) return;
    nearest = index;
    distance = offset;
  });
  return nearest;
}

export function clawSlipChance(gripX: number, velocity: number, toy: ClawTarget): number {
  const offCentre = Math.min(1, Math.abs(toy.x - gripX) / toy.radius);
  const swing = Math.min(1, Math.abs(velocity) / 420);
  return 0.45 + offCentre * 0.25 + swing * 0.12;
}

export const CLAW_MODES = ['Steady', 'Classic', 'Trio'] as const;
export type ClawMode = (typeof CLAW_MODES)[number];
const TRIO = ['bear', 'star', 'bunny'] as const;

export function trioTarget(turn: number, round: number) {
  return TRIO[(turn + round) % TRIO.length];
}

// The original cabinet always uses its original radii and slip roll.
// Practice drills are deterministic. The lever still has to settle above a toy.
export function clawAttempt(
  mode: ClawMode,
  x: number,
  velocity: number,
  caught: ReadonlySet<number>,
  positions: readonly { x: number }[],
  turn: number,
  round: number,
) {
  const toys = positions.map(({ x }, i) => ({
    x,
    radius: CLAW_TOYS[i].radius + (mode === 'Steady' ? 6 : 0),
  }));
  const picked = findClawToy(x, caught, toys);
  const wrongShape =
    picked >= 0 && mode === 'Trio' && CLAW_TOYS[picked].shape !== trioTarget(turn, round);
  const slipChance =
    picked >= 0 && mode === 'Classic' ? clawSlipChance(x, velocity, toys[picked]) : 0;
  return { picked: wrongShape ? -1 : picked, wrongShape, slipChance };
}
