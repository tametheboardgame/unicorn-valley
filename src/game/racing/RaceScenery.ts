import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import {
  BROOK_BRIDGE_RUN_RACE_ID,
  CRYSTAL_CASCADE_RACE_ID,
  GROTTO_GLOW_SPRINT_RACE_ID,
} from '../../content/r5RaceIds';
import {
  GLOWFERN_SPRINT_RACE_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
  STAR_DUNES_DASH_RACE_ID,
  TIDE_POOL_SURF_RACE_ID,
  MOONLIT_POINT_SURF_RACE_ID,
} from '../../content/r65RaceExpansion';

interface RaceScenery {
  sky: number;
  haze: number;
  light: number;
  distant: number;
  near: number;
  verge: number;
  track: number;
  rim: number;
  accent: number;
  landmark: 'canopy' | 'blossom' | 'crystal' | 'pine' | 'dune' | 'ocean';
}

const MEADOW: RaceScenery = {
  sky: 0x9bdff2,
  haze: 0xc8f2ff,
  light: 0xfff2ae,
  distant: 0x83c6b0,
  near: 0x8fd48d,
  verge: 0x68af68,
  track: 0xd8bd82,
  rim: 0xfff0b7,
  accent: 0xf3a4c2,
  landmark: 'canopy',
};
const COURSES: Readonly<Record<string, RaceScenery>> = {
  [SUNRISE_SPRINT_RACE_ID]: {
    ...MEADOW,
    sky: 0xacdaf3,
    haze: 0xffd2ad,
    light: 0xffcb79,
    distant: 0xabacc4,
    near: 0x96c791,
    rim: 0xffdbac,
    accent: 0xffc982,
  },
  [PETAL_PARADE_RACE_ID]: {
    ...MEADOW,
    sky: 0xc1e6f6,
    haze: 0xffe4f0,
    distant: 0xa9bca8,
    near: 0xb8d49e,
    verge: 0x87b47e,
    track: 0xe2bcad,
    rim: 0xffe1d1,
    accent: 0xf59fc9,
    landmark: 'blossom',
  },
  [CRYSTAL_CASCADE_RACE_ID]: {
    sky: 0x5e78b5,
    haze: 0x9fe4ff,
    light: 0xd1eaff,
    distant: 0x5e6e9c,
    near: 0x748eb5,
    verge: 0x526780,
    track: 0x8799b7,
    rim: 0xccecff,
    accent: 0xbceaff,
    landmark: 'crystal',
  },
  [BROOK_BRIDGE_RUN_RACE_ID]: {
    sky: 0xaecee7,
    haze: 0xc3e5ff,
    light: 0xffedc0,
    distant: 0x80a6b5,
    near: 0x83b0a4,
    verge: 0x72a4a0,
    track: 0xadc5bc,
    rim: 0xe5f5db,
    accent: 0xaab9ed,
    landmark: 'crystal',
  },
  [GROTTO_GLOW_SPRINT_RACE_ID]: {
    sky: 0x504171,
    haze: 0xc2b5f5,
    light: 0xf3d6ff,
    distant: 0x5b4d7c,
    near: 0x527e96,
    verge: 0x3e6273,
    track: 0x7985a8,
    rim: 0xbdf6e9,
    accent: 0x9ce8db,
    landmark: 'crystal',
  },
  [MOONCAP_TRAIL_RACE_ID]: {
    sky: 0x526f84,
    haze: 0x87b9b6,
    light: 0xe8e9c9,
    distant: 0x507779,
    near: 0x6c8c70,
    verge: 0x4c7259,
    track: 0x9b856c,
    rim: 0xd4b994,
    accent: 0xc9ade9,
    landmark: 'pine',
  },
  [MOSSY_HOLLOW_DASH_RACE_ID]: {
    sky: 0xbee1cb,
    haze: 0xe4f1bd,
    light: 0xffeab4,
    distant: 0x6f9a74,
    near: 0x88af75,
    verge: 0x5e8a58,
    track: 0xab916c,
    rim: 0xe7ca8c,
    accent: 0xd6ba78,
    landmark: 'pine',
  },
  [GLOWFERN_SPRINT_RACE_ID]: {
    sky: 0x627a95,
    haze: 0x86aeb5,
    light: 0xffedb1,
    distant: 0x436e78,
    near: 0x5e9589,
    verge: 0x457b71,
    track: 0x9ca899,
    rim: 0xc6efce,
    accent: 0xb2f1db,
    landmark: 'pine',
  },
  [STAR_DUNES_DASH_RACE_ID]: {
    sky: 0x8fdcf0,
    haze: 0xfff5d8,
    light: 0xffe5ab,
    distant: 0xc8c69f,
    near: 0xf2d5a0,
    verge: 0xd8bc84,
    track: 0xf1cf96,
    rim: 0xffedc7,
    accent: 0xace7df,
    landmark: 'dune',
  },
  [TIDE_POOL_SURF_RACE_ID]: {
    sky: 0x8fddf2,
    haze: 0xe1ffff,
    light: 0xffe6ad,
    distant: 0x72bad4,
    near: 0x63b8c6,
    verge: 0x258ab0,
    track: 0x4dc1cf,
    rim: 0xb7f6ed,
    accent: 0xdefcff,
    landmark: 'ocean',
  },
  [MOONLIT_POINT_SURF_RACE_ID]: {
    sky: 0x526a9b,
    haze: 0xa4c8e5,
    light: 0xf9e9c7,
    distant: 0x537f9c,
    near: 0x3f8ba5,
    verge: 0x225880,
    track: 0x368db4,
    rim: 0xa9f5f4,
    accent: 0xc7d9f7,
    landmark: 'ocean',
  },
  [SHORELINE_SURGE_RACE_ID]: {
    sky: 0x8fdcf0,
    haze: 0xf7f8ea,
    light: 0xffe5ab,
    distant: 0x78b9bc,
    near: 0xe8d7ac,
    verge: 0xd3bb8f,
    track: 0xe8cba0,
    rim: 0xffedc7,
    accent: 0xace7df,
    landmark: 'dune',
  },
};

export function getRaceScenery(courseId: string): RaceScenery {
  return COURSES[courseId] ?? MEADOW;
}
