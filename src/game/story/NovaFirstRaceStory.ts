import { NOVA_FIRST_RACE_QUEST_ID, SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../content/r3Quests';
import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import type { SaveService } from '../save/SaveService';
import type { QuestProgress, SaveGame } from '../save/saveSchema';
import { getQuestStepId } from '../quests/QuestEngine';

export const NOVA_CHARACTER_ID = 'character:nova' as const;
export const NOVA_FIRST_RACE_WON_FLAG = 'flag:nova-first-race-won' as const;
export const NOVA_RACE_HUB_COMMITTED_FLAG = 'flag:nova-race-hub-committed' as const;

// Explicit handoff is durable. Previously completed/run-result saves already belong at the hub.
// Do not retroactively require a picnic visit just because it has since been prepared.
export function isNovaRaceHubCommitted(save: SaveGame): boolean {
  const phase = getNovaFirstRacePhase(save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]);
  return (
    save.world.flags[NOVA_RACE_HUB_COMMITTED_FLAG] === true ||
    phase === 'result-ready' ||
    phase === 'complete' ||
    save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] === true ||
    hasFinishedSunriseSprint(save)
  );
}

export function hasFinishedSunriseSprint(save: SaveGame): boolean {
  const record = save.activities.racesById[SUNRISE_SPRINT_RACE_ID];
  return record?.bestTimeMs !== null && record?.bestTimeMs !== undefined;
}

export function commitNovaRaceHub(saveService: SaveService): void {
  const save = saveService.load() ?? saveService.createNewGame();
  if (save.world.flags[NOVA_RACE_HUB_COMMITTED_FLAG] === true) return;
  saveService.save({
    ...save,
    world: {
      ...save.world,
      flags: { ...save.world.flags, [NOVA_RACE_HUB_COMMITTED_FLAG]: true },
    },
  });
}

export type NovaFirstRacePhase = 'invitation' | 'ready-to-race' | 'result-ready' | 'complete';

export function getNovaFirstRacePhase(progress: QuestProgress | undefined): NovaFirstRacePhase {
  if (!progress || progress.status === 'not-started') {
    return 'invitation';
  }

  if (progress.status === 'completed') {
    return 'complete';
  }

  if (progress.currentStepId === getQuestStepId(NOVA_FIRST_RACE_QUEST_ID, 1)) {
    return 'ready-to-race';
  }

  if (progress.currentStepId === getQuestStepId(NOVA_FIRST_RACE_QUEST_ID, 2)) {
    return 'result-ready';
  }

  return 'invitation';
}

export function didWinNovaFirstRace(save: SaveGame): boolean {
  return save.world.flags[NOVA_FIRST_RACE_WON_FLAG] === true;
}

export function recordNovaFirstRaceResult(save: SaveGame, place: number): SaveGame {
  if (!Number.isInteger(place) || place < 1) {
    throw new Error(`Nova first-race place must be a positive integer. Received: ${place}`);
  }

  return {
    ...save,
    world: {
      ...save.world,
      flags: {
        ...save.world.flags,
        [NOVA_FIRST_RACE_WON_FLAG]: place === 1,
      },
    },
  };
}
