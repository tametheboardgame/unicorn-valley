import type {
  RaceBoostZoneDefinition,
  RaceCollectableDefinition,
  RaceCourseDefinition,
  RaceObstacleDefinition,
} from './RaceCourse';
import {
  RACE_MAX_FRAME_SECONDS,
  createRaceMovementState,
  stepRaceMovement,
  type RaceMovementState,
} from './RaceMovement';
import { getRaceShortcut, type RaceShortcutDefinition } from './RaceShortcut';
import { sampleSurfWaveHeight } from './SurfWave';

export const RACE_SLOWDOWN_SECONDS = 0.85;
export const RACE_STUMBLE_SECONDS = 0.32;
export const RACE_SLOWDOWN_MULTIPLIER = 0.58;

export interface RaceRunTuning {
  obstacleClearanceAllowance?: number;
  obstacleWidthMultiplier?: number;
}

export interface RaceRunState {
  movement: RaceMovementState;
  hitObstacleIds: readonly string[];
  collectedIds: readonly string[];
  usedShortcutIds: readonly string[];
  activeBoostZoneId: string | null;
  slowdownRemaining: number;
  stumbleRemaining: number;
  forwardControlMultiplier: number;
  surfElapsedSeconds?: number;
}

export type RaceRunEvent =
  | { type: 'obstacle-hit'; obstacle: RaceObstacleDefinition }
  | { type: 'boost-entered'; boost: RaceBoostZoneDefinition }
  | { type: 'collectable-collected'; collectable: RaceCollectableDefinition }
  | { type: 'shortcut-taken'; shortcut: RaceShortcutDefinition }
  | { type: 'finished' };

export interface RaceRunStepResult {
  state: RaceRunState;
  events: readonly RaceRunEvent[];
}

export function createRaceRunState(): RaceRunState {
  return {
    movement: createRaceMovementState(),
    hitObstacleIds: [],
    collectedIds: [],
    usedShortcutIds: [],
    activeBoostZoneId: null,
    slowdownRemaining: 0,
    stumbleRemaining: 0,
    forwardControlMultiplier: 1,
  };
}

export function getBoostZoneAtProgress(
  course: RaceCourseDefinition,
  progress: number,
): RaceBoostZoneDefinition | null {
  return (
    course.boostZones.find(
      (boost) => progress >= boost.startProgress && progress <= boost.endProgress,
    ) ?? null
  );
}

function crossesProgressSpan(
  previousProgress: number,
  nextProgress: number,
  centreProgress: number,
  halfWidth: number,
): boolean {
  const minProgress = Math.min(previousProgress, nextProgress);
  const maxProgress = Math.max(previousProgress, nextProgress);
  return maxProgress >= centreProgress - halfWidth && minProgress <= centreProgress + halfWidth;
}

function countdown(value: number, deltaSeconds: number): number {
  return Math.max(0, value - deltaSeconds);
}

function shouldTakeShortcut(
  shortcut: RaceShortcutDefinition,
  previousMovement: RaceMovementState,
  movement: RaceMovementState,
  usedShortcutIds: ReadonlySet<string>,
): boolean {
  if (usedShortcutIds.has(shortcut.id)) {
    return false;
  }

  const entryCentre = (shortcut.entryStartProgress + shortcut.entryEndProgress) / 2;
  const entryHalfWidth = (shortcut.entryEndProgress - shortcut.entryStartProgress) / 2;
  const playerHeight = Math.max(0, -movement.jumpOffset);
  return (
    playerHeight >= shortcut.minimumAirborneHeight &&
    crossesProgressSpan(previousMovement.progress, movement.progress, entryCentre, entryHalfWidth)
  );
}

export function stepRaceRun(
  state: RaceRunState,
  course: RaceCourseDefinition,
  deltaSeconds: number,
  jumpRequested: boolean,
  baseForwardSpeedMultiplier = 1,
  tuning: RaceRunTuning = {},
): RaceRunStepResult {
  if (state.movement.finished) {
    return { state, events: [] };
  }

  const frameSeconds = Math.max(0, Math.min(deltaSeconds, RACE_MAX_FRAME_SECONDS));
  const surfElapsedSeconds =
    course.surface === 'surf' ? (state.surfElapsedSeconds ?? 0) + frameSeconds : undefined;
  let slowdownRemaining = countdown(state.slowdownRemaining, frameSeconds);
  let stumbleRemaining = countdown(state.stumbleRemaining, frameSeconds);
  const boostAtStart = getBoostZoneAtProgress(course, state.movement.progress);
  const baseSpeedMultiplier = Number.isFinite(baseForwardSpeedMultiplier)
    ? Math.max(0, baseForwardSpeedMultiplier)
    : 1;
  const controlSpeedMultiplier = Number.isFinite(state.forwardControlMultiplier)
    ? Math.max(0, Math.min(1, state.forwardControlMultiplier))
    : 1;
  const effectSpeedMultiplier = boostAtStart
    ? boostAtStart.speedMultiplier
    : slowdownRemaining > 0
      ? RACE_SLOWDOWN_MULTIPLIER
      : 1;
  const forwardSpeedMultiplier =
    baseSpeedMultiplier * controlSpeedMultiplier * effectSpeedMultiplier;
  const obstacleClearanceAllowance = Number.isFinite(tuning.obstacleClearanceAllowance)
    ? Math.max(0, tuning.obstacleClearanceAllowance ?? 0)
    : 0;
  const obstacleWidthMultiplier = Number.isFinite(tuning.obstacleWidthMultiplier)
    ? Math.max(0.5, Math.min(1, tuning.obstacleWidthMultiplier ?? 1))
    : 1;

  const previousMovement = state.movement;
  let movement = stepRaceMovement(
    previousMovement,
    frameSeconds,
    jumpRequested,
    forwardSpeedMultiplier,
    course.length,
  );
  const events: RaceRunEvent[] = [];
  const hitObstacleIds = new Set(state.hitObstacleIds);
  const collectedIds = new Set(state.collectedIds);
  const usedShortcutIds = new Set(state.usedShortcutIds);
  const shortcut = getRaceShortcut(course.id);

  if (shortcut && shouldTakeShortcut(shortcut, previousMovement, movement, usedShortcutIds)) {
    usedShortcutIds.add(shortcut.id);
    const progress = Math.min(course.length, movement.progress + shortcut.progressSkip);
    movement = {
      ...movement,
      progress,
      finished: progress >= course.length,
    };
    events.push({ type: 'shortcut-taken', shortcut });
  }

  const playerHeight = Math.max(0, -movement.jumpOffset);

  for (const obstacle of course.obstacles) {
    if (hitObstacleIds.has(obstacle.id)) {
      continue;
    }
    if (
      !crossesProgressSpan(
        previousMovement.progress,
        movement.progress,
        obstacle.progress,
        (obstacle.width * obstacleWidthMultiplier) / 2,
      )
    ) {
      continue;
    }

    const clearanceHeight =
      obstacle.kind === 'wave' && obstacle.waveProfile
        ? sampleSurfWaveHeight(obstacle.waveProfile, surfElapsedSeconds ?? 0)
        : obstacle.clearanceHeight;
    if (playerHeight + obstacleClearanceAllowance < clearanceHeight) {
      hitObstacleIds.add(obstacle.id);
      slowdownRemaining = RACE_SLOWDOWN_SECONDS;
      stumbleRemaining = RACE_STUMBLE_SECONDS;
      events.push({ type: 'obstacle-hit', obstacle });
    }
  }

  for (const collectable of course.collectables) {
    if (collectedIds.has(collectable.id)) {
      continue;
    }
    if (
      !crossesProgressSpan(
        previousMovement.progress,
        movement.progress,
        collectable.progress,
        collectable.pickupRadius,
      )
    ) {
      continue;
    }

    if (Math.abs(playerHeight - collectable.heightAboveGround) <= collectable.pickupRadius) {
      collectedIds.add(collectable.id);
      events.push({ type: 'collectable-collected', collectable });
    }
  }

  const boostAtEnd = getBoostZoneAtProgress(course, movement.progress);
  if (boostAtEnd && boostAtEnd.id !== state.activeBoostZoneId) {
    events.push({ type: 'boost-entered', boost: boostAtEnd });
  }

  if (!previousMovement.finished && movement.finished) {
    events.push({ type: 'finished' });
  }

  return {
    state: {
      movement,
      hitObstacleIds: [...hitObstacleIds],
      collectedIds: [...collectedIds],
      usedShortcutIds: [...usedShortcutIds],
      activeBoostZoneId: boostAtEnd?.id ?? null,
      slowdownRemaining,
      stumbleRemaining,
      forwardControlMultiplier: controlSpeedMultiplier,
      ...(surfElapsedSeconds === undefined ? {} : { surfElapsedSeconds }),
    },
    events,
  };
}
