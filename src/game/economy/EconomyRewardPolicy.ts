import { FIREFLY_LANTERN_KEEPER_DISCOVERY_ID } from '../../content/r5FireflyLantern';
import { LIGHT_FOUND_SEA_QUEST_ID } from '../../content/r65CrossRegionFollowUp';
import {
  CORAL_BEACHCOMBING_FIRST_COMPLETION_MEMORY,
  MAPLE_BAKING_FIRST_COMPLETION_MEMORY,
} from '../../content/r65RepeatableActivities';
import {
  CORAL_SHELL_STORIES_QUEST_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
} from '../../content/r65StarlightBeach';
import { ECHO_CRYSTAL_SONG_QUEST_ID } from '../../content/r6CrystalBrookDepthContent';
import {
  NOVA_NO_FINISH_LINE_QUEST_ID,
  PEBBLE_ODD_STONE_QUEST_ID,
  WILLOW_AFTER_DARK_QUEST_ID,
} from '../../content/r6ExistingValleyQuestPack';
import { PIP_HOLLOW_TREE_QUEST_ID } from '../../content/r6GladeHomeContent';
import { BREEZE_WINDMILL_QUEST_ID } from '../../content/r6MeadowRunContent';
import { MAPLE_CAKE_QUEST_ID, TANSY_MAP_QUEST_ID } from '../../content/r6VillageContent';
import { FERN_FIREFLY_WAY_QUEST_ID } from '../../content/r6WhisperingWoodsDepthContent';
import type { SaveGame } from '../save/saveSchema';

export type EconomyRewardSource = 'quest' | 'discovery' | 'activity';

export interface EconomyRewardDefinition {
  id: string;
  source: EconomyRewardSource;
  amount: number;
  label: string;
  isEarned: (save: SaveGame) => boolean;
}

export const ECONOMY_REWARD_MEMORY_PREFIX = 'memory:economy-reward:';

export const ECONOMY_BALANCE_BANDS = {
  earlyPurchase: 2,
  standardPurchase: 4,
  aspirationalPurchase: 6,
  questReward: 2,
  firstActivityReward: 2,
} as const;

const SUBSTANTIVE_QUEST_REWARDS = [
  ['quest:willows-moonflowers', "Willow's Moonflowers"],
  ['quest:nova-first-race', "Nova's First Race"],
  ['quest:pips-strange-egg', "Pip's Strange Egg"],
  ['quest:marigold-picnic', "Marigold's Picnic Problem"],
  ['quest:pebble-curious-pieces', "Pebble's Peculiar Pieces"],
  ['quest:ripple-brook-song', "Ripple's Brook Song"],
  [TANSY_MAP_QUEST_ID, 'Tansy and the Lost Map Corners'],
  [MAPLE_CAKE_QUEST_ID, 'Maple and the Wobbly Cake Plan'],
  [PIP_HOLLOW_TREE_QUEST_ID, 'Pip and the Hollow Tree Whispers'],
  [BREEZE_WINDMILL_QUEST_ID, 'Breeze and the View From Up There'],
  [ECHO_CRYSTAL_SONG_QUEST_ID, 'Echo and the Crystal Song'],
  [FERN_FIREFLY_WAY_QUEST_ID, 'Fern: Fireflies Know the Way'],
  [WILLOW_AFTER_DARK_QUEST_ID, 'Willow and the Moonflowers After Dark'],
  [NOVA_NO_FINISH_LINE_QUEST_ID, 'Nova, Clover and a Race With No Finish Line'],
  [PEBBLE_ODD_STONE_QUEST_ID, 'Pebble and the Stone That Does Not Match'],
  [CORAL_SHELL_STORIES_QUEST_ID, 'Coral and the Shells With Stories'],
  [SKIPPER_FOLLOW_THE_WIND_QUEST_ID, 'Skipper and Follow the Wind'],
  [LIGHT_FOUND_SEA_QUEST_ID, 'Lumi, Coral and the Light That Found the Sea'],
] as const;

const DISCOVERY_MILESTONES = [
  { count: 5, amount: 1 },
  { count: 10, amount: 1 },
  { count: 20, amount: 2 },
  { count: 30, amount: 2 },
] as const;

function questCompleted(save: SaveGame, questId: string): boolean {
  return save.quests.byQuestId[questId]?.status === 'completed';
}

function uniqueDiscoveryCount(save: SaveGame): number {
  return new Set([...save.collections.discoveryIds, ...save.world.uniqueDiscoveryIds]).size;
}

export const CORAL_FIRST_PAGE_REWARD: EconomyRewardDefinition = {
  id: 'activity:coral-beachcombing:first-complete',
  source: 'activity',
  amount: ECONOMY_BALANCE_BANDS.firstActivityReward,
  label: "Coral's beachcombing first notebook page",
  isEarned: (save) =>
    save.collections.memoryIds.includes(CORAL_BEACHCOMBING_FIRST_COMPLETION_MEMORY),
};

export const R6_ECONOMY_REWARD_DEFINITIONS: readonly EconomyRewardDefinition[] = [
  ...SUBSTANTIVE_QUEST_REWARDS.map(
    ([questId, label]): EconomyRewardDefinition => ({
      id: `completed:${questId}`,
      source: 'quest',
      amount: ECONOMY_BALANCE_BANDS.questReward,
      label,
      isEarned: (save) => questCompleted(save, questId),
    }),
  ),
  ...DISCOVERY_MILESTONES.map(
    ({ count, amount }): EconomyRewardDefinition => ({
      id: `discovery-milestone:${count}`,
      source: 'discovery',
      amount,
      label: `${count} discoveries`,
      isEarned: (save) => uniqueDiscoveryCount(save) >= count,
    }),
  ),
  {
    id: 'activity:firefly-lantern:first-complete',
    source: 'activity',
    amount: ECONOMY_BALANCE_BANDS.firstActivityReward,
    label: 'Firefly Lantern first complete glow',
    isEarned: (save) =>
      save.collections.discoveryIds.includes(FIREFLY_LANTERN_KEEPER_DISCOVERY_ID) ||
      save.world.uniqueDiscoveryIds.includes(FIREFLY_LANTERN_KEEPER_DISCOVERY_ID),
  },
  {
    id: 'activity:maple-baking:first-complete',
    source: 'activity',
    amount: ECONOMY_BALANCE_BANDS.firstActivityReward,
    label: "Maple's baking table first cake",
    isEarned: (save) => save.collections.memoryIds.includes(MAPLE_BAKING_FIRST_COMPLETION_MEMORY),
  },
  CORAL_FIRST_PAGE_REWARD,
];

export function getEconomyRewardMemoryId(rewardId: string): string {
  return `${ECONOMY_REWARD_MEMORY_PREFIX}${rewardId}`;
}

export function isEconomyRewardClaimed(save: SaveGame, rewardId: string): boolean {
  return save.collections.memoryIds.includes(getEconomyRewardMemoryId(rewardId));
}
