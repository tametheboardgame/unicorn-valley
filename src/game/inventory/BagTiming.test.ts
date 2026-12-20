import { describe, expect, it } from 'vitest';
import { AccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import { bagDuration, bagPose } from './BagTiming';

describe('Summoned Bag', () => {
  it('shows the bag before the bow, holds the look and reverses on close', () => {
    expect(bagPose(0, false).size).toBe(0);
    expect(bagPose(0.15, false).bow).toBe(0);
    expect(bagPose(0.15, false).size).toBeGreaterThan(0);
    expect(bagPose(0.8, false).bow).toBe(1);
    expect(bagPose(1, false)).toEqual(bagPose(0, true));
    expect(bagPose(1, true)).toEqual(bagPose(0, false));
  });
  it('keeps instant access after reload and honours reduced motion independently', () => {
    let value: string | null = null;
    const store = () =>
      new AccessibilitySettingsStore({
        getItem: () => value,
        setItem: (_, v) => {
          value = v;
        },
      });
    for (const closing of [false, true]) {
      expect(bagDuration(store().load(), closing)).toBeGreaterThan(0);
      store().update({ instantBag: true });
      expect(bagDuration(store().load(), closing)).toBe(0);
      store().update({ instantBag: false, reducedMotion: true });
      expect(bagDuration(store().load(), closing)).toBe(0);
      store().update({ reducedMotion: false });
      expect(bagDuration(store().load(), closing)).toBeGreaterThan(0);
    }
  });
});
