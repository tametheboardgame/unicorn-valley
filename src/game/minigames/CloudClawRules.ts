export const CLAW_TRIES = 3;
export const CLAW_RAIL = { left: 289, right: 949, y: 216 };
export const CLAW_TOYS = [
  { x: 338, y: 470, radius: 27, symbol: '☁', colour: 0xc9ddf2 },
  { x: 477, y: 472, radius: 23, symbol: '✦', colour: 0xfad48d },
  { x: 621, y: 469, radius: 20, symbol: '♥', colour: 0xefabc4 },
  { x: 760, y: 465, radius: 24, symbol: '☾', colour: 0xd8b9e8 },
  { x: 898, y: 467, radius: 23, symbol: '◈', colour: 0x9fdbca },
] as const;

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

export function findClawToy(x: number, caught: ReadonlySet<number>): number {
  return CLAW_TOYS.findIndex(
    (toy, index) => !caught.has(index) && Math.abs(toy.x - x) <= toy.radius,
  );
}
