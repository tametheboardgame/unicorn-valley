export interface TablePoint {
  x: number;
  y: number;
}

export interface TableDisc extends TablePoint {
  vx: number;
  vy: number;
  radius: number;
}

export function moveTableDisc(
  disc: TableDisc,
  target: TablePoint,
  speed: number,
  dt: number,
): void {
  const dx = target.x - disc.x;
  const dy = target.y - disc.y;
  const distance = Math.hypot(dx, dy);
  const portion = distance > 0 ? Math.min(1, (speed * dt) / distance) : 0;
  disc.vx = (dx * portion) / dt;
  disc.vy = (dy * portion) / dt;
  disc.x += disc.vx * dt;
  disc.y += disc.vy * dt;
}

export function bounceTableDisc(puck: TableDisc, mallet: TableDisc, speedLimit: number): boolean {
  const dx = puck.x - mallet.x;
  const dy = puck.y - mallet.y;
  const distance = Math.hypot(dx, dy);
  const gap = puck.radius + mallet.radius;
  if (distance >= gap) return false;

  const malletSpeed = Math.hypot(mallet.vx, mallet.vy);
  const nx = distance ? dx / distance : malletSpeed ? mallet.vx / malletSpeed : 0;
  const ny = distance ? dy / distance : malletSpeed ? mallet.vy / malletSpeed : 1;
  puck.x = mallet.x + nx * gap;
  puck.y = mallet.y + ny * gap;
  const closingSpeed = (puck.vx - mallet.vx) * nx + (puck.vy - mallet.vy) * ny;
  if (closingSpeed >= 0) return false;

  puck.vx -= 1.82 * closingSpeed * nx;
  puck.vy -= 1.82 * closingSpeed * ny;
  const speed = Math.hypot(puck.vx, puck.vy);
  if (speed > speedLimit) {
    puck.vx *= speedLimit / speed;
    puck.vy *= speedLimit / speed;
  }
  return closingSpeed < -30;
}
