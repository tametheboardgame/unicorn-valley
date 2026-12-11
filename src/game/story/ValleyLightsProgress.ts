import { LUMA_COMPANION_HATCHED_FLAG, PIP_STRANGE_EGG_FOUND_FLAG } from '../../content/r4EggArc';
import { STARWELL_REVEALED_FLAG } from '../../content/r5LumiWoodsStory';
import { CRYSTAL_GROTTO_GLOWING_FLAG } from '../../content/r6CrystalBrookDepthContent';
import {
  HOLLOW_TREE_HEART_DISCOVERY_ID,
  PIP_HOLLOW_TREE_QUEST_ID,
} from '../../content/r6GladeHomeContent';
import { FIREFLY_GROVE_LIT_FLAG } from '../../content/r6WhisperingWoodsDepthContent';
import { LIGHT_FOUND_SEA_QUEST_ID } from '../../content/r65CrossRegionFollowUp';
import { CORAL_SHELL_STORIES_QUEST_ID } from '../../content/r65StarlightBeach';
import { getQuestStepId } from '../quests/QuestEngine';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';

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
  const { flags, uniqueDiscoveryIds } = save.world;
  if (flags[VALLEY_LIGHTS_FINISHED_FLAG]) {
    return {
      chapter: 5,
      hint: 'The lantern at home still carries the lights you brought together.',
    };
  }
  if (!flags[PIP_STRANGE_EGG_FOUND_FLAG] && !flags[LUMA_COMPANION_HATCHED_FLAG]) {
    return { chapter: 0, hint: 'Meet Pip in Moonflower Glade and follow the trail to the egg.' };
  }
  if (
    !save.collections.discoveryIds.includes(HOLLOW_TREE_HEART_DISCOVERY_ID) &&
    !uniqueDiscoveryIds.includes(HOLLOW_TREE_HEART_DISCOVERY_ID)
  ) {
    const step = save.quests.byQuestId[PIP_HOLLOW_TREE_QUEST_ID]?.currentStepId;
    const hint =
      step === getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 2)
        ? 'Go to Moonflower Bridge and choose Listen.'
        : step === getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 3) ||
            step === getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 5)
          ? 'Return to the Hollow Tree, enter the Nook and reach for the glow.'
          : 'Inspect the carved spirals on the Hollow Tree by the Sunbeam Village sign.';
    return { chapter: 1, hint };
  }
  if (!flags[CRYSTAL_GROTTO_GLOWING_FLAG]) {
    return {
      chapter: 2,
      hint: 'Meet Pip just inside Sunbeam Village, then find Echo in Crystal Brook and finish the Crystal Song.',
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
