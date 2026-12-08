import type { RaceCourseDefinition } from './RaceCourse';
import { RACE_COURSE_LENGTH } from './RaceMovement';
import { SHORELINE_SURGE_RACE_COURSE } from './R65RaceCourses';

export const STAR_DUNES_DASH_RACE_ID = 'race-course:starlight-beach-star-dunes-dash' as const;
export const TIDE_POOL_SURF_RACE_ID = 'race-course:starlight-beach-tide-pool-surf' as const;
export const MOONLIT_POINT_SURF_RACE_ID = 'race-course:starlight-beach-moonlit-point-surf' as const;

/** A wave crest rises and falls continuously on the shared simulation clock. */
export interface SurfWaveProfile {
  minHeight: number;
  maxHeight: number;
  periodSeconds: number;
  phaseSeconds: number;
}

export interface SurfWaveObstacle {
  id: string;
  label: string;
  progress: number;
  width: number;
  profile: SurfWaveProfile;
}

export type BeachSurfCourseDefinition = Omit<RaceCourseDefinition, 'obstacles'> & {
  surface: 'surf';
  waves: readonly SurfWaveObstacle[];
};

/** The same height must drive clearance and rendered crest position. */
export function sampleSurfWaveHeight(profile: SurfWaveProfile, elapsedSeconds: number): number {
  const phase = ((elapsedSeconds + profile.phaseSeconds) / profile.periodSeconds) * 2 * Math.PI;
  const fraction = (1 - Math.cos(phase)) / 2;
  return profile.minHeight + (profile.maxHeight - profile.minHeight) * fraction;
}

function wave(
  id: string,
  progress: number,
  width: number,
  minHeight: number,
  maxHeight: number,
  periodSeconds: number,
  phaseSeconds: number,
): SurfWaveObstacle {
  return {
    id,
    label: 'Rolling wave',
    progress,
    width,
    profile: { minHeight, maxHeight, periodSeconds, phaseSeconds },
  };
}

export const STAR_DUNES_DASH_RACE_COURSE = {
  id: STAR_DUNES_DASH_RACE_ID,
  name: 'Star Dunes Dash',
  length: RACE_COURSE_LENGTH,
  obstacles: [
    {
      id: 'obstacle:star-dunes-driftwood',
      kind: 'log',
      label: 'Driftwood branch',
      progress: 680,
      width: 90,
      clearanceHeight: 58,
    },
    {
      id: 'obstacle:star-dunes-grass',
      kind: 'flower-hurdle',
      label: 'Dune-grass hurdle',
      progress: 1520,
      width: 108,
      clearanceHeight: 72,
    },
    {
      id: 'obstacle:star-dunes-shell',
      kind: 'flower-hurdle',
      label: 'Shell arch',
      progress: 2450,
      width: 112,
      clearanceHeight: 78,
    },
    {
      id: 'obstacle:star-dunes-last-log',
      kind: 'log',
      label: 'Driftwood log',
      progress: 3180,
      width: 96,
      clearanceHeight: 64,
    },
  ],
  boostZones: [
    {
      id: 'boost:star-dunes-breeze',
      label: 'Dune breeze',
      startProgress: 980,
      endProgress: 1280,
      speedMultiplier: 1.31,
    },
    {
      id: 'boost:star-dunes-downhill',
      label: 'Downhill dash',
      startProgress: 2700,
      endProgress: 3000,
      speedMultiplier: 1.36,
    },
  ],
  collectables: [
    {
      id: 'collectable:star-dunes-one',
      label: 'Shell sparkle',
      progress: 400,
      heightAboveGround: 42,
      pickupRadius: 60,
    },
    {
      id: 'collectable:star-dunes-two',
      label: 'Shell sparkle',
      progress: 710,
      heightAboveGround: 118,
      pickupRadius: 62,
    },
    {
      id: 'collectable:star-dunes-three',
      label: 'Shell sparkle',
      progress: 1130,
      heightAboveGround: 42,
      pickupRadius: 60,
    },
    {
      id: 'collectable:star-dunes-four',
      label: 'Shell sparkle',
      progress: 1550,
      heightAboveGround: 132,
      pickupRadius: 62,
    },
    {
      id: 'collectable:star-dunes-five',
      label: 'Shell sparkle',
      progress: 2860,
      heightAboveGround: 42,
      pickupRadius: 60,
    },
    {
      id: 'collectable:star-dunes-six',
      label: 'Shell sparkle',
      progress: 3210,
      heightAboveGround: 124,
      pickupRadius: 62,
    },
  ],
} as const satisfies RaceCourseDefinition;

export const TIDE_POOL_SURF_RACE_COURSE = {
  id: TIDE_POOL_SURF_RACE_ID,
  name: 'Tide Pool Surf',
  surface: 'surf',
  length: RACE_COURSE_LENGTH,
  waves: [
    wave('wave:tide-pool-first', 700, 100, 18, 70, 3.8, 0),
    wave('wave:tide-pool-second', 1450, 110, 24, 80, 3.4, 0.8),
    wave('wave:tide-pool-third', 2220, 116, 22, 82, 3.6, 1.6),
    wave('wave:tide-pool-final', 3100, 118, 28, 88, 3.2, 0.4),
  ],
  boostZones: [
    {
      id: 'boost:tide-pool-current',
      label: 'Gentle current',
      startProgress: 1000,
      endProgress: 1270,
      speedMultiplier: 1.27,
    },
    {
      id: 'boost:tide-pool-swell',
      label: 'Following swell',
      startProgress: 2600,
      endProgress: 2900,
      speedMultiplier: 1.32,
    },
  ],
  collectables: [
    {
      id: 'collectable:tide-pool-first',
      label: 'Sea sparkle',
      progress: 430,
      heightAboveGround: 42,
      pickupRadius: 60,
    },
    {
      id: 'collectable:tide-pool-second',
      label: 'Sea sparkle',
      progress: 1480,
      heightAboveGround: 112,
      pickupRadius: 62,
    },
    {
      id: 'collectable:tide-pool-third',
      label: 'Sea sparkle',
      progress: 2750,
      heightAboveGround: 42,
      pickupRadius: 60,
    },
  ],
} as const satisfies BeachSurfCourseDefinition;

export const MOONLIT_POINT_SURF_RACE_COURSE = {
  id: MOONLIT_POINT_SURF_RACE_ID,
  name: 'Moonlit Point Surf',
  surface: 'surf',
  length: RACE_COURSE_LENGTH,
  waves: [
    wave('wave:moonlit-point-first', 560, 110, 24, 86, 3.1, 0.5),
    wave('wave:moonlit-point-second', 1210, 116, 28, 94, 2.8, 1.2),
    wave('wave:moonlit-point-third', 1920, 120, 30, 100, 3.0, 2.0),
    wave('wave:moonlit-point-fourth', 2600, 124, 24, 96, 2.6, 0.2),
    wave('wave:moonlit-point-final', 3270, 122, 32, 104, 2.9, 1.5),
  ],
  boostZones: [
    {
      id: 'boost:moonlit-point-current',
      label: 'Moonlit current',
      startProgress: 800,
      endProgress: 1040,
      speedMultiplier: 1.33,
    },
    {
      id: 'boost:moonlit-point-swell',
      label: 'Starlight swell',
      startProgress: 2840,
      endProgress: 3090,
      speedMultiplier: 1.39,
    },
  ],
  collectables: [
    {
      id: 'collectable:moonlit-point-first',
      label: 'Moon sparkle',
      progress: 350,
      heightAboveGround: 44,
      pickupRadius: 60,
    },
    {
      id: 'collectable:moonlit-point-second',
      label: 'Moon sparkle',
      progress: 1950,
      heightAboveGround: 120,
      pickupRadius: 64,
    },
    {
      id: 'collectable:moonlit-point-third',
      label: 'Moon sparkle',
      progress: 2950,
      heightAboveGround: 44,
      pickupRadius: 60,
    },
  ],
} as const satisfies BeachSurfCourseDefinition;

// Authoring baseline only: publish the four-event roster when all gates,
// surf rendering, shared race simulation and persistence are connected.
export const BEACH_CUP_LAND_COURSES = [
  SHORELINE_SURGE_RACE_COURSE,
  STAR_DUNES_DASH_RACE_COURSE,
] as const;
export const BEACH_CUP_SURF_COURSES = [
  TIDE_POOL_SURF_RACE_COURSE,
  MOONLIT_POINT_SURF_RACE_COURSE,
] as const;
