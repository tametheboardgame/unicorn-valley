import { describe, expect, it } from 'vitest';
import { BEACH_RACE_ROUTE_READY_FLAG } from '../../content/r65StarlightBeach';
import { createDefaultSave } from '../save/createDefaultSave';
import { BEACH_CUP_LAND_COURSES, BEACH_CUP_SURF_COURSES } from './BeachCupCourses';
import { validateRaceCourse } from './RaceCourse';
import { getBeachCupUnlockState, RACE_HUB_CUPS } from './RaceHubCups';
import { getRainbowCupEventStates } from './RainbowCup';
import { createRaceRunState, stepRaceRun } from './RaceRun';
import { createSurfMotion, stepSurfMotion } from './SurfRacePhysics';
import { sampleSurfSurface } from './SurfWave';

const course = BEACH_CUP_SURF_COURSES[0];
const profile = course.surfTerrain;

describe('Starlight Beach Cup authoring', () => {
  it('requires Skipper’s persisted route flag for all four Adventure events', () => {
    const save = createDefaultSave();
    const beachEvents = () =>
      getRainbowCupEventStates(save).filter(({ courseId }) =>
        RACE_HUB_CUPS.beach.courseIds.some((id) => id === courseId),
      );
    expect(getBeachCupUnlockState(save).unlocked).toBe(false);
    expect(beachEvents()).toHaveLength(4);
    expect(beachEvents().every(({ unlocked }) => !unlocked)).toBe(true);
    save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] = true;
    expect(getBeachCupUnlockState(save).unlocked).toBe(true);
    expect(beachEvents().every(({ unlocked }) => unlocked)).toBe(true);
  });

  it('retains two land races and two independent continuous-wave surf races', () => {
    expect(BEACH_CUP_LAND_COURSES.map(({ name }) => name)).toEqual([
      'Shoreline Surge',
      'Star Dunes Dash',
    ]);
    expect(BEACH_CUP_SURF_COURSES.map(({ name }) => name)).toEqual([
      'Tide Pool Surf',
      'Moonlit Point Surf',
    ]);
    const courses = [...BEACH_CUP_LAND_COURSES, ...BEACH_CUP_SURF_COURSES];
    expect(new Set(courses.map(({ id }) => id)).size).toBe(4);
    for (const candidate of courses) expect(validateRaceCourse(candidate)).toEqual([]);
    for (const candidate of BEACH_CUP_SURF_COURSES) {
      expect(candidate.obstacles).toEqual([]);
      expect(candidate.boostZones).toEqual([]);
    }
    expect(BEACH_CUP_SURF_COURSES[1].surfTerrain.swellHeight).toBeGreaterThan(profile.swellHeight);
  });

  it('rolls a varied continuous water surface with a matching analytic slope', () => {
    const at = sampleSurfSurface(profile, 180, 1);
    expect(sampleSurfSurface(profile, 180, 2).height).not.toBeCloseTo(at.height);
    const numericalSlope =
      (sampleSurfSurface(profile, 180.1, 1).height - sampleSurfSurface(profile, 179.9, 1).height) /
      0.2;
    expect(at.slope).toBeCloseTo(numericalSlope, 4);
    expect(sampleSurfSurface(profile, 180 - profile.rollSpeed, 2).height).toBeCloseTo(at.height);
    const heights = Array.from(
      { length: 361 },
      (_, i) => sampleSurfSurface(profile, i * 10, 0).height,
    );
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(100);
  });

  it('surfs up and down slopes, carries momentum and leaves the water without pressing jump', () => {
    let state = createSurfMotion(profile);
    let naturalLaunches = 0;
    let landings = 0;
    const angles: number[] = [];
    const speeds: number[] = [];
    for (let i = 0; i < 1800 && !state.finished; i++) {
      const previous = state;
      state = stepSurfMotion(state, profile, course.length, 1 / 60, {
        throttle: 1,
        pace: 1,
        jump: false,
        trick: false,
      }).state;
      if (state.grounded) {
        const surface = sampleSurfSurface(profile, state.progress, state.elapsedSeconds);
        expect(state.height).toBeCloseTo(surface.height, 5);
        angles.push(state.angle);
        if (i > 60) speeds.push(state.speed);
      }
      if (previous.grounded && !state.grounded) naturalLaunches++;
      if (!previous.grounded && state.grounded) landings++;
    }
    expect(state.finished).toBe(true);
    expect(naturalLaunches).toBeGreaterThan(1);
    expect(landings).toBeGreaterThan(1);
    expect(Math.min(...angles)).toBeLessThan(-15);
    expect(Math.max(...angles)).toBeGreaterThan(15);
    expect(Math.max(...speeds) - Math.min(...speeds)).toBeGreaterThan(30);
  });

  it('pops off a wave, performs one airborne trick and boosts only on a completed landing', () => {
    for (const candidate of BEACH_CUP_SURF_COURSES) {
      const terrain = candidate.surfTerrain;
      const initial = { ...createSurfMotion(terrain), speed: 300 };
      const controls = { throttle: 1, pace: 1, jump: false, trick: false };
      let state = stepSurfMotion(initial, terrain, candidate.length, 1 / 60, {
        ...controls,
        jump: true,
      }).state;
      expect(state.grounded).toBe(false);
      for (let i = 0; i < 6; i++) {
        state = stepSurfMotion(state, terrain, candidate.length, 1 / 60, controls).state;
      }
      const started = stepSurfMotion(state, terrain, candidate.length, 1 / 60, {
        ...controls,
        trick: true,
      });
      expect(started.state.trickProgress).not.toBeNull();
      expect(started.state.boostRemaining).toBe(0);
      state = started.state;
      let landed = false;
      for (let i = 0; i < 180 && !landed; i++) {
        const result = stepSurfMotion(state, terrain, candidate.length, 1 / 60, controls);
        state = result.state;
        landed = result.trickLanded;
      }
      expect(landed).toBe(true);
      expect(state.grounded).toBe(true);
      expect(state.trickCount).toBe(1);
      expect(state.boostRemaining).toBeGreaterThan(0);
      expect(state.trickProgress).toBeNull();
    }
  });

  it('buffers a trick tapped on take-off without starting a grounded trick', () => {
    const controls = { throttle: 1, pace: 1, jump: false, trick: false };
    const initial = { ...createSurfMotion(profile), speed: 300 };
    const grounded = stepSurfMotion(initial, profile, course.length, 1 / 120, {
      ...controls,
      trick: true,
    }).state;
    expect(grounded.trickBufferRemaining).toBe(0);
    expect(grounded.trickProgress).toBeNull();

    let state = stepSurfMotion(initial, profile, course.length, 1 / 120, {
      ...controls,
      jump: true,
      trick: true,
    }).state;
    expect(state.grounded).toBe(false);
    expect(state.trickProgress).toBeNull();
    expect(state.trickBufferRemaining).toBeGreaterThan(0);
    for (let step = 0; step < 12; step += 1) {
      state = stepSurfMotion(state, profile, course.length, 1 / 120, controls).state;
    }
    expect(state.trickProgress).not.toBeNull();
    expect(state.trickBufferRemaining).toBe(0);
    expect(state.boostRemaining).toBe(0);
  });

  it('responds immediately on slopes and accepts a tap near a landing or natural launch', () => {
    const controls = { throttle: 1, pace: 1, jump: true, trick: false };
    for (const candidate of BEACH_CUP_SURF_COURSES) {
      const terrain = candidate.surfTerrain;
      for (const progress of [0, 120, 240, 360, 480]) {
        const surface = sampleSurfSurface(terrain, progress, 0);
        const initial = {
          ...createSurfMotion(terrain),
          progress,
          speed: 300,
          height: surface.height,
        };
        const popped = stepSurfMotion(initial, terrain, candidate.length, 1 / 60, controls).state;
        expect(popped.grounded).toBe(false);
        expect(popped.verticalSpeed).toBeGreaterThan(450);
        const grace = stepSurfMotion(
          { ...initial, grounded: false, crestGraceRemaining: 0.1, height: surface.height + 5 },
          terrain,
          candidate.length,
          1 / 60,
          controls,
        ).state;
        expect(grace.verticalSpeed).toBeGreaterThan(450);
        expect(grace.crestGraceRemaining).toBe(0);
      }
    }
    const surface = sampleSurfSurface(profile, 0, 0);
    const almostLanded = {
      ...createSurfMotion(profile),
      grounded: false,
      height: surface.height + 1,
      verticalSpeed: -180,
    };
    let state = stepSurfMotion(almostLanded, profile, course.length, 1 / 60, controls).state;
    state = stepSurfMotion(state, profile, course.length, 1 / 60, {
      ...controls,
      jump: false,
    }).state;
    expect(state.grounded).toBe(false);
    expect(state.verticalSpeed).toBeGreaterThan(450);
    expect(state.jumpBufferRemaining).toBe(0);
  });

  it('clamps the clock, preserves land movement and does not register surf hurdle hits', () => {
    const initial = createRaceRunState(course);
    const next = stepRaceRun(initial, course, 10, false);
    expect(next.state.surf?.elapsedSeconds).toBeCloseTo(0.05);
    expect(next.state.hitObstacleIds).toEqual([]);
    expect(
      stepRaceRun(createRaceRunState(), BEACH_CUP_LAND_COURSES[0], 0.05, false).state.surf,
    ).toBeUndefined();
  });
});
