import { expect, type Page, test } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import {
  PIP_STRANGE_EGG_QUEST_ID,
  PIP_STRANGE_EGG_FOUND_FLAG,
  LUMA_COMPANION_HATCHED_FLAG,
} from '../../src/content/r4EggArc';
import {
  PIP_INTRO_APPEARED_FLAG,
  PIP_WELCOME_COMPLETE_FLAG,
  FIRST_DISCOVERY_ID,
} from '../../src/game/intro/PipIntro';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../src/content/r6GladeHomeContent';
import {
  ECHO_CRYSTAL_SONG_QUEST_ID,
  CRYSTAL_GROTTO_GLOWING_FLAG,
} from '../../src/content/r6CrystalBrookDepthContent';
import {
  FERN_FIREFLY_WAY_QUEST_ID,
  FIREFLY_GROVE_LIT_FLAG,
} from '../../src/content/r6WhisperingWoodsDepthContent';
import {
  STARWELL_REVEALED_FLAG,
  LUMI_CHARACTER_ID,
  LUMI_INTRO_RELATIONSHIP_FLAG,
} from '../../src/content/r5LumiWoodsStory';
import { CORAL_SHELL_STORIES_QUEST_ID } from '../../src/content/r65StarlightBeach';
import { LIGHT_FOUND_SEA_QUEST_ID } from '../../src/content/r65CrossRegionFollowUp';
import { getQuestStepId } from '../../src/game/quests/QuestEngine';
import { SUNBEAM_VILLAGE_LAYOUT } from '../../src/game/world/SunbeamVillageLayout';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import {
  expectStoryRepairVoice,
  expectStoryRepairVoiceStopped,
  traceStoryRepairVoice,
} from '../support/storyRepairVoice';

const ROUTES = [
  {
    label: 'ValleyLightsProgress.SHORE_CLUES[0]',
    text: 'Look for a green glimmer below Moonlit Point at Starlight Beach. Choose Look closely.',
    scenario: 'shore',
    index: 0,
  },
  {
    label: 'ValleyLightsProgress.SHORE_CLUES[1]',
    text: 'Show the shell-glimmer to Coral at Shell Cove. Choose Ask Coral.',
    scenario: 'shore',
    index: 1,
  },
  {
    label: 'ValleyLightsProgress.SHORE_CLUES[2]',
    text: 'Take Coral’s clue to Lumi by the Starwell in Whispering Woods. Choose Ask Lumi.',
    scenario: 'shore',
    index: 2,
  },
  {
    label: 'ValleyLightsProgress.SHORE_CLUES[3]',
    text: 'Compare the glimmer with the reflection in the Starwell.',
    scenario: 'shore',
    index: 3,
  },
  {
    label: 'ValleyLightsProgress.SHORE_CLUES[4]',
    text: 'Tell Coral what the Starwell showed you at Shell Cove. Choose Tell Coral.',
    scenario: 'shore',
    index: 4,
  },
  {
    label: 'ValleyLightsProgress.getShorePrerequisiteHint',
    text: 'Visit Coral’s shell table at Shell Cove on Starlight Beach. Help her finish the three-shell story.',
    scenario: 'prerequisite',
    index: 0,
  },
  {
    label: 'ValleyLightsProgress.getShorePrerequisiteHint',
    text: 'Follow Lumi’s lights in Whispering Woods to find the Starwell.',
    scenario: 'prerequisite',
    index: 1,
  },
  {
    label: 'ValleyLightsProgress.getShorePrerequisiteHint',
    text: 'Talk to Lumi in Whispering Woods and finish the whole conversation about the Starwell.',
    scenario: 'prerequisite',
    index: 2,
  },
  {
    label: 'ValleyLightsProgress.getFernNextHint',
    text: 'Follow the Patient light trail at Lantern Clearing, just west of Firefly Grove.',
    scenario: 'fern',
    index: 0,
  },
  {
    label: 'ValleyLightsProgress.getFernNextHint',
    text: 'Enter Firefly Grove and touch the bark of the Ancient Friendly Tree.',
    scenario: 'fern',
    index: 1,
  },
  {
    label: 'ValleyLightsProgress.getFernNextHint',
    text: 'Inside Firefly Grove, find the lantern plant and choose Watch the lights.',
    scenario: 'fern',
    index: 2,
  },
  {
    label: 'ValleyLightsProgress.getFernNextHint',
    text: 'Talk to Fern at Lantern Clearing in Whispering Woods to start Fireflies Know the Way.',
    scenario: 'fern',
    index: 3,
  },
  {
    label: 'ValleyLightsProgress legacy hatched-save chapter 2 fallback',
    text: 'Find Echo in Crystal Brook and finish the Crystal Song.',
    scenario: 'legacy-no-grotto',
    index: 0,
  },
  {
    label: 'PipEggArc.getValleyLightsEggClue via SunbeamVillageScene',
    text: 'Go inside the Crystal Grotto in Crystal Brook. Make your first Crystalarium offering at the table, then play the song with Echo.',
    scenario: 'opening-offering',
    index: 0,
  },
] as const;

function completed(save: SaveGame, id: `quest:${string}`) {
  save.quests.byQuestId[id] = {
    status: 'completed',
    currentStepId: null,
    completedAt: save.lastSavedAt,
  };
}

function active(save: SaveGame, id: `quest:${string}`, index: number) {
  save.quests.byQuestId[id] = {
    status: 'active',
    currentStepId: getQuestStepId(id, index),
    completedAt: null,
  };
}

function fixture(route: (typeof ROUTES)[number]): SaveGame {
  const save = createDefaultSave();
  save.profile.name = 'Returning story explorer';
  save.world.flags[PIP_INTRO_APPEARED_FLAG] = true;
  save.world.flags[PIP_WELCOME_COMPLETE_FLAG] = true;
  save.world.flags[PIP_STRANGE_EGG_FOUND_FLAG] = true;
  save.collections.discoveryIds.push(FIRST_DISCOVERY_ID, HOLLOW_TREE_HEART_DISCOVERY_ID);
  completed(save, PIP_STRANGE_EGG_QUEST_ID);
  if (route.scenario === 'opening-offering') {
    active(save, ECHO_CRYSTAL_SONG_QUEST_ID, 1);
    return save;
  }
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  if (route.scenario === 'legacy-no-grotto') return save;
  save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = true;
  if (route.scenario === 'fern') {
    // getFernNextHint source order: trail, tree, heart, initial conversation.
    if (route.index <= 2) active(save, FERN_FIREFLY_WAY_QUEST_ID, route.index + 3);
    return save;
  }
  save.world.flags[FIREFLY_GROVE_LIT_FLAG] = true;
  if (route.scenario === 'prerequisite' && route.index === 0) return save;
  completed(save, CORAL_SHELL_STORIES_QUEST_ID);
  if (route.scenario === 'prerequisite' && route.index === 1) return save;
  save.world.flags[STARWELL_REVEALED_FLAG] = true;
  if (route.scenario === 'prerequisite') return save;
  save.relationships.byCharacterId[LUMI_CHARACTER_ID] = {
    friendshipPoints: 8,
    flags: [LUMI_INTRO_RELATIONSHIP_FLAG],
  };
  if (route.index > 0) active(save, LIGHT_FOUND_SEA_QUEST_ID, route.index);
  return save;
}

async function visibleText(page: Page, scene: string, name: string) {
  return (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === scene)
    ?.objects.find((object) => object.name === name && object.visible)?.text;
}

for (const route of ROUTES) {
  test(`Story voice Pip actual Talk: ${route.label} ${route.index}`, async ({ page }) => {
    await traceStoryRepairVoice(page);
    await page.addInitScript(
      ({ key, value }) => {
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, JSON.stringify(value));
          localStorage.setItem(`${key}.schema.${value.schemaVersion}`, JSON.stringify(value));
        }
      },
      { key: SAVE_STORAGE_KEY, value: fixture(route) },
    );
    await page.goto('/?diagnostics=1');
    await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
    const scene =
      route.scenario === 'opening-offering' ? 'SunbeamVillageScene' : 'MoonflowerGladeScene';
    await startScene(page, scene);
    await waitForNamedObject(page, scene, 'world-player-unicorn');
    const a = SUNBEAM_VILLAGE_LAYOUT.entrances.moonflowerGlade.approach;
    const point =
      route.scenario === 'opening-offering' ? { x: a.x + 135, y: a.y - 32 } : { x: 970, y: 900 };
    await setArcadeSpritePosition(page, scene, 'world-player-unicorn', point.x, point.y);
    await expect.poll(() => visibleText(page, scene, 'exploration-tablet-hint')).toBe('Pip');
    await expect
      .poll(() => visibleText(page, scene, 'exploration-interaction-prompt-label'))
      .toBe('Talk');
    await page.keyboard.press('KeyE', { delay: 120 });
    await expect.poll(() => visibleText(page, scene, 'dialogue-production-body')).toBe(route.text);
    const path = await expectStoryRepairVoice(page, 'character:pip', route.text);
    await clickNamedObject(page, scene, 'dialogue-production-continue');
    await expect.poll(() => visibleText(page, scene, 'dialogue-production-body')).toBeUndefined();
    await expectStoryRepairVoiceStopped(page, path);
  });
}
