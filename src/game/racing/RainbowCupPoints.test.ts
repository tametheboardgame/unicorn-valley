import { describe, expect, it } from 'vitest';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { MEADOW_CUP_TROPHY_ITEM_ID, PETAL_PARADE_RACE_ID } from '../../content/r65RaceExpansion';
import { createDefaultSave } from '../save/createDefaultSave';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from './RaceCompetition';
import { getRaceCupSeries, isMeadowCupQualified, RACE_HUB_CUPS } from './RaceHubCups';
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
    expect(getRaceCupSeries(SUNRISE_SPRINT_RACE_ID)).toEqual(['meadow']);
    expect(getRaceCupSeries(SUNRISE_SPRINT_RACE_ID, 'cup')).toEqual(['league', 'meadow']);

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
