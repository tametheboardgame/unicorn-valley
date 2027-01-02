import { matchesDoorDirection } from '../interaction/DoorMovementIntent';
import type { DoorDirection } from '../interaction/InteractionTarget';
import type { MapPoint, TraversalMapDefinition } from '../world/MapTraversal';
import { findClickNavigationPath } from './ClickNavigationPath';

/** A direct door tap from the side walks to a reachable point on the ordinary
 * ingress side first, then through the real threshold. Some tight interiors
 * cannot fit another full waypoint; a direct physical arrival remains valid
 * only because the player deliberately tapped this specific painted door. */
export function findDoorNavigationPath(
  map: TraversalMapDefinition,
  start: MapPoint,
  threshold: MapPoint,
  direction: DoorDirection,
  radius: number,
): MapPoint[] {
  const delta = { x: threshold.x - start.x, y: threshold.y - start.y };
  if (Math.hypot(delta.x, delta.y) > radius && !matchesDoorDirection(direction, delta)) {
    const normal = {
      x: direction === 'right' ? 1 : direction === 'left' ? -1 : 0,
      y: direction === 'down' ? 1 : direction === 'up' ? -1 : 0,
    };
    for (const extra of [50, 24, 8]) {
      const distance = radius + extra;
      const approach = {
        x: threshold.x - normal.x * distance,
        y: threshold.y - normal.y * distance,
      };
      const first = findClickNavigationPath(map, start, approach);
      const end = first.at(-1);
      if (!end || Math.hypot(end.x - approach.x, end.y - approach.y) > 1) continue;
      const last = findClickNavigationPath(map, approach, threshold);
      const final = last.at(-1);
      if (final && Math.hypot(final.x - threshold.x, final.y - threshold.y) < radius) {
        return [...first, ...last];
      }
    }
  }
  return findClickNavigationPath(map, start, threshold);
}
