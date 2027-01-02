import {
  DUNE_WIND_MARKER_DISCOVERY_ID,
  MOONLIT_BREEZE_DISCOVERY_ID,
  SKIPPER_CHARACTER_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
} from '../../content/r65StarlightBeach';
import { getQuestStepId, type QuestEngine } from '../quests/QuestEngine';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';

export const SKIPPER_WIND_LINES = {
  intro:
    'Help me test a shoreline route! First listen to the striped wind marker in Star Dunes, then feel the breeze at Moonlit Point. Bring both clues back to me to open Shoreline Surge.',
  first:
    '0 of 2 wind clues. Listen to the striped marker high in Star Dunes. It tells you which way the sea breeze is blowing.',
  second:
    '1 of 2 wind clues. Follow the sea breeze south to Moonlit Point and feel where the two breezes cross.',
  return: '2 of 2 wind clues! Bring them back to me or my route sketch in Star Dunes.',
  complete:
    'Shoreline Surge is ready! Your two clues gave us a safe shoreline route. Enter the Starlight Beach Cup clubhouse beside Star Dunes to start the race. Your route card is in your bag.',
  followup: 'Shoreline Surge is ready! Enter the Starlight Beach Cup clubhouse beside Star Dunes.',
} as const;

function hasDiscovery(save: SaveGame, id: string): boolean {
  return save.collections.discoveryIds.includes(id) || save.world.uniqueDiscoveryIds.includes(id);
}

export function getSkipperWindGuidance(save: SaveGame): string {
  const status = save.quests.byQuestId[SKIPPER_FOLLOW_THE_WIND_QUEST_ID]?.status;
  if (status === 'completed') return SKIPPER_WIND_LINES.followup;
  if (status !== 'active') return SKIPPER_WIND_LINES.intro;
  if (!hasDiscovery(save, DUNE_WIND_MARKER_DISCOVERY_ID)) return SKIPPER_WIND_LINES.first;
  if (!hasDiscovery(save, MOONLIT_BREEZE_DISCOVERY_ID)) return SKIPPER_WIND_LINES.second;
  return SKIPPER_WIND_LINES.return;
}

/** The moving resident and the existing route-sketch interaction share one quest
 * owner; quest flags, real discoveries, rewards and saved step IDs are unchanged. */
export function talkToSkipperWind(saveService: SaveService, quests: QuestEngine): string {
  const questId = SKIPPER_FOLLOW_THE_WIND_QUEST_ID;
  const progress = quests.getProgress(questId);
  if (
    progress.status === 'not-started' ||
    (progress.status === 'active' && progress.currentStepId === getQuestStepId(questId, 0))
  ) {
    if (progress.status === 'not-started') quests.startQuest(questId);
    quests.notifyCharacterTalked(SKIPPER_CHARACTER_ID);
    return SKIPPER_WIND_LINES.intro;
  }
  if (progress.status === 'active' && progress.currentStepId === getQuestStepId(questId, 4)) {
    quests.notifyCharacterTalked(SKIPPER_CHARACTER_ID);
    if (quests.getProgress(questId).status === 'completed') return SKIPPER_WIND_LINES.complete;
  }
  return getSkipperWindGuidance(saveService.load() ?? saveService.createNewGame());
}
