import { describe, expect, it } from 'vitest';
import { COTTAGE_EXIT_WALK_THROUGH, COTTAGE_INTERIOR_MAP } from '../world/CottageInteriorMap';
import { MOONFLOWER_COTTAGE_WALK_THROUGH, MOONFLOWER_GLADE_MAP } from '../world/MoonflowerGladeMap';
import { isPointBlocked } from '../world/MapTraversal';
import { WALK_THROUGH_DOOR_RADIUS } from './createWalkThroughDoorTarget';
import { WalkThroughCrossingTracker } from './WalkThroughCrossingTracker';

describe('WalkThroughCrossingTracker', () => {
  const door = (inside: boolean) => [{ id: 'door', inside }];
  it('does not bounce on entry or cold Continue, and fires only on a new crossing', () => {
    const tracker = new WalkThroughCrossingTracker();
    expect(tracker.observe(door(true), true).size).toBe(0);
    expect(tracker.observe(door(true), true).size).toBe(0);
    expect(tracker.observe(door(false), true).size).toBe(0);
    expect([...tracker.observe(door(true), true)]).toEqual(['door']);
    expect(tracker.observe(door(true), true).size).toBe(0);
  });
  it('does not defer a suppressed or modal crossing until the dialogue closes', () => {
    const tracker = new WalkThroughCrossingTracker();
    tracker.observe(door(false), true);
    expect(tracker.observe(door(true), false).size).toBe(0);
    expect(tracker.observe(door(true), true).size).toBe(0);
    tracker.observe(door(false), true);
    expect([...tracker.observe(door(true), true)]).toEqual(['door']);
  });
  it('disarms a newly unlocked or reappearing occupied door until the player clears it', () => {
    const tracker = new WalkThroughCrossingTracker();
    tracker.observe(door(false), true);
    tracker.observe([], true);
    expect(tracker.observe(door(true), true).size).toBe(0);
    tracker.observe(door(false), true);
    expect([...tracker.observe(door(true), true)]).toEqual(['door']);
  });
  it('tracks independent thresholds without a duplicate held activation', () => {
    const tracker = new WalkThroughCrossingTracker();
    tracker.observe(
      [
        { id: 'a', inside: false },
        { id: 'b', inside: false },
      ],
      true,
    );
    expect([
      ...tracker.observe(
        [
          { id: 'a', inside: true },
          { id: 'b', inside: false },
        ],
        true,
      ),
    ]).toEqual(['a']);
    expect([
      ...tracker.observe(
        [
          { id: 'a', inside: true },
          { id: 'b', inside: true },
        ],
        true,
      ),
    ]).toEqual(['b']);
  });
});

it('keeps both cottage thresholds traversable and arrival spawns outside the trigger', () => {
  expect(
    isPointBlocked(MOONFLOWER_COTTAGE_WALK_THROUGH.threshold, MOONFLOWER_GLADE_MAP.colliders, 30),
  ).toBe(false);
  expect(isPointBlocked(COTTAGE_EXIT_WALK_THROUGH, COTTAGE_INTERIOR_MAP.colliders, 30)).toBe(false);
  expect(
    Math.hypot(
      MOONFLOWER_COTTAGE_WALK_THROUGH.threshold.x - MOONFLOWER_COTTAGE_WALK_THROUGH.outsideReturn.x,
      MOONFLOWER_COTTAGE_WALK_THROUGH.threshold.y - MOONFLOWER_COTTAGE_WALK_THROUGH.outsideReturn.y,
    ),
  ).toBeGreaterThan(WALK_THROUGH_DOOR_RADIUS);
  expect(
    Math.hypot(
      COTTAGE_EXIT_WALK_THROUGH.x - COTTAGE_INTERIOR_MAP.playerSpawn.x,
      COTTAGE_EXIT_WALK_THROUGH.y - COTTAGE_INTERIOR_MAP.playerSpawn.y,
    ),
  ).toBeGreaterThan(WALK_THROUGH_DOOR_RADIUS);
});
