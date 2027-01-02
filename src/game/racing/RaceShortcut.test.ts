import { describe, expect, it } from 'vitest';
import { MOONCAP_TRAIL_RACE_COURSE } from './R65RaceCourses';
import {
  createRaceCompetitionState,
  RAINBOW_RUN_NPC_RACERS,
  stepRaceCompetition,
} from './RaceCompetition';
import { CRYSTAL_CASCADE_RACE_COURSE } from './RaceCourse';
import { createRaceMovementState } from './RaceMovement';
import { createRaceRunState, type RaceRunState, stepRaceRun } from './RaceRun';
import {
  CRYSTAL_CASCADE_PRISM_CURRENT_SHORTCUT,
  MOONCAP_TRAIL_ROOT_HOP_SHORTCUT,
} from './RaceShortcut';

function airborneState(progress: number, height: number): RaceRunState {
  return {
    ...createRaceRunState(),
    movement: {
      ...createRaceMovementState(),
      progress,
      jumpOffset: -height,
      grounded: false,
      verticalVelocity: 0,
    },
  };
}

describe('R5-WP5.9D Prism Current route variation', () => {
  it('carries an airborne player forward when they take the Prism Current entry', () => {
    const before = CRYSTAL_CASCADE_PRISM_CURRENT_SHORTCUT.entryStartProgress - 4;
    const result = stepRaceRun(airborneState(before, 70), CRYSTAL_CASCADE_RACE_COURSE, 0.05, false);

    expect(result.events.some((event) => event.type === 'shortcut-taken')).toBe(true);
    expect(result.state.usedShortcutIds).toContain(CRYSTAL_CASCADE_PRISM_CURRENT_SHORTCUT.id);
    expect(result.state.movement.progress - before).toBeGreaterThan(
      CRYSTAL_CASCADE_PRISM_CURRENT_SHORTCUT.progressSkip,
    );
  });

  it('leaves the ground route intact when the player does not jump into the current', () => {
    const before = CRYSTAL_CASCADE_PRISM_CURRENT_SHORTCUT.entryStartProgress - 4;
    const result = stepRaceRun(
      {
        ...createRaceRunState(),
        movement: { ...createRaceMovementState(), progress: before },
      },
      CRYSTAL_CASCADE_RACE_COURSE,
      0.05,
      false,
    );

    expect(result.events.some((event) => event.type === 'shortcut-taken')).toBe(false);
    expect(result.state.usedShortcutIds).toEqual([]);
  });

  it('does not apply the same shortcut more than once', () => {
    const shortcut = CRYSTAL_CASCADE_PRISM_CURRENT_SHORTCUT;
    const result = stepRaceRun(
      {
        ...airborneState(shortcut.entryStartProgress, 70),
        usedShortcutIds: [shortcut.id],
      },
      CRYSTAL_CASCADE_RACE_COURSE,
      0.05,
      false,
    );

    expect(result.events.some((event) => event.type === 'shortcut-taken')).toBe(false);
  });

  it('allows the existing AI field to finish Crystal Cascade without using the shortcut', () => {
    let competition = createRaceCompetitionState();

    for (let step = 0; step < 2_000; step += 1) {
      competition = stepRaceCompetition(
        competition,
        RAINBOW_RUN_NPC_RACERS,
        CRYSTAL_CASCADE_RACE_COURSE,
        0.05,
      );
      if (competition.npcRacers.every((racer) => racer.run.movement.finished)) {
        break;
      }
    }

    expect(competition.npcRacers.every((racer) => racer.run.movement.finished)).toBe(true);
  });
});

function runMooncap(fps: number, hopAt: number | null, skipFollowingJump = false, pace = 1) {
  let run = createRaceRunState();
  const course = MOONCAP_TRAIL_RACE_COURSE;
  let hopRequested = false;
  let hopCount = 0;
  let time = 0;
  for (let frame = 0; frame < fps * 25 && !run.movement.finished; frame++) {
    const p = run.movement.progress;
    const nextObstacle = course.obstacles.find((obstacle) => obstacle.progress > p);
    const requestedHop =
      hopAt !== null &&
      !hopRequested &&
      p >= hopAt &&
      p <= MOONCAP_TRAIL_ROOT_HOP_SHORTCUT.entryEndProgress;
    const jump =
      run.movement.grounded &&
      (requestedHop ||
        (nextObstacle !== undefined &&
          nextObstacle.progress - p <= 118 &&
          !(skipFollowingJump && nextObstacle.id === 'obstacle:mooncap-root-two')));
    if (jump && requestedHop) hopRequested = true;
    const result = stepRaceRun(run, course, 1 / fps, jump, 1, { snackPaceMultiplier: pace });
    hopCount += result.events.filter(({ type }) => type === 'shortcut-taken').length;
    run = result.state;
    time += 1 / fps;
  }
  return { run, hopCount, time };
}

describe('Mooncap Root Hop avoids a forced collision on the real standard route', () => {
  it.each([30, 60, 120])(
    'leaves ground route unchanged and rewards a clean hop at %i fps',
    (fps) => {
      const standard = runMooncap(fps, null);
      expect(standard.run.movement.finished).toBe(true);
      expect(standard.hopCount).toBe(0);
      expect(standard.run.hitObstacleIds).toEqual([]);
      for (const launch of [1420, 1450, 1480]) {
        const skilled = runMooncap(fps, launch);
        expect(skilled.run.movement.finished).toBe(true);
        expect(skilled.hopCount, 'root hop must be taken at ' + launch).toBe(1);
        expect(
          skilled.run.hitObstacleIds,
          'must leave room for the following root at ' + launch,
        ).toEqual([]);
        expect(skilled.time).toBeLessThan(standard.time);
        const missed = runMooncap(fps, launch, true);
        expect(missed.hopCount).toBe(1);
        expect(missed.run.hitObstacleIds).toContain('obstacle:mooncap-root-two');
      }
    },
  );
});

it.each([30, 60, 120])('snack pace still allows a clear Mooncap shortcut at %i fps', (fps) => {
  const standard = runMooncap(fps, null, false, 1.18);
  expect(standard.run.hitObstacleIds).toEqual([]);
  const skilled = runMooncap(fps, 1420, false, 1.18);
  expect(skilled.run.hitObstacleIds).toEqual([]);
  expect(skilled.hopCount).toBe(1);
  expect(skilled.time).toBeLessThan(standard.time);
});
