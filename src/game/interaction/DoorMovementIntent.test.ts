import { describe, expect, it } from 'vitest';
import { matchesDoorDirection } from './DoorMovementIntent';
import { WalkThroughCrossingTracker } from './WalkThroughCrossingTracker';

describe('directional physical doors', () => {
  it('only chooses the matching vertical direction, never lateral or idle/coast intent', () => {
    expect(matchesDoorDirection('up', { x: 0, y: -200 })).toBe(true);
    expect(matchesDoorDirection('up', { x: 200, y: 0 })).toBe(false);
    expect(matchesDoorDirection('down', { x: -200, y: 0 })).toBe(false);
    expect(matchesDoorDirection('down', { x: 0, y: -200 })).toBe(false);
    expect(matchesDoorDirection('down', { x: 0, y: 0 })).toBe(false);
    expect(matchesDoorDirection('down', { x: 20, y: 100 })).toBe(true);
    expect(matchesDoorDirection('down', { x: 100, y: 20 })).toBe(false);
    expect(matchesDoorDirection('left', { x: -100, y: 0 })).toBe(true);
    expect(matchesDoorDirection('right', { x: 100, y: 0 })).toBe(true);
  });
  it('allows passing a threshold sideways and then deliberately pressing up while inside', () => {
    const tracker = new WalkThroughCrossingTracker();
    tracker.observe([{ id: 'door', inside: false, directed: false }], true);
    expect(tracker.observe([{ id: 'door', inside: true, directed: false }], true).size).toBe(0);
    expect(tracker.observe([{ id: 'door', inside: true, directed: true }], true).size).toBe(1);
    expect(tracker.observe([{ id: 'door', inside: true, directed: true }], true).size).toBe(0);
  });
  it('does not restore an inherited or modal-blocked directional crossing while still occupied', () => {
    const tracker = new WalkThroughCrossingTracker();
    tracker.observe([{ id: 'door', inside: false, directed: true }], true);
    expect(tracker.observe([{ id: 'door', inside: true, directed: false }], false).size).toBe(0);
    expect(tracker.observe([{ id: 'door', inside: true, directed: true }], true).size).toBe(0);
    tracker.observe([{ id: 'door', inside: false, directed: false }], true);
    expect(tracker.observe([{ id: 'door', inside: true, directed: true }], true).size).toBe(1);
  });
});
