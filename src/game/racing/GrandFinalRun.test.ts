import { describe, expect, it } from 'vitest';
import { kartOpponentSteering } from './GrandFinalKart';
import {
  createGrandFinalRun,
  getGrandFinalStandings,
  GRAND_FINAL_LAND,
  GRAND_FINAL_LAND_LENGTH,
  GRAND_FINAL_LENGTH,
  GRAND_FINAL_STEP,
  grandFinalProgress,
  NEUTRAL_GRAND_FINAL_INPUT,
  stepGrandFinal,
} from './GrandFinalRun';

describe('Continuous Grand Final', () => {
  it('lets rivals enter the next discipline independently while the player waits', () => {
    let run = createGrandFinalRun();
    for (let i = 0; i < 100 * 60; i++) {
      run = stepGrandFinal(run, NEUTRAL_GRAND_FINAL_INPUT);
    }
    expect(run.racers[0].discipline).toBe('gallop');
    expect(run.racers[0].run.movement.progress).toBe(0);
    expect(run.racers.slice(1).some((racer) => racer.discipline === 'surf')).toBe(true);
    expect(getGrandFinalStandings(run).at(-1)?.racer.id).toBe('player');
  });

  it('carries actual progress and ordered splits from land to surf to kart', () => {
    let run = createGrandFinalRun();
    const stageHistory = new Set<string>();
    let lastProgress = 0;
    for (let i = 0; i < 300 * 60; i++) {
      const player = run.racers[0];
      stageHistory.add(player.discipline);
      if (player.finishTimeSeconds !== null) break;
      const obstacle = GRAND_FINAL_LAND.obstacles.find(
        ({ progress }) => progress > player.run.movement.progress,
      );
      const jump = Boolean(
        player.discipline === 'gallop' &&
        obstacle &&
        obstacle.progress - player.run.movement.progress < 125 &&
        player.run.movement.grounded,
      );
      run = stepGrandFinal(run, {
        throttle: 1,
        jump,
        trick: Boolean(player.run.surf && !player.run.surf.grounded),
        steer: kartOpponentSteering(player.kart, 0),
      });
      const progress = grandFinalProgress(run.racers[0]);
      expect(progress).toBeGreaterThanOrEqual(lastProgress);
      lastProgress = progress;
    }
    const player = run.racers[0];
    expect([...stageHistory]).toEqual(['gallop', 'surf', 'kart']);
    expect(grandFinalProgress(player)).toBe(GRAND_FINAL_LENGTH);
    expect(player.splitSeconds).toHaveLength(2);
    expect(player.splitSeconds[0]).toBeGreaterThan(GRAND_FINAL_LAND_LENGTH / 500);
    expect(player.splitSeconds[1]).toBeGreaterThan(player.splitSeconds[0]);
    expect(player.finishTimeSeconds).toBeGreaterThan(player.splitSeconds[1]);
    expect(player.finishTimeSeconds).toBeLessThan(300);
    expect(run.elapsedSeconds).toBeCloseTo((run.elapsedSeconds / GRAND_FINAL_STEP) * GRAND_FINAL_STEP);
  });

  it('orders finishers by their actual clock and never advances a finished racer', () => {
    let run = createGrandFinalRun('You', 0xd4aaff, true);
    for (let i = 0; i < 120 * 60; i++) {
      run = stepGrandFinal(run, {
        ...NEUTRAL_GRAND_FINAL_INPUT,
        steer: kartOpponentSteering(run.racers[0].kart, 0),
      });
      if (run.racers.every((racer) => racer.finishTimeSeconds !== null)) break;
    }
    const standings = getGrandFinalStandings(run);
    expect(standings.every(({ racer }) => racer.finishTimeSeconds !== null)).toBe(true);
    expect(standings.map(({ place }) => place)).toEqual([1, 2, 3, 4]);
    const times = standings.map(({ racer }) => racer.finishTimeSeconds);
    expect(times).toEqual([...times].sort((a, b) => (a ?? 0) - (b ?? 0)));
    expect(stepGrandFinal(run, NEUTRAL_GRAND_FINAL_INPUT)).toBe(run);
  });
});
