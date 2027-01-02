import { describe, expect, it } from 'vitest';
import { bagLookSourcePoint, deformBagLookPixels } from './BagLookDeformation';

describe('bag look deformation', () => {
  it('preserves the source exactly with no bow and keeps feet and tail fixed', () => {
    expect(bagLookSourcePoint(170, 66, 0)).toEqual({ x: 170, y: 66 });
    expect(bagLookSourcePoint(170, 177, 1)).toEqual({ x: 170, y: 177 });
    expect(bagLookSourcePoint(40, 70, 1)).toEqual({ x: 40, y: 70 });
    const source = new Uint8ClampedArray(244 * 202 * 4).map((_, index) => index % 255);
    const result = new Uint8ClampedArray(source.length);
    deformBagLookPixels(source, result, 0);
    expect(result).toEqual(source);
  });

  it('deforms the head continuously across former cut lines, without creating internal transparent seams', () => {
    const source = new Uint8ClampedArray(244 * 202 * 4).fill(255);
    const result = new Uint8ClampedArray(source.length);
    deformBagLookPixels(source, result, 1);
    for (let y = 45; y <= 135; y += 2) {
      for (let x = 95; x <= 180; x += 2) {
        expect(result[(y * 244 + x) * 4 + 3]).toBe(255);
        const a = bagLookSourcePoint(x, y, 1);
        const b = bagLookSourcePoint(x + 1, y, 1);
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(3);
      }
    }
    expect(bagLookSourcePoint(175, 80, 1)).not.toEqual({ x: 175, y: 80 });
  });

  it('does not modify tinted or marked pixels under the neck transition', () => {
    const source = new Uint8ClampedArray(244 * 202 * 4).map((_, index) => index % 251);
    const result = new Uint8ClampedArray(source.length);
    deformBagLookPixels(source, result, 1);
    expect(result.slice(156 * 244 * 4)).toEqual(source.slice(156 * 244 * 4));
    expect(result.slice(0, 65 * 4)).toEqual(source.slice(0, 65 * 4));
  });
});
