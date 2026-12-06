import { BROOK_BRIDGE_RUN_RACE_ID, GROTTO_GLOW_SPRINT_RACE_ID } from '../../content/r5RaceIds';
import {
  MOONCAP_TRAIL_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
} from '../../content/r65RaceExpansion';
import type { RaceCollectableDefinition, RaceCourseDefinition } from './RaceCourse';
import { RACE_COURSE_LENGTH } from './RaceMovement';

function collectable(
  id: string,
  label: string,
  progress: number,
  heightAboveGround: number,
  pickupRadius: number,
): RaceCollectableDefinition {
  return { id, label, progress, heightAboveGround, pickupRadius };
}

export const GROTTO_GLOW_SPRINT_RACE_COURSE = {
  id: GROTTO_GLOW_SPRINT_RACE_ID,
  name: 'Grotto Glow Sprint',
  length: RACE_COURSE_LENGTH,
  obstacles: [
    {
      id: 'obstacle:grotto-entry',
      kind: 'crystal-hurdle',
      label: 'Quartz hurdle',
      progress: 830,
      width: 90,
      clearanceHeight: 66,
    },
    {
      id: 'obstacle:grotto-echo',
      kind: 'crystal-hurdle',
      label: 'Amethyst hurdle',
      progress: 1850,
      width: 104,
      clearanceHeight: 75,
    },
    {
      id: 'obstacle:grotto-crown',
      kind: 'crystal-hurdle',
      label: 'Crystal crown',
      progress: 2940,
      width: 110,
      clearanceHeight: 80,
    },
  ],
  boostZones: [
    {
      id: 'boost:grotto-quartz',
      label: 'Quartz glow',
      startProgress: 1170,
      endProgress: 1460,
      speedMultiplier: 1.29,
    },
    {
      id: 'boost:grotto-river',
      label: 'Glowstream',
      startProgress: 2220,
      endProgress: 2560,
      speedMultiplier: 1.34,
    },
  ],
  collectables: [
    collectable('collectable:grotto-one', 'Grotto sparkle', 460, 42, 60),
    collectable('collectable:grotto-two', 'Grotto sparkle', 850, 122, 64),
    collectable('collectable:grotto-three', 'Grotto sparkle', 1330, 40, 60),
    collectable('collectable:grotto-four', 'Grotto sparkle', 1870, 132, 64),
    collectable('collectable:grotto-five', 'Grotto sparkle', 2400, 40, 62),
    collectable('collectable:grotto-six', 'Grotto sparkle', 2960, 135, 64),
    collectable('collectable:grotto-seven', 'Grotto sparkle', 3480, 43, 60),
  ],
} as const satisfies RaceCourseDefinition;

export const BROOK_BRIDGE_RUN_RACE_COURSE = {
  id: BROOK_BRIDGE_RUN_RACE_ID,
  name: 'Brook Bridge Run',
  length: RACE_COURSE_LENGTH,
  obstacles: [
    {
      id: 'obstacle:brook-bridge-first-rail',
      kind: 'log',
      label: 'Fallen bridge rail',
      progress: 820,
      width: 84,
      clearanceHeight: 56,
    },
    {
      id: 'obstacle:brook-bridge-riverside-crystals',
      kind: 'crystal-hurdle',
      label: 'Riverside crystals',
      progress: 1830,
      width: 104,
      clearanceHeight: 72,
    },
    {
      id: 'obstacle:brook-bridge-last-rail',
      kind: 'log',
      label: 'Fallen bridge rail',
      progress: 2760,
      width: 92,
      clearanceHeight: 64,
    },
  ],
  boostZones: [
    {
      id: 'boost:brook-bridge-fern-breeze',
      label: 'Fern breeze',
      startProgress: 1220,
      endProgress: 1510,
      speedMultiplier: 1.25,
    },
    {
      id: 'boost:brook-bridge-home-stretch',
      label: 'Brookside breeze',
      startProgress: 3070,
      endProgress: 3350,
      speedMultiplier: 1.31,
    },
  ],
  collectables: [
    collectable('collectable:brook-bridge-one', 'Brook sparkle', 460, 42, 60),
    collectable('collectable:brook-bridge-two', 'Brook sparkle', 835, 117, 63),
    collectable('collectable:brook-bridge-three', 'Brook sparkle', 1350, 42, 60),
    collectable('collectable:brook-bridge-four', 'Brook sparkle', 1850, 132, 63),
    collectable('collectable:brook-bridge-five', 'Brook sparkle', 2380, 45, 60),
    collectable('collectable:brook-bridge-six', 'Brook sparkle', 2780, 124, 63),
    collectable('collectable:brook-bridge-seven', 'Brook sparkle', 3270, 45, 60),
  ],
} as const satisfies RaceCourseDefinition;

export const PETAL_PARADE_RACE_COURSE = {
  id: PETAL_PARADE_RACE_ID,
  name: 'Petal Parade',
  length: RACE_COURSE_LENGTH,
  obstacles: [
    {
      id: 'obstacle:petal-pink-hurdle',
      kind: 'flower-hurdle',
      label: 'Pink petal hurdle',
      progress: 720,
      width: 96,
      clearanceHeight: 70,
    },
    {
      id: 'obstacle:petal-daisy-hurdle',
      kind: 'flower-hurdle',
      label: 'Daisy hurdle',
      progress: 1540,
      width: 104,
      clearanceHeight: 76,
    },
    {
      id: 'obstacle:petal-rainbow-log',
      kind: 'log',
      label: 'Flower-painted log',
      progress: 2390,
      width: 90,
      clearanceHeight: 58,
    },
    {
      id: 'obstacle:petal-gold-hurdle',
      kind: 'flower-hurdle',
      label: 'Golden petal hurdle',
      progress: 3210,
      width: 108,
      clearanceHeight: 80,
    },
  ],
  boostZones: [
    {
      id: 'boost:petal-breeze',
      label: 'Petal breeze',
      startProgress: 1010,
      endProgress: 1270,
      speedMultiplier: 1.29,
    },
    {
      id: 'boost:petal-rainbow-stream',
      label: 'Rainbow petal stream',
      startProgress: 2680,
      endProgress: 3010,
      speedMultiplier: 1.36,
    },
  ],
  collectables: [
    collectable('collectable:petal-one', 'Petal sparkle', 410, 42, 56),
    collectable('collectable:petal-two', 'Petal sparkle', 760, 124, 60),
    collectable('collectable:petal-three', 'Petal sparkle', 1110, 38, 56),
    collectable('collectable:petal-four', 'Petal sparkle', 1570, 138, 62),
    collectable('collectable:petal-five', 'Petal sparkle', 1950, 46, 56),
    collectable('collectable:petal-six', 'Petal sparkle', 2420, 112, 58),
    collectable('collectable:petal-seven', 'Petal sparkle', 2790, 40, 58),
    collectable('collectable:petal-eight', 'Petal sparkle', 3250, 140, 62),
    collectable('collectable:petal-nine', 'Petal sparkle', 3510, 44, 56),
  ],
} as const satisfies RaceCourseDefinition;

export const MOONCAP_TRAIL_RACE_COURSE = {
  id: MOONCAP_TRAIL_RACE_ID,
  name: 'Mooncap Trail',
  length: RACE_COURSE_LENGTH,
  obstacles: [
    {
      id: 'obstacle:mooncap-root-one',
      kind: 'log',
      label: 'Mossy root',
      progress: 590,
      width: 106,
      clearanceHeight: 64,
    },
    {
      id: 'obstacle:mooncap-fern-gate',
      kind: 'flower-hurdle',
      label: 'Glowfern gate',
      progress: 1260,
      width: 116,
      clearanceHeight: 84,
    },
    {
      id: 'obstacle:mooncap-root-two',
      kind: 'log',
      label: 'Twisting root',
      progress: 2050,
      width: 122,
      clearanceHeight: 68,
    },
    {
      id: 'obstacle:mooncap-fern-gate-two',
      kind: 'flower-hurdle',
      label: 'Moonfern gate',
      progress: 2780,
      width: 118,
      clearanceHeight: 86,
    },
    {
      id: 'obstacle:mooncap-root-three',
      kind: 'log',
      label: 'Old woodland root',
      progress: 3370,
      width: 126,
      clearanceHeight: 70,
    },
  ],
  boostZones: [
    {
      id: 'boost:mooncap-glowfern-run',
      label: 'Glowfern run',
      startProgress: 880,
      endProgress: 1100,
      speedMultiplier: 1.26,
    },
    {
      id: 'boost:mooncap-moonlight-lane',
      label: 'Moonlight lane',
      startProgress: 2270,
      endProgress: 2580,
      speedMultiplier: 1.33,
    },
  ],
  collectables: [
    collectable('collectable:mooncap-one', 'Mooncap light', 360, 48, 56),
    collectable('collectable:mooncap-two', 'Mooncap light', 960, 44, 56),
    collectable('collectable:mooncap-three', 'Mooncap light', 1510, 132, 62),
    collectable('collectable:mooncap-four', 'Mooncap light', 2320, 42, 58),
    collectable('collectable:mooncap-five', 'Mooncap light', 2810, 142, 62),
    collectable('collectable:mooncap-six', 'Mooncap light', 3450, 50, 58),
  ],
} as const satisfies RaceCourseDefinition;

export const SHORELINE_SURGE_RACE_COURSE = {
  id: SHORELINE_SURGE_RACE_ID,
  name: 'Shoreline Surge',
  length: RACE_COURSE_LENGTH,
  obstacles: [
    {
      id: 'obstacle:shoreline-driftwood-one',
      kind: 'log',
      label: 'Driftwood branch',
      progress: 780,
      width: 112,
      clearanceHeight: 64,
    },
    {
      id: 'obstacle:shoreline-grass-gate',
      kind: 'flower-hurdle',
      label: 'Dune-grass gate',
      progress: 1680,
      width: 120,
      clearanceHeight: 82,
    },
    {
      id: 'obstacle:shoreline-driftwood-two',
      kind: 'log',
      label: 'Washed-up log',
      progress: 2650,
      width: 128,
      clearanceHeight: 70,
    },
    {
      id: 'obstacle:shoreline-shell-gate',
      kind: 'flower-hurdle',
      label: 'Shell-marker gate',
      progress: 3330,
      width: 112,
      clearanceHeight: 80,
    },
  ],
  boostZones: [
    {
      id: 'boost:shoreline-outgoing-tide',
      label: 'Outgoing tide',
      startProgress: 1040,
      endProgress: 1370,
      speedMultiplier: 1.31,
    },
    {
      id: 'boost:shoreline-sea-breeze',
      label: 'Sea-breeze surge',
      startProgress: 2860,
      endProgress: 3200,
      speedMultiplier: 1.39,
    },
  ],
  collectables: [
    collectable('collectable:shoreline-one', 'Shell sparkle', 420, 42, 58),
    collectable('collectable:shoreline-two', 'Shell sparkle', 820, 126, 62),
    collectable('collectable:shoreline-three', 'Shell sparkle', 1180, 44, 58),
    collectable('collectable:shoreline-four', 'Shell sparkle', 1710, 138, 64),
    collectable('collectable:shoreline-five', 'Shell sparkle', 2360, 48, 58),
    collectable('collectable:shoreline-six', 'Shell sparkle', 2940, 42, 58),
    collectable('collectable:shoreline-seven', 'Shell sparkle', 3370, 132, 62),
  ],
} as const satisfies RaceCourseDefinition;
