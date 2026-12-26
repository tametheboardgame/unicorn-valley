import { describe, it, expect } from 'vitest';
import {
  dartGoal,
  DART_ROUNDS,
  LANTERN_DART_BOARD,
  lanternDartLanding,
  scoreLanternDart,
  LANTERN_TOSSES,
} from './LanternDartsRules';
import {
  createBilliardRound,
  advanceBilliardRound,
  takeBilliardShot,
  RACKS,
} from './TidepoolBilliardsRules';
import { createPierPuckMatch, advancePierPuck, KEEPERS } from './PierPuckRules';
import { arcadeLayout } from './ArcadeLayout';
import { practiceRow, nextStep } from '../activities/TablePractice';

describe('WP07B table practice', () => {
  it.each(DART_ROUNDS)('%s shows the correct mark on every throw', (mode) => {
    const positions = new Set<number>();
    for (let i = 0; i < LANTERN_TOSSES; i++) {
      const { angle, force, x, y } = dartGoal(mode, i);
      const hit = lanternDartLanding(angle, force);
      expect(hit.x).toBeCloseTo(x);
      expect(hit.y).toBeCloseTo(y);
      positions.add(x);
      expect(scoreLanternDart(hit, mode, i)).toBe(2);
      expect(scoreLanternDart({ x: 0, y: 0 }, mode, i)).toBe(0);
      if (mode === 'Stars' && i < 4) expect(scoreLanternDart(LANTERN_DART_BOARD, mode, i)).toBe(1);
    }
    expect(positions.size).toBe(mode === 'Stars' ? 5 : 1);
  });
  it('only Guided expands the bull', () => {
    const edge = { x: LANTERN_DART_BOARD.x + 40, y: LANTERN_DART_BOARD.y };
    expect(scoreLanternDart(edge)).toBe(1);
    expect(scoreLanternDart(edge, 'Guided')).toBe(2);
    expect(scoreLanternDart(edge, 'Classic')).toBe(1);
  });
  const shots = [
    [
      [-90, 0.35],
      [-7.011, 1],
      [160.245, 0.9],
    ],
    [
      [-18.57, 0.9],
      [-160.63, 0.55],
      [-83.601, 1],
    ],
    [
      [-13.226, 1],
      [-98.952, 0.55],
      [150.762, 0.9],
    ],
  ];
  for (const [index, rack] of RACKS.entries()) {
    it(rack + ' can be cleared without changing the shot cap or pocket physics', () => {
      const r = createBilliardRound(rack);
      if (rack === 'Classic') expect(r).toEqual(createBilliardRound());
      for (const [angle, power] of shots[index]) {
        expect(takeBilliardShot(r, (angle * Math.PI) / 180, power)).toBe(true);
        for (let i = 0; i < 400 && r.moving; i++) advanceBilliardRound(r, 1 / 60);
        expect(r.moving).toBe(false);
      }
      expect(r.remaining).toBe(0);
      expect(r.shots).toBe(3);
      expect(takeBilliardShot(r, 0, 1)).toBe(false);
    });
  }
  it('preserves the paid keeper and uses different decisions in practice', () => {
    const aim = { x: 330, y: 365 };
    const react = (paid: boolean, style: (typeof KEEPERS)[number]) => {
      const m = createPierPuckMatch(!paid, style);
      m.serveSeconds = 0;
      Object.assign(m.puck, { x: 428, y: 165, vx: 120, vy: -201 });
      advancePierPuck(m, 0.04, aim);
      return m;
    };
    const [gentle, classic, striker] = KEEPERS.map((s) => react(false, s));
    expect(gentle.keeperTarget.x).toBeGreaterThan(classic.keeperTarget.x);
    expect(striker.keeperTarget.y).toBeGreaterThan(classic.keeperTarget.y);
    expect(striker.keeperTarget.x).toBeGreaterThan(classic.keeperTarget.x);
    expect(react(true, 'Striker')).toEqual(react(true, 'Gentle'));
    expect(createPierPuckMatch(false, 'Gentle')).toEqual(createPierPuckMatch(false));
  });
  it('wraps the keyboard choices and leaves them alone on vertical input', () => {
    expect(nextStep(0, 'left')).toBe(2);
    expect(nextStep(2, 'right')).toBe(0);
    expect(nextStep(0, 'up')).toBe(0);
  });
  it.each([
    [390, 844],
    [740, 360],
    [1280, 720],
    [768, 1024],
    [320, 568],
  ])('preserves room before the start button on %i by %i', (width, height) => {
    const v = arcadeLayout(width, height);
    const room = v.stacked ? v.width : v.width - v.margin - v.actionWidth;
    let last = 0;
    practiceRow({ ...v, width: room }, v.height - v.footer / 2, 1, RACKS, (x, _y, w, h) => {
      expect(w / v.unit).toBeGreaterThanOrEqual(44);
      expect(h / v.unit).toBeGreaterThanOrEqual(44);
      expect(x - w / 2).toBeGreaterThan(last);
      last = x + w / 2;
      return [];
    });
    expect(last).toBeLessThan(room);
  });
});
