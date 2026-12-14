import { describe, it, expect } from 'vitest';
import { greens } from './MoonbeamCourse';
import { advance, tick, ballAt } from './MoonbeamPhysics';

describe('Moonbeam golf', () => {
  const shots = [
    [[675, 0]],
    [[1000 * Math.cos(0.35), 1000 * Math.sin(0.35)]],
    [[675, 0]],
    [[800 * Math.cos(0.175), 800 * Math.sin(0.175)]],
    [
      [435, -30],
      [200, 310],
      [440, -30],
    ],
    [
      [420, 420],
      [100, -285],
    ],
  ];
  greens.forEach((g, i) => {
    it('has a playable route within par on hole ' + (i + 1), () => {
      const b = ballAt(g.tee);
      let result: ReturnType<typeof advance> | undefined,
        warped = false;
      for (const [vx, vy] of shots[i]) {
        const start = { ...b };
        Object.assign(b, { vx, vy });
        for (let j = 1; j <= 720; j++) {
          result = advance(g, b, j * tick, start);
          if (result === 'warp') warped = true;
          if (result !== 'roll' && result !== 'warp') break;
        }
      }
      if (g.portals) expect(warped).toBe(true);
      expect(shots[i].length).toBeLessThanOrEqual(g.par);
      expect(result).toBe('cup');
    });
  });
  it('lets a fast ball pass and catches a gentle one', () => {
    const g = greens[0],
      b = ballAt(g.cup);
    b.vx = 610;
    expect(advance(g, b, tick, g.tee)).toBe('roll');
    b.vx = 150;
    expect(advance(g, b, tick, g.tee)).toBe('cup');
  });
  it('reflects a shot off the tide gate', () => {
    const b = { ...ballAt({ x: 371, y: 220 }), vx: 520 };
    advance(greens[2], b, 0, greens[2].tee);
    expect(b.vx).toBeLessThan(0);
  });
  it('returns to the exact last lie on a splash', () => {
    const start = { x: 201.75, y: 310 };
    const b = ballAt({ x: 260, y: 310 });
    expect(advance(greens[4], b, tick, start)).toBe('splash');
    expect(b).toEqual(ballAt(start));
  });
});

it('routes all three portals to distinct exits without sinking the ball', () => {
  const g = greens[5],
    routes = g.portals ?? [];
  expect(new Set(routes.map((p) => JSON.stringify(p.exit))).size).toBe(3);
  for (const { entry, exit } of routes) {
    const b = ballAt(entry);
    expect(advance(g, b, 0, entry)).toBe('warp');
    expect(b).toMatchObject(exit);
    let result: ReturnType<typeof advance> | undefined;
    for (let i = 1; i < 720; i++) {
      result = advance(g, b, i * tick, entry);
      if (result !== 'roll') break;
    }
    expect(result).toBe('stop');
  }
});
