import type { Green, Point } from './MoonbeamCourse';
export const tick = 1 / 120;
export function pinY(pin: { y: number; travel?: number }, t: number) {
  return pin.y + (pin.travel ?? 0) * Math.sin(t * 1.65);
}
export function ballAt(p: Point) {
  return { ...p, vx: 0, vy: 0 };
}
export type Ball = ReturnType<typeof ballAt>;
export function advance(g: Green, b: Ball, t: number, start: Point) {
  const speed = Math.hypot(b.vx, b.vy);
  const drag = Math.max(0, 1 - (310 * tick) / Math.max(speed, 1));
  b.vx *= drag;
  b.vy *= drag;
  if (g.slope && speed > 20) b.vy += g.slope * tick;
  b.x += b.vx * tick;
  b.y += b.vy * tick;
  for (const p of g.pins) {
    const dx = b.x - p.x,
      dy = b.y - pinY(p, t),
      dist = Math.hypot(dx, dy);
    if (dist >= p.r + 10) continue;
    const nx = dist ? dx / dist : 1,
      ny = dist ? dy / dist : 0;
    b.x = p.x + nx * (p.r + 10);
    b.y = pinY(p, t) + ny * (p.r + 10);
    const approach = b.vx * nx + b.vy * ny;
    if (approach < 0) {
      const impulse = -approach * (p.spring ? 2.12 : 1.8);
      b.vx += impulse * nx;
      b.vy += impulse * ny;
      const scale = Math.min(1, 1040 / Math.hypot(b.vx, b.vy));
      b.vx *= scale;
      b.vy *= scale;
    }
  }
  for (const [axis, v, max] of [
    ['x', 'vx', 890],
    ['y', 'vy', 430],
  ] as const) {
    if (b[axis] < 10 || b[axis] > max) {
      b[axis] = Math.max(10, Math.min(max, b[axis]));
      b[v] *= -0.87;
    }
  }
  if (g.bridges?.some((p) => Math.abs(b.x - p.x) < 58 && Math.abs(b.y - p.y) > 70)) {
    Object.assign(b, ballAt(start));
    return 'splash';
  }
  for (const { entry, exit, velocity } of g.portals ?? []) {
    if (Math.hypot(b.x - entry.x, b.y - entry.y) < 33) {
      Object.assign(b, exit, { vx: velocity.x, vy: velocity.y });
      return 'warp';
    }
  }
  if (Math.hypot(b.x - g.cup.x, b.y - g.cup.y) < 23 && Math.hypot(b.vx, b.vy) < 365) {
    Object.assign(b, ballAt(g.cup));
    return 'cup';
  }
  return Math.hypot(b.vx, b.vy) < 6 ? 'stop' : 'roll';
}
