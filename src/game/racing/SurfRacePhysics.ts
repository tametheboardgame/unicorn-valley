import { RACE_MAX_FRAME_SECONDS, type RaceMovementState } from './RaceMovement';
import { sampleSurfSurface, type SurfTerrainProfile } from './SurfWave';

const GRAVITY = 950;
const MAX_HEIGHT = 405;
const TRICK_SECONDS = 0.38;
const TRICK_BUFFER_SECONDS = 0.16;
const JUMP_BUFFER_SECONDS = 0.2;
const CREST_GRACE_SECONDS = 0.14;
const TRICK_BOOST_SECONDS = 1.4;
const MAX_STEP = 1 / 120;
const RAD_TO_DEG = 180 / Math.PI;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export interface SurfMotionState {
  progress: number;
  speed: number;
  height: number;
  verticalSpeed: number;
  elapsedSeconds: number;
  grounded: boolean;
  finished: boolean;
  angle: number;
  trickProgress: number | null;
  trickCount: number;
  boostRemaining: number;
  jumpBufferRemaining: number;
  trickBufferRemaining: number;
  crestGraceRemaining: number;
}

export interface SurfMotionInput {
  throttle: number;
  pace: number;
  jump: boolean;
  trick: boolean;
}

export interface SurfMotionResult {
  state: SurfMotionState;
  trickLanded: boolean;
  trickMissed: boolean;
}

export function createSurfMotion(profile: SurfTerrainProfile): SurfMotionState {
  const surface = sampleSurfSurface(profile, 0, 0);
  return {
    progress: 0,
    speed: 0,
    height: surface.height,
    verticalSpeed: 0,
    elapsedSeconds: 0,
    grounded: true,
    finished: false,
    angle: -Math.atan(surface.slope) * RAD_TO_DEG,
    trickProgress: null,
    trickCount: 0,
    boostRemaining: 0,
    jumpBufferRemaining: 0,
    trickBufferRemaining: 0,
    crestGraceRemaining: 0,
  };
}

export function surfRaceMovement(state: SurfMotionState): RaceMovementState {
  return {
    progress: state.progress,
    jumpOffset: -state.height,
    verticalVelocity: -state.verticalSpeed,
    grounded: state.grounded,
    finished: state.finished,
  };
}

/** Standalone arcade surfing physics: no flat-track movement or hurdle collisions. */
export function stepSurfMotion(
  previous: SurfMotionState,
  profile: SurfTerrainProfile,
  length: number,
  deltaSeconds: number,
  input: SurfMotionInput,
): SurfMotionResult {
  const state = { ...previous };
  let trickLanded = false;
  let trickMissed = false;
  let remaining = clamp(deltaSeconds, 0, RACE_MAX_FRAME_SECONDS);
  const throttle = clamp(input.throttle, 0, 1);
  const pace = clamp(input.pace, 0.7, 1.25);
  if (input.jump) state.jumpBufferRemaining = JUMP_BUFFER_SECONDS;
  // Catch a quick tap during take-off as the board clears the wave.
  if (input.trick && !state.finished && (!state.grounded || state.jumpBufferRemaining > 0)) {
    state.trickBufferRemaining = TRICK_BUFFER_SECONDS;
  }

  // Substeps keep crest launches and water contact stable at tablet frame rates.
  while (remaining > 1e-8 && !state.finished) {
    const dt = Math.min(remaining, MAX_STEP);
    remaining -= dt;
    const surface = sampleSurfSurface(profile, state.progress, state.elapsedSeconds);
    state.boostRemaining = Math.max(0, state.boostRemaining - dt);
    const target = 380 * pace * throttle * (state.boostRemaining > 0 ? 1.23 : 1);
    const acceleration = (target - state.speed) * 2.4;
    const slopeForce = state.grounded ? -surface.slope * 195 : 0;
    state.speed = clamp(state.speed + (acceleration + slopeForce) * dt, 0, 540 * pace);
    const nextProgress = Math.min(length, state.progress + state.speed * dt);
    const nextTime = state.elapsedSeconds + dt;
    const next = sampleSurfSurface(profile, nextProgress, nextTime);
    const relativeSpeed = state.speed + profile.rollSpeed;

    const manualJump =
      state.jumpBufferRemaining > 0 &&
      (state.grounded || (state.crestGraceRemaining > 0 && state.trickProgress === null));
    if (manualJump) {
      // A tap just after an automatic crest launch still gets the full pop.
      const impulse = Math.max(0, surface.slope * relativeSpeed) + 510 + state.speed * 0.12;
      const visibleLimit = Math.sqrt(2 * GRAVITY * Math.max(0, MAX_HEIGHT - state.height));
      // Preserve separation even when a fast-rising Moonlit swell is underneath.
      state.verticalSpeed = Math.min(
        impulse,
        Math.max(visibleLimit, surface.slope * relativeSpeed + 350),
        1150,
      );
      state.grounded = false;
      state.jumpBufferRemaining = 0;
      state.crestGraceRemaining = 0;
      state.trickProgress = null;
    } else if (state.grounded) {
      // A fast board cannot follow the downward curvature at a crest: it leaves the water.
      const launch =
        state.speed > 265 &&
        surface.slope > 0.025 &&
        surface.curvature * relativeSpeed * relativeSpeed < -GRAVITY * 0.78;
      if (launch) {
        state.grounded = false;
        const impulse = Math.max(0, surface.slope * relativeSpeed) + 85;
        const visibleLimit = Math.sqrt(2 * GRAVITY * Math.max(0, MAX_HEIGHT - state.height));
        state.verticalSpeed = Math.min(impulse, visibleLimit, 525);
        state.crestGraceRemaining = CREST_GRACE_SECONDS;
        state.trickProgress = null;
      } else {
        state.height = next.height;
        state.verticalSpeed = next.slope * relativeSpeed;
      }
    }
    state.jumpBufferRemaining = Math.max(0, state.jumpBufferRemaining - dt);
    state.crestGraceRemaining = Math.max(0, state.crestGraceRemaining - dt);

    if (!state.grounded) {
      if (
        state.trickBufferRemaining > 0 &&
        state.trickProgress === null &&
        state.height - surface.height > 14 &&
        state.speed >= 120
      ) {
        state.trickProgress = 0;
        state.trickBufferRemaining = 0;
      }
      state.height += state.verticalSpeed * dt - (GRAVITY * dt * dt) / 2;
      state.verticalSpeed -= GRAVITY * dt;
      if (state.height >= MAX_HEIGHT) {
        state.height = MAX_HEIGHT;
        state.verticalSpeed = Math.min(0, state.verticalSpeed);
      }
      if (state.trickProgress !== null) {
        state.trickProgress = Math.min(1, state.trickProgress + dt / TRICK_SECONDS);
      }

      // Land on the actual moving surface, not a fixed ground line.
      if (state.height <= next.height) {
        state.grounded = true;
        state.trickBufferRemaining = 0;
        state.crestGraceRemaining = 0;
        state.height = next.height;
        state.verticalSpeed = next.slope * relativeSpeed;
        if (state.trickProgress !== null) {
          if (state.trickProgress >= 1) {
            state.trickCount += 1;
            state.boostRemaining = TRICK_BOOST_SECONDS;
            state.speed = Math.min(540 * pace, state.speed + 75);
            trickLanded = true;
          } else {
            state.speed *= 0.82;
            trickMissed = true;
          }
        }
        state.trickProgress = null;
      }
    }
    state.trickBufferRemaining = Math.max(0, state.trickBufferRemaining - dt);
    state.progress = nextProgress;
    state.elapsedSeconds = nextTime;
    state.finished = nextProgress >= length;
    const tilt = state.grounded
      ? -Math.atan(next.slope) * RAD_TO_DEG
      : clamp(-Math.atan2(state.verticalSpeed, Math.max(120, state.speed)) * RAD_TO_DEG, -42, 42);
    state.angle = tilt + (state.trickProgress ?? 0) * 360;
  }
  return { state, trickLanded, trickMissed };
}
