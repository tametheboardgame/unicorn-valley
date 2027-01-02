import { expect, type Page, test } from '@playwright/test';
import {
  PEBBLE_COLLECTION_QUEST_ID,
  PEBBLE_DISPLAY_REWARD_ITEM_ID,
  PEBBLE_FOUNTAIN_REPAIRED_FLAG,
  PEBBLE_PIECE_ITEM_IDS,
  R4_PEBBLE_SECRET_DEFINITIONS,
} from '../../src/content/r4PebbleStory';
import { SINGING_SHELL_ITEM_ID } from '../../src/content/r5CrystalBrook';
import {
  BROOK_PRISM_MOBILE_ITEM_ID,
  RIPPLE_BROOK_QUEST_ID,
} from '../../src/content/r5CrystalBrookStory';
import {
  TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID,
  TANSY_MAP_QUEST_ID,
  TANSY_MAP_RESTORED_FLAG,
  TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID,
  TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID,
} from '../../src/content/r6VillageContent';
import {
  BEACH_RACE_ROUTE_READY_FLAG,
  DUNE_WIND_MARKER_DISCOVERY_ID,
  MOONLIT_BREEZE_DISCOVERY_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
  STAR_KITE_ROUTE_CARD_ITEM_ID,
} from '../../src/content/r65StarlightBeach';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import {
  PEBBLE_COLLECTION_INTRO,
  PEBBLE_COLLECTION_HINTS,
  RIPPLE_SHELL_INTRO,
  RIPPLE_SHELL_HINTS,
  TANSY_MAP_HINTS,
} from '../../src/game/story/SidequestGuidance';
import { SKIPPER_WIND_LINES } from '../../src/game/story/SkipperWindStory';
import { CRYSTAL_BROOK_RIPPLE_OVERLOOK } from '../../src/game/world/CrystalBrookMap';
import { SUNBEAM_VILLAGE_LAYOUT } from '../../src/game/world/SunbeamVillageLayout';
import { getVillageInteriorAnchor } from '../../src/game/world/VillageInteriorMap';
import {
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

async function boot(page: Page, route: string) {
  await traceStoryRepairVoice(page);
  const save = createDefaultSave();
  save.profile.name = 'Sidequest Explorer';
  // A returning explorer has completed the unrelated first-run Pip tutorial.
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  save.world.flags['flag:atmosphere-time-manual-morning'] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(value));
        localStorage.setItem(`${key}.schema.${value.schemaVersion}`, JSON.stringify(value));
      }
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto(`/?scene=${route}&diagnostics=1`);
}

async function saved(page: Page): Promise<SaveGame> {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}') as SaveGame,
    SAVE_STORAGE_KEY,
  );
}

async function visibleText(page: Page, scene: string, name: string) {
  return (
    (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === scene)
      ?.objects.find((o) => o.name === name && o.visible)?.text ?? ''
  );
}

async function interact(
  page: Page,
  scene: string,
  x: number,
  y: number,
  label: string,
  target?: string,
) {
  await waitForNamedObject(page, scene, 'world-player-unicorn');
  await setArcadeSpritePosition(page, scene, 'world-player-unicorn', x, y);
  await expect
    .poll(() => visibleText(page, scene, 'exploration-interaction-prompt-label'))
    .toBe(label);
  if (target)
    await expect.poll(() => visibleText(page, scene, 'exploration-tablet-hint')).toBe(target);
  await page.keyboard.press('KeyE');
}

async function advanceDialogue(
  page: Page,
  scene: string,
  firstLine?: string,
  repairSpeaker?: string,
) {
  const body = () => visibleText(page, scene, 'dialogue-production-body');
  if (firstLine) await expect.poll(body).toBe(firstLine);
  else await expect.poll(body).not.toBe('');
  const voicePath =
    repairSpeaker && firstLine
      ? await expectStoryRepairVoice(page, repairSpeaker, firstLine)
      : null;
  for (let i = 0; i < 5; i += 1) {
    const line = await body();
    if (!line) {
      await expectStoryRepairVoiceStopped(page, voicePath);
      return;
    }
    await page.keyboard.press('KeyE');
    await expect.poll(body).not.toBe(line);
  }
  expect(await body()).toBe('');
  await expectStoryRepairVoiceStopped(page, voicePath);
}

test('Pebble actual three glints, hand-in and repaired flag persist across reload', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const village = 'SunbeamVillageScene';
  await boot(page, 'village');
  await interact(page, village, 2220, 1200, 'Talk');
  await advanceDialogue(page, village, PEBBLE_COLLECTION_INTRO, 'character:pebble');
  await expect
    .poll(async () => (await saved(page)).quests.byQuestId[PEBBLE_COLLECTION_QUEST_ID]?.status)
    .toBe('active');
  const scenes = ['MoonflowerGladeScene', village, 'RainbowMeadowScene'];
  for (const [index, piece] of R4_PEBBLE_SECRET_DEFINITIONS.entries()) {
    const scene = scenes[index];
    await startScene(page, scene);
    await waitForNamedObject(page, scene, 'world-player-unicorn');
    await setArcadeSpritePosition(
      page,
      scene,
      'world-player-unicorn',
      piece.position.x,
      piece.position.y,
    );
    await expect.poll(() => visibleText(page, scene, 'exploration-tablet-hint')).toBe(piece.label);
    await expect
      .poll(() => visibleText(page, scene, 'exploration-interaction-prompt-label'))
      .toBe('Pick up');
    // Hold a genuine E press across a rendered frame, as in the existing race
    // route test, rather than assuming a one-frame down/up is sampled.
    await page.keyboard.down('KeyE');
    try {
      await expect
        .poll(
          async () => (await saved(page)).inventory.itemQuantities[PEBBLE_PIECE_ITEM_IDS[index]],
        )
        .toBe(1);
    } finally {
      await page.keyboard.up('KeyE');
    }
  }
  await startScene(page, village);
  await interact(page, village, 2220, 1200, 'Talk');
  await advanceDialogue(page, village);
  await expect
    .poll(async () => (await saved(page)).world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG])
    .toBe(true);
  await page.reload();
  await expect
    .poll(async () => (await saved(page)).quests.byQuestId[PEBBLE_COLLECTION_QUEST_ID]?.status)
    .toBe('completed');
  expect((await saved(page)).inventory.itemQuantities[PEBBLE_DISPLAY_REWARD_ITEM_ID]).toBe(1);
});

test('Ripple visible real shell approach, hand-in and pre-owned save survive re-entry', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const brook = 'CrystalBrookScene';
  await boot(page, 'brook');
  const { x, y } = CRYSTAL_BROOK_RIPPLE_OVERLOOK;
  await interact(page, brook, x, y, 'Talk');
  await advanceDialogue(page, brook, RIPPLE_SHELL_INTRO, 'character:ripple');
  const spots = [
    { id: 'shell-reed-bank', x: 1980, y: 630 },
    { id: 'shell-lower-pool', x: 2790, y: 1510 },
  ];
  for (const [index, spot] of spots.entries()) {
    if (index === 1) {
      await interact(page, brook, x, y, 'Talk');
      await advanceDialogue(page, brook, RIPPLE_SHELL_HINTS.lowerPool, 'character:ripple');
    }
    await waitForNamedObject(page, brook, `crystal-brook:treasure:${spot.id}`);
    await setArcadeSpritePosition(page, brook, 'world-player-unicorn', spot.x, spot.y + 110);
    expect((await saved(page)).inventory.itemQuantities[SINGING_SHELL_ITEM_ID] ?? 0).toBe(index);
    await page.keyboard.down('ArrowUp');
    try {
      await expect
        .poll(async () => (await saved(page)).inventory.itemQuantities[SINGING_SHELL_ITEM_ID], {
          timeout: 5000,
        })
        .toBe(index + 1);
    } finally {
      await page.keyboard.up('ArrowUp');
    }
  }
  await page.reload();
  await waitForNamedObject(page, brook, 'world-player-unicorn');
  expect((await saved(page)).inventory.itemQuantities[SINGING_SHELL_ITEM_ID]).toBe(2);
  await interact(page, brook, x, y, 'Talk');
  await advanceDialogue(page, brook);
  await expect
    .poll(async () => (await saved(page)).quests.byQuestId[RIPPLE_BROOK_QUEST_ID]?.status)
    .toBe('completed');
  expect((await saved(page)).inventory.itemQuantities[BROOK_PRISM_MOBILE_ITEM_ID]).toBe(1);
});

async function talkResident(page: Page, scene: string, id: string, line: string) {
  const name = `supporting-resident:resident:${id}`;
  const speaker = id === 'tansy' ? 'Tansy' : 'Skipper';
  await waitForNamedObject(page, scene, name);
  // Follow the actual moving resident; never inject a quest transition.
  // The NPC can move outside the prompt radius between a diagnostic
  // round-trip and a keyboard press, so re-approach if it does.
  let shown = '';
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.waitForFunction(
      ({ sceneKey, residentName }) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: {
              namedVisibleObjectPositions(
                sceneKey: string,
                objectName: string,
              ): { x: number; y: number }[];
              setArcadeSpritePosition(
                sceneKey: string,
                objectName: string,
                x: number,
                y: number,
              ): void;
            };
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const position = api?.namedVisibleObjectPositions(sceneKey, residentName)[0];
        if (!position) return false;
        api?.setArcadeSpritePosition(
          sceneKey,
          'world-player-unicorn',
          position.x + 20,
          position.y + 25,
        );
        return true;
      },
      { sceneKey: scene, residentName: name },
    );
    await expect.poll(() => visibleText(page, scene, 'exploration-tablet-hint')).toBe(speaker);
    await page.keyboard.press('KeyE');
    try {
      await expect
        .poll(
          async () => {
            shown = await visibleText(page, scene, 'dialogue-production-body');
            return shown;
          },
          { timeout: 1500 },
        )
        .not.toBe('');
      break;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
  expect(shown).toBe(line);
  const fresh =
    ((Object.values(TANSY_MAP_HINTS) as readonly string[]).includes(line) &&
      line !== TANSY_MAP_HINTS.complete) ||
    ((Object.values(SKIPPER_WIND_LINES) as readonly string[]).includes(line) &&
      line !== SKIPPER_WIND_LINES.followup);
  await advanceDialogue(page, scene, line, fresh ? `resident:${id}` : undefined);
}

test('Tansy actual notice, bakery recipe and sundial interactions repair map', async ({ page }) => {
  test.setTimeout(90_000);
  const village = 'SunbeamVillageScene';
  const bakery = 'VillageInteriorScene';
  await boot(page, 'village');
  await talkResident(page, village, 'tansy', TANSY_MAP_HINTS.notice);
  const sundial = SUNBEAM_VILLAGE_LAYOUT.villageLife.sundial;
  // Reading the wrong clue must not silently mark the quest complete.
  await interact(page, village, sundial.x, sundial.y, 'Inspect');
  expect((await saved(page)).collections.discoveryIds).not.toContain(
    TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID,
  );
  const notice = SUNBEAM_VILLAGE_LAYOUT.villageLife.noticeBoard;
  await interact(page, village, notice.x, notice.y, 'Read');
  await expect
    .poll(async () => (await saved(page)).collections.discoveryIds)
    .toContain(TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID);
  await expect
    .poll(async () => (await getDiagnosticSnapshot(page)).activeScenes)
    .toContain('VillageNoticeBoardScene');
  await page.keyboard.press('Escape');
  await expect
    .poll(async () => (await getDiagnosticSnapshot(page)).activeScenes)
    .not.toContain('VillageNoticeBoardScene');
  await talkResident(page, village, 'tansy', TANSY_MAP_HINTS.bakery);
  await startScene(page, bakery, { interiorId: 'bakery' });
  const recipes = getVillageInteriorAnchor('bakery', 'primary-feature').approach;
  await interact(page, bakery, recipes.x, recipes.y, 'Search');
  await expect
    .poll(async () => (await saved(page)).collections.discoveryIds)
    .toContain(TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID);
  await startScene(page, village);
  await talkResident(page, village, 'tansy', TANSY_MAP_HINTS.sundial);
  await interact(page, village, sundial.x, sundial.y, 'Inspect');
  await expect
    .poll(async () => (await saved(page)).collections.discoveryIds)
    .toContain(TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID);
  await talkResident(page, village, 'tansy', TANSY_MAP_HINTS.complete);
  await expect
    .poll(async () => (await saved(page)).world.flags[TANSY_MAP_RESTORED_FLAG])
    .toBe(true);
  await page.reload();
  expect((await saved(page)).quests.byQuestId[TANSY_MAP_QUEST_ID]?.status).toBe('completed');
});

test('Skipper real resident gives the job, two wind clue actions give route, real NPC hand-in', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const beach = 'StarlightBeachScene';
  await boot(page, 'beach');
  await talkResident(page, beach, 'skipper', SKIPPER_WIND_LINES.intro);
  await talkResident(page, beach, 'skipper', SKIPPER_WIND_LINES.first);
  await interact(page, beach, 2760, 920, 'Listen');
  await expect
    .poll(async () => (await saved(page)).collections.discoveryIds)
    .toContain(DUNE_WIND_MARKER_DISCOVERY_ID);
  await talkResident(page, beach, 'skipper', SKIPPER_WIND_LINES.second);
  await interact(page, beach, 3110, 1610, 'Feel');
  await expect
    .poll(async () => (await saved(page)).collections.discoveryIds)
    .toContain(MOONLIT_BREEZE_DISCOVERY_ID);
  expect((await saved(page)).world.flags[BEACH_RACE_ROUTE_READY_FLAG]).not.toBe(true);
  await talkResident(page, beach, 'skipper', SKIPPER_WIND_LINES.complete);
  await expect
    .poll(async () => (await saved(page)).world.flags[BEACH_RACE_ROUTE_READY_FLAG])
    .toBe(true);
  await page.reload();
  expect((await saved(page)).quests.byQuestId[SKIPPER_FOLLOW_THE_WIND_QUEST_ID]?.status).toBe(
    'completed',
  );
  expect((await saved(page)).inventory.itemQuantities[STAR_KITE_ROUTE_CARD_ITEM_ID]).toBe(1);
});
