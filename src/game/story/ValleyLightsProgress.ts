import { LUMA_COMPANION_HATCHED_FLAG, PIP_STRANGE_EGG_FOUND_FLAG } from '../../content/r4EggArc';
import {
  LUMI_CHARACTER_ID,
  LUMI_INTRO_RELATIONSHIP_FLAG,
  STARWELL_REVEALED_FLAG,
} from '../../content/r5LumiWoodsStory';
import { CRYSTAL_GROTTO_GLOWING_FLAG } from '../../content/r6CrystalBrookDepthContent';
import {
  FERN_FIREFLY_WAY_QUEST_ID,
  FIREFLY_GROVE_LIT_FLAG,
} from '../../content/r6WhisperingWoodsDepthContent';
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
  'Look for a green glimmer below Moonlit Point at Starlight Beach. Choose Look closely.',
  'Show the shell-glimmer to Coral at Shell Cove. Choose Ask Coral.',
  'Take Coral’s clue to Lumi by the Starwell in Whispering Woods. Choose Ask Lumi.',
  'Compare the glimmer with the reflection in the Starwell.',
  'Tell Coral what the Starwell showed you at Shell Cove. Choose Tell Coral.',
] as const;

export function getShorePrerequisiteHint(save: SaveGame): string | null {
  if (save.quests.byQuestId[CORAL_SHELL_STORIES_QUEST_ID]?.status !== 'completed') {
    return 'Visit Coral’s shell table at Shell Cove on Starlight Beach. Help her finish the three-shell story.';
  }
  if (!save.world.flags[STARWELL_REVEALED_FLAG]) {
    return 'Follow Lumi’s lights in Whispering Woods to find the Starwell.';
  }
  if (
    !save.relationships.byCharacterId[LUMI_CHARACTER_ID]?.flags.includes(
      LUMI_INTRO_RELATIONSHIP_FLAG,
    )
  ) {
    return 'Talk to Lumi in Whispering Woods and finish the whole conversation about the Starwell.';
  }
  return null;
}

export function getShoreClue(save: SaveGame): string {
  const progress = save.quests.byQuestId[LIGHT_FOUND_SEA_QUEST_ID];
  if (progress?.status !== 'active') {
    const prerequisite = getShorePrerequisiteHint(save);
    if (prerequisite) return prerequisite;
  }
  return (
    SHORE_CLUES.find(
      (_, index) => getQuestStepId(LIGHT_FOUND_SEA_QUEST_ID, index) === progress?.currentStepId,
    ) ?? SHORE_CLUES[0]
  );
}

export function getFernNextHint(save: SaveGame): string {
  const step = save.quests.byQuestId[FERN_FIREFLY_WAY_QUEST_ID]?.currentStepId;
  if (step === getQuestStepId(FERN_FIREFLY_WAY_QUEST_ID, 3)) {
    return 'Follow the Patient light trail at Lantern Clearing, just west of Firefly Grove.';
  }
  if (step === getQuestStepId(FERN_FIREFLY_WAY_QUEST_ID, 4)) {
    return 'Enter Firefly Grove and touch the bark of the Ancient Friendly Tree.';
  }
  if (step === getQuestStepId(FERN_FIREFLY_WAY_QUEST_ID, 5)) {
    return 'Inside Firefly Grove, find the lantern plant and choose Watch the lights.';
  }
  return 'Talk to Fern at Lantern Clearing in Whispering Woods to start Fireflies Know the Way.';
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
    return { chapter: 3, hint: getFernNextHint(save) };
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
