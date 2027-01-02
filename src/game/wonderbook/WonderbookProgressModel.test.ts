import { describe, expect, it } from 'vitest';
import { NOVA_FIRST_RACE_QUEST_ID, SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../content/r3Quests';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { CRYSTAL_CASCADE_RACE_ID, BROOK_BRIDGE_RUN_RACE_ID } from '../../content/r5RaceIds';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../content/r5WhisperingWoods';
import {
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_COMPLETED_FLAG,
  MOONCAP_TRAIL_RACE_ID,
  PETAL_PARADE_RACE_ID,
  RAINBOW_CUP_PENNANT_ITEM_ID,
  SHORELINE_SURGE_RACE_ID,
  MOONLIT_POINT_SURF_RACE_ID,
  GRAND_FINAL_TROPHY_ITEM_ID,
} from '../../content/r65RaceExpansion';
import { BEACH_RACE_ROUTE_READY_FLAG } from '../../content/r65StarlightBeach';
import {
  applyGrandFinalInvitation,
  getGrandFinalQualification,
} from '../racing/GrandFinalProgression';
import { getQuestStepId } from '../quests/QuestEngine';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from '../racing/RaceCompetition';
import { VALLEY_RACING_PENNANT_EVENTS, applyRainbowCupCompletion } from '../racing/RainbowCup';
import {
  CORAL_BEACHCOMBING_ACTIVITY_ID,
  MAPLE_BAKING_ACTIVITY_ID,
  SUNSHINE_SPRINKLE_CAKE_DISCOVERY_ID,
  TIDEPOOL_STAR_NOTEBOOK_DISCOVERY_ID,
} from '../../content/r65RepeatableActivities';
import { getRiderTrailKey, RACE_HUB_CUPS, RIDER_CUP_EVENT_IDS } from '../racing/RaceHubCups';
import { recordCupRace, recordCupTrail } from '../racing/RainbowCupPoints';
import { createDefaultSave } from '../save/createDefaultSave';
import {
  buildWonderbookGoalEntries,
  buildWonderbookRaceEntries,
  buildWonderbookRegionEntries,
  paginateWonderbookProgress,
} from './WonderbookProgressModel';

describe('WonderbookProgressModel', () => {
  it('starts with home revealed and keeps later regions as friendly promises', () => {
    const regions = buildWonderbookRegionEntries(createDefaultSave('2026-09-05T00:00:00.000Z'));

    expect(regions).toHaveLength(6);
    expect(regions[0]).toMatchObject({
      id: 'region:moonflower-glade',
      revealed: true,
    });
    expect(regions.slice(1).every(({ revealed }) => !revealed)).toBe(true);
    expect(regions.at(-1)).toMatchObject({
      id: 'region:starlight-beach',
      hiddenName: 'A moonlit shore...',
      revealed: false,
    });
  });

  it('derives finite Bakery and Beach collection progress from existing mini-game records', () => {
    const save = createDefaultSave('2026-09-05T00:00:00.000Z');
    save.collections.discoveryIds.push(
      SUNSHINE_SPRINKLE_CAKE_DISCOVERY_ID,
      TIDEPOOL_STAR_NOTEBOOK_DISCOVERY_ID,
    );
    save.activities.miniGameRecords[MAPLE_BAKING_ACTIVITY_ID] = 2;
    save.activities.miniGameRecords[CORAL_BEACHCOMBING_ACTIVITY_ID] = 3;

    const regions = buildWonderbookRegionEntries(save);
    const village = regions.find(({ id }) => id === 'region:sunbeam-village');
    const beach = regions.find(({ id }) => id === 'region:starlight-beach');

    expect(village).toMatchObject({
      revealed: true,
      collectionLine: 'Cake styles 2 of 3',
    });
    expect(beach).toMatchObject({
      revealed: true,
      collectionLine: 'Beach notebook 3 of 3',
    });
  });

  it('tracks regular race finishes and ribbons without requiring first place', () => {
    const save = createDefaultSave('2026-09-05T00:00:00.000Z');
    save.activities.racesById[PETAL_PARADE_RACE_ID] = {
      bestTimeMs: 81234,
      ribbonIds: ['item:petal-parade-finisher-ribbon'],
    };
    save.activities.racesById[SHORELINE_SURGE_RACE_ID] = {
      bestTimeMs: null,
      ribbonIds: ['item:shoreline-surge-finisher-ribbon'],
    };

    const races = buildWonderbookRaceEntries(save);
    const petal = races.find(({ id }) => id === PETAL_PARADE_RACE_ID);
    const shoreline = races.find(({ id }) => id === SHORELINE_SURGE_RACE_ID);

    expect(races).toHaveLength(17);
    expect(petal?.hint).toContain('Rainbow Run Race Hub');
    expect(petal).toMatchObject({ finished: true, ribbonCount: 1 });
    expect(shoreline).toMatchObject({
      finished: true,
      qualifies: false,
      ribbonCount: 1,
      badge: 'Earlier finish · Cup credit missing',
      unlocked: false,
    });
    expect(races.filter(({ finished }) => finished)).toHaveLength(2);
  });

  it('builds gentle long-term goals entirely from existing save state', () => {
    const save = createDefaultSave('2026-09-05T00:00:00.000Z');
    save.collections.discoveryIds.push(
      SUNSHINE_SPRINKLE_CAKE_DISCOVERY_ID,
      TIDEPOOL_STAR_NOTEBOOK_DISCOVERY_ID,
      ...Array.from({ length: 10 }, (_, index) => `discovery:test-${index}`),
    );
    save.collections.memoryIds.push('memory:first', 'memory:second');
    save.activities.racesById[PETAL_PARADE_RACE_ID] = {
      bestTimeMs: 81234,
      ribbonIds: [],
    };

    const goals = buildWonderbookGoalEntries(save, {
      knownFriends: 4,
      totalFriends: 10,
    });

    expect(goals.map(({ id }) => id)).toEqual([
      'goal:valley-explorer',
      'goal:friendship-garden',
      'goal:ribbon-journey',
      'goal:curiosity-cabinet',
      'goal:grand-final-express',
      'goal:valley-lights',
    ]);
    expect(goals.find(({ id }) => id === 'goal:friendship-garden')).toMatchObject({
      current: 4,
      target: 6,
      complete: false,
    });
    expect(goals.find(({ id }) => id === 'goal:ribbon-journey')).toMatchObject({
      current: 1,
      target: 5,
      complete: false,
    });
    expect(goals.find(({ id }) => id === 'goal:curiosity-cabinet')).toMatchObject({
      current: 12,
      target: 12,
      complete: true,
    });
  });

  it('guides the player to the Express using actual Cup finishes, not trophy ownership', () => {
    let save = createDefaultSave();
    const goals = () => buildWonderbookGoalEntries(save, { knownFriends: 0, totalFriends: 10 });
    const finale = () => goals().find(({ id }) => id === 'goal:grand-final-express');
    expect(finale()).toMatchObject({ current: 0, target: 16, complete: false });
    for (const cup of Object.values(RACE_HUB_CUPS)) {
      for (const courseId of cup.courseIds) {
        const trail = getRiderTrailKey(courseId);
        if (trail) save = recordCupTrail(save, trail, 0).save;
        else save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
      }
    }
    expect(finale()).toMatchObject({
      current: 16,
      target: 16,
      complete: true,
      hint: 'Take the Express from Starlight Station, Platform 1.',
    });
    expect(goals().find(({ id }) => id === 'goal:ribbon-journey')?.target).toBe(5);
  });

  it('derives every Cup event and the separate Grand Final with truthful fresh-save gates', () => {
    const save = createDefaultSave();
    const before = JSON.stringify(save);
    const races = buildWonderbookRaceEntries(save);
    expect(races.map(({ id }) => id)).toEqual([
      ...Object.values(RACE_HUB_CUPS).flatMap(({ courseIds }) => [...courseIds]),
      GRAND_FINAL_RACE_ID,
    ]);
    expect(new Set(races.map(({ id }) => id)).size).toBe(17);
    for (const [cup, { title, courseIds }] of Object.entries(RACE_HUB_CUPS)) {
      expect(races.filter((entry) => entry.cup === cup)).toEqual(
        courseIds.map((id) => expect.objectContaining({ id, groupTitle: title, finished: false })),
      );
    }
    expect(
      races.every(({ unlocked, finished, qualifies }) => !unlocked && !finished && !qualifies),
    ).toBe(true);
    expect(races[0]).toMatchObject({ id: NOVA_TUTORIAL_RACE_ID, badge: 'Locked · story tutorial' });
    expect(races.at(-1)?.hint).toContain('0/16 finished');
    expect(JSON.stringify(save)).toBe(before);

    save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID] = {
      status: 'active',
      currentStepId: getQuestStepId(NOVA_FIRST_RACE_QUEST_ID, 1),
      completedAt: null,
    };
    expect(buildWonderbookRaceEntries(save)[0]).toMatchObject({
      unlocked: true,
      badge: 'Ready · story tutorial',
    });
    save.activities.racesById[NOVA_TUTORIAL_RACE_ID] = { bestTimeMs: 21_000, ribbonIds: [] };
    save.world.flags['flag:nova-first-race-won'] = false;
    save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID].currentStepId = getQuestStepId(
      NOVA_FIRST_RACE_QUEST_ID,
      2,
    );
    expect(buildWonderbookRaceEntries(save)[0]).toMatchObject({
      unlocked: false,
      qualifies: true,
      badge: 'Race finished · talk to Nova',
    });
    expect(buildWonderbookRaceEntries(save)[0].progressText).toContain('Best place: 2nd');
  });

  it('reflects real Adventure unlocks, Cup placements and recorded zero-score trails', () => {
    let save = createDefaultSave();
    const get = (id: string) => buildWonderbookRaceEntries(save).find((entry) => entry.id === id);
    save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
    expect(get(SUNRISE_SPRINT_RACE_ID)?.unlocked).toBe(true);
    expect(get(PETAL_PARADE_RACE_ID)?.unlocked).toBe(true);
    expect(get(RIDER_CUP_EVENT_IDS.meadow)?.unlocked).toBe(true);
    expect(get(CRYSTAL_CASCADE_RACE_ID)?.unlocked).toBe(false);
    save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = { bestTimeMs: 25000, ribbonIds: [] };
    expect(get(CRYSTAL_CASCADE_RACE_ID)?.unlocked).toBe(true);
    expect(get(BROOK_BRIDGE_RUN_RACE_ID)?.unlocked).toBe(false);
    save.activities.racesById[PETAL_PARADE_RACE_ID] = { bestTimeMs: 22000, ribbonIds: [] };
    save.collections.discoveryIds.push(WHISPERING_WOODS_REGION_DISCOVERY_ID);
    save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] = true;
    expect(get(BROOK_BRIDGE_RUN_RACE_ID)?.unlocked).toBe(true);
    expect(get(MOONCAP_TRAIL_RACE_ID)?.unlocked).toBe(true);
    expect(get(MOONLIT_POINT_SURF_RACE_ID)?.unlocked).toBe(true);

    const order = [
      ...RAINBOW_RUN_NPC_RACERS.slice(0, 1),
      { id: 'player', name: 'You' },
      ...RAINBOW_RUN_NPC_RACERS.slice(1),
    ].map(
      ({ id, name }, index): RaceStanding => ({
        id,
        name,
        isPlayer: id === 'player',
        finished: true,
        progress: 3600,
        finishTimeSeconds: 20 + index,
        place: index + 1,
      }),
    );
    save = recordCupRace(save, 'beach', MOONLIT_POINT_SURF_RACE_ID, order).save;
    save = recordCupTrail(save, 'crystal', 0).save;
    expect(get(MOONLIT_POINT_SURF_RACE_ID)).toMatchObject({ qualifies: true, finished: true });
    expect(get(MOONLIT_POINT_SURF_RACE_ID)?.progressText).toContain('Best place: 2nd');
    expect(get(RIDER_CUP_EVENT_IDS.crystal)).toMatchObject({ qualifies: true, finished: true });
    expect(get(RIDER_CUP_EVENT_IDS.crystal)?.progressText).toContain('0/5 sparkles');
    expect(buildWonderbookRaceEntries(save).filter(({ qualifies }) => qualifies)).toHaveLength(
      getGrandFinalQualification(save).completedCount,
    );
  });

  it('retains the existing five-event Pennant award and progress regardless of newer Cup events', () => {
    let save = createDefaultSave();
    const goal = () =>
      buildWonderbookGoalEntries(save, { knownFriends: 0, totalFriends: 0 }).find(
        ({ id }) => id === 'goal:ribbon-journey',
      );
    save = recordCupTrail(save, 'woods', 6).save;
    save.activities.racesById[MOONLIT_POINT_SURF_RACE_ID] = { bestTimeMs: 22_000, ribbonIds: [] };
    expect(goal()).toMatchObject({ current: 0, target: 5, complete: false });
    expect(applyRainbowCupCompletion(save).completed).toBe(false);

    for (const { courseId } of VALLEY_RACING_PENNANT_EVENTS)
      save.activities.racesById[courseId] = { bestTimeMs: 23_000, ribbonIds: [] };
    const earned = applyRainbowCupCompletion(save);
    expect(earned.completed).toBe(true);
    expect(earned.rewardItemId).toBe(RAINBOW_CUP_PENNANT_ITEM_ID);
    save = earned.save;
    expect(goal()).toMatchObject({ current: 5, target: 5, complete: true });
    expect(getGrandFinalQualification(save).completedCount).toBe(7);
    const before = JSON.stringify(save);
    buildWonderbookRaceEntries(save);
    expect(JSON.stringify(save)).toBe(before);
    // Retain earned progress even if an old save lacks its original timing record.
    delete save.activities.racesById[SHORELINE_SURGE_RACE_ID];
    expect(goal()).toMatchObject({ current: 5, target: 5, complete: true });
    expect(applyRainbowCupCompletion(save).completed).toBe(false);
  });

  it('distinguishes qualification, ticketed access and a finished Grand Final without writing progression', () => {
    let save = createDefaultSave();
    const final = () => buildWonderbookRaceEntries(save).at(-1);
    for (const cup of Object.values(RACE_HUB_CUPS))
      for (const id of cup.courseIds) {
        const trail = getRiderTrailKey(id);
        if (trail) save = recordCupTrail(save, trail, 0).save;
        else save.activities.racesById[id] = { bestTimeMs: 20_000, ribbonIds: [] };
      }
    expect(final()).toMatchObject({
      unlocked: false,
      finished: false,
      badge: 'Qualified · ticket awaits',
    });
    // A mere preview/qualification is not an Adventure finish.
    const before = JSON.stringify(save);
    expect(applyGrandFinalInvitation(save, 'sandbox').save).toBe(save);
    expect(JSON.stringify(save)).toBe(before);
    save = applyGrandFinalInvitation(save, 'world').save;
    expect(final()).toMatchObject({ unlocked: true, finished: false });
    save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 123_456, ribbonIds: [] };
    save.activities.miniGameRecords['record:grand-final-best-place'] = 4;
    save.world.flags[GRAND_FINAL_COMPLETED_FLAG] = true;
    expect(final()).toMatchObject({
      finished: true,
      qualifies: false,
      badge: 'Grand Final finished ✨',
    });
    expect(final()?.progressText).toContain('Best place: 4th');
    expect(final()?.progressText).not.toContain('Champion');
    save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] = 1;
    expect(final()?.progressText).toContain('Champion trophy earned!');
    expect(buildWonderbookRaceEntries(save).filter(({ qualifies }) => qualifies)).toHaveLength(16);
  });

  it('paginates progress cards with two entries per visible page', () => {
    const spreads = paginateWonderbookProgress(['a', 'b', 'c', 'd', 'e']);

    expect(spreads).toHaveLength(2);
    expect(spreads[0]).toMatchObject({
      leftPageNumber: 1,
      rightPageNumber: 2,
      left: ['a', 'b'],
      right: ['c', 'd'],
    });
    expect(spreads[1]).toMatchObject({
      leftPageNumber: 3,
      rightPageNumber: 4,
      left: ['e'],
      right: [],
    });
  });
});
