import { describe, expect, it } from 'vitest';
import {
  CRYSTAL_CASCADE_RACE_COURSE,
  PRACTICE_RAINBOW_RUN_COURSE,
  validateRaceCourse,
  type RaceCourseDefinition,
} from './RaceCourse';
import { STANDARD_RACE_DIFFICULTY, resolveRacePlayerTuning } from './RaceDifficulty';
import {
  RACE_FORWARD_SPEED,
  createRaceMovementState,
  stepRaceMovement,
  RACE_GRAVITY,
  RACE_JUMP_SPEED,
} from './RaceMovement';
import {
  RACE_SLOWDOWN_MULTIPLIER,
  createRaceRunState,
  stepRaceRun,
  type RaceRunState,
} from './RaceRun';

const TEST_COURSE: RaceCourseDefinition = {
  id: 'race-course:test',
  name: 'Test Course',
  length: 80,
  obstacles: [
    {
      id: 'obstacle:test-log',
      kind: 'log',
      label: 'Test log',
      progress: 15,
      width: 20,
      clearanceHeight: 60,
    },
  ],
  boostZones: [
    {
      id: 'boost:test',
      label: 'Test boost',
      startProgress: 20,
      endProgress: 50,
      speedMultiplier: 1.4,
    },
  ],
  collectables: [
    {
      id: 'collectable:test',
      label: 'Test sparkle',
      progress: 15,
      heightAboveGround: 0,
      pickupRadius: 20,
    },
  ],
};

function stateAt(progress: number): RaceRunState {
  return {
    ...createRaceRunState(),
    movement: {
      ...createRaceMovementState(),
      progress,
    },
  };
}

describe('Rainbow Run course data', () => {
  it('keeps every authored feature valid and inside the course', () => {
    expect(validateRaceCourse(PRACTICE_RAINBOW_RUN_COURSE)).toEqual([]);
  });
});

describe('stepRaceRun', () => {
  it('turns a grounded obstacle hit into a temporary slowdown instead of a failure', () => {
    const hit = stepRaceRun(stateAt(8), TEST_COURSE, 0.02, false);

    expect(hit.events.some((event) => event.type === 'obstacle-hit')).toBe(true);
    expect(hit.state.movement.finished).toBe(false);
    expect(hit.state.slowdownRemaining).toBeGreaterThan(0);

    const beforeSlowStep = hit.state.movement.progress;
    const slowed = stepRaceRun(hit.state, TEST_COURSE, 0.05, false);
    const slowedDistance = slowed.state.movement.progress - beforeSlowStep;

    expect(slowedDistance).toBeCloseTo(RACE_FORWARD_SPEED * RACE_SLOWDOWN_MULTIPLIER * 0.05, 5);
  });

  it('stops forward progress when the player is not giving race movement input', () => {
    const stopped: RaceRunState = {
      ...stateAt(8),
      forwardControlMultiplier: 0,
    };

    const result = stepRaceRun(stopped, TEST_COURSE, 0.05, false);

    expect(result.state.movement.progress).toBe(8);
    expect(result.state.forwardControlMultiplier).toBe(0);
  });

  it('still allows a stationary unicorn to jump before moving forward', () => {
    const stopped: RaceRunState = {
      ...stateAt(8),
      forwardControlMultiplier: 0,
    };

    const result = stepRaceRun(stopped, TEST_COURSE, 0.05, true);

    expect(result.state.movement.progress).toBe(8);
    expect(result.state.movement.grounded).toBe(false);
    expect(result.state.movement.jumpOffset).toBeLessThan(0);
  });

  it('lets a sufficiently high jump clear an obstacle cleanly', () => {
    const airborne: RaceRunState = {
      ...stateAt(8),
      movement: {
        ...createRaceMovementState(),
        progress: 8,
        jumpOffset: -90,
        verticalVelocity: 0,
        grounded: false,
      },
    };

    const result = stepRaceRun(airborne, TEST_COURSE, 0.02, false);

    expect(result.events.some((event) => event.type === 'obstacle-hit')).toBe(false);
    expect(result.state.hitObstacleIds).toEqual([]);
  });

  it('lets extra help turn a marginal jump into a clean clearance', () => {
    const marginalJump: RaceRunState = {
      ...stateAt(8),
      movement: {
        ...createRaceMovementState(),
        progress: 8,
        jumpOffset: -46,
        verticalVelocity: 0,
        grounded: false,
      },
    };
    const standardTuning = resolveRacePlayerTuning(STANDARD_RACE_DIFFICULTY, 'standard');
    const assistedTuning = resolveRacePlayerTuning(STANDARD_RACE_DIFFICULTY, 'extra-help');

    const standard = stepRaceRun(
      marginalJump,
      TEST_COURSE,
      0.02,
      false,
      standardTuning.forwardSpeedMultiplier,
      standardTuning,
    );
    const assisted = stepRaceRun(
      marginalJump,
      TEST_COURSE,
      0.02,
      false,
      assistedTuning.forwardSpeedMultiplier,
      assistedTuning,
    );

    expect(standard.events.some((event) => event.type === 'obstacle-hit')).toBe(true);
    expect(assisted.events.some((event) => event.type === 'obstacle-hit')).toBe(false);
    expect(assisted.state.movement.progress).toBeGreaterThan(standard.state.movement.progress);
  });

  it('moves faster while the unicorn is inside a boost zone', () => {
    const boosted = stepRaceRun(stateAt(25), TEST_COURSE, 0.01, false);
    const boostedDistance = boosted.state.movement.progress - 25;

    expect(boostedDistance).toBeCloseTo(RACE_FORWARD_SPEED * 1.4 * 0.01, 5);
    expect(boosted.events.some((event) => event.type === 'boost-entered')).toBe(true);
  });

  it('collects an optional race sparkle when the player crosses it at the right height', () => {
    const result = stepRaceRun(stateAt(8), TEST_COURSE, 0.02, false);

    expect(result.state.collectedIds).toContain('collectable:test');
    expect(result.events.some((event) => event.type === 'collectable-collected')).toBe(true);
  });

  it('allows a missed collectable and still fires the finish trigger', () => {
    const shortCourse: RaceCourseDefinition = {
      ...TEST_COURSE,
      length: 20,
      obstacles: [],
      boostZones: [],
      collectables: [
        {
          id: 'collectable:high',
          label: 'High sparkle',
          progress: 15,
          heightAboveGround: 150,
          pickupRadius: 24,
        },
      ],
    };

    const result = stepRaceRun(stateAt(8), shortCourse, 0.05, false);

    expect(result.state.movement.finished).toBe(true);
    expect(result.state.collectedIds).toEqual([]);
    expect(result.events.some((event) => event.type === 'finished')).toBe(true);
  });
});

describe('Crystal Cascade at different frame rates', () => {
  for (const fps of [20, 24, 30, 40, 50, 60, 90, 120]) {
    it('clears the standard four jumps at ' + fps + ' fps without a shortcut', () => {
      const starts = [490, 1290, 2080, 2950];
      let state = createRaceRunState();
      for (let frame = 0; frame < fps * 15 && !state.movement.finished; frame++) {
        const jump = state.movement.grounded && state.movement.progress >= starts[0];
        if (jump) starts.shift();
        state = stepRaceRun(state, CRYSTAL_CASCADE_RACE_COURSE, 1 / fps, jump).state;
      }
      expect(starts).toEqual([]);
      expect(state.movement.finished).toBe(true);
      expect(state.hitObstacleIds).toEqual([]);
      expect(state.usedShortcutIds).toEqual([]);
    });
  }
});

it('checks the trailing edge of a hurdle before a descending rider passes it', () => {
  const jump = (progress: number) => {
    const state = createRaceRunState();
    state.movement = {
      ...state.movement,
      progress,
      verticalVelocity: 540,
      grounded: false,
      jumpOffset: -70,
    };
    return stepRaceRun(state, TEST_COURSE, 0.05, false).state;
  };
  // Same descent, different distance left before the far edge at 25.
  expect(jump(22).hitObstacleIds).toEqual([]);
  expect(jump(12).hitObstacleIds).toEqual(['obstacle:test-log']);
});

it('retains the old 60 Hz arc and reaches the same height on a slower display', () => {
  let normal = createRaceMovementState();
  let slow = createRaceMovementState();
  let velocity = -RACE_JUMP_SPEED;
  let offset = 0;
  for (let tick = 0; tick < 42; tick++) {
    velocity += RACE_GRAVITY / 60;
    offset += velocity / 60;
    normal = stepRaceMovement(normal, 1 / 60, tick === 0);
    expect(normal.jumpOffset).toBeCloseTo(offset, 6);
    if (tick % 3 === 2) {
      slow = stepRaceMovement(slow, 0.05, tick === 2);
      expect(slow.jumpOffset).toBeCloseTo(normal.jumpOffset, 6);
    }
  }
});
