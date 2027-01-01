export interface FootstepPoint {
  x: number;
  y: number;
}

const STRIDE_DISTANCE = 76;
const MIN_STEP_INTERVAL_MS = 220;
const MAX_SAMPLE_INTERVAL_MS = 1000;
const MAX_SPEED_PX_PER_MS = 0.9;
const MIN_MOVED_PX = 1;

/** Distance travelled by the actual world sprite, not input or animation time.
 * Scene changes, blocked motion, idle, stale samples and teleports reset stride.
 */
export class FootstepCadence {
  private previous: { token: object; point: FootstepPoint; now: number } | null = null;
  private distance = 0;
  private lastStep = -Infinity;

  public reset(): void {
    this.previous = null;
    this.distance = 0;
    this.lastStep = -Infinity;
  }

  public sample(token: object, point: FootstepPoint, now: number, moving: boolean): boolean {
    const previous = this.previous;
    this.previous = { token, point: { x: point.x, y: point.y }, now };
    if (!moving || !previous || token !== previous.token) {
      this.distance = 0;
      this.lastStep = -Infinity;
      return false;
    }
    const dt = now - previous.now;
    const moved = Math.hypot(point.x - previous.point.x, point.y - previous.point.y);
    if (
      !Number.isFinite(moved) ||
      dt <= 0 ||
      dt > MAX_SAMPLE_INTERVAL_MS ||
      moved / dt > MAX_SPEED_PX_PER_MS ||
      moved < MIN_MOVED_PX
    ) {
      this.distance = 0;
      return false;
    }
    this.distance = Math.min(STRIDE_DISTANCE * 1.5, this.distance + moved);
    if (this.distance < STRIDE_DISTANCE || now - this.lastStep < MIN_STEP_INTERVAL_MS) return false;
    this.distance -= STRIDE_DISTANCE;
    this.lastStep = now;
    return true;
  }
}
