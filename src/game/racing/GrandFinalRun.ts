import { MOONLIT_POINT_SURF_RACE_COURSE } from './BeachCupCourses';
import {
  createKartMotion,
  GRAND_PRIX_LENGTH,
  type KartMotion,
  kartOpponentSteering,
  stepKart,
} from './GrandFinalKart';
import {
  grandFinalLandPace,
  LAND_DUCK_GATES,
  LAND_JUMP_POINTS,
  nextDuckGate,
} from './GrandFinalTerrain';
import { getNpcPaceMultiplier, RAINBOW_RUN_NPC_RACERS } from './RaceCompetition';
import type { RaceCourseDefinition } from './RaceCourse';
import { createRaceRunState, type RaceRunState, stepRaceRun } from './RaceRun';
import { type SurfMotionState, surfRaceMovement } from './SurfRacePhysics';
import { sampleSurfSurface } from './SurfWave';

export const GRAND_FINAL_LAND_LENGTH = 27_000;
export const GRAND_FINAL_SURF_LENGTH = 25_000;
export const GRAND_FINAL_LENGTH =
  GRAND_FINAL_LAND_LENGTH + GRAND_FINAL_SURF_LENGTH + GRAND_PRIX_LENGTH;
export const GRAND_FINAL_STEP = 1 / 60;
export const GRAND_FINAL_DISCIPLINES = ['gallop', 'surf', 'kart'] as const;
export type GrandFinalDiscipline = (typeof GRAND_FINAL_DISCIPLINES)[number];

export const GRAND_FINAL_LAND: RaceCourseDefinition = {
  id: 'race-course:grand-final-gallop',
  name: 'The Valley Gallop',
  length: GRAND_FINAL_LAND_LENGTH,
  obstacles: LAND_JUMP_POINTS.map((progress, i) => ({
    id: `obstacle:grand-final-${i}`,
    kind: progress >= 9000 && progress < 18000 ? 'crystal-hurdle' : i % 2 ? 'log' : 'flower-hurdle',
    label: 'Jump',
    progress,
    width: 70 + (i % 4) * 15,
    clearanceHeight: 48 + (i % 4) * 13,
  })),
  boostZones: [1520, 5040, 8400, 10080, 13400, 18220, 22300, 25920].map((start, i) => ({
    id: `boost:grand-final-${i}`,
    label: 'Boost',
    startProgress: start,
    endProgress: start + 300 + (i % 3) * 110,
    speedMultiplier: 1.29 + (i % 3) * 0.06,
  })),
  collectables: [],
};

export const GRAND_FINAL_SURF: RaceCourseDefinition = {
  ...MOONLIT_POINT_SURF_RACE_COURSE,
  id: 'race-course:grand-final-surf',
  name: 'The Ocean Crossing',
  length: GRAND_FINAL_SURF_LENGTH,
  surfTerrain: { ...MOONLIT_POINT_SURF_RACE_COURSE.surfTerrain, variation: 0.42 },
  collectables: [],
};

export interface GrandFinalInput {
  throttle: number;
  jump: boolean;
  trick: boolean;
  steer: number;
  duck?: boolean;
  /** Adventure player pace only. Kart motors and NPCs remain unaffected. */
  snackPaceMultiplier?: number;
}

export const NEUTRAL_GRAND_FINAL_INPUT: GrandFinalInput = {
  throttle: 0,
  jump: false,
  trick: false,
  steer: 0,
};

export interface GrandFinalRacer {
  id: string;
  name: string;
  tint: number;
  discipline: GrandFinalDiscipline;
  run: RaceRunState;
  kart: KartMotion;
  splitSeconds: readonly number[];
  finishTimeSeconds: number | null;
  ducking?: boolean;
  hitDuckGates?: readonly string[];
  nextSurfTrickProgress?: number;
  surfCrestJumpStart?: number;
  surfCrestLandings?: number;
  surfCrestBoostUntil?: number;
}

export interface GrandFinalRun {
  elapsedSeconds: number;
  racers: readonly GrandFinalRacer[];
  practiceKartOnly: boolean;
}

export type GrandFinalSoundCue =
  | 'race-jump'
  | 'race-impact'
  | 'race-boost'
  | 'surf-splash'
  | 'kart-skid';

/** Observe the already accepted player step without changing simulation or scoring. */
export function grandFinalPlayerSoundCues(
  previous: GrandFinalRacer,
  next: GrandFinalRacer,
): GrandFinalSoundCue[] {
  if (previous.discipline !== next.discipline || previous.finishTimeSeconds !== null) return [];
  const cues: GrandFinalSoundCue[] = [];
  if (next.discipline === 'kart') {
    if (next.kart.usedBoosts.length > previous.kart.usedBoosts.length) cues.push('race-boost');
    if (!previous.kart.slippery && next.kart.slippery) cues.push('kart-skid');
    return cues;
  }
  if (previous.run.movement.grounded && !next.run.movement.grounded) cues.push('race-jump');
  if (next.discipline === 'gallop') {
    if (
      next.run.hitObstacleIds.length > previous.run.hitObstacleIds.length ||
      (next.hitDuckGates?.length ?? 0) > (previous.hitDuckGates?.length ?? 0)
    )
      cues.push('race-impact');
  } else if (
    previous.run.surf &&
    next.run.surf &&
    !previous.run.surf.grounded &&
    next.run.surf.grounded
  ) {
    cues.push('surf-splash');
    if (
      next.run.surf.trickCount > previous.run.surf.trickCount ||
      (next.surfCrestLandings ?? 0) > (previous.surfCrestLandings ?? 0)
    )
      cues.push('race-boost');
  }
  if (next.run.activeBoostZoneId && previous.run.activeBoostZoneId !== next.run.activeBoostZoneId)
    cues.push('race-boost');
  return [...new Set(cues)];
}

export function createGrandFinalRun(
  playerName = 'You',
  playerTint = 0xbc8ad0,
  practiceKartOnly = false,
): GrandFinalRun {
  const racers = [
    { id: 'player', name: playerName, tint: playerTint },
    ...RAINBOW_RUN_NPC_RACERS.map(({ id, name, tint }) => ({ id, name, tint })),
  ];
  return {
    elapsedSeconds: 0,
    practiceKartOnly,
    racers: racers.map((racer, index) => ({
      ...racer,
      discipline: practiceKartOnly ? 'kart' : 'gallop',
      run: createRaceRunState(GRAND_FINAL_LAND),
      kart: createKartMotion([0, -0.58, 0.55, 0.25][index]),
      splitSeconds: [],
      finishTimeSeconds: null,
    })),
  };
}

export function grandFinalProgress(racer: GrandFinalRacer): number {
  if (racer.discipline === 'gallop') return racer.run.movement.progress;
  if (racer.discipline === 'surf') {
    return GRAND_FINAL_LAND_LENGTH + racer.run.movement.progress;
  }
  return GRAND_FINAL_LAND_LENGTH + GRAND_FINAL_SURF_LENGTH + racer.kart.progress;
}

export function getGrandFinalStandings(state: GrandFinalRun) {
  return [...state.racers]
    .sort((a, b) => {
      if (a.finishTimeSeconds !== null || b.finishTimeSeconds !== null) {
        return (a.finishTimeSeconds ?? Infinity) - (b.finishTimeSeconds ?? Infinity);
      }
      return grandFinalProgress(b) - grandFinalProgress(a);
    })
    .map((racer, index) => ({ racer, place: index + 1 }));
}

function enterSurf(racer: GrandFinalRacer, elapsed: number): GrandFinalRacer {
  const run = createRaceRunState(GRAND_FINAL_SURF);
  if (!run.surf || !GRAND_FINAL_SURF.surfTerrain) throw new Error('Missing surf profile');
  const water = sampleSurfSurface(GRAND_FINAL_SURF.surfTerrain, 0, elapsed);
  const surf = {
    ...run.surf,
    elapsedSeconds: elapsed,
    height: water.height,
    angle: (-Math.atan(water.slope) * 180) / Math.PI,
  };
  return {
    ...racer,
    discipline: 'surf',
    run: { ...run, surf, movement: surfRaceMovement(surf) },
    splitSeconds: [...racer.splitSeconds, elapsed],
  };
}

// Keep the regional Beach Cup physics untouched. In the much longer finale,
// rivals need time between trick attempts, and clean crest jumps are a viable strategy.
const SURF_TRICK_SPACING = [1550, 1900, 1450] as const;
const CREST_BOOST_SECONDS = 1.15;
const CREST_BOOST_SPEED = 55;

export function canGrandFinalCrestJump(surf: SurfMotionState): boolean {
  const profile = GRAND_FINAL_SURF.surfTerrain;
  if (!profile || surf.speed <= 220 || surf.trickProgress !== null) return false;
  if (!surf.grounded && surf.crestGraceRemaining <= 0) return false;
  const surface = sampleSurfSurface(profile, surf.progress, surf.elapsedSeconds);
  return surface.slope >= -0.18 && surface.curvature < -0.002;
}

/** One fixed-step clock and one independent discipline cursor per competitor. */
export function stepGrandFinal(
  previous: GrandFinalRun,
  input: GrandFinalInput,
  deltaSeconds = GRAND_FINAL_STEP,
): GrandFinalRun {
  const dt = Math.min(0.05, Math.max(0, deltaSeconds));
  const elapsedSeconds = previous.elapsedSeconds + dt;
  if (!dt || previous.racers.every((racer) => racer.finishTimeSeconds !== null)) return previous;

  const racers = previous.racers.map((racer, index): GrandFinalRacer => {
    if (racer.finishTimeSeconds !== null) return racer;
    const isPlayer = index === 0;
    const npc = RAINBOW_RUN_NPC_RACERS[index - 1];
    const pace = isPlayer ? 1 : getNpcPaceMultiplier(npc, previous.elapsedSeconds) * 0.97;

    if (racer.discipline === 'kart') {
      const crowded = previous.racers.some(
        (other) =>
          other.id !== racer.id &&
          other.discipline === 'kart' &&
          other.finishTimeSeconds === null &&
          other.kart.progress > racer.kart.progress &&
          other.kart.progress - racer.kart.progress < 75 &&
          Math.abs(other.kart.lateral - racer.kart.lateral) < 0.19,
      );
      const lane = [-0.56, 0.57, 0.3][index - 1] ?? 0;
      const kart = stepKart(
        racer.kart,
        {
          pace,
          crowded,
          steer: isPlayer ? input.steer : kartOpponentSteering(racer.kart, lane),
        },
        dt,
      );
      return {
        ...racer,
        kart,
        finishTimeSeconds: kart.finished ? elapsedSeconds : null,
      };
    }

    const course = racer.discipline === 'gallop' ? GRAND_FINAL_LAND : GRAND_FINAL_SURF;
    const obstacle = course.obstacles.find(
      ({ progress }) => progress > racer.run.movement.progress,
    );
    const autoJump = Boolean(
      obstacle &&
        racer.run.movement.grounded &&
        obstacle.progress - racer.run.movement.progress <= 112 + index * 6,
    );
    const surf = racer.run.surf;
    const surface =
      surf && course.surfTerrain
        ? sampleSurfSurface(course.surfTerrain, surf.progress, surf.elapsedSeconds)
        : undefined;
    const autoTrick = Boolean(
      !isPlayer &&
        surf &&
        surface &&
        !surf.grounded &&
        surf.trickProgress === null &&
        surf.verticalSpeed > 80 &&
        surf.speed >= 120 &&
        surf.height - surface.height > 14 &&
        surf.progress >= (racer.nextSurfTrickProgress ?? 0),
    );
    const nextSurfTrickProgress =
      autoTrick && surf
        ? surf.progress + (SURF_TRICK_SPACING[index - 1] ?? SURF_TRICK_SPACING[0])
        : racer.nextSurfTrickProgress;
    const land = racer.discipline === 'gallop';
    const duckGate = land ? nextDuckGate(racer.run.movement.progress) : undefined;
    const ducking = Boolean(
      land &&
        racer.run.movement.grounded &&
        (isPlayer ? input.duck : duckGate && duckGate.progress - racer.run.movement.progress < 180),
    );
    const landPace = land ? grandFinalLandPace(racer.run.movement.progress) : 1;
    const result = stepRaceRun(
      { ...racer.run, forwardControlMultiplier: isPlayer ? input.throttle : 1 },
      course,
      dt,
      !ducking && (isPlayer ? input.jump : autoJump),
      pace * landPace * (ducking ? 0.94 : 1),
      {
        surfTrickRequested: isPlayer ? input.trick : autoTrick,
        snackPaceMultiplier: isPlayer ? input.snackPaceMultiplier : 1,
      },
    );
    let nextRun = result.state;
    let surfCrestJumpStart = racer.surfCrestJumpStart;
    let surfCrestLandings = racer.surfCrestLandings ?? 0;
    let surfCrestBoostUntil = racer.surfCrestBoostUntil;
    if (!land && surf && nextRun.surf && course.surfTerrain) {
      const nextSurf = nextRun.surf;
      if (isPlayer && input.jump && canGrandFinalCrestJump(surf) && !nextSurf.grounded) {
        surfCrestJumpStart = surf.progress;
      }
      if (nextSurf.grounded) {
        const landing = sampleSurfSurface(
          course.surfTerrain,
          nextSurf.progress,
          nextSurf.elapsedSeconds,
        );
        const trickAttempted = result.events.some(
          ({ type }) => type === 'surf-trick-landed' || type === 'surf-trick-missed',
        );
        if (
          surfCrestJumpStart !== undefined &&
          nextSurf.progress - surfCrestJumpStart >= 180 &&
          landing.slope <= 0.35 &&
          !trickAttempted
        ) {
          // Reward the controlled landing, never the button press. A trick and
          // a crest landing cannot stack their rewards from the same jump.
          surfCrestLandings += 1;
          surfCrestBoostUntil = elapsedSeconds + CREST_BOOST_SECONDS;
          nextRun = {
            ...nextRun,
            surf: {
              ...nextSurf,
              speed: Math.min(540 * pace, nextSurf.speed + CREST_BOOST_SPEED),
              boostRemaining: Math.max(nextSurf.boostRemaining, CREST_BOOST_SECONDS),
            },
          };
        }
        surfCrestJumpStart = undefined;
      }
    }
    let hitDuckGates = racer.hitDuckGates ?? [];
    if (land) {
      const hit = LAND_DUCK_GATES.find(
        (gate) =>
          !hitDuckGates.includes(gate.id) &&
          racer.run.movement.progress <= gate.progress + gate.width / 2 &&
          nextRun.movement.progress >= gate.progress - gate.width / 2 &&
          !ducking,
      );
      if (hit) {
        hitDuckGates = [...hitDuckGates, hit.id];
        nextRun = {
          ...nextRun,
          slowdownRemaining: Math.max(nextRun.slowdownRemaining, 0.95),
          stumbleRemaining: 0.35,
        };
      }
    }
    const updated = {
      ...racer,
      run: nextRun,
      ducking,
      hitDuckGates,
      nextSurfTrickProgress,
      surfCrestJumpStart,
      surfCrestLandings,
      surfCrestBoostUntil,
    };
    if (!result.state.movement.finished) return updated;
    if (racer.discipline === 'gallop') return enterSurf(updated, elapsedSeconds);
    return {
      ...updated,
      discipline: 'kart',
      kart: createKartMotion([0, -0.58, 0.55, 0.25][index]),
      splitSeconds: [...racer.splitSeconds, elapsedSeconds],
    };
  });

  return { ...previous, racers, elapsedSeconds };
}

/** Resolve the rest of the field using the identical solver, off screen. The player's
 * actual result is frozen. Bound the calculation; unfinished rivals remain behind. */
export function settleGrandFinalAtFinish(state: GrandFinalRun): GrandFinalRun {
  if (state.racers[0].finishTimeSeconds === null) return state;
  let settled = state;
  const maximumSteps = 300 * 60;
  for (let i = 0; i < maximumSteps; i++) {
    if (settled.racers.every((racer) => racer.finishTimeSeconds !== null)) break;
    settled = stepGrandFinal(settled, NEUTRAL_GRAND_FINAL_INPUT);
  }
  return settled;
}
