import type { DoorDirection, InteractionTarget } from './InteractionTarget';
import { createWalkThroughDoorTarget } from './createWalkThroughDoorTarget';

/** One physical threshold and painted hit area; a tap walks to it without a separate prompt. */
export function createWalkInDoorTargets(
  id: string,
  label: string,
  actionLabel: string,
  position: InteractionTarget['position'],
  directArea: NonNullable<InteractionTarget['directArea']>,
  activate: () => void,
  doorDirection: DoorDirection = 'up',
): InteractionTarget[] {
  return [
    createWalkThroughDoorTarget(
      {
        id,
        label,
        actionLabel,
        position,
        priority: 25,
        doorDirection,
        directArea,
        result: { type: 'callback', activate },
      },
      31,
    ),
  ];
}
