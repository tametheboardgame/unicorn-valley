import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import {
  CRYSTAL_CUP_TROPHY_ITEM_ID,
  MEADOW_CUP_TROPHY_ITEM_ID,
  MOONCAP_TRAIL_RACE_ID,
  PETAL_PARADE_RACE_ID,
  RAINBOW_LEAGUE_TROPHY_ITEM_ID,
  SHORELINE_SURGE_RACE_ID,
} from '../../content/r65RaceExpansion';
import type { SaveGame } from '../save/saveSchema';
import { REGULAR_RACE_COURSE_IDS } from './RaceCourse';
import { hasFinishedRegularRace } from './RainbowCup';
import type { RiderTrailKey } from './RiderTrialRun';

export const RIDER_CUP_EVENT_IDS = {
  meadow: 'rider-trial:meadow',
  crystal: 'rider-trial:crystal',
} as const satisfies Record<RiderTrailKey, string>;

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
      MOONCAP_TRAIL_RACE_ID,
      SHORELINE_SURGE_RACE_ID,
      RIDER_CUP_EVENT_IDS.crystal,
    ],
  },
  league: {
    title: 'Rainbow League',
    trophyItemId: RAINBOW_LEAGUE_TROPHY_ITEM_ID,
    courseIds: REGULAR_RACE_COURSE_IDS,
  },
} as const;
export type RaceHubCup = keyof typeof RACE_HUB_CUPS;

export function getRaceCupSeries(raceId: string, context?: string): readonly RaceHubCup[] {
  if (RACE_HUB_CUPS.meadow.courseIds.some((id) => id === raceId)) {
    return context === 'cup' ? ['league', 'meadow'] : ['meadow'];
  }
  if (RACE_HUB_CUPS.crystal.courseIds.some((id) => id === raceId)) {
    return context === 'cup' ? ['league', 'crystal'] : ['crystal'];
  }
  return [];
}

export function isMeadowCupQualified(save: SaveGame): boolean {
  // Preserve access for saves whose Meadow race records precede the new Cup standings.
  return [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID].every((id) =>
    hasFinishedRegularRace(save, id),
  );
}
