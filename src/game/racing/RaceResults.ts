import type { DiscoveryId, ItemId } from '../../content/contentTypes';
import {
  BROOK_BRIDGE_RUN_RACE_ID,
  CRYSTAL_CASCADE_RACE_ID,
  GROTTO_GLOW_SPRINT_RACE_ID,
} from '../../content/r5RaceIds';
import {
  CRYSTAL_CASCADE_FINISHER_RIBBON_ITEM_ID,
  CRYSTAL_CASCADE_PODIUM_ROSETTE_ITEM_ID,
  CRYSTAL_CASCADE_RIBBONS_DISCOVERY_ID,
} from '../../content/r5RaceContent';
import {
  BROOK_BRIDGE_RUN_FINISHER_ITEM_ID,
  BROOK_BRIDGE_RUN_PODIUM_ITEM_ID,
  BROOK_BRIDGE_RUN_RIBBONS_DISCOVERY_ID,
  GLOWFERN_SPRINT_FINISHER_ITEM_ID,
  GLOWFERN_SPRINT_PODIUM_ITEM_ID,
  GLOWFERN_SPRINT_RACE_ID,
  GLOWFERN_SPRINT_RIBBONS_DISCOVERY_ID,
  GROTTO_GLOW_SPRINT_FINISHER_ITEM_ID,
  GROTTO_GLOW_SPRINT_PODIUM_ITEM_ID,
  GROTTO_GLOW_SPRINT_RIBBONS_DISCOVERY_ID,
  MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID,
  MOONCAP_TRAIL_PODIUM_ROSETTE_ITEM_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  MOSSY_HOLLOW_FINISHER_ITEM_ID,
  MOSSY_HOLLOW_PODIUM_ITEM_ID,
  MOSSY_HOLLOW_RIBBONS_DISCOVERY_ID,
  PETAL_PARADE_FINISHER_RIBBON_ITEM_ID,
  PETAL_PARADE_PODIUM_ROSETTE_ITEM_ID,
  PETAL_PARADE_RACE_ID,
  PETAL_PARADE_RIBBONS_DISCOVERY_ID,
  SHORELINE_SURGE_FINISHER_RIBBON_ITEM_ID,
  SHORELINE_SURGE_PODIUM_ROSETTE_ITEM_ID,
  SHORELINE_SURGE_RACE_ID,
  SHORELINE_SURGE_RIBBONS_DISCOVERY_ID,
  BEACH_ADDITIONAL_RACE_EVENTS,
} from '../../content/r65RaceExpansion';
import type { SaveGame } from '../save/saveSchema';
import { applyRainbowCupCompletion } from './RainbowCup';

export const RAINBOW_RUN_SPARKLE_ITEM_ID: ItemId = 'item:rainbow-run-sparkle';
export const RAINBOW_RUN_FINISHER_RIBBON_ITEM_ID: ItemId = 'item:rainbow-run-finisher-ribbon';
export const RAINBOW_RUN_PODIUM_ROSETTE_ITEM_ID: ItemId = 'item:rainbow-run-podium-rosette';
export const RAINBOW_RUN_RIBBONS_DISCOVERY_ID: DiscoveryId = 'discovery:rainbow-run-ribbons';

export const RAINBOW_RUN_FINISHER_RIBBON_ID = 'ribbon:rainbow-run-finisher';
export const RAINBOW_RUN_PODIUM_ROSETTE_ID = 'ribbon:rainbow-run-podium';
export const CRYSTAL_CASCADE_FINISHER_RIBBON_ID = 'ribbon:crystal-cascade-finisher';
export const CRYSTAL_CASCADE_PODIUM_ROSETTE_ID = 'ribbon:crystal-cascade-podium';
export const PETAL_PARADE_FINISHER_RIBBON_ID = 'ribbon:petal-parade-finisher';
export const PETAL_PARADE_PODIUM_ROSETTE_ID = 'ribbon:petal-parade-podium';
export const MOONCAP_TRAIL_FINISHER_RIBBON_ID = 'ribbon:mooncap-trail-finisher';
export const MOONCAP_TRAIL_PODIUM_ROSETTE_ID = 'ribbon:mooncap-trail-podium';
export const SHORELINE_SURGE_FINISHER_RIBBON_ID = 'ribbon:shoreline-surge-finisher';
export const SHORELINE_SURGE_PODIUM_ROSETTE_ID = 'ribbon:shoreline-surge-podium';

export const RACE_PARTICIPATION_SPARKLES = 2;
export const RACE_PODIUM_BONUS_SPARKLES = 2;

interface RaceRewardProfile {
  finisherRibbonId: string;
  finisherItemId: ItemId;
  podiumRibbonId: string;
  podiumItemId: ItemId;
  discoveryId: DiscoveryId;
}

const RAINBOW_RUN_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: RAINBOW_RUN_FINISHER_RIBBON_ID,
  finisherItemId: RAINBOW_RUN_FINISHER_RIBBON_ITEM_ID,
  podiumRibbonId: RAINBOW_RUN_PODIUM_ROSETTE_ID,
  podiumItemId: RAINBOW_RUN_PODIUM_ROSETTE_ITEM_ID,
  discoveryId: RAINBOW_RUN_RIBBONS_DISCOVERY_ID,
};

const CRYSTAL_CASCADE_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: CRYSTAL_CASCADE_FINISHER_RIBBON_ID,
  finisherItemId: CRYSTAL_CASCADE_FINISHER_RIBBON_ITEM_ID,
  podiumRibbonId: CRYSTAL_CASCADE_PODIUM_ROSETTE_ID,
  podiumItemId: CRYSTAL_CASCADE_PODIUM_ROSETTE_ITEM_ID,
  discoveryId: CRYSTAL_CASCADE_RIBBONS_DISCOVERY_ID,
};

const PETAL_PARADE_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: PETAL_PARADE_FINISHER_RIBBON_ID,
  finisherItemId: PETAL_PARADE_FINISHER_RIBBON_ITEM_ID,
  podiumRibbonId: PETAL_PARADE_PODIUM_ROSETTE_ID,
  podiumItemId: PETAL_PARADE_PODIUM_ROSETTE_ITEM_ID,
  discoveryId: PETAL_PARADE_RIBBONS_DISCOVERY_ID,
};

const MOONCAP_TRAIL_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: MOONCAP_TRAIL_FINISHER_RIBBON_ID,
  finisherItemId: MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID,
  podiumRibbonId: MOONCAP_TRAIL_PODIUM_ROSETTE_ID,
  podiumItemId: MOONCAP_TRAIL_PODIUM_ROSETTE_ITEM_ID,
  discoveryId: MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID,
};

const SHORELINE_SURGE_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: SHORELINE_SURGE_FINISHER_RIBBON_ID,
  finisherItemId: SHORELINE_SURGE_FINISHER_RIBBON_ITEM_ID,
  podiumRibbonId: SHORELINE_SURGE_PODIUM_ROSETTE_ID,
  podiumItemId: SHORELINE_SURGE_PODIUM_ROSETTE_ITEM_ID,
  discoveryId: SHORELINE_SURGE_RIBBONS_DISCOVERY_ID,
};

const GROTTO_GLOW_SPRINT_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: 'ribbon:grotto-glow-sprint-finisher',
  finisherItemId: GROTTO_GLOW_SPRINT_FINISHER_ITEM_ID,
  podiumRibbonId: 'ribbon:grotto-glow-sprint-podium',
  podiumItemId: GROTTO_GLOW_SPRINT_PODIUM_ITEM_ID,
  discoveryId: GROTTO_GLOW_SPRINT_RIBBONS_DISCOVERY_ID,
};

const BROOK_BRIDGE_RUN_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: 'ribbon:brook-bridge-run-finisher',
  finisherItemId: BROOK_BRIDGE_RUN_FINISHER_ITEM_ID,
  podiumRibbonId: 'ribbon:brook-bridge-run-podium',
  podiumItemId: BROOK_BRIDGE_RUN_PODIUM_ITEM_ID,
  discoveryId: BROOK_BRIDGE_RUN_RIBBONS_DISCOVERY_ID,
};

const MOSSY_HOLLOW_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: 'ribbon:mossy-hollow-dash-finisher',
  finisherItemId: MOSSY_HOLLOW_FINISHER_ITEM_ID,
  podiumRibbonId: 'ribbon:mossy-hollow-dash-podium',
  podiumItemId: MOSSY_HOLLOW_PODIUM_ITEM_ID,
  discoveryId: MOSSY_HOLLOW_RIBBONS_DISCOVERY_ID,
};

const GLOWFERN_SPRINT_REWARD_PROFILE: RaceRewardProfile = {
  finisherRibbonId: 'ribbon:glowfern-sprint-finisher',
  finisherItemId: GLOWFERN_SPRINT_FINISHER_ITEM_ID,
  podiumRibbonId: 'ribbon:glowfern-sprint-podium',
  podiumItemId: GLOWFERN_SPRINT_PODIUM_ITEM_ID,
  discoveryId: GLOWFERN_SPRINT_RIBBONS_DISCOVERY_ID,
};

export interface RaceResultInput {
  raceId: string;
  finishTimeMs: number;
  place: number;
  participantCount: number;
}

export interface RaceRewardSummary {
  previousBestTimeMs: number | null;
  bestTimeMs: number;
  isPersonalBest: boolean;
  participationSparkles: number;
  podiumBonusSparkles: number;
  newRibbonIds: readonly string[];
  newRewardItemIds: readonly ItemId[];
  rainbowCupCompleted: boolean;
  rainbowCupCompletedNow: boolean;
  rainbowCupRewardItemId: ItemId | null;
}

export interface AppliedRaceResult {
  save: SaveGame;
  summary: RaceRewardSummary;
}

function rewardProfileForRace(raceId: string): RaceRewardProfile {
  const beachEvent = BEACH_ADDITIONAL_RACE_EVENTS.find(({ id }) => id === raceId);
  if (beachEvent) return beachEvent;
  switch (raceId) {
    case CRYSTAL_CASCADE_RACE_ID:
      return CRYSTAL_CASCADE_REWARD_PROFILE;
    case PETAL_PARADE_RACE_ID:
      return PETAL_PARADE_REWARD_PROFILE;
    case MOONCAP_TRAIL_RACE_ID:
      return MOONCAP_TRAIL_REWARD_PROFILE;
    case SHORELINE_SURGE_RACE_ID:
      return SHORELINE_SURGE_REWARD_PROFILE;
    case MOSSY_HOLLOW_DASH_RACE_ID:
      return MOSSY_HOLLOW_REWARD_PROFILE;
    case GLOWFERN_SPRINT_RACE_ID:
      return GLOWFERN_SPRINT_REWARD_PROFILE;
    case BROOK_BRIDGE_RUN_RACE_ID:
      return BROOK_BRIDGE_RUN_REWARD_PROFILE;
    case GROTTO_GLOW_SPRINT_RACE_ID:
      return GROTTO_GLOW_SPRINT_REWARD_PROFILE;
    default:
      return RAINBOW_RUN_REWARD_PROFILE;
  }
}

function appendUnique(values: readonly string[], value: string): string[] {
  return values.includes(value) ? [...values] : [...values, value];
}

function incrementItem(quantities: Record<string, number>, itemId: ItemId, quantity: number): void {
  quantities[itemId] = (quantities[itemId] ?? 0) + quantity;
}

function assertValidResult(input: RaceResultInput): void {
  if (!input.raceId.trim()) {
    throw new Error('Race result requires a race ID.');
  }
  if (!Number.isFinite(input.finishTimeMs) || input.finishTimeMs <= 0) {
    throw new Error('Race finish time must be a positive finite number.');
  }
  if (!Number.isInteger(input.participantCount) || input.participantCount <= 0) {
    throw new Error('Race participant count must be a positive integer.');
  }
  if (!Number.isInteger(input.place) || input.place < 1 || input.place > input.participantCount) {
    throw new Error('Race finishing place must be within the participant count.');
  }
}

export function applyRaceResultToSave(save: SaveGame, input: RaceResultInput): AppliedRaceResult {
  assertValidResult(input);
  const rewardProfile = rewardProfileForRace(input.raceId);

  const previousRecord = save.activities.racesById[input.raceId] ?? {
    bestTimeMs: null,
    ribbonIds: [],
  };
  const previousBestTimeMs = previousRecord.bestTimeMs;
  const isPersonalBest = previousBestTimeMs === null || input.finishTimeMs < previousBestTimeMs;
  const bestTimeMs =
    previousBestTimeMs === null
      ? input.finishTimeMs
      : Math.min(previousBestTimeMs, input.finishTimeMs);
  const isPodium = input.place <= Math.min(3, input.participantCount);

  const newRibbonIds: string[] = [];
  const newRewardItemIds: ItemId[] = [];
  let ribbonIds = [...previousRecord.ribbonIds];
  const alreadyOwnsFinisherRibbon =
    (save.inventory.itemQuantities[rewardProfile.finisherItemId] ?? 0) > 0;
  const alreadyOwnsPodiumRosette =
    (save.inventory.itemQuantities[rewardProfile.podiumItemId] ?? 0) > 0;

  if (!ribbonIds.includes(rewardProfile.finisherRibbonId)) {
    ribbonIds = appendUnique(ribbonIds, rewardProfile.finisherRibbonId);
    if (!alreadyOwnsFinisherRibbon) {
      newRibbonIds.push(rewardProfile.finisherRibbonId);
      newRewardItemIds.push(rewardProfile.finisherItemId);
    }
  }

  if (isPodium && !ribbonIds.includes(rewardProfile.podiumRibbonId)) {
    ribbonIds = appendUnique(ribbonIds, rewardProfile.podiumRibbonId);
    if (!alreadyOwnsPodiumRosette) {
      newRibbonIds.push(rewardProfile.podiumRibbonId);
      newRewardItemIds.push(rewardProfile.podiumItemId);
    }
  }

  const podiumBonusSparkles = isPodium ? RACE_PODIUM_BONUS_SPARKLES : 0;
  const itemQuantities = { ...save.inventory.itemQuantities };
  incrementItem(
    itemQuantities,
    RAINBOW_RUN_SPARKLE_ITEM_ID,
    RACE_PARTICIPATION_SPARKLES + podiumBonusSparkles,
  );

  for (const itemId of newRewardItemIds) {
    if ((itemQuantities[itemId] ?? 0) < 1) {
      itemQuantities[itemId] = 1;
    }
  }

  const discoveryIds = appendUnique(save.collections.discoveryIds, rewardProfile.discoveryId);
  const uniqueDiscoveryIds = appendUnique(save.world.uniqueDiscoveryIds, rewardProfile.discoveryId);

  const raceSave: SaveGame = {
    ...save,
    inventory: {
      ...save.inventory,
      itemQuantities,
    },
    activities: {
      ...save.activities,
      racesById: {
        ...save.activities.racesById,
        [input.raceId]: {
          bestTimeMs,
          ribbonIds,
        },
      },
    },
    collections: {
      ...save.collections,
      discoveryIds,
    },
    world: {
      ...save.world,
      uniqueDiscoveryIds,
    },
  };
  const cup = applyRainbowCupCompletion(raceSave);

  return {
    save: cup.save,
    summary: {
      previousBestTimeMs,
      bestTimeMs,
      isPersonalBest,
      participationSparkles: RACE_PARTICIPATION_SPARKLES,
      podiumBonusSparkles,
      newRibbonIds,
      newRewardItemIds,
      rainbowCupCompleted: cup.completed,
      rainbowCupCompletedNow: cup.completedNow,
      rainbowCupRewardItemId: cup.rewardItemId,
    },
  };
}
