import { critterDiscoveries, critterQuests } from './valleyCritters';
import { ContentRegistry } from './ContentRegistry';
import { COTTAGE_STARTER_DECORATIONS } from './cottageStarterDecorations';
import {
  CHARACTERS,
  DIALOGUES,
  DISCOVERIES,
  ITEMS,
  PLACEHOLDER_CONTENT,
  QUESTS,
} from './placeholderContent';
import { R2_CHARACTERS } from './r2Characters';
import { R2_DIALOGUES } from './r2Dialogues';
import { R2_ITEMS } from './r2Items';
import { R2_QUESTS } from './r2Quests';
import { R3_CHARACTERS, R3_DISCOVERIES, R3_ITEMS } from './r3Content';
import { R3_DIALOGUES } from './r3Dialogues';
import { R3_QUESTS } from './r3Quests';
import { R4_DIALOGUE_VARIANT_SETS } from './r4DialogueVariants';
import { R4_DIALOGUES } from './r4Dialogues';
import { R4_EGG_CHARACTERS, R4_EGG_DISCOVERIES, R4_EGG_QUESTS } from './r4EggArc';
import { R4_FRIEND_VISIT_DIALOGUES } from './r4FriendVisitDialogues';
import {
  R4_PEBBLE_CHARACTERS,
  R4_PEBBLE_DIALOGUES,
  R4_PEBBLE_DISCOVERIES,
  R4_PEBBLE_ITEMS,
  R4_PEBBLE_QUESTS,
} from './r4PebbleStory';
import {
  R4_PICNIC_CHARACTERS,
  R4_PICNIC_DIALOGUES,
  R4_PICNIC_DIALOGUE_VARIANT_SETS,
  R4_PICNIC_QUESTS,
} from './r4PicnicEvent';
import { R4_SECRET_DISCOVERIES } from './r4Secrets';
import { R4_SHOP_ITEMS } from './r4ShopContent';
import { R5_CRYSTAL_BROOK_DISCOVERIES, R5_CRYSTAL_BROOK_ITEMS } from './r5CrystalBrook';
import {
  R5_CRYSTAL_BROOK_STORY_CHARACTERS,
  R5_CRYSTAL_BROOK_STORY_DIALOGUES,
  R5_CRYSTAL_BROOK_STORY_DISCOVERIES,
  R5_CRYSTAL_BROOK_STORY_ITEMS,
  R5_CRYSTAL_BROOK_STORY_QUESTS,
} from './r5CrystalBrookStory';
import { R5_FIREFLY_LANTERN_DISCOVERIES } from './r5FireflyLantern';
import { R5_LUMI_CHARACTERS, R5_LUMI_DIALOGUES, R5_LUMI_DISCOVERIES } from './r5LumiWoodsStory';
import { R5_RACE_DISCOVERIES, R5_RACE_ITEMS } from './r5RaceContent';
import { R5_WEATHER_DISCOVERIES } from './r5Weather';
import { R5_WHISPERING_WOODS_DISCOVERIES } from './r5WhisperingWoods';
import {
  R65_CROSS_REGION_FOLLOW_UP_DISCOVERIES,
  R65_CROSS_REGION_FOLLOW_UP_ITEMS,
  R65_CROSS_REGION_FOLLOW_UP_QUESTS,
} from './r65CrossRegionFollowUp';
import { R65_RACE_EXPANSION_DISCOVERIES, R65_RACE_EXPANSION_ITEMS } from './r65RaceExpansion';
import { R65_REPEATABLE_ACTIVITY_DISCOVERIES } from './r65RepeatableActivities';
import {
  R65_STARLIGHT_BEACH_CHARACTERS,
  R65_STARLIGHT_BEACH_DISCOVERIES,
  R65_STARLIGHT_BEACH_ITEMS,
  R65_STARLIGHT_BEACH_QUESTS,
} from './r65StarlightBeach';
import {
  R6_CRYSTAL_BROOK_DEPTH_DISCOVERIES,
  R6_CRYSTAL_BROOK_DEPTH_ITEMS,
  R6_CRYSTAL_BROOK_DEPTH_QUESTS,
} from './r6CrystalBrookDepthContent';
import {
  R6_EXISTING_VALLEY_QUEST_CHARACTERS,
  R6_EXISTING_VALLEY_QUEST_DISCOVERIES,
  R6_EXISTING_VALLEY_QUEST_ITEMS,
  R6_EXISTING_VALLEY_QUESTS,
} from './r6ExistingValleyQuestPack';
import {
  R6_GLADE_HOME_DISCOVERIES,
  R6_GLADE_HOME_ITEMS,
  R6_GLADE_HOME_QUESTS,
} from './r6GladeHomeContent';
import {
  R6_MEADOW_RUN_DISCOVERIES,
  R6_MEADOW_RUN_ITEMS,
  R6_MEADOW_RUN_QUESTS,
} from './r6MeadowRunContent';
import {
  R6_VILLAGE_CHARACTERS,
  R6_VILLAGE_DISCOVERIES,
  R6_VILLAGE_ITEMS,
  R6_VILLAGE_QUESTS,
} from './r6VillageContent';
import {
  R6_WHISPERING_WOODS_DEPTH_DISCOVERIES,
  R6_WHISPERING_WOODS_DEPTH_ITEMS,
  R6_WHISPERING_WOODS_DEPTH_QUESTS,
} from './r6WhisperingWoodsDepthContent';
import type {
  CharacterDefinition,
  CharacterId,
  DialogueDefinition,
  DialogueId,
  DialogueVariantSet,
  DialogueVariantSetId,
  DiscoveryDefinition,
  DiscoveryId,
  ItemDefinition,
  ItemId,
  QuestDefinition,
  QuestId,
} from './contentTypes';
import { assertValidContent } from './validateContent';
import { CHAMPIONSHIP_VILLAGE_SHOP_ITEMS } from './championshipVillageShops';
import { STARLIGHT_ARCADE_PRIZES } from './starlightArcadePrizes';
import { STARLIGHT_VENDING_ITEMS } from './starlightArcadeVending';

const ALL_ITEMS = [
  ...ITEMS,
  ...COTTAGE_STARTER_DECORATIONS,
  ...R2_ITEMS,
  ...R3_ITEMS,
  ...R4_SHOP_ITEMS,
  ...R4_PEBBLE_ITEMS,
  ...R5_CRYSTAL_BROOK_ITEMS,
  ...R5_CRYSTAL_BROOK_STORY_ITEMS,
  ...R5_RACE_ITEMS,
  ...R6_VILLAGE_ITEMS,
  ...R6_GLADE_HOME_ITEMS,
  ...R6_MEADOW_RUN_ITEMS,
  ...R6_CRYSTAL_BROOK_DEPTH_ITEMS,
  ...R6_WHISPERING_WOODS_DEPTH_ITEMS,
  ...R6_EXISTING_VALLEY_QUEST_ITEMS,
  ...R65_STARLIGHT_BEACH_ITEMS,
  ...R65_RACE_EXPANSION_ITEMS,
  ...CHAMPIONSHIP_VILLAGE_SHOP_ITEMS,
  ...STARLIGHT_ARCADE_PRIZES,
  ...STARLIGHT_VENDING_ITEMS,
  ...R65_CROSS_REGION_FOLLOW_UP_ITEMS,
] satisfies readonly ItemDefinition[];
const ALL_CHARACTERS = [
  ...CHARACTERS,
  ...R2_CHARACTERS,
  ...R3_CHARACTERS,
  ...R4_EGG_CHARACTERS,
  ...R4_PICNIC_CHARACTERS,
  ...R4_PEBBLE_CHARACTERS,
  ...R5_CRYSTAL_BROOK_STORY_CHARACTERS,
  ...R5_LUMI_CHARACTERS,
  ...R6_VILLAGE_CHARACTERS,
  ...R6_EXISTING_VALLEY_QUEST_CHARACTERS,
  ...R65_STARLIGHT_BEACH_CHARACTERS,
] satisfies readonly CharacterDefinition[];
const ALL_QUESTS = [
  ...QUESTS,
  ...R2_QUESTS,
  ...R3_QUESTS,
  ...R4_EGG_QUESTS,
  ...R4_PICNIC_QUESTS,
  ...R4_PEBBLE_QUESTS,
  ...R5_CRYSTAL_BROOK_STORY_QUESTS,
  ...R6_VILLAGE_QUESTS,
  ...R6_GLADE_HOME_QUESTS,
  ...R6_MEADOW_RUN_QUESTS,
  ...R6_CRYSTAL_BROOK_DEPTH_QUESTS,
  ...R6_WHISPERING_WOODS_DEPTH_QUESTS,
  ...R6_EXISTING_VALLEY_QUESTS,
  ...R65_STARLIGHT_BEACH_QUESTS,
  ...R65_CROSS_REGION_FOLLOW_UP_QUESTS,
  ...critterQuests,
] satisfies readonly QuestDefinition[];
const ALL_DISCOVERIES = [
  ...DISCOVERIES,
  ...R3_DISCOVERIES,
  ...R4_EGG_DISCOVERIES,
  ...R4_SECRET_DISCOVERIES,
  ...R4_PEBBLE_DISCOVERIES,
  ...R5_CRYSTAL_BROOK_DISCOVERIES,
  ...R5_CRYSTAL_BROOK_STORY_DISCOVERIES,
  ...R5_WHISPERING_WOODS_DISCOVERIES,
  ...R5_LUMI_DISCOVERIES,
  ...R5_WEATHER_DISCOVERIES,
  ...R5_RACE_DISCOVERIES,
  ...R5_FIREFLY_LANTERN_DISCOVERIES,
  ...R6_VILLAGE_DISCOVERIES,
  ...R6_GLADE_HOME_DISCOVERIES,
  ...R6_MEADOW_RUN_DISCOVERIES,
  ...R6_CRYSTAL_BROOK_DEPTH_DISCOVERIES,
  ...R6_WHISPERING_WOODS_DEPTH_DISCOVERIES,
  ...R6_EXISTING_VALLEY_QUEST_DISCOVERIES,
  ...R65_STARLIGHT_BEACH_DISCOVERIES,
  ...R65_RACE_EXPANSION_DISCOVERIES,
  ...R65_CROSS_REGION_FOLLOW_UP_DISCOVERIES,
  ...R65_REPEATABLE_ACTIVITY_DISCOVERIES,
  ...critterDiscoveries,
] satisfies readonly DiscoveryDefinition[];
const ALL_DIALOGUES = [
  ...DIALOGUES,
  ...R2_DIALOGUES,
  ...R3_DIALOGUES,
  ...R4_DIALOGUES,
  ...R4_FRIEND_VISIT_DIALOGUES,
  ...R4_PICNIC_DIALOGUES,
  ...R4_PEBBLE_DIALOGUES,
  ...R5_CRYSTAL_BROOK_STORY_DIALOGUES,
  ...R5_LUMI_DIALOGUES,
] satisfies readonly DialogueDefinition[];
const ALL_DIALOGUE_VARIANT_SETS = [
  ...R4_DIALOGUE_VARIANT_SETS,
  ...R4_PICNIC_DIALOGUE_VARIANT_SETS,
] satisfies readonly DialogueVariantSet[];

assertValidContent({
  ...PLACEHOLDER_CONTENT,
  items: ALL_ITEMS,
  characters: ALL_CHARACTERS,
  quests: ALL_QUESTS,
  discoveries: ALL_DISCOVERIES,
  dialogues: ALL_DIALOGUES,
  dialogueVariantSets: ALL_DIALOGUE_VARIANT_SETS,
});

export const itemRegistry = new ContentRegistry<ItemId, ItemDefinition>('item', ALL_ITEMS);
export const characterRegistry = new ContentRegistry<CharacterId, CharacterDefinition>(
  'character',
  ALL_CHARACTERS,
);
export const questRegistry = new ContentRegistry<QuestId, QuestDefinition>('quest', ALL_QUESTS);
export const discoveryRegistry = new ContentRegistry<DiscoveryId, DiscoveryDefinition>(
  'discovery',
  ALL_DISCOVERIES,
);
export const dialogueRegistry = new ContentRegistry<DialogueId, DialogueDefinition>(
  'dialogue',
  ALL_DIALOGUES,
);
export const dialogueVariantSetRegistry = new ContentRegistry<
  DialogueVariantSetId,
  DialogueVariantSet
>('dialogue variant set', ALL_DIALOGUE_VARIANT_SETS);
