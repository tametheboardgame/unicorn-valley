import type { InteractionTarget } from './InteractionTarget';

/** An oriented physical doorway with generous invisible painted-door tap geometry.
 * The contact face owns entry; the radius bounds opening width and contact depth.
 */
export const WALK_THROUGH_DOOR_RADIUS = 34;

export function createWalkThroughDoorTarget(
  target: Omit<InteractionTarget, 'activationMode' | 'interactionRadius'>,
  radius = WALK_THROUGH_DOOR_RADIUS,
): InteractionTarget {
  return {
    ...target,
    actionKind: 'enter',
    doorDirection: target.doorDirection ?? 'up',
    activationMode: 'walk-through',
    interactionRadius: radius,
    worldAffordance: false,
  };
}
