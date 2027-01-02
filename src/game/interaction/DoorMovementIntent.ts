import type { DoorDirection } from './InteractionTarget';

export interface Vector {
  x: number;
  y: number;
}

export function doorNormal(direction: DoorDirection): Vector {
  const vertical = direction === 'up' || direction === 'down';
  const sign = direction === 'up' || direction === 'left' ? -1 : 1;
  return vertical ? { x: 0, y: sign } : { x: sign, y: 0 };
}

/** Require cardinal intent into a door; sideways motion and coasting after release
 * cannot accidentally enter. A diagonal is acceptable when its normal component
 * is at least as strong as its lateral component. */
export function matchesDoorDirection(
  direction: DoorDirection,
  movement: Vector | null | undefined,
): boolean {
  if (!movement) return false;
  const axis = doorNormal(direction);
  const normal = axis.x * movement.x + axis.y * movement.y;
  const lateral = axis.y * movement.x + axis.x * movement.y;
  return normal > 0 && normal >= Math.abs(lateral);
}
