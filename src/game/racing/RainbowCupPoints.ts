import type { ItemId } from '../../content/contentTypes';
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { MOONCAP_TRAIL_RACE_ID } from '../../content/r65RaceExpansion';
import type { SaveGame } from '../save/saveSchema';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from './RaceCompetition';
import {
  CUP_EVENT_COUNT,
  RACE_HUB_CUPS,
  type RaceHubCup,
  RIDER_CUP_EVENT_IDS,
} from './RaceHubCups';
import { hasFinishedRegularRace } from './RainbowCup';
import { RIDER_TRAILS, type RiderTrailKey } from './RiderTrialRun';

const POINTS_BY_PLACE = [5, 3, 2, 1] as const;
const CUP_RACERS = [{ id: 'player', name: 'You' }, ...RAINBOW_RUN_NPC_RACERS];
const TUTORIAL_POINTS = [5, 3, 0, 0] as const;
const TRAIL_RIVAL_POINTS = {
  meadow: [2, 1, 1],
  crystal: [4, 3, 2],
  woods: [4, 2, 2],
} as const;

function scoreKey(series: RaceHubCup, courseId: string, racerId: string): string {
  // Keep Mooncap's original score keys when its event moves to the Woods Cup.
  const savedSeries = courseId === MOONCAP_TRAIL_RACE_ID ? 'crystal' : series;
  return `activity:cup:${savedSeries}/${courseId}/${racerId}`;
}

function readStage(save: SaveGame, series: RaceHubCup, courseId: string): readonly number[] | null {
  const scores = CUP_RACERS.map(
    ({ id }) => save.activities.miniGameRecords[scoreKey(series, courseId, id)],
  );
  if (scores.every((score) => typeof score === 'number' && Number.isInteger(score) && score >= 0)) {
    return scores;
  }
  if (courseId === NOVA_TUTORIAL_RACE_ID && hasFinishedRegularRace(save, courseId)) {
    return TUTORIAL_POINTS;
  }
  return null;
}

export interface CupStanding {
  name: string;
  points: number;
  rank: number;
}

export function getRainbowCupPoints(
  save: SaveGame,
  series: RaceHubCup,
): {
  stageCount: number;
  scoredCourseIds: readonly string[];
  complete: boolean;
  standings: readonly CupStanding[];
} {
  const { courseIds } = RACE_HUB_CUPS[series];
  const stages = courseIds.flatMap((courseId) => {
    const scores = readStage(save, series, courseId);
    return scores ? [{ courseId, scores }] : [];
  });
  const ranked = CUP_RACERS.map(({ name }, index) => ({
    name,
    points: stages.reduce((total, { scores }) => total + scores[index], 0),
  })).sort((a, b) => b.points - a.points);
  return {
    stageCount: stages.length,
    scoredCourseIds: stages.map(({ courseId }) => courseId),
    complete: stages.length === CUP_EVENT_COUNT && stages.length === courseIds.length,
    standings: ranked.map((racer) => ({
      ...racer,
      rank: ranked.findIndex(({ points }) => points === racer.points) + 1,
    })),
  };
}

export function hasCupRaceWin(save: SaveGame, series: RaceHubCup, courseId: string): boolean {
  return readStage(save, series, courseId)?.[0] === POINTS_BY_PLACE[0];
}

/** Best recorded Cup-race placement. Trail scores and the legacy synthetic tutorial
 * standing are not race placements and are intentionally excluded. */
export function getCupRaceBestPlace(
  save: SaveGame,
  series: RaceHubCup,
  courseId: string,
): number | null {
  if (
    courseId === NOVA_TUTORIAL_RACE_ID ||
    Object.values(RIDER_CUP_EVENT_IDS).some((id) => id === courseId) ||
    !(RACE_HUB_CUPS[series].courseIds as readonly string[]).includes(courseId)
  ) {
    return null;
  }
  const points = readStage(save, series, courseId)?.[0];
  const place = POINTS_BY_PLACE.findIndex((value) => value === points);
  return place < 0 ? null : place + 1;
}

export function trailPlace(trail: RiderTrailKey, collected: number): number {
  return 1 + TRAIL_RIVAL_POINTS[trail].filter((score) => score > collected).length;
}

export function getCupTrailBestScore(save: SaveGame, trail: RiderTrailKey): number | null {
  return readStage(save, trail, RIDER_CUP_EVENT_IDS[trail])?.[0] ?? null;
}

interface CupStageResult {
  save: SaveGame;
  trophyItemId: ItemId | null;
}

function recordStage(
  save: SaveGame,
  series: RaceHubCup,
  courseId: string,
  points: readonly number[],
): CupStageResult {
  const cup = RACE_HUB_CUPS[series];
  if (!cup.courseIds.some((id) => id === courseId)) return { save, trophyItemId: null };

  const previous = readStage(save, series, courseId);
  if (previous === null || previous[0] < points[0]) {
    const miniGameRecords = { ...save.activities.miniGameRecords };
    CUP_RACERS.forEach(({ id }, index) => {
      miniGameRecords[scoreKey(series, courseId, id)] = points[index];
    });
    save = { ...save, activities: { ...save.activities, miniGameRecords } };
  }

  const scores = getRainbowCupPoints(save, series);
  const won =
    scores.complete && scores.standings.some(({ name, rank }) => name === 'You' && rank === 1);
  if (!won || (save.inventory.itemQuantities[cup.trophyItemId] ?? 0) > 0) {
    return { save, trophyItemId: null };
  }
  return {
    save: {
      ...save,
      inventory: {
        ...save.inventory,
        itemQuantities: { ...save.inventory.itemQuantities, [cup.trophyItemId]: 1 },
      },
    },
    trophyItemId: cup.trophyItemId,
  };
}

export function recordCupRace(
  save: SaveGame,
  series: RaceHubCup,
  courseId: string,
  order: readonly RaceStanding[],
): CupStageResult {
  const finishes = CUP_RACERS.map(({ id }) => order.find((racer) => racer.id === id));
  if (finishes.some((finish) => !finish || !POINTS_BY_PLACE[finish.place - 1])) {
    return { save, trophyItemId: null };
  }
  return recordStage(
    save,
    series,
    courseId,
    finishes.map((finish) => POINTS_BY_PLACE[(finish?.place ?? 0) - 1]),
  );
}

export function recordCupTrail(
  save: SaveGame,
  trail: RiderTrailKey,
  collected: number,
): CupStageResult {
  if (
    !Number.isInteger(collected) ||
    collected < 0 ||
    collected > RIDER_TRAILS[trail].sparkles.length
  ) {
    return { save, trophyItemId: null };
  }
  return recordStage(save, trail, RIDER_CUP_EVENT_IDS[trail], [
    collected,
    ...TRAIL_RIVAL_POINTS[trail],
  ]);
}
