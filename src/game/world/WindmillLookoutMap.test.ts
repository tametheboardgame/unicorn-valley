import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { isPointBlocked } from './MapTraversal';
import { RAINBOW_MEADOW_MAP } from './RainbowMeadowMap';
import { LOOKOUT_MAP, LOOKOUT_RETURN, LOOKOUT_STOPS } from './WindmillLookoutMap';

describe('Windmill Lookout', () => {
  it('keeps the rail, spyglass and stair well solid with a safe landing on either side', () => {
    for (const point of [
      { x: 640, y: 322 },
      { x: 921, y: 395 },
      { x: 640, y: 639 },
    ])
      expect(isPointBlocked(point, LOOKOUT_MAP.colliders)).toBe(true);
    expect(isPointBlocked(LOOKOUT_MAP.playerSpawn, LOOKOUT_MAP.colliders, 38)).toBe(false);
    expect(isPointBlocked(LOOKOUT_RETURN, RAINBOW_MEADOW_MAP.colliders, 38)).toBe(false);
  });
  it('routes across the deck and leaves enough room to activate every stop', () => {
    for (const { position, approachPosition, interactionRadius } of LOOKOUT_STOPS) {
      expect(isPointBlocked(approachPosition, LOOKOUT_MAP.colliders, 38)).toBe(false);
      expect(
        Math.hypot(position.x - approachPosition.x, position.y - approachPosition.y) + 22,
      ).toBeLessThan(interactionRadius);
      const path = findClickNavigationPath(LOOKOUT_MAP, LOOKOUT_MAP.playerSpawn, approachPosition);
      expect(path.length).toBeGreaterThan(0);
    }
  });
});
