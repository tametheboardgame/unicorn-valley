import type { InteractionTarget } from './InteractionTarget';

/** One threshold for walking through, and one tap target that approaches it. */
export function createWalkInDoorTargets(
  id: string,
  label: string,
  actionLabel: string,
  position: InteractionTarget['position'],
  directArea: NonNullable<InteractionTarget['directArea']>,
  activate: () => void,
): InteractionTarget[] {
  const door: InteractionTarget = {
    id,
    label,
    actionLabel,
    actionKind: 'enter',
    position,
    interactionRadius: 31,
    priority: 25,
    result: { type: 'callback', activate },
  };
  return [
    { ...door, activationMode: 'automatic' },
    { ...door, id: `${id}:tap`, approachPosition: position, directArea },
  ];
}
