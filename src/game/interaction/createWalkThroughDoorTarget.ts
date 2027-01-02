import type { InteractionTarget } from './InteractionTarget';

/** A narrow, reachable player-centre threshold with invisible painted-door tap geometry.
 * Keep return and Continue spawn outside this circle; a tap only walks, never activates.
 */
export const WALK_THROUGH_DOOR_RADIUS = 34;

export function createWalkThroughDoorTarget(
  target: Omit<InteractionTarget, 'activationMode' | 'interactionRadius'>,
): InteractionTarget {
  return {
    ...target,
    actionKind: 'enter',
    activationMode: 'walk-through',
    interactionRadius: WALK_THROUGH_DOOR_RADIUS,
    worldAffordance: false,
  };
}
