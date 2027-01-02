import type { MapPoint } from '../world/MapTraversal';
import { doorNormal, matchesDoorDirection } from './DoorMovementIntent';
import type { DoorDirection, InteractionTarget } from './InteractionTarget';

export interface DoorContact {
  position: MapPoint;
  direction: DoorDirection;
  halfWidth: number;
  depth: number;
}

const CONTACT_TOLERANCE = 5;

/** Unlike a circular trigger, a doorway has a face and a lateral opening.
 * The painted hit area is deliberately generous for touch; only its central
 * opening (or a specifically authored face) is a physical walking contact. */
export function resolveDoorContact(target: InteractionTarget, point: MapPoint): DoorContact {
  const direction = target.doorDirection ?? 'up';
  const vertical = doorNormal(direction).y !== 0;
  const area = target.directArea;
  const paintedHalfWidth = (vertical ? area?.width : area?.height) ?? target.interactionRadius * 2;
  return {
    position: target.doorContact?.position ?? point,
    direction,
    halfWidth:
      target.doorContact?.halfWidth ??
      Math.min(paintedHalfWidth / 2, target.interactionRadius * 1.6),
    depth: target.interactionRadius,
  };
}

export function isDoorAtContact(contact: DoorContact, point: MapPoint): boolean {
  return reachesDoorContact(contact, point, null, doorNormal(contact.direction));
}

/** Accept a real inward push even if a wall prevents actual displacement.
 * A swept crossing is bounded to one plausible frame, and must cross the
 * opening laterally as well as its normal face. */
export function reachesDoorContact(
  contact: DoorContact,
  point: MapPoint,
  previous: MapPoint | null,
  movement: MapPoint | null | undefined,
  blocked?: Partial<Record<DoorDirection, boolean>>,
): boolean {
  const { position, direction, depth, halfWidth } = contact;
  if (!matchesDoorDirection(direction, movement)) return false;
  const normal = doorNormal(direction);
  const axis = normal.y ? 'y' : 'x';
  const side = normal.y ? 'x' : 'y';
  const sign = normal[axis];
  const lateral = point[side] - position[side];
  const after = sign * (point[axis] - position[axis]);
  // Arcade marks blocked against STATIC bodies and world bounds (unlike
  // touching, which also includes moving residents). A genuine attempted
  // push against that wall within the painted opening is sufficient, even
  // when its authored centre lies just beyond the reachable collision face.
  const tolerance = blocked?.[direction] ? depth + 22 : CONTACT_TOLERANCE;
  if (Math.abs(lateral) <= halfWidth && after >= -tolerance && after <= depth) return true;
  if (!previous || Math.hypot(point.x - previous.x, point.y - previous.y) > 100) return false;
  const before = sign * (previous[axis] - position[axis]);
  if (before >= 0 || after < 0) return false;
  const start = previous[side] - position[side];
  return Math.abs(start - ((lateral - start) * before) / (after - before)) <= halfWidth;
}
