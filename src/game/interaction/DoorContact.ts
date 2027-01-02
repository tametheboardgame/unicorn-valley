import type { MapPoint, TraversalMapDefinition } from '../world/MapTraversal';
import { matchesDoorDirection } from './DoorMovementIntent';
import type { DoorDirection, InteractionTarget } from './InteractionTarget';

export interface DoorContact {
  position: MapPoint;
  direction: DoorDirection;
  halfWidth: number;
  depth: number;
}

const CONTACT_TOLERANCE = 5;
const BODY_HALF_X = 34;
const BODY_HALF_Y = 22;

export function doorNormal(direction: DoorDirection): MapPoint {
  return {
    x: direction === 'left' ? -1 : direction === 'right' ? 1 : 0,
    y: direction === 'up' ? -1 : direction === 'down' ? 1 : 0,
  };
}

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

function dot(a: MapPoint, b: MapPoint): number {
  return a.x * b.x + a.y * b.y;
}

/** If the authored face is just beyond a real solid footprint, the contact
 * is the accessible side of that footprint expanded by the rider's body.
 * Never require clipping through a wall to reach the authored line. */
function reachableFace(
  contact: DoorContact,
  lateralPosition: number,
  map: TraversalMapDefinition | null | undefined,
): number {
  const normal = doorNormal(contact.direction);
  const tangent = { x: normal.y, y: normal.x };
  const authored = dot(contact.position, normal);
  let face = authored;
  if (!map) return face;
  const normalBody = normal.x === 0 ? BODY_HALF_Y : BODY_HALF_X;
  const tangentBody = normal.x === 0 ? BODY_HALF_X : BODY_HALF_Y;
  for (const obstacle of map.colliders) {
    const centreNormal = dot(obstacle, normal);
    const centreTangent = dot(obstacle, tangent);
    const halfNormal = (normal.x === 0 ? obstacle.height : obstacle.width) / 2 + normalBody;
    const halfTangent = (normal.x === 0 ? obstacle.width : obstacle.height) / 2 + tangentBody;
    const nearFace = centreNormal - halfNormal;
    if (
      Math.abs(lateralPosition - centreTangent) <= halfTangent &&
      nearFace <= authored &&
      authored - nearFace <= contact.depth + normalBody &&
      centreNormal + halfNormal >= authored
    ) {
      face = Math.min(face, nearFace);
    }
  }
  const bounds = map.walkableBounds;
  if (bounds) {
    const edge =
      normal.x === 1
        ? bounds.x + bounds.width
        : normal.x === -1
          ? -bounds.x
          : normal.y === 1
            ? bounds.y + bounds.height
            : -bounds.y;
    const bodyFace = edge - normalBody;
    if (bodyFace < face && face - bodyFace <= contact.depth + normalBody) face = bodyFace;
  }
  return face;
}

export function isDoorAtContact(
  contact: DoorContact,
  point: MapPoint,
  map?: TraversalMapDefinition | null,
): boolean {
  const normal = doorNormal(contact.direction);
  const tangent = { x: normal.y, y: normal.x };
  const lateral = dot(point, tangent);
  if (Math.abs(lateral - dot(contact.position, tangent)) > contact.halfWidth) return false;
  const progress = dot(point, normal) - reachableFace(contact, lateral, map);
  return progress >= -CONTACT_TOLERANCE && progress <= contact.depth;
}

/** Contact or a real swept crossing, requiring fresh inward movement intent.
 * At a wall the actual displacement can be zero: an inward push at its
 * reachable face is the crossing. Sideways and coasting cannot activate. */
export function reachesDoorContact(
  contact: DoorContact,
  point: MapPoint,
  previous: MapPoint | null,
  movement: MapPoint | null | undefined,
  map?: TraversalMapDefinition | null,
): boolean {
  if (!matchesDoorDirection(contact.direction, movement)) return false;
  if (isDoorAtContact(contact, point, map)) return true;
  if (!previous || Math.hypot(point.x - previous.x, point.y - previous.y) > 100) return false;
  const normal = doorNormal(contact.direction);
  const tangent = { x: normal.y, y: normal.x };
  const face = reachableFace(contact, dot(point, tangent), map);
  const before = dot(previous, normal);
  const after = dot(point, normal);
  if (before >= face || after < face || after <= before) return false;
  const t = (face - before) / (after - before);
  const crossing = {
    x: previous.x + (point.x - previous.x) * t,
    y: previous.y + (point.y - previous.y) * t,
  };
  return isDoorAtContact(contact, crossing, map);
}
