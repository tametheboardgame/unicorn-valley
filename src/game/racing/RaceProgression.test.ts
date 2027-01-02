import { describe, expect, it } from 'vitest';
import { NOVA_FIRST_RACE_QUEST_ID, SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../content/r3Quests';
import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { PICNIC_READY_FLAG, PICNIC_SUNSHINE_FLAG } from '../../content/r4PicnicEvent';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { MAPLE_CAKE_QUEST_ID } from '../../content/r6VillageContent';
import { NOVA_RACE_HUB_COMMITTED_FLAG } from '../story/NovaFirstRaceStory';
import { getQuestStepId } from '../quests/QuestEngine';
import { createDefaultSave } from '../save/createDefaultSave';
import {
  getCrystalCascadeUnlockState,
  getNovaRaceClue,
  isSunriseSprintUnlocked,
} from './RaceProgression';

describe('R5-WP5.9D Crystal Cascade progression', () => {
  it('keeps a new save locked with a child-friendly next-step clue', () => {
    const state = getCrystalCascadeUnlockState(createDefaultSave('2026-08-24T00:00:00.000Z'));

    expect(state).toEqual({
      unlocked: false,
      reason: 'finish-nova-story',
      clue: 'Talk to Nova left of the clubhouse at Rainbow Run Race Hub to start your first race.',
    });
  });

  it('asks an eligible player to finish Sunrise Sprint before Crystal Cascade', () => {
    const save = createDefaultSave('2026-08-24T00:00:00.000Z');
    save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;

    expect(getCrystalCascadeUnlockState(save)).toMatchObject({
      unlocked: false,
      reason: 'finish-sunrise-sprint',
      clue: 'Finish Sunrise Sprint at Rainbow Run Race Hub first.',
    });
  });

  it('unlocks after a completed Sunrise Sprint and survives ordinary save persistence', () => {
    const save = createDefaultSave('2026-08-24T00:00:00.000Z');
    save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = {
      bestTimeMs: 15_420,
      ribbonIds: [],
    };

    expect(getCrystalCascadeUnlockState(save).unlocked).toBe(true);
    expect(getCrystalCascadeUnlockState(JSON.parse(JSON.stringify(save)))).toMatchObject({
      unlocked: true,
      reason: 'unlocked',
    });
  });

  it('keeps existing completed Crystal Cascade saves unlocked even without a Sunrise record', () => {
    const save = createDefaultSave('2026-08-24T00:00:00.000Z');
    save.activities.racesById[CRYSTAL_CASCADE_RACE_ID] = {
      bestTimeMs: 14_900,
      ribbonIds: ['ribbon:crystal-cascade-finisher'],
    };

    expect(getCrystalCascadeUnlockState(save).unlocked).toBe(true);
  });
});

describe('Nova and Sunrise Sprint wayfinding', () => {
  it('points to the next action and Nova’s current location', () => {
    const save = createDefaultSave();
    save.world.flags[PICNIC_READY_FLAG] = true;
    save.world.flags[PICNIC_SUNSHINE_FLAG] = true;
    save.quests.byQuestId[MAPLE_CAKE_QUEST_ID] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2026-11-30T00:00:00Z',
    };
    expect(getNovaRaceClue(save)).toBe(
      'Talk to Nova on Picnic Hill in Rainbow Meadow and ask her to meet you at the race hub.',
    );
    save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID] = {
      status: 'active',
      currentStepId: getQuestStepId(NOVA_FIRST_RACE_QUEST_ID, 1),
      completedAt: null,
    };
    expect(getNovaRaceClue(save)).toContain('Picnic Hill');
    save.world.flags[NOVA_RACE_HUB_COMMITTED_FLAG] = true;
    expect(getNovaRaceClue(save)).toBe(
      'Finish your first race at Nova’s purple gate at Rainbow Run Race Hub.',
    );
    save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID].currentStepId = getQuestStepId(
      NOVA_FIRST_RACE_QUEST_ID,
      2,
    );
    expect(getNovaRaceClue(save)).toBe(
      'Tell Nova how your first race went. Find her left of the clubhouse at Rainbow Run Race Hub.',
    );
  });

  it('recognises returning saves with the quest hand-in, unlock flag or race result', () => {
    const save = createDefaultSave();
    expect(isSunriseSprintUnlocked(save)).toBe(false);
    save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2026-11-30T00:00:00Z',
    };
    expect(isSunriseSprintUnlocked(save)).toBe(true);
    delete save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID];
    save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
    expect(isSunriseSprintUnlocked(save)).toBe(true);
    delete save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG];
    save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = { bestTimeMs: 15_420, ribbonIds: [] };
    expect(isSunriseSprintUnlocked(save)).toBe(true);
    expect(getNovaRaceClue(save)).toContain('Sunrise Sprint is complete');
  });
});
