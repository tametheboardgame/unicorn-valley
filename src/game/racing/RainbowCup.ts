import type { ItemId } from '../../content/contentTypes';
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
  RAINBOW_CUP_COMPLETE_FLAG,
  RAINBOW_CUP_DISCOVERY_ID,
  RAINBOW_CUP_PENNANT_ITEM_ID,
  SHORELINE_SURGE_RACE_ID,
  BEACH_ADDITIONAL_RACE_EVENTS,
} from '../../content/r65RaceExpansion';
import { BEACH_RACE_ROUTE_READY_FLAG } from '../../content/r65StarlightBeach';
import type { SaveGame } from '../save/saveSchema';
import {
  getBeachCupUnlockState,
  getCrystalCupUnlockState,
  getRaceCupForCourse,
  getWoodsCupUnlockState,
} from './RaceHubCups';
import {
  getCrystalCascadeUnlockState,
  getNovaRaceClue,
  getPetalParadeUnlockState,
  isSunriseSprintUnlocked,
} from './RaceProgression';

export interface RainbowCupEventState {
  courseId: string;
  name: string;
  icon: string;
  unlocked: boolean;
  completed: boolean;
  bestTimeMs: number | null;
  clue: string;
}

export interface RainbowCupCompletionResult {
  save: SaveGame;
  completed: boolean;
  completedNow: boolean;
  rewardItemId: ItemId | null;
}

const VALLEY_RACING_PENNANT_EVENTS = [
  { courseId: SUNRISE_SPRINT_RACE_ID, name: 'Sunrise Sprint', icon: '🌅' },
  { courseId: PETAL_PARADE_RACE_ID, name: 'Petal Parade', icon: '🌸' },
  { courseId: CRYSTAL_CASCADE_RACE_ID, name: 'Crystal Cascade', icon: '💎' },
  { courseId: MOONCAP_TRAIL_RACE_ID, name: 'Mooncap Trail', icon: '🍄' },
  { courseId: SHORELINE_SURGE_RACE_ID, name: 'Shoreline Surge', icon: '🐚' },
] as const;

const EVENT_METADATA = [
  ...VALLEY_RACING_PENNANT_EVENTS,
  { courseId: BROOK_BRIDGE_RUN_RACE_ID, name: 'Brook Bridge Run', icon: '🌉' },
  { courseId: MOSSY_HOLLOW_DASH_RACE_ID, name: 'Mossy Hollow Dash', icon: '🍂' },
  { courseId: GLOWFERN_SPRINT_RACE_ID, name: 'Glowfern Sprint', icon: '🌿' },
  { courseId: GROTTO_GLOW_SPRINT_RACE_ID, name: 'Grotto Glow Sprint', icon: '✦' },
  ...BEACH_ADDITIONAL_RACE_EVENTS.map(({ id, title, icon }) => ({
    courseId: id,
    name: title,
    icon,
  })),
];

function raceBestTime(save: SaveGame, raceId: string): number | null {
  const value = save.activities.racesById[raceId]?.bestTimeMs;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

export function hasFinishedRegularRace(save: SaveGame, raceId: string): boolean {
  return raceBestTime(save, raceId) !== null;
}

export function isRainbowCupComplete(save: SaveGame): boolean {
  return VALLEY_RACING_PENNANT_EVENTS.every(({ courseId }) =>
    hasFinishedRegularRace(save, courseId),
  );
}

function unlockStateForRace(save: SaveGame, raceId: string): { unlocked: boolean; clue: string } {
  if (raceId === GROTTO_GLOW_SPRINT_RACE_ID || raceId === BROOK_BRIDGE_RUN_RACE_ID) {
    return getCrystalCupUnlockState(save);
  }
  if (hasFinishedRegularRace(save, raceId)) {
    return { unlocked: true, clue: 'Finished — race again any time.' };
  }

  if (raceId === SUNRISE_SPRINT_RACE_ID) {
    return isSunriseSprintUnlocked(save)
      ? { unlocked: true, clue: 'Ready at the main starting gate here at Rainbow Run.' }
      : { unlocked: false, clue: getNovaRaceClue(save) };
  }

  if (raceId === CRYSTAL_CASCADE_RACE_ID) {
    const state = getCrystalCascadeUnlockState(save);
    return { unlocked: state.unlocked, clue: state.clue };
  }

  if (raceId === PETAL_PARADE_RACE_ID) {
    return getPetalParadeUnlockState(save);
  }

  if (getRaceCupForCourse(raceId) === 'woods') {
    return getWoodsCupUnlockState(save);
  }

  if (raceId === SHORELINE_SURGE_RACE_ID) {
    const unlocked = save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] === true;
    return unlocked
      ? { unlocked: true, clue: 'Skipper’s shoreline route is ready.' }
      : { unlocked: false, clue: 'Help Skipper finish Follow the Wind at Starlight Beach.' };
  }

  if (getRaceCupForCourse(raceId) === 'beach') {
    return getBeachCupUnlockState(save);
  }

  return { unlocked: false, clue: 'This course is unavailable.' };
}

export function getRainbowCupEventStates(save: SaveGame): readonly RainbowCupEventState[] {
  return EVENT_METADATA.map(({ courseId, name, icon }) => {
    const bestTimeMs = raceBestTime(save, courseId);
    const unlock = unlockStateForRace(save, courseId);
    return {
      courseId,
      name,
      icon,
      unlocked: unlock.unlocked,
      completed: bestTimeMs !== null,
      bestTimeMs,
      clue: unlock.clue,
    };
  });
}

function appendUnique(values: readonly string[], value: string): string[] {
  return values.includes(value) ? [...values] : [...values, value];
}

export function applyRainbowCupCompletion(save: SaveGame): RainbowCupCompletionResult {
  if (!isRainbowCupComplete(save)) {
    return {
      save,
      completed: false,
      completedNow: false,
      rewardItemId: null,
    };
  }

  const alreadyCompleted = save.world.flags[RAINBOW_CUP_COMPLETE_FLAG] === true;
  const alreadyOwnsReward = (save.inventory.itemQuantities[RAINBOW_CUP_PENNANT_ITEM_ID] ?? 0) > 0;
  const itemQuantities = { ...save.inventory.itemQuantities };
  if (!alreadyOwnsReward) {
    itemQuantities[RAINBOW_CUP_PENNANT_ITEM_ID] = 1;
  }

  const nextSave: SaveGame = {
    ...save,
    inventory: {
      ...save.inventory,
      itemQuantities,
    },
    collections: {
      ...save.collections,
      discoveryIds: appendUnique(save.collections.discoveryIds, RAINBOW_CUP_DISCOVERY_ID),
    },
    world: {
      ...save.world,
      flags: {
        ...save.world.flags,
        [RAINBOW_CUP_COMPLETE_FLAG]: true,
      },
      uniqueDiscoveryIds: appendUnique(save.world.uniqueDiscoveryIds, RAINBOW_CUP_DISCOVERY_ID),
    },
  };

  return {
    save: nextSave,
    completed: true,
    completedNow: !alreadyCompleted,
    rewardItemId: !alreadyOwnsReward ? RAINBOW_CUP_PENNANT_ITEM_ID : null,
  };
}
