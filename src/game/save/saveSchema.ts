import type { CrystalariumChamberState } from '../minigames/crystalarium/CrystalariumChamberRules';
import type { CrystalariumFullState } from '../minigames/crystalarium/CrystalariumFullRules';
import type { CrystalariumQueueState } from '../minigames/crystalarium/CrystalariumMultiOrderRules';
import type { CrystalariumPotionState } from '../minigames/crystalarium/CrystalariumPotionRules';

export const CURRENT_SAVE_SCHEMA_VERSION = 13;
export const SAVE_STORAGE_KEY = 'unicorn-valley.save';
export const DEFAULT_START_LOCATION_ID = 'moonflower-cottage';
export const NEW_GAME_START_LOCATION_ID = 'location:moonflower-glade';

export interface PlayerProfile {
  name: string | null;
  appearance: Record<string, string>;
  currentLocationId: string;
  unlockedAbilityIds: string[];
  unicart?: { paint: string; accessory: string };
}

export interface InventoryState {
  itemQuantities: Record<string, number>;
  ownedCosmeticIds: string[];
  ownedDecorationIds: string[];
  specialItemIds: string[];
}

export interface RelationshipProgress {
  friendshipPoints: number;
  flags: string[];
}

export interface RelationshipState {
  byCharacterId: Record<string, RelationshipProgress>;
}

export type QuestStatus = 'not-started' | 'active' | 'completed';

export interface QuestProgress {
  status: QuestStatus;
  currentStepId: string | null;
  completedAt: string | null;
}

export interface QuestState {
  byQuestId: Record<string, QuestProgress>;
}

export interface WorldState {
  flags: Record<string, boolean>;
  discoveredZoneIds: string[];
  changedObjectIds: string[];
  uniqueDiscoveryIds: string[];
}

export type CottageWallKey = 'back' | 'left' | 'right' | 'front';
export type CottageFurnitureStyleKey = 'bed' | 'sofa' | 'teaSet' | 'fireplace';

export interface HomeWallStyleState {
  wallColourId: string;
  wallpaperId: string;
}

export interface HomeStyleState {
  walls: Record<CottageWallKey, HomeWallStyleState>;
  floorStyleId: string;
  furnitureVariants: Record<CottageFurnitureStyleKey, string>;
}

export interface HomeState {
  ownedFurnitureIds: string[];
  furnitureBySlot: Record<string, string>;
  gardenFlags: Record<string, boolean>;
  unlockedStyleIds: string[];
  style: HomeStyleState;
}

export interface RaceRecord {
  bestTimeMs: number | null;
  ribbonIds: string[];
}

export interface GolfReceipt {
  id: number;
  players: number;
  results: number[];
  closed: boolean;
}
export interface StarlightArcadeProgress {
  golf?: GolfReceipt;
  crossingCleared?: number;
  tickets: number;
  rounds?: Partial<
    Record<
      | 'pearl-pitch'
      | 'starlight-reels'
      | 'starlight-reels-medium'
      | 'starlight-reels-hard'
      | 'cloud-claw'
      | 'pier-puck'
      | 'tidepool-billiards'
      | 'critter-crossing'
      | 'pier-pulse'
      | 'lantern-darts'
      | 'moonlight-maze',
      { id: number; settled: boolean; level?: number }
    >
  >;
}

export interface ActivityState {
  racesById: Record<string, RaceRecord>;
  miniGameRecords: Record<string, number>;
  starlightArcade?: StarlightArcadeProgress;
  crystalarium?:
    | CrystalariumFullState
    | CrystalariumQueueState
    | CrystalariumChamberState
    | CrystalariumPotionState
    | null;
}

export interface CollectionState {
  discoveryIds: string[];
  memoryIds: string[];
}

export interface ShopStockRecord {
  restockSerial: number;
  remainingByItemId: Record<string, number>;
}

export interface ShopState {
  morningSerial: number;
  byShopId: Record<string, ShopStockRecord>;
}

export interface ReaderPreferencesState {
  fontSize: number;
  lineHeight: number;
  coverStyle?: 'classic' | 'modern';
  illustrationSetByStoryEditionKey?: Record<string, string>;
}

export interface StoryReadingProgress {
  chapterId: string;
  blockId: string;
  blockProgress: number;
  chapterPercentComplete: number;
  percentComplete: number;
  completed: boolean;
  lastReadAt: string;
}

export interface StoryReadingState {
  preferences: ReaderPreferencesState;
  byStoryId: Record<string, StoryReadingProgress>;
}

export interface SaveGame {
  schemaVersion: number;
  createdAt: string;
  lastSavedAt: string;
  profile: PlayerProfile;
  inventory: InventoryState;
  relationships: RelationshipState;
  quests: QuestState;
  world: WorldState;
  home: HomeState;
  activities: ActivityState;
  collections: CollectionState;
  shops: ShopState;
  storyReading: StoryReadingState;
}
