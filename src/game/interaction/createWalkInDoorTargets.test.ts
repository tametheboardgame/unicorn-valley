import { describe, expect, it, vi } from 'vitest';
import { createWalkInDoorTargets } from './createWalkInDoorTargets';
import {
  selectInteractionTarget,
  selectWalkThroughInteractionTarget,
} from './InteractionTargeting';

describe('physical arcade and village door target', () => {
  it('uses one unchanged threshold and hit area, without an explicit button or remote activation', () => {
    const activate = vi.fn();
    const position = { x: 70, y: 100 };
    const directArea = { width: 144, height: 66, offsetY: -15 };
    const targets = createWalkInDoorTargets(
      'room',
      'Room',
      'Enter',
      position,
      directArea,
      activate,
    );
    expect(targets).toHaveLength(1);
    expect(targets[0]).toMatchObject({
      id: 'room',
      activationMode: 'walk-through',
      interactionRadius: 31,
      position,
      directArea,
      worldAffordance: false,
    });
    expect(selectInteractionTarget(position, targets)).toBeNull();
    expect(selectWalkThroughInteractionTarget({ x: 70, y: 140 }, targets)).toBeNull();
    expect(selectWalkThroughInteractionTarget(position, targets)?.id).toBe('room');
    expect(activate).not.toHaveBeenCalled();
  });
});
