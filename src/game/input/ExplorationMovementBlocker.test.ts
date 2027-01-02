import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import {
  endWorldDoorTransition,
  isWorldDoorTransitionActive,
  tryBeginWorldDoorTransition,
} from '../interaction/WorldDoorTransitionState';
import {
  isBlockingExplorationObject,
  isExplorationMovementBlocked,
} from './ExplorationMovementBlocker';

describe('isBlockingExplorationObject', () => {
  it('blocks movement only for a visible active controls modal', () => {
    expect(isBlockingExplorationObject('exploration-controls-panel', true, true)).toBe(true);
    expect(isBlockingExplorationObject('exploration-controls-panel', true, false)).toBe(false);
  });

  it('does not block movement for ordinary feedback overlays', () => {
    expect(isBlockingExplorationObject('crystal-brook-story-feedback', true, true)).toBe(false);
  });
});

describe('committed physical transit lock', () => {
  it('blocks source and destination scenes of one game until transit ends, not other games', () => {
    const game = {};
    const sceneFor = (owner: object) =>
      ({
        game: owner,
        children: { getByName: () => null, list: [] },
      }) as unknown as Phaser.Scene;
    const source = sceneFor(game);
    const destination = sceneFor(game);
    const other = sceneFor({});

    expect(isExplorationMovementBlocked(source)).toBe(false);
    expect(tryBeginWorldDoorTransition(game)).toBe(true);
    expect(tryBeginWorldDoorTransition(game)).toBe(false);
    expect(isWorldDoorTransitionActive(source)).toBe(true);
    expect(isExplorationMovementBlocked(source)).toBe(true);
    expect(isExplorationMovementBlocked(destination)).toBe(true);
    expect(isExplorationMovementBlocked(other)).toBe(false);

    endWorldDoorTransition(game);
    expect(isWorldDoorTransitionActive(destination)).toBe(false);
    expect(isExplorationMovementBlocked(source)).toBe(false);
    expect(isExplorationMovementBlocked(destination)).toBe(false);
    expect(tryBeginWorldDoorTransition(game)).toBe(true);
    endWorldDoorTransition(game);
  });
});
