import { isCrystalariumFullState } from '../minigames/crystalarium/CrystalariumFullRules';
import { isCrystalariumChamberState } from '../minigames/crystalarium/CrystalariumChamberRules';
import { isCrystalariumPotionState } from '../minigames/crystalarium/CrystalariumPotionRules';
import { CURRENT_SAVE_SCHEMA_VERSION, type SaveGame } from './saveSchema';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isRecordOf(value: unknown, predicate: (entry: unknown) => boolean): boolean {
  return isRecord(value) && Object.values(value).every(predicate);
}

function isPlayerProfile(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    (value.name === null || typeof value.name === 'string') &&
    isRecordOf(value.appearance, (entry) => typeof entry === 'string') &&
    typeof value.currentLocationId === 'string' &&
    isStringArray(value.unlockedAbilityIds)
  );
}

function isInventoryState(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isRecordOf(value.itemQuantities, (entry) => typeof entry === 'number' && entry >= 0) &&
    isStringArray(value.ownedCosmeticIds) &&
    isStringArray(value.ownedDecorationIds) &&
    isStringArray(value.specialItemIds)
  );
}

function isRelationshipState(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.byCharacterId)) {
    return false;
  }

  return Object.values(value.byCharacterId).every(
    (entry) =>
      isRecord(entry) &&
      typeof entry.friendshipPoints === 'number' &&
      entry.friendshipPoints >= 0 &&
      isStringArray(entry.flags),
  );
}

function isQuestState(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.byQuestId)) {
    return false;
  }

  return Object.values(value.byQuestId).every((entry) => {
    if (!isRecord(entry)) {
      return false;
    }

    return (
      ['not-started', 'active', 'completed'].includes(String(entry.status)) &&
      (entry.currentStepId === null || typeof entry.currentStepId === 'string') &&
      (entry.completedAt === null || typeof entry.completedAt === 'string')
    );
  });
}

function isWorldState(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isRecordOf(value.flags, (entry) => typeof entry === 'boolean') &&
    isStringArray(value.discoveredZoneIds) &&
    isStringArray(value.changedObjectIds) &&
    isStringArray(value.uniqueDiscoveryIds)
  );
}

function isHomeWallStyleState(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.wallColourId === 'string' &&
    typeof value.wallpaperId === 'string'
  );
}

function isHomeStyleState(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.walls)) {
    return false;
  }

  return (
    isHomeWallStyleState(value.walls.back) &&
    isHomeWallStyleState(value.walls.left) &&
    isHomeWallStyleState(value.walls.right) &&
    isHomeWallStyleState(value.walls.front) &&
    typeof value.floorStyleId === 'string' &&
    isRecord(value.furnitureVariants) &&
    typeof value.furnitureVariants.bed === 'string' &&
    typeof value.furnitureVariants.sofa === 'string' &&
    typeof value.furnitureVariants.teaSet === 'string' &&
    typeof value.furnitureVariants.fireplace === 'string'
  );
}

function isHomeState(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isStringArray(value.ownedFurnitureIds) &&
    isRecordOf(value.furnitureBySlot, (entry) => typeof entry === 'string') &&
    isRecordOf(value.gardenFlags, (entry) => typeof entry === 'boolean') &&
    isStringArray(value.unlockedStyleIds) &&
    isHomeStyleState(value.style)
  );
}

function isActivityState(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.racesById)) {
    return false;
  }

  const validRaces = Object.values(value.racesById).every(
    (entry) =>
      isRecord(entry) &&
      (entry.bestTimeMs === null ||
        (typeof entry.bestTimeMs === 'number' && entry.bestTimeMs >= 0)) &&
      isStringArray(entry.ribbonIds),
  );

  return (
    validRaces &&
    isRecordOf(value.miniGameRecords, (entry) => typeof entry === 'number' && entry >= 0) &&
    (value.starlightArcade === undefined ||
      (isRecord(value.starlightArcade) &&
        (value.starlightArcade.crossingCleared === undefined ||
          (typeof value.starlightArcade.crossingCleared === 'number' &&
            Number.isSafeInteger(value.starlightArcade.crossingCleared) &&
            value.starlightArcade.crossingCleared >= 0 &&
            value.starlightArcade.crossingCleared <= 10)) &&
        typeof value.starlightArcade.tickets === 'number' &&
        Number.isSafeInteger(value.starlightArcade.tickets) &&
        value.starlightArcade.tickets >= 0 &&
        (value.starlightArcade.golf === undefined ||
          validGolfReceipt(value.starlightArcade.golf)) &&
        (value.starlightArcade.rounds === undefined ||
          isRecordOf(
            value.starlightArcade.rounds,
            (round) =>
              isRecord(round) &&
              typeof round.id === 'number' &&
              Number.isSafeInteger(round.id) &&
              round.id > 0 &&
              (round.level === undefined ||
                (typeof round.level === 'number' &&
                  Number.isSafeInteger(round.level) &&
                  round.level >= 1 &&
                  round.level <= 10)) &&
              typeof round.settled === 'boolean',
          )))) &&
    (value.crystalarium === undefined ||
      value.crystalarium === null ||
      isCrystalariumFullState(value.crystalarium) ||
      isCrystalariumChamberState(value.crystalarium) ||
      isCrystalariumPotionState(value.crystalarium))
  );
}

function isShopState(value: unknown): boolean {
  if (
    !isRecord(value) ||
    !Number.isInteger(value.morningSerial) ||
    Number(value.morningSerial) < 0 ||
    !isRecord(value.byShopId)
  ) {
    return false;
  }

  return Object.values(value.byShopId).every(
    (entry) =>
      isRecord(entry) &&
      Number.isInteger(entry.restockSerial) &&
      Number(entry.restockSerial) >= 0 &&
      isRecordOf(
        entry.remainingByItemId,
        (remaining) => Number.isInteger(remaining) && Number(remaining) >= 0,
      ),
  );
}

function isStoryReadingState(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.preferences) || !isRecord(value.byStoryId)) {
    return false;
  }

  const preferencesValid =
    typeof value.preferences.fontSize === 'number' &&
    Number.isFinite(value.preferences.fontSize) &&
    typeof value.preferences.lineHeight === 'number' &&
    Number.isFinite(value.preferences.lineHeight) &&
    (value.preferences.coverStyle === undefined ||
      value.preferences.coverStyle === 'classic' ||
      value.preferences.coverStyle === 'modern') &&
    (value.preferences.illustrationSetByStoryEditionKey === undefined ||
      isRecordOf(
        value.preferences.illustrationSetByStoryEditionKey,
        (entry) => typeof entry === 'string',
      ));
  if (!preferencesValid) {
    return false;
  }

  return Object.values(value.byStoryId).every(
    (entry) =>
      isRecord(entry) &&
      typeof entry.chapterId === 'string' &&
      typeof entry.blockId === 'string' &&
      typeof entry.blockProgress === 'number' &&
      entry.blockProgress >= 0 &&
      entry.blockProgress <= 1 &&
      typeof entry.chapterPercentComplete === 'number' &&
      entry.chapterPercentComplete >= 0 &&
      entry.chapterPercentComplete <= 100 &&
      typeof entry.percentComplete === 'number' &&
      entry.percentComplete >= 0 &&
      entry.percentComplete <= 100 &&
      typeof entry.completed === 'boolean' &&
      typeof entry.lastReadAt === 'string',
  );
}

function isCollectionState(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  return isStringArray(value.discoveryIds) && isStringArray(value.memoryIds);
}

export function isSaveGame(value: unknown): value is SaveGame {
  if (!isRecord(value)) {
    return false;
  }

  return (
    value.schemaVersion === CURRENT_SAVE_SCHEMA_VERSION &&
    typeof value.createdAt === 'string' &&
    typeof value.lastSavedAt === 'string' &&
    isPlayerProfile(value.profile) &&
    isInventoryState(value.inventory) &&
    isRelationshipState(value.relationships) &&
    isQuestState(value.quests) &&
    isWorldState(value.world) &&
    isHomeState(value.home) &&
    isActivityState(value.activities) &&
    isCollectionState(value.collections) &&
    isShopState(value.shops) &&
    isStoryReadingState(value.storyReading)
  );
}

function validGolfReceipt(v: unknown) {
  if (
    !isRecord(v) ||
    typeof v.players !== 'number' ||
    !Number.isInteger(v.players) ||
    v.players < 1 ||
    v.players > 10
  )
    return false;
  const limit = v.players === 1 ? Number.MAX_SAFE_INTEGER : 8;
  return (
    typeof v.id === 'number' &&
    Number.isSafeInteger(v.id) &&
    v.id > 0 &&
    typeof v.closed === 'boolean' &&
    Array.isArray(v.results) &&
    v.results.length <= 6 * v.players &&
    (v.closed || v.results.length < 6 * v.players) &&
    v.results.every((n) => Number.isSafeInteger(n) && n > 0 && n <= limit)
  );
}
