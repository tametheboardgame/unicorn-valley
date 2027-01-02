import { NOVA_FIRST_RACE_QUEST_ID, SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../content/r3Quests';
import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { PETAL_PARADE_RACE_ID } from '../../content/r65RaceExpansion';
import type { SaveGame } from '../save/saveSchema';
import { getNovaFirstRacePhase, hasFinishedSunriseSprint } from '../story/NovaFirstRaceStory';
import { resolveNovaPresence } from '../world/CoreNpcPresenceService';

export type CrystalCascadeUnlockReason = 'unlocked' | 'finish-sunrise-sprint' | 'finish-nova-story';

export interface CrystalCascadeUnlockState {
  unlocked: boolean;
  reason: CrystalCascadeUnlockReason;
  clue: string;
}

function hasFinishedRace(save: SaveGame, raceId: string): boolean {
  const record = save.activities.racesById[raceId];
  return record?.bestTimeMs !== null && record?.bestTimeMs !== undefined;
}

export function isSunriseSprintUnlocked(save: SaveGame): boolean {
  return (
    save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] === true ||
    save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]?.status === 'completed' ||
    hasFinishedRace(save, SUNRISE_SPRINT_RACE_ID)
  );
}

export function getNovaRaceClue(save: SaveGame): string {
  const location = 'left of the clubhouse at Rainbow Run Race Hub';
  if (hasFinishedSunriseSprint(save))
    return 'Sunrise Sprint is complete. Explore the other Meadow races or Crystal Cup Raceway.';
  if (isSunriseSprintUnlocked(save))
    return 'Start Sunrise Sprint at the gold gate at Rainbow Run Race Hub.';
  if (resolveNovaPresence(save, null).area === 'picnic-hill') {
    return 'Talk to Nova on Picnic Hill in Rainbow Meadow and ask her to meet you at the race hub.';
  }
  const phase = getNovaFirstRacePhase(save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]);
  if (phase === 'result-ready') {
    return `Tell Nova how your first race went. Find her ${location}.`;
  }
  if (phase === 'ready-to-race') {
    return 'Finish your first race at Nova’s purple gate at Rainbow Run Race Hub.';
  }
  return `Talk to Nova ${location} to start your first race.`;
}

export function getPetalParadeUnlockState(save: SaveGame): { unlocked: boolean; clue: string } {
  return isSunriseSprintUnlocked(save) || hasFinishedRace(save, PETAL_PARADE_RACE_ID)
    ? { unlocked: true, clue: 'Ready at the Petal Parade sign here at Rainbow Run.' }
    : { unlocked: false, clue: getNovaRaceClue(save) };
}

export function getCrystalCascadeUnlockState(save: SaveGame): CrystalCascadeUnlockState {
  if (
    hasFinishedRace(save, CRYSTAL_CASCADE_RACE_ID) ||
    hasFinishedRace(save, SUNRISE_SPRINT_RACE_ID)
  ) {
    return {
      unlocked: true,
      reason: 'unlocked',
      clue: 'Crystal Cascade is ready at Crystal Cup Raceway, north of Crystal Brook.',
    };
  }

  if (isSunriseSprintUnlocked(save)) {
    return {
      unlocked: false,
      reason: 'finish-sunrise-sprint',
      clue: 'Finish Sunrise Sprint at Rainbow Run Race Hub first.',
    };
  }

  return {
    unlocked: false,
    reason: 'finish-nova-story',
    clue: getNovaRaceClue(save),
  };
}
