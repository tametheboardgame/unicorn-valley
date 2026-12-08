import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import {
  BROOK_BRIDGE_RUN_RACE_ID,
  CRYSTAL_CASCADE_RACE_ID,
  GROTTO_GLOW_SPRINT_RACE_ID,
} from '../../content/r5RaceIds';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../content/r5WhisperingWoods';
import {
  CRYSTAL_CUP_TROPHY_ITEM_ID,
  GLOWFERN_SPRINT_RACE_ID,
  MEADOW_CUP_TROPHY_ITEM_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  PETAL_PARADE_RACE_ID,
  RIDER_TRAIL_EVENTS,
  WOODS_CUP_TROPHY_ITEM_ID,
  BEACH_CUP_TROPHY_ITEM_ID,
  SHORELINE_SURGE_RACE_ID,
  STAR_DUNES_DASH_RACE_ID,
  TIDE_POOL_SURF_RACE_ID,
  MOONLIT_POINT_SURF_RACE_ID,
} from '../../content/r65RaceExpansion';
import { BEACH_RACE_ROUTE_READY_FLAG } from '../../content/r65StarlightBeach';
import type { SaveGame } from '../save/saveSchema';
import { isBeachCupPlaytest } from '../world/StarlightBeachLocation';
import { hasFinishedRegularRace } from './RainbowCup';
import { getNovaRaceClue, isSunriseSprintUnlocked } from './RaceProgression';
import type { RiderTrailKey } from './RiderTrialRun';

export const RIDER_CUP_EVENT_IDS = {
  meadow: RIDER_TRAIL_EVENTS.meadow.id,
  crystal: RIDER_TRAIL_EVENTS.crystal.id,
  woods: RIDER_TRAIL_EVENTS.woods.id,
} as const satisfies Record<RiderTrailKey, string>;

export const CUP_EVENT_COUNT = 4;

export const RACE_HUB_CUPS = {
  meadow: {
    title: 'Rainbow Meadow Cup',
    trophyItemId: MEADOW_CUP_TROPHY_ITEM_ID,
    courseIds: [
      NOVA_TUTORIAL_RACE_ID,
      SUNRISE_SPRINT_RACE_ID,
      PETAL_PARADE_RACE_ID,
      RIDER_CUP_EVENT_IDS.meadow,
    ],
  },
  crystal: {
    title: 'Crystal Cup',
    trophyItemId: CRYSTAL_CUP_TROPHY_ITEM_ID,
    courseIds: [
      CRYSTAL_CASCADE_RACE_ID,
      BROOK_BRIDGE_RUN_RACE_ID,
      GROTTO_GLOW_SPRINT_RACE_ID,
      RIDER_CUP_EVENT_IDS.crystal,
    ],
  },
  woods: {
    title: 'Whispering Woods Cup',
    trophyItemId: WOODS_CUP_TROPHY_ITEM_ID,
    courseIds: [
      MOONCAP_TRAIL_RACE_ID,
      MOSSY_HOLLOW_DASH_RACE_ID,
      GLOWFERN_SPRINT_RACE_ID,
      RIDER_CUP_EVENT_IDS.woods,
    ],
  },
  beach: {
    title: 'Starlight Beach Cup',
    trophyItemId: BEACH_CUP_TROPHY_ITEM_ID,
    courseIds: [
      SHORELINE_SURGE_RACE_ID,
      STAR_DUNES_DASH_RACE_ID,
      TIDE_POOL_SURF_RACE_ID,
      MOONLIT_POINT_SURF_RACE_ID,
    ],
  },
} as const;
export type RaceHubCup = keyof typeof RACE_HUB_CUPS;

export function getRaceCupForCourse(courseId: string): RaceHubCup | null {
  const cups = Object.keys(RACE_HUB_CUPS) as RaceHubCup[];
  return cups.find((cup) => RACE_HUB_CUPS[cup].courseIds.some((id) => id === courseId)) ?? null;
}

export function getRiderTrailKey(variantId: string | undefined): RiderTrailKey | undefined {
  return (Object.keys(RIDER_CUP_EVENT_IDS) as RiderTrailKey[]).find(
    (trail) => RIDER_CUP_EVENT_IDS[trail] === variantId,
  );
}

export function isMeadowCupQualified(save: SaveGame): boolean {
  // Preserve access for saves whose Meadow race records precede the new Cup standings.
  return [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID].every((id) =>
    hasFinishedRegularRace(save, id),
  );
}

export function getRiderTrailUnlockState(
  save: SaveGame,
  trail: RiderTrailKey,
): { unlocked: boolean; clue: string } {
  if (trail === 'meadow') {
    return { unlocked: isSunriseSprintUnlocked(save), clue: getNovaRaceClue(save) };
  }
  return trail === 'woods' ? getWoodsCupUnlockState(save) : getCrystalCupUnlockState(save);
}

export function getWoodsCupUnlockState(save: SaveGame): { unlocked: boolean; clue: string } {
  return save.collections.discoveryIds.includes(WHISPERING_WOODS_REGION_DISCOVERY_ID)
    ? { unlocked: true, clue: 'Ready at Mooncap Grove.' }
    : { unlocked: false, clue: 'Visit Whispering Woods first.' };
}

export function getCrystalCupUnlockState(save: SaveGame): { unlocked: boolean; clue: string } {
  return {
    unlocked: isMeadowCupQualified(save),
    clue: 'Finish Sunrise Sprint and Petal Parade in the Rainbow Meadow Cup first.',
  };
}

export function getBeachCupUnlockState(save: SaveGame): { unlocked: boolean; clue: string } {
  if (isBeachCupPlaytest()) return { unlocked: true, clue: 'Preview: all Beach races are open.' };
  return save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] === true
    ? { unlocked: true, clue: 'Skipper’s route is ready.' }
    : { unlocked: false, clue: 'Help Skipper finish Follow the Wind first.' };
}
