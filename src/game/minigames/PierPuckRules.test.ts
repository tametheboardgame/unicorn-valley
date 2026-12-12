import { describe, expect, it } from 'vitest';
import { bounceTableDisc, moveTableDisc } from './ArcadeTablePhysics';
import {
  advancePierPuck,
  createPierPuckMatch,
  movePierPuck,
  PIER_PUCK_STEP,
  PIER_PUCK_TABLE,
  pierPuckPlayerTarget,
} from './PierPuckRules';

describe('Pier Puck', () => {
  it('sweeps fast pucks through the goal mouth at the crossing point', () => {
    const goalEdge = (PIER_PUCK_TABLE.width + PIER_PUCK_TABLE.keeperGoalWidth) / 2 - 12;
    const puck = { x: goalEdge - 1, y: 14, vx: 300, vy: -1100, radius: 12 };
    expect(movePierPuck(puck, PIER_PUCK_STEP)).toBe('player');
    expect(puck.x).toBeGreaterThan(goalEdge);

    const rail = { x: goalEdge - 1, y: 20, vx: 300, vy: -1100, radius: 12 };
    expect(movePierPuck(rail, PIER_PUCK_STEP)).toBeNull();
    expect(rail.y).toBe(12);
    expect(rail.vy).toBeGreaterThan(0);
  });

  it('bounces on both side rails without leaving the board', () => {
    const puck = { x: 15, y: 234, vx: -1000, vy: 140, radius: 12 };
    expect(movePierPuck(puck, PIER_PUCK_STEP)).toBeNull();
    expect(puck.x).toBe(12);
    expect(puck.vx).toBeGreaterThan(0);
    const otherSide = { ...puck, x: 705, vx: 1000 };
    expect(movePierPuck(otherSide, PIER_PUCK_STEP)).toBeNull();
    expect(otherSide.x).toBe(708);
    expect(otherSide.vx).toBeLessThan(0);
  });

  it('converts a mallet strike into a bounded puck impulse', () => {
    const mallet = { x: 350, y: 280, vx: 0, vy: 0, radius: 25 };
    const puck = { x: 353, y: 245, vx: 0, vy: 0, radius: 12 };
    moveTableDisc(mallet, { x: 350, y: 225 }, 820, PIER_PUCK_STEP);
    bounceTableDisc(puck, mallet, 1190);
    expect(puck.vy).toBeLessThan(-800);
    expect(Math.hypot(puck.vx, puck.vy)).toBeLessThanOrEqual(1190 + 1e-8);
    expect(Math.hypot(puck.x - mallet.x, puck.y - mallet.y)).toBeCloseTo(37);
  });

  it('keeps the mallet in its half and produces the same rally at 30, 60 and 120 Hz', () => {
    const aim = pierPuckPlayerTarget({ x: 900, y: 150 });
    expect(aim).toEqual({ x: 687, y: 236 });
    const run = (rate: number) => {
      const match = createPierPuckMatch(false);
      for (let tick = 0; tick < rate * 3; tick++) advancePierPuck(match, 1 / rate, aim);
      return { player: match.player, keeper: match.keeper, puck: match.puck, goals: match.goals };
    };
    expect(run(30)).toEqual(run(120));
    expect(run(60)).toEqual(run(120));
  });

  it('gives the player a larger mallet, a wider target and time to get ready', () => {
    const match = createPierPuckMatch(false);
    expect(match.player.radius).toBeGreaterThan(match.keeper.radius);
    expect(match.serveSeconds).toBeGreaterThanOrEqual(1);
    const behindKeeper = { x: 455, y: 14, vx: 0, vy: -700, radius: 12 };
    const behindPlayer = { ...behindKeeper, y: PIER_PUCK_TABLE.height - 14, vy: 700 };
    expect(movePierPuck(behindKeeper, PIER_PUCK_STEP)).toBe('player');
    expect(movePierPuck(behindPlayer, PIER_PUCK_STEP)).toBeNull();
  });

  it('scores for either side and stops the match on the third goal', () => {
    const match = createPierPuckMatch(false);
    const aim = { x: 160, y: 345 };
    const goal = (player: boolean) => {
      match.serveSeconds = 0;
      Object.assign(match.puck, { x: 360, y: player ? 14 : 392, vx: 0, vy: player ? -820 : 820 });
      advancePierPuck(match, PIER_PUCK_STEP, aim);
    };
    goal(false);
    expect(match.goals.keeper).toBe(1);
    expect(match.serveSeconds).toBeGreaterThan(0);
    for (let scored = 0; scored < 3; scored++) goal(true);
    expect(match.winner).toBe('player');
    expect(match.goals).toEqual({ player: 3, keeper: 1 });
    goal(true);
    expect(match.goals.player).toBe(3);
  });

  it('serves again without scoring when the puck comes to rest', () => {
    const match = createPierPuckMatch(true);
    match.serveSeconds = 0;
    Object.assign(match.puck, { x: 90, y: 355 });
    for (let step = 0; step < 180; step++) {
      advancePierPuck(match, PIER_PUCK_STEP, { x: 540, y: 311 });
    }
    expect(match.goals).toEqual({ player: 0, keeper: 0 });
    expect(match.puck).toMatchObject({ x: 360, y: 203 });
    expect(match.serveSeconds).toBeGreaterThan(0);
  });
});
