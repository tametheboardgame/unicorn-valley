import { finishRiderTrail } from './RaceEarnings';
import { applyRaceResultToSave } from './RaceResults';
import { recordNovaFirstRaceResult } from '../story/NovaFirstRaceStory';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import { getRiderTrailKey } from './RaceHubCups';
import { RIDER_TRAILS } from './RiderTrialRun';
import { describe, expect, it } from 'vitest';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import {
  BROOK_BRIDGE_RUN_RACE_ID,
  CRYSTAL_CASCADE_RACE_ID,
  GROTTO_GLOW_SPRINT_RACE_ID,
} from '../../content/r5RaceIds';
import {
  CRYSTAL_CUP_TROPHY_ITEM_ID,
  GLOWFERN_SPRINT_RACE_ID,
  MEADOW_CUP_TROPHY_ITEM_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
  WOODS_CUP_TROPHY_ITEM_ID,
  BEACH_CUP_TROPHY_ITEM_ID,
  STAR_DUNES_DASH_RACE_ID,
  TIDE_POOL_SURF_RACE_ID,
  MOONLIT_POINT_SURF_RACE_ID,
} from '../../content/r65RaceExpansion';
import { createDefaultSave } from '../save/createDefaultSave';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from './RaceCompetition';
import { getRaceCupForCourse, isMeadowCupQualified, RACE_HUB_CUPS } from './RaceHubCups';
import {
  getCupTrailBestScore,
  getRainbowCupPoints,
  recordCupRace,
  recordCupTrail,
} from './RainbowCupPoints';

function finishOrder(playerPlace: number): RaceStanding[] {
  const order = RAINBOW_RUN_NPC_RACERS.map(({ id, name }) => ({
    id: String(id),
    name: String(name),
  }));
  order.splice(playerPlace - 1, 0, { id: 'player', name: 'You' });
  return order.map(({ id, name }, index) => ({
    id,
    name,
    isPlayer: id === 'player',
    finished: true,
    progress: 3600,
    finishTimeSeconds: 20 + index,
    place: index + 1,
  }));
}

describe('Hub Cup standings', () => {
  it('awards the sandcastle trophy only after scoring all four Beach races', () => {
    let save = createDefaultSave();
    save.activities.racesById[SHORELINE_SURGE_RACE_ID] = { bestTimeMs: 15_000, ribbonIds: [] };
    expect(getRainbowCupPoints(save, 'beach').stageCount).toBe(0);
    expect(RACE_HUB_CUPS.beach.courseIds).toEqual([
      SHORELINE_SURGE_RACE_ID,
      STAR_DUNES_DASH_RACE_ID,
      TIDE_POOL_SURF_RACE_ID,
      MOONLIT_POINT_SURF_RACE_ID,
    ]);
    for (const id of RACE_HUB_CUPS.beach.courseIds.slice(0, 3)) {
      const result = recordCupRace(save, 'beach', id, finishOrder(1));
      expect(result.trophyItemId).toBeNull();
      save = result.save;
    }
    const winner = recordCupRace(save, 'beach', MOONLIT_POINT_SURF_RACE_ID, finishOrder(1));
    expect(winner.trophyItemId).toBe(BEACH_CUP_TROPHY_ITEM_ID);
    expect(getRainbowCupPoints(winner.save, 'beach').complete).toBe(true);
    expect(winner.save.activities.racesById[SHORELINE_SURGE_RACE_ID].bestTimeMs).toBe(15_000);
    const replay = recordCupRace(winner.save, 'beach', MOONLIT_POINT_SURF_RACE_ID, finishOrder(4));
    expect(replay.trophyItemId).toBeNull();
    expect(replay.save.inventory.itemQuantities[BEACH_CUP_TROPHY_ITEM_ID]).toBe(1);
  });
  it('awards the Crystal Cup for Grotto Glow Sprint and ignores a Shoreline Surge result', () => {
    let save = createDefaultSave();
    save.activities.racesById[SHORELINE_SURGE_RACE_ID] = { bestTimeMs: 15_000, ribbonIds: [] };
    expect(getRaceCupForCourse(SHORELINE_SURGE_RACE_ID)).toBe('beach');
    expect(getRaceCupForCourse(GROTTO_GLOW_SPRINT_RACE_ID)).toBe('crystal');
    for (const id of [CRYSTAL_CASCADE_RACE_ID, BROOK_BRIDGE_RUN_RACE_ID]) {
      save = recordCupRace(save, 'crystal', id, finishOrder(1)).save;
    }
    const trail = recordCupTrail(save, 'crystal', 5);
    expect(getRainbowCupPoints(trail.save, 'crystal')).toMatchObject({
      stageCount: 3,
      complete: false,
    });
    const result = recordCupRace(trail.save, 'crystal', GROTTO_GLOW_SPRINT_RACE_ID, finishOrder(1));
    expect(result.trophyItemId).toBe(CRYSTAL_CUP_TROPHY_ITEM_ID);
    expect(result.save.activities.racesById[SHORELINE_SURGE_RACE_ID].bestTimeMs).toBe(15_000);
  });
  it('carries a saved Mooncap result into Woods and keeps Crystal trophies', () => {
    const save = createDefaultSave();
    save.inventory.itemQuantities[CRYSTAL_CUP_TROPHY_ITEM_ID] = 1;
    save.activities.racesById[MOONCAP_TRAIL_RACE_ID] = { bestTimeMs: 14_600, ribbonIds: [] };
    const previousScores = [3, 5, 2, 1];
    for (const [index, id] of [
      'player',
      ...RAINBOW_RUN_NPC_RACERS.map((racer) => racer.id),
    ].entries()) {
      save.activities.miniGameRecords[`activity:cup:crystal/${MOONCAP_TRAIL_RACE_ID}/${id}`] =
        previousScores[index];
    }

    expect(getRaceCupForCourse(MOONCAP_TRAIL_RACE_ID)).toBe('woods');
    expect(getRaceCupForCourse(BROOK_BRIDGE_RUN_RACE_ID)).toBe('crystal');
    expect(getRainbowCupPoints(save, 'crystal').scoredCourseIds).toEqual([]);
    expect(getRainbowCupPoints(save, 'woods')).toMatchObject({
      stageCount: 1,
      scoredCourseIds: [MOONCAP_TRAIL_RACE_ID],
      complete: false,
    });
    expect(
      getRainbowCupPoints(save, 'woods').standings.find(({ name }) => name === 'You')?.points,
    ).toBe(3);

    const worse = recordCupRace(save, 'woods', MOONCAP_TRAIL_RACE_ID, finishOrder(4));
    expect(worse.save).toBe(save);
    const better = recordCupRace(save, 'woods', MOONCAP_TRAIL_RACE_ID, finishOrder(1));
    expect(better.trophyItemId).toBeNull();
    expect(getRainbowCupPoints(better.save, 'woods').standings[0]).toMatchObject({
      name: 'You',
      points: 5,
    });
    expect(better.save.activities.racesById[MOONCAP_TRAIL_RACE_ID]?.bestTimeMs).toBe(14_600);
    expect(better.save.inventory.itemQuantities[CRYSTAL_CUP_TROPHY_ITEM_ID]).toBe(1);
  });

  it('scores all four Woods events and only grants its trophy once', () => {
    let save = createDefaultSave();
    expect(RACE_HUB_CUPS.woods.courseIds).toHaveLength(4);
    for (const [raceId, place] of [
      [MOONCAP_TRAIL_RACE_ID, 1],
      [MOSSY_HOLLOW_DASH_RACE_ID, 1],
      [GLOWFERN_SPRINT_RACE_ID, 2],
    ] as const) {
      const result = recordCupRace(save, 'woods', raceId, finishOrder(place));
      expect(result.trophyItemId).toBeNull();
      save = result.save;
    }
    const finishedWithoutSparkles = recordCupTrail(save, 'woods', 0);
    expect(getRainbowCupPoints(finishedWithoutSparkles.save, 'woods').complete).toBe(true);
    expect(finishedWithoutSparkles.trophyItemId).toBeNull();

    const winner = recordCupTrail(finishedWithoutSparkles.save, 'woods', 6);
    expect(winner.trophyItemId).toBe(WOODS_CUP_TROPHY_ITEM_ID);
    const replay = recordCupTrail(winner.save, 'woods', 1);
    expect(replay.trophyItemId).toBeNull();
    expect(replay.save.inventory.itemQuantities[WOODS_CUP_TROPHY_ITEM_ID]).toBe(1);
    expect(getCupTrailBestScore(replay.save, 'woods')).toBe(6);
  });

  it('awards first overall after the fourth event without requiring four first places', () => {
    let save = createDefaultSave();
    save.activities.racesById[NOVA_TUTORIAL_RACE_ID] = { bestTimeMs: 21_000, ribbonIds: [] };
    save = recordCupRace(save, 'meadow', SUNRISE_SPRINT_RACE_ID, finishOrder(1)).save;
    const third = recordCupRace(save, 'meadow', PETAL_PARADE_RACE_ID, finishOrder(2));
    expect(third.trophyItemId).toBeNull();
    expect(getRainbowCupPoints(third.save, 'meadow')).toMatchObject({
      stageCount: 3,
      complete: false,
    });

    const result = recordCupTrail(third.save, 'meadow', 2);
    expect(result.trophyItemId).toBe(MEADOW_CUP_TROPHY_ITEM_ID);
    expect(result.save.inventory.itemQuantities[MEADOW_CUP_TROPHY_ITEM_ID]).toBe(1);
    const reloaded = JSON.parse(JSON.stringify(result.save));
    expect(getRainbowCupPoints(reloaded, 'meadow')).toMatchObject({
      stageCount: 4,
      complete: true,
    });
    expect(getRainbowCupPoints(reloaded, 'meadow').standings[0]).toEqual({
      name: 'You',
      points: 15,
      rank: 1,
    });
    expect(getRainbowCupPoints(reloaded, 'crystal').stageCount).toBe(0);

    const retry = recordCupTrail(reloaded, 'meadow', 0);
    expect(retry.trophyItemId).toBeNull();
    expect(retry.save).toBe(reloaded);
    expect(getCupTrailBestScore(retry.save, 'meadow')).toBe(2);
    expect(
      recordCupTrail(retry.save, 'meadow', 4).save.inventory.itemQuantities[
        MEADOW_CUP_TROPHY_ITEM_ID
      ],
    ).toBe(1);
  });

  it('scores a zero-sparkle finish and lets a later improvement turn a loss into a win', () => {
    let save = createDefaultSave();
    save.activities.racesById[NOVA_TUTORIAL_RACE_ID] = { bestTimeMs: 21_000, ribbonIds: [] };
    save = recordCupRace(save, 'meadow', SUNRISE_SPRINT_RACE_ID, finishOrder(4)).save;
    save = recordCupRace(save, 'meadow', PETAL_PARADE_RACE_ID, finishOrder(4)).save;
    const loss = recordCupTrail(save, 'meadow', 0);
    expect(getCupTrailBestScore(loss.save, 'meadow')).toBe(0);
    expect(getRainbowCupPoints(loss.save, 'meadow').standings[0].name).toBe('Nova');
    expect(loss.trophyItemId).toBeNull();
    save = recordCupRace(loss.save, 'meadow', SUNRISE_SPRINT_RACE_ID, finishOrder(1)).save;
    const trophy = recordCupRace(save, 'meadow', PETAL_PARADE_RACE_ID, finishOrder(1));
    expect(trophy.trophyItemId).toBe(MEADOW_CUP_TROPHY_ITEM_ID);
    const worse = recordCupRace(trophy.save, 'meadow', PETAL_PARADE_RACE_ID, finishOrder(4));
    expect(worse.save).toBe(trophy.save);
  });

  it('shares first place on equal points and keeps two separate four-event Cups', () => {
    expect(RACE_HUB_CUPS.meadow.courseIds).toHaveLength(4);
    expect(RACE_HUB_CUPS.crystal.courseIds).toHaveLength(4);
    expect(getRaceCupForCourse(SUNRISE_SPRINT_RACE_ID)).toBe('meadow');

    let save = createDefaultSave();
    save.activities.racesById[NOVA_TUTORIAL_RACE_ID] = { bestTimeMs: 21_000, ribbonIds: [] };
    save = recordCupRace(save, 'meadow', SUNRISE_SPRINT_RACE_ID, finishOrder(2)).save;
    save = recordCupRace(save, 'meadow', PETAL_PARADE_RACE_ID, finishOrder(2)).save;
    const tied = recordCupTrail(save, 'meadow', 4);
    expect(getRainbowCupPoints(tied.save, 'meadow').standings.slice(0, 2)).toEqual([
      { name: 'You', points: 15, rank: 1 },
      { name: 'Nova', points: 15, rank: 1 },
    ]);
    expect(tied.trophyItemId).toBe(MEADOW_CUP_TROPHY_ITEM_ID);
  });

  it('qualifies returning saves when both Meadow courses have a valid finish', () => {
    const save = createDefaultSave();
    save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = { bestTimeMs: 21_000, ribbonIds: [] };
    expect(isMeadowCupQualified(save)).toBe(false);
    save.activities.racesById[PETAL_PARADE_RACE_ID] = { bestTimeMs: 27_000, ribbonIds: [] };
    expect(isMeadowCupQualified(save)).toBe(true);
  });
});

describe('EF2.7 race earnings', () => {
  for (const [key, cup] of Object.entries(RACE_HUB_CUPS)) {
    for (const raceId of cup.courseIds) {
      const trail = getRiderTrailKey(raceId);
      if (trail) {
        it(`pays ${trail} only after a clear, including a tied first and a saved win`, () => {
          const save = createDefaultSave();
          const max = RIDER_TRAILS[trail].sparkles.length;
          const clear = finishRiderTrail(save, trail, 0);
          expect(clear.amount).toBe(3);
          const tied = finishRiderTrail(clear.save, trail, trail === 'meadow' ? 2 : 4);
          expect(tied.amount).toBe(12);
          const old = recordCupTrail(save, trail, max).save;
          expect(getShimmerBalanceFromSave(old)).toBe(0);
          expect(finishRiderTrail(old, trail, max).amount).toBe(8);
          const replay = finishRiderTrail(JSON.parse(JSON.stringify(tied.save)), trail, max);
          expect(getShimmerBalanceFromSave(replay.save)).toBe(23);
          expect(() => finishRiderTrail(save, trail, max + 1)).toThrow();
        });
        continue;
      }
      it(`pays ${raceId} for a first win, then preserves it across losses and reloads`, () => {
        const save = createDefaultSave();
        const run = (state: typeof save, place: number) =>
          applyRaceResultToSave(state, { raceId, place, finishTimeMs: 24000, participantCount: 4 });
        const fourth = run(save, 4);
        const third = run(fourth.save, 3);
        const second = run(third.save, 2);
        const first = run(second.save, 1);
        expect([fourth, third, second, first].map((r) => r.summary.shimmersEarned)).toEqual([
          3, 5, 5, 12,
        ]);
        expect(first.summary.firstWin).toBe(true);
        const replay = run(JSON.parse(JSON.stringify(run(first.save, 4).save)), 1);
        expect(replay.summary.firstWin).toBe(false);
        expect(getShimmerBalanceFromSave(replay.save)).toBe(36);
        expect(getShimmerBalanceFromSave(save)).toBe(0);
        const old =
          raceId === NOVA_TUTORIAL_RACE_ID
            ? recordNovaFirstRaceResult(save, 1)
            : recordCupRace(save, key as keyof typeof RACE_HUB_CUPS, raceId, finishOrder(1)).save;
        expect(run(old, 1).summary.shimmersEarned).toBe(8);
      });
    }
  }
  it('keeps ordinary trail podiums distinct from wins', () => {
    expect(finishRiderTrail(createDefaultSave(), 'crystal', 3).amount).toBe(5);
  });
});
