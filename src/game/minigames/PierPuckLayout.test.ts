import { describe, expect, it } from 'vitest';
import { malletTarget, pierPuckLayout } from './PierPuckLayout';
import { PIER_PUCK_TABLE, pierPuckPlayerTarget } from './PierPuckRules';

describe('Pier Puck play area', () => {
  it.each([
    [1024, 768],
    [768, 1024],
    [1280, 720],
    [768, 768],
    [390, 844],
    [844, 390],
    [320, 568],
    [640, 360],
  ])('keeps the rink, controls and pointer aligned at %i by %i', (width, height) => {
    const view = pierPuckLayout(width, height);
    const { rink, pad, unit } = view;
    expect(view.width * view.height).toBeLessThanOrEqual(1280 * 720);
    expect(rink.width / rink.height).toBeCloseTo(PIER_PUCK_TABLE.width / PIER_PUCK_TABLE.height, 6);
    expect(rink.x).toBeGreaterThanOrEqual(14 * view.scale);
    expect(rink.y).toBeGreaterThanOrEqual(view.header + 14 * view.scale);
    expect(rink.y + rink.height + 14 * view.scale).toBeLessThanOrEqual(view.height - view.footer);
    expect(view.touch / unit).toBeGreaterThanOrEqual(44);
    if (width === 1024 || height === 1024) expect(rink.width / unit).toBeGreaterThan(width * 0.9);
    for (const [x, y] of [
      [33, 236],
      [360, 338],
      [687, 373],
    ]) {
      const target = malletTarget(
        rink,
        { x: rink.x + x * view.scale, y: rink.y + y * view.scale },
        false,
      );
      expect(target.x).toBeCloseTo(x, 6);
      expect(target.y).toBeCloseTo(y, 6);
      if (pad) {
        expect(pad.y).toBeGreaterThan(rink.y + rink.height);
        expect(pad.y + pad.height).toBeLessThan(view.height - view.footer);
        const viaPad = malletTarget(
          pad,
          { x: pad.x + (pad.width * x) / 720, y: pad.y + (pad.height * (y - 203)) / 203 },
          true,
        );
        expect(viaPad.x).toBeCloseTo(x, 6);
        expect(viaPad.y).toBeCloseTo(y, 6);
      }
    }
  });
  it('limits off-pad drags to the same legal half as the rink', () => {
    const { pad } = pierPuckLayout(768, 1024);
    if (!pad) throw new Error('Expected a separate portrait pad');
    expect(pierPuckPlayerTarget(malletTarget(pad, { x: -50, y: -50 }, true))).toEqual({
      x: 33,
      y: 236,
    });
    expect(pierPuckPlayerTarget(malletTarget(pad, { x: 2000, y: 2000 }, true))).toEqual({
      x: 687,
      y: 373,
    });
    expect(pierPuckLayout(1024, 768).pad).toBeNull();
  });
});
