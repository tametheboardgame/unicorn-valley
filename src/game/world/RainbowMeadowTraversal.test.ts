import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { RAINBOW_MEADOW_LAYOUT, RAINBOW_MEADOW_MAP } from './RainbowMeadowMap';
import { resolveRainbowMeadowWalkThroughDestination } from './RainbowMeadowTraversal';

describe('Rainbow Meadow walk-through routing', () => {
  it('routes the west threshold to Sunbeam Village', () => {
    expect(
      resolveRainbowMeadowWalkThroughDestination(RAINBOW_MEADOW_LAYOUT.sunbeamGateway.position),
    ).toBe('sunbeam-village');
  });

  it('routes the north threshold to Rainbow Run Race Hub', () => {
    expect(
      resolveRainbowMeadowWalkThroughDestination(
        RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance.position,
      ),
    ).toBe('rainbow-run-hub');
  });

  it('a real ground click toward each painted gateway navigates into its physical crossing', () => {
    for (const [gateway, destination] of [
      [RAINBOW_MEADOW_LAYOUT.sunbeamGateway, 'sunbeam-village'],
      [RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance, 'rainbow-run-hub'],
    ] as const) {
      const path = findClickNavigationPath(RAINBOW_MEADOW_MAP, gateway.approach, gateway.position);
      const end = path.at(-1);
      expect(end).toBeDefined();
      if (!end) throw new Error('Missing physical gateway path');
      expect(resolveRainbowMeadowWalkThroughDestination(end)).toBe(destination);
    }
  });

  it('does not trigger from the safe approach points', () => {
    expect(
      resolveRainbowMeadowWalkThroughDestination(RAINBOW_MEADOW_LAYOUT.sunbeamGateway.approach),
    ).toBeNull();
    expect(
      resolveRainbowMeadowWalkThroughDestination(
        RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance.approach,
      ),
    ).toBeNull();
  });
});
