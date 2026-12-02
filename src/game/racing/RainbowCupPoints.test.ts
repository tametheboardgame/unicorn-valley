import { describe, expect, it } from 'vitest';
import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { PETAL_PARADE_RACE_ID } from '../../content/r65RaceExpansion';
import { RainbowCupPoints } from './RainbowCupPoints';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from './RaceCompetition';
import { RACE_HUB_CUPS, isMeadowCupQualified } from './RaceHubCups';
import { createDefaultSave } from '../save/createDefaultSave';

function finishOrder(playerFirst: boolean): RaceStanding[] {
  const racers = RAINBOW_RUN_NPC_RACERS.map(({ id, name }) => ({ id, name }));
  const player = { id: 'player', name: 'You' };
  const order = playerFirst ? [player, ...racers] : [...racers, player];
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
  it('adds the current result once per course and replaces it on a retry', () => {
    const cup = new RainbowCupPoints();
    const meadow = RACE_HUB_CUPS.meadow.courseIds;
    cup.record(SUNRISE_SPRINT_RACE_ID, finishOrder(true));
    cup.record(PETAL_PARADE_RACE_ID, finishOrder(false));
    expect(cup.stageCount(meadow)).toBe(2);
    expect(cup.standings(meadow).find(({ name }) => name === 'You')?.points).toBe(6);
    cup.record(PETAL_PARADE_RACE_ID, finishOrder(true));
    expect(cup.stageCount(meadow)).toBe(2);
    expect(cup.standings(meadow)[0]).toEqual({ name: 'You', points: 10, rank: 1 });
    expect(cup.standings(RACE_HUB_CUPS.crystal.courseIds).every(({ points }) => points === 0)).toBe(
      true,
    );
  });

  it('qualifies returning saves when both Meadow courses have a valid finish', () => {
    const save = createDefaultSave();
    save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = { bestTimeMs: 21_000, ribbonIds: [] };
    expect(isMeadowCupQualified(save)).toBe(false);
    save.activities.racesById[PETAL_PARADE_RACE_ID] = { bestTimeMs: 27_000, ribbonIds: [] };
    expect(isMeadowCupQualified(save)).toBe(true);
  });
});
