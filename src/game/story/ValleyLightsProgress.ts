import { LUMA_COMPANION_HATCHED_FLAG, PIP_STRANGE_EGG_FOUND_FLAG } from '../../content/r4EggArc';
import { STARWELL_REVEALED_FLAG } from '../../content/r5LumiWoodsStory';
import { CRYSTAL_GROTTO_GLOWING_FLAG } from '../../content/r6CrystalBrookDepthContent';
import { FIREFLY_GROVE_LIT_FLAG } from '../../content/r6WhisperingWoodsDepthContent';
import { LIGHT_FOUND_SEA_QUEST_ID } from '../../content/r65CrossRegionFollowUp';
import { CORAL_SHELL_STORIES_QUEST_ID } from '../../content/r65StarlightBeach';
import { getGrottoGateAccess } from '../minigames/crystalarium/CrystalariumGrottoGate';
import { getQuestStepId } from '../quests/QuestEngine';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';

import {
  getHollowTreeClue,
  getPipEggStage,
  getValleyLightsEggClue,
  hasHollowTreeLight,
} from './PipEggArc';

export const VALLEY_LIGHTS_FINISHED_FLAG = 'flag:valley-lights-home';

const SHORE_CLUES = [
  'Look for a green glimmer below Moonlit Point at Starlight Beach.',
  'Show the shell-glimmer to Coral at Shell Cove.',
  'Take Coral’s clue to Lumi by the Starwell in Whispering Woods.',
  'Compare the glimmer with the reflection in the Starwell.',
  'Tell Coral what the Starwell showed you.',
] as const;

function getShoreClue(save: SaveGame): string {
  if (save.quests.byQuestId[CORAL_SHELL_STORIES_QUEST_ID]?.status !== 'completed') {
    return 'Help Coral with the shell stories at Shell Cove on Starlight Beach.';
  }
  if (!save.world.flags[STARWELL_REVEALED_FLAG]) {
    return 'Follow Lumi’s lights in Whispering Woods to find the Starwell.';
  }
  const step = save.quests.byQuestId[LIGHT_FOUND_SEA_QUEST_ID]?.currentStepId;
  return (
    SHORE_CLUES.find((_, index) => getQuestStepId(LIGHT_FOUND_SEA_QUEST_ID, index) === step) ??
    SHORE_CLUES[0]
  );
}

export function getValleyLightsProgress(save: SaveGame) {
  const { flags } = save.world;
  if (flags[VALLEY_LIGHTS_FINISHED_FLAG]) {
    return {
      chapter: 5,
      hint: 'The lantern at home still carries the lights you brought together.',
    };
  }
  if (!flags[PIP_STRANGE_EGG_FOUND_FLAG] && !flags[LUMA_COMPANION_HATCHED_FLAG]) {
    return { chapter: 0, hint: 'Meet Pip in Moonflower Glade and follow the trail to the egg.' };
  }
  if (!hasHollowTreeLight(save)) return { chapter: 1, hint: getHollowTreeClue(save) };
  if (!flags[CRYSTAL_GROTTO_GLOWING_FLAG]) {
    return {
      chapter: 2,
      hint:
        getValleyLightsEggClue(save) ?? 'Find Echo in Crystal Brook and finish the Crystal Song.',
    };
  }
  if (!flags[LUMA_COMPANION_HATCHED_FLAG]) {
    return { chapter: 2, hint: 'Return to the Cottage to check the egg in its nest.' };
  }
  if (!flags[FIREFLY_GROVE_LIT_FLAG]) {
    return { chapter: 3, hint: 'Ask Fern about the lights in Whispering Woods.' };
  }
  if (save.quests.byQuestId[LIGHT_FOUND_SEA_QUEST_ID]?.status !== 'completed') {
    return { chapter: 4, hint: getShoreClue(save) };
  }
  return {
    chapter: 4,
    hint: 'Go to Moonflower Cottage. Pip is waiting by the lantern.',
    homeReady: true,
  };
}

export function getHollowTreeReturnClue(save: SaveGame): string {
  if (getPipEggStage(save) === 'warm' && !getGrottoGateAccess(save).unlocked) {
    return 'Follow the Sunbeam Village sign. Pip is waiting beside the entrance path.';
  }
  return getValleyLightsProgress(save).hint;
}

export function finishValleyLights(saveService: SaveService): boolean {
  const save = saveService.load();
  if (!save || !getValleyLightsProgress(save).homeReady) return false;
  saveService.save({
    ...save,
    world: {
      ...save.world,
      flags: { ...save.world.flags, [VALLEY_LIGHTS_FINISHED_FLAG]: true },
    },
  });
  return true;
}
