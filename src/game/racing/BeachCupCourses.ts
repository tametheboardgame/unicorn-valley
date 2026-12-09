import {
  STAR_DUNES_DASH_RACE_ID,
  TIDE_POOL_SURF_RACE_ID,
  MOONLIT_POINT_SURF_RACE_ID,
} from '../../content/r65RaceExpansion';
import type { RaceCourseDefinition } from './RaceCourse';
import { RACE_COURSE_LENGTH } from './RaceMovement';
import { SHORELINE_SURGE_RACE_COURSE } from './R65RaceCourses';

import type { SurfTerrainProfile } from './SurfWave';

export type BeachSurfCourseDefinition = RaceCourseDefinition & {
  surface: 'surf';
  surfTerrain: SurfTerrainProfile;
};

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
  surfTerrain: {
    swellHeight: 105,
    swellLength: 610,
    chopHeight: 40,
    chopLength: 310,
    rollSpeed: 80,
    phase: 0.25,
  },
  obstacles: [],
  boostZones: [],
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
  surfTerrain: {
    swellHeight: 145,
    swellLength: 555,
    chopHeight: 62,
    chopLength: 320,
    rollSpeed: 96,
    phase: 0.65,
  },
  obstacles: [],
  boostZones: [],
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

// Cup records and course identities are shared; surfing has its own physics.
export const BEACH_CUP_LAND_COURSES = [
  SHORELINE_SURGE_RACE_COURSE,
  STAR_DUNES_DASH_RACE_COURSE,
] as const;
export const BEACH_CUP_SURF_COURSES = [
  TIDE_POOL_SURF_RACE_COURSE,
  MOONLIT_POINT_SURF_RACE_COURSE,
] as const;
