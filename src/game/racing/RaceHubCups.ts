import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import {
  CRYSTAL_CUP_TROPHY_ITEM_ID,
  MEADOW_CUP_TROPHY_ITEM_ID,
  MOONCAP_TRAIL_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
} from '../../content/r65RaceExpansion';
import type { SaveGame } from '../save/saveSchema';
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
} as const;
export type RaceHubCup = keyof typeof RACE_HUB_CUPS;

export function getRaceCupForCourse(courseId: string): RaceHubCup | null {
  const cups = Object.keys(RACE_HUB_CUPS) as RaceHubCup[];
  return cups.find((cup) => RACE_HUB_CUPS[cup].courseIds.some((id) => id === courseId)) ?? null;
}

export function isMeadowCupQualified(save: SaveGame): boolean {
  // Preserve access for saves whose Meadow race records precede the new Cup standings.
  return [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID].every((id) =>
    hasFinishedRegularRace(save, id),
  );
}
