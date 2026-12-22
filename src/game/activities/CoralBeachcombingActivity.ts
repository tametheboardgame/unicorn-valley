import {
  BEACHCOMBING_OUTCOMES,
  CORAL_BEACHCOMBING_ACTIVITY_ID,
  CORAL_BEACHCOMBING_FIRST_COMPLETION_MEMORY,
  type BeachcombingTrail,
} from '../../content/r65RepeatableActivities';
import { PICTURE_RECORD, PICTURES } from './CoralPictureHunt';
import { applyShimmerEarnToSave } from '../economy/ShimmerEconomyService';
import { CORAL_FIRST_PAGE_REWARD } from '../economy/EconomyRewardPolicy';
import { applyAvailableEconomyRewards } from '../economy/EconomyRewardService';
import type { SaveService } from '../save/SaveService';
import {
  getRepeatableActivityProgress,
  recordRepeatableActivityOutcome,
  type RepeatableActivityProgress,
  type RepeatableActivityResult,
} from './RepeatableActivityProgress';

export const REPEAT_PAGE_REWARD = 2;
export const FIRST_PAGE_REWARD = CORAL_FIRST_PAGE_REWARD.amount;

const CONFIG = {
  activityId: CORAL_BEACHCOMBING_ACTIVITY_ID,
  firstCompletionMemoryId: CORAL_BEACHCOMBING_FIRST_COMPLETION_MEMORY,
  outcomeDiscoveryIds: BEACHCOMBING_OUTCOMES.map(({ discoveryId }) => discoveryId),
} as const;

export function getCoralBeachcombingProgress(saveService: SaveService): RepeatableActivityProgress {
  return getRepeatableActivityProgress(saveService, CONFIG);
}

export function getNextBeachcombingTrail(
  saveService: SaveService,
  previous?: BeachcombingTrail,
): BeachcombingTrail {
  const save = saveService.load() ?? saveService.createNewGame();
  const undiscovered = BEACHCOMBING_OUTCOMES.find(
    ({ discoveryId }) => !save.collections.discoveryIds.includes(discoveryId),
  );
  return undiscovered?.trail ?? getNextSandboxBeachcombingTrail(previous);
}

export function getNextSandboxBeachcombingTrail(
  currentTrail?: BeachcombingTrail,
): BeachcombingTrail {
  const trails = BEACHCOMBING_OUTCOMES.map(({ trail }) => trail);
  if (!currentTrail) {
    return trails[0] ?? 'crab-tracks';
  }
  const currentIndex = trails.indexOf(currentTrail);
  const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % trails.length;
  return trails[nextIndex] ?? 'crab-tracks';
}

export function nextPictureIndex(saveService: SaveService): number {
  const value = saveService.load()?.activities.miniGameRecords[PICTURE_RECORD] ?? 0;
  return Number.isSafeInteger(value) && value >= 0 ? value % PICTURES.length : 0;
}

export function recordCoralBeachcombingTrail(
  saveService: SaveService,
  trail: BeachcombingTrail,
  pictureIndex?: number,
): RepeatableActivityResult {
  const outcome = BEACHCOMBING_OUTCOMES.find((candidate) => candidate.trail === trail);
  if (!outcome) {
    throw new Error(`Unknown Coral beachcombing trail: ${trail}`);
  }
  // Commit the notebook and its payment together. The milestone receipt prevents
  // the world reward listener from paying the first page a second time.
  return recordRepeatableActivityOutcome(
    saveService,
    CONFIG,
    outcome.discoveryId,
    (save, first) => {
      if (pictureIndex !== undefined)
        save.activities.miniGameRecords[PICTURE_RECORD] = pictureIndex + 1;
      return first
        ? applyAvailableEconomyRewards(save, [CORAL_FIRST_PAGE_REWARD]).save
        : applyShimmerEarnToSave(save, REPEAT_PAGE_REWARD);
    },
  );
}
