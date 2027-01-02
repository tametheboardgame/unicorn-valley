import type { DoorDirection } from './InteractionTarget';

interface Vector {
  x: number;
  y: number;
}

/** Require cardinal intent into a door; sideways motion and coasting after release
 * cannot accidentally enter. A diagonal is acceptable when its normal component
 * is at least as strong as its lateral component. */
export function matchesDoorDirection(
  direction: DoorDirection,
  movement: Vector | null | undefined,
): boolean {
  if (!movement) return false;
  const vertical = direction === 'up' || direction === 'down';
  const sign = direction === 'up' || direction === 'left' ? -1 : 1;
  const normal = sign * (vertical ? movement.y : movement.x);
  const lateral = vertical ? movement.x : movement.y;
  return normal > 0 && normal >= Math.abs(lateral);
}
