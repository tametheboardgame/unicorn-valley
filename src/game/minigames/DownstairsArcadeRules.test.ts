import { describe, expect, it } from 'vitest';
import {
  LANTERN_DART_BOARD,
  lanternDartLanding,
  lanternDartPower,
  scoreLanternDart,
} from './LanternDartsRules';
import {
  advanceMaze,
  createMazeRound,
  mazeClouds,
  MOONLIGHT_BOARD,
  MOONLIGHT_CRITTERS,
  MOONLIGHT_STABLE,
} from './MoonlightMazeRules';
import {
  PIER_PULSE_BEAT,
  PIER_PULSE_MAX_SCORE,
  PIER_PULSE_PHRASES,
  pierPulseBeat,
} from './PierPulseRules';
import {
  advanceBilliardRound,
  createBilliardRound,
  takeBilliardShot,
} from './TidepoolBilliardsRules';

describe('Downstairs arcade game rules', () => {
  it('can pocket all three balls from the opening position before the shot limit', () => {
    const round = createBilliardRound();
    for (const [angle, power] of [
      [-18, 0.65],
      [-124, 1],
      [-180, 0.45],
      [-50, 1],
    ]) {
      expect(takeBilliardShot(round, (angle * Math.PI) / 180, power)).toBe(true);
      expect(takeBilliardShot(round, 0, 1)).toBe(false);
      for (let frame = 0; frame < 360 && round.moving; frame++) advanceBilliardRound(round, 1 / 60);
      expect(round.moving).toBe(false);
    }
    expect(round.remaining).toBe(0);
    expect(round.balls.filter(({ sunk }) => sunk)).toHaveLength(3);
    expect(takeBilliardShot(round, 0, 1)).toBe(false);
  });

  it('re-spots a scratched cue ball without awarding a target ball', () => {
    const round = createBilliardRound();
    Object.assign(round.balls[0], { x: 30, y: 24 });
    expect(takeBilliardShot(round, -Math.PI * 0.75, 0.6)).toBe(true);
    for (let frame = 0; frame < 240 && round.moving; frame++) advanceBilliardRound(round, 1 / 60);
    expect(round.scratched).toBe(true);
    expect(round.remaining).toBe(3);
    expect(round.balls[0]).toMatchObject({ x: 165, y: 250, sunk: false });
  });

  it('uses the same visible beat boundaries for the call and response', () => {
    expect(PIER_PULSE_PHRASES.map((phrase) => phrase.length)).toEqual([3, 4, 5]);
    expect(PIER_PULSE_MAX_SCORE).toBe(12);
    expect(pierPulseBeat(PIER_PULSE_BEAT - 1, PIER_PULSE_BEAT, 3)).toBe(0);
    expect(pierPulseBeat(PIER_PULSE_BEAT, PIER_PULSE_BEAT, 3)).toBe(1);
    expect(pierPulseBeat(2 * PIER_PULSE_BEAT, PIER_PULSE_BEAT, 3)).toBe(2);
  });

  it('makes stronger darts land higher and applies the visible ring boundaries', () => {
    const { x, y, radius, bull } = LANTERN_DART_BOARD;
    expect(lanternDartPower(0)).toBe(0);
    expect(lanternDartPower(1200)).toBe(1);
    expect(lanternDartPower(2400)).toBe(0);
    expect(lanternDartLanding({ x, y }, 0.55)).toEqual({ x, y });
    expect(lanternDartLanding({ x, y }, 1).y).toBeLessThan(y);
    expect(scoreLanternDart({ x: x + bull, y })).toBe(2);
    expect(scoreLanternDart({ x: x + bull + 1, y })).toBe(1);
    expect(scoreLanternDart({ x: x + radius, y })).toBe(1);
    expect(scoreLanternDart({ x: x + radius + 1, y })).toBe(0);
  });

  it('keeps the four critters and patrol paths accessible from the stable', () => {
    const reachable = new Set<string>();
    const queue = [MOONLIGHT_STABLE];
    for (const { x, y } of queue) {
      const key = `${x}:${y}`;
      if (reachable.has(key)) continue;
      reachable.add(key);
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const tile = MOONLIGHT_BOARD[y + dy]?.[x + dx];
        if (tile && tile !== '#') queue.push({ x: x + dx, y: y + dy });
      }
    }
    expect(MOONLIGHT_CRITTERS).toHaveLength(4);
    for (const { x, y } of MOONLIGHT_CRITTERS) expect(reachable.has(`${x}:${y}`)).toBe(true);
    for (let tick = 0; tick < 72; tick++) {
      for (const { x, y } of mazeClouds(tick)) expect(reachable.has(`${x}:${y}`)).toBe(true);
    }
  });

  it('queues a turn at a junction and requires a deliberate return after a cloud bump', () => {
    const round = createMazeRound();
    round.turn = 'right';
    advanceMaze(round);
    expect(round.player).toEqual({ x: 2, y: 1 });
    round.turn = 'down';
    for (let tick = 0; tick < 4; tick++) advanceMaze(round);
    expect(round.player).toEqual({ x: 5, y: 2 });
    round.collected = new Set(MOONLIGHT_CRITTERS.map((_, index) => index));
    round.graceTicks = 0;
    round.tick = 0;
    round.player = { x: 6, y: 3 };
    round.turn = 'right';
    expect(advanceMaze(round)).toBe('bumped');
    expect(round.player).toEqual(MOONLIGHT_STABLE);
    expect(round.collected.size).toBe(4);
    expect(round.home).toBe(false);
    round.turn = 'right';
    advanceMaze(round);
    round.turn = 'left';
    expect(advanceMaze(round)).toBe('home');
  });
});
