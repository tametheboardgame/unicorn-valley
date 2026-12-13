import { describe, expect, it } from 'vitest';
import {
  LANTERN_DART_BOARD,
  LANTERN_IDEAL_FORCE,
  lanternDartAngle,
  lanternDartLanding,
  lanternDartPower,
  scoreLanternDart,
} from './LanternDartsRules';
import {
  advanceMaze,
  createMazeRound,
  mazeClouds,
  MOONLIGHT_LEVELS,
  MOONLIGHT_FREEZE_TICKS,
  MOONLIGHT_MAX_SCORE,
} from './MoonlightMazeRules';
import {
  createPierPulseChart,
  hitPulseNote,
  PIER_PULSE_BUTTONS,
  PIER_PULSE_MAX_SCORE,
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

  it('scores an approaching note only in its matching lane and hit window', () => {
    const notes = createPierPulseChart(4, 'Normal');
    expect(notes).toHaveLength(24);
    expect(PIER_PULSE_MAX_SCORE).toBe(12);
    expect(hitPulseNote(notes, 1, 0, 155)).toBe(false);
    expect(hitPulseNote(notes, 0, -156, 155)).toBe(false);
    expect(hitPulseNote(notes, 0, -155, 155)).toBe(true);
    expect(hitPulseNote(notes, 0, 0, 155)).toBe(false);
    expect(hitPulseNote(notes, 2, notes[1].at + 155, 155)).toBe(true);
  });

  it('keeps button count independent from speed and gives the easier charts even spacing', () => {
    for (const buttons of PIER_PULSE_BUTTONS) {
      const slow = createPierPulseChart(buttons, 'Slow');
      const normal = createPierPulseChart(buttons, 'Normal');
      const fast = createPierPulseChart(buttons, 'Fast');
      expect(fast.map(({ lane }) => lane)).toEqual(slow.map(({ lane }) => lane));
      expect(normal.map(({ lane }) => lane)).toEqual(slow.map(({ lane }) => lane));
      expect(new Set(slow.map(({ lane }) => lane)).size).toBe(buttons);
      expect(Math.max(...slow.map(({ lane }) => lane))).toBe(buttons - 1);
      expect(slow.at(-1)?.at).toBeGreaterThan(normal.at(-1)?.at ?? 0);
      expect(normal.at(-1)?.at).toBeGreaterThan(fast.at(-1)?.at ?? 0);
      if (buttons < 4) {
        expect(new Set(slow.slice(1).map((note, index) => note.at - slow[index].at)).size).toBe(1);
      }
    }
  });

  it('tests the angle and force independently against the smaller dart bullseye', () => {
    const { x, y, radius, bull } = LANTERN_DART_BOARD;
    expect(lanternDartAngle(525, 0, false)).toBeCloseTo(0);
    expect(lanternDartAngle(1050, 0, false)).toBeGreaterThan(0);
    expect(lanternDartPower(0, 0, false)).toBe(0);
    expect(lanternDartPower(890, 0, false)).toBe(1);
    expect(lanternDartLanding(0, LANTERN_IDEAL_FORCE)).toEqual({ x, y });
    expect(lanternDartLanding(0, 1).y).toBeLessThan(y);
    expect(lanternDartLanding(0.4, LANTERN_IDEAL_FORCE).x).toBeGreaterThan(x + bull);
    expect(lanternDartLanding(-0.4, LANTERN_IDEAL_FORCE).y).toBe(y);
    expect(scoreLanternDart({ x: x + bull, y })).toBe(2);
    expect(scoreLanternDart({ x: x + bull + 1, y })).toBe(1);
    expect(scoreLanternDart({ x: x + radius, y })).toBe(1);
    expect(scoreLanternDart({ x: x + radius + 1, y })).toBe(0);
  });

  it('keeps all three mazes rectangular and reachable as they get larger', () => {
    expect(MOONLIGHT_LEVELS.map(({ critters }) => critters.length)).toEqual([4, 5, 6]);
    expect(MOONLIGHT_MAX_SCORE).toBe(21);
    for (const level of MOONLIGHT_LEVELS) {
      expect(new Set(level.board.map((row) => row.length)).size).toBe(1);
      const reachable = new Set<string>();
      const queue = [level.stable];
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
          const tile = level.board[y + dy]?.[x + dx];
          if (tile && tile !== '#') queue.push({ x: x + dx, y: y + dy });
        }
      }
      for (const { x, y } of [...level.critters, ...level.pickups, ...level.patrols.flat()]) {
        expect(reachable.has(`${x}:${y}`), level.name).toBe(true);
      }
    }
  });

  it('queues a turn and requires a deliberate return after a cloud bump', () => {
    const round = createMazeRound();
    round.turn = 'right';
    advanceMaze(round);
    expect(round.player).toEqual({ x: 2, y: 1 });
    round.turn = 'down';
    for (let tick = 0; tick < 4; tick++) advanceMaze(round);
    expect(round.player).toEqual({ x: 5, y: 2 });
    round.collected = new Set(round.level.critters.map((_, index) => index));
    round.graceTicks = 0;
    round.patrolTick = 0;
    round.player = { x: 6, y: 3 };
    round.turn = 'right';
    expect(advanceMaze(round).outcome).toBe('bumped');
    expect(round.player).toEqual(round.level.stable);
    expect(round.collected.size).toBe(4);
    round.turn = 'right';
    advanceMaze(round);
    round.turn = 'left';
    expect(advanceMaze(round).outcome).toBe('home');
  });

  it('applies a shield once and keeps patrols still while a Frost Spark lasts', () => {
    const shielded = createMazeRound();
    Object.assign(shielded, { player: { x: 6, y: 3 }, turn: 'right', graceTicks: 0, shield: true });
    expect(advanceMaze(shielded).outcome).toBe('shielded');
    expect(shielded.shield).toBe(false);
    expect(shielded.player).toEqual({ x: 7, y: 3 });
    const frozen = createMazeRound(MOONLIGHT_LEVELS[2]);
    const pickup = frozen.level.pickups.find((value) => value.kind === 'freeze');
    if (!pickup) throw new Error('Missing Frost Spark');
    frozen.player = { x: pickup.x - 1, y: pickup.y };
    frozen.turn = 'right';
    expect(advanceMaze(frozen).power).toBe('freeze');
    const clouds = mazeClouds(frozen.level, frozen.patrolTick);
    expect(frozen.freezeTicks).toBe(MOONLIGHT_FREEZE_TICKS);
    advanceMaze(frozen);
    expect(mazeClouds(frozen.level, frozen.patrolTick)).toEqual(clouds);
    frozen.turn = 'left';
    expect(advanceMaze(frozen).power).toBeUndefined();
  });
});
