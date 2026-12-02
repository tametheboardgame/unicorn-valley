import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import {
  MOONCAP_TRAIL_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
} from '../../content/r65RaceExpansion';
import type { SaveGame } from '../save/saveSchema';
import { hasFinishedRegularRace } from './RainbowCup';
import { REGULAR_RACE_COURSE_IDS } from './RaceCourse';

export const RACE_HUB_CUPS = {
  meadow: {
    title: 'Rainbow Meadow Cup',
    courseIds: [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID],
  },
  crystal: {
    title: 'Crystal Cup',
    courseIds: [CRYSTAL_CASCADE_RACE_ID, MOONCAP_TRAIL_RACE_ID, SHORELINE_SURGE_RACE_ID],
  },
  league: { title: 'Rainbow Cup', courseIds: REGULAR_RACE_COURSE_IDS },
} as const;
export type RaceHubCup = keyof typeof RACE_HUB_CUPS;

export function isMeadowCupQualified(save: SaveGame): boolean {
  return RACE_HUB_CUPS.meadow.courseIds.every((id) => hasFinishedRegularRace(save, id));
}
