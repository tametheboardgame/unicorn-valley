import { describe, expect, it } from 'vitest';
import { SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../content/r3Quests';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../content/r5WhisperingWoods';
import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_EXPRESS_TICKET_ITEM_ID,
  GRAND_FINAL_RACE_ID,
  PETAL_PARADE_RACE_ID,
} from '../../content/r65RaceExpansion';
import { BEACH_RACE_ROUTE_READY_FLAG } from '../../content/r65StarlightBeach';
import {
  applyGrandFinalInvitation,
  canBoardGrandFinalExpress,
  getGrandFinalQualification,
} from '../racing/GrandFinalProgression';
import { getRiderTrailKey, RACE_HUB_CUPS } from '../racing/RaceHubCups';
import { recordCupTrail } from '../racing/RainbowCupPoints';
import { createDefaultSave } from '../save/createDefaultSave';
import {
  canLaunchJustGamesRace,
  getJustGamesRaceGroups,
  isJustGamesRacePreview,
} from './JustGamesRaceAccess';

describe('Just Games racing access', () => {
  it('shows no Cup and cannot launch races without an Adventure or with a new Adventure', () => {
    expect(getJustGamesRaceGroups(null)).toEqual([]);
    expect(getJustGamesRaceGroups(createDefaultSave())).toEqual([]);
    expect(canLaunchJustGamesRace(null, SUNRISE_SPRINT_RACE_ID)).toBe(false);
    expect(canLaunchJustGamesRace(null, undefined, true)).toBe(false);
    expect(canLaunchJustGamesRace(null, 'invalid-course', true)).toBe(false);
  });

  it('opens the Meadow Cup from the real Sunrise unlock and keeps Nova’s story tutorial Adventure only', () => {
    const save = createDefaultSave();
    save.activities.racesById[NOVA_TUTORIAL_RACE_ID] = { bestTimeMs: 23000, ribbonIds: [] };
    expect(getJustGamesRaceGroups(save)).toEqual([]);
    save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
    expect(getJustGamesRaceGroups(save).map(({ id }) => id)).toEqual(['meadow']);
    expect(canLaunchJustGamesRace(save, NOVA_TUTORIAL_RACE_ID)).toBe(false);
    expect(canLaunchJustGamesRace(save, PETAL_PARADE_RACE_ID)).toBe(true);
    delete save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG];
    save.activities.racesById[PETAL_PARADE_RACE_ID] = { bestTimeMs: 23000, ribbonIds: [] };
    expect(getJustGamesRaceGroups(save).map(({ id }) => id)).toEqual(['meadow']);
  });

  it('derives each Cup from canonical Adventure progression without mutating records', () => {
    const save = createDefaultSave();
    save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = { bestTimeMs: 24000, ribbonIds: [] };
    expect(getJustGamesRaceGroups(save).map(({ id }) => id)).toEqual(['meadow']);
    save.activities.racesById[PETAL_PARADE_RACE_ID] = { bestTimeMs: 24000, ribbonIds: [] };
    expect(getJustGamesRaceGroups(save).map(({ id }) => id)).toEqual(['meadow', 'crystal']);
    save.collections.discoveryIds.push(WHISPERING_WOODS_REGION_DISCOVERY_ID);
    expect(getJustGamesRaceGroups(save).map(({ id }) => id)).toEqual([
      'meadow',
      'crystal',
      'woods',
    ]);
    save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] = true;
    const before = JSON.stringify(save);
    expect(getJustGamesRaceGroups(save).map(({ id }) => id)).toEqual([
      'meadow',
      'crystal',
      'woods',
      'beach',
    ]);
    expect(JSON.stringify(save)).toBe(before);
  });

  it('hides a ticketed but unfinished Grand Final and exposes a recorded fourth-place finish', () => {
    let save = createDefaultSave();
    for (const courseId of Object.values(RACE_HUB_CUPS).flatMap(({ courseIds }) => [
      ...courseIds,
    ])) {
      const trail = getRiderTrailKey(courseId);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[courseId] = { bestTimeMs: 12345, ribbonIds: [] };
    }
    expect(getGrandFinalQualification(save).qualified).toBe(true);
    save = applyGrandFinalInvitation(save, 'world').save;
    expect(canBoardGrandFinalExpress(save)).toBe(true);
    expect(save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID]).toBe(1);
    expect(canLaunchJustGamesRace(save, GRAND_FINAL_RACE_ID)).toBe(false);
    save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 0, ribbonIds: [] };
    expect(canLaunchJustGamesRace(save, GRAND_FINAL_RACE_ID)).toBe(false);
    save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 123456, ribbonIds: [] };
    save.activities.miniGameRecords['record:grand-final-finishes'] = 1;
    save.activities.miniGameRecords['record:grand-final-best-place'] = 4;
    const before = JSON.stringify(save);
    expect(canLaunchJustGamesRace(save, GRAND_FINAL_RACE_ID)).toBe(true);
    expect(JSON.stringify(save)).toBe(before);
    delete save.activities.racesById[GRAND_FINAL_RACE_ID];
    save.world.flags[GRAND_FINAL_COMPLETED_FLAG] = true;
    expect(canLaunchJustGamesRace(save, GRAND_FINAL_RACE_ID)).toBe(true);
  });

  it('exposes the exact four Cup event sequences and finale in explicit preview mode', () => {
    const groups = getJustGamesRaceGroups(null, true);
    expect(groups.map(({ id, variants }) => [id, variants.map(({ id }) => id)])).toEqual([
      ...Object.entries(RACE_HUB_CUPS).map(([id, value]) => [
        id,
        value.courseIds.filter((id) => id !== NOVA_TUTORIAL_RACE_ID),
      ]),
      ['grand-final', [GRAND_FINAL_RACE_ID]],
    ]);
    expect(groups.flatMap(({ variants }) => variants)).toHaveLength(16);
  });

  it('requires the explicit testing switch and a recognised host', () => {
    for (const host of ['everhorn.pages.dev', 'unicorn-valley.pages.dev', 'other.pages.dev']) {
      expect(isJustGamesRacePreview('?diagnostics=1&allRaces=1', host)).toBe(false);
    }
    for (const host of ['test.everhorn.pages.dev', 'test.unicorn-valley.pages.dev', '127.0.0.1']) {
      expect(isJustGamesRacePreview('?diagnostics=1', host)).toBe(false);
      expect(isJustGamesRacePreview('?allRaces=1', host)).toBe(false);
      expect(isJustGamesRacePreview('?diagnostics=1&allRaces=1', host)).toBe(true);
    }
  });
});
