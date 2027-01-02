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
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { CRYSTAL_BROOK_RIPPLE_OVERLOOK } from '../../src/game/world/CrystalBrookMap';
import {
  PEBBLE_COLLECTION_INTRO,
  RIPPLE_SHELL_INTRO,
} from '../../src/game/story/SidequestGuidance';
import {
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';

async function boot(page: Page, route: string) {
  const save = createDefaultSave();
  save.profile.name = 'Sidequest Explorer';
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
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

async function interact(page: Page, scene: string, x: number, y: number, label: string) {
  await waitForNamedObject(page, scene, 'world-player-unicorn');
  await setArcadeSpritePosition(page, scene, 'world-player-unicorn', x, y);
  await expect
    .poll(() => visibleText(page, scene, 'exploration-interaction-prompt-label'))
    .toBe(label);
  await page.keyboard.press('KeyE');
}

async function advanceDialogue(page: Page, scene: string, firstLine?: string) {
  const body = () => visibleText(page, scene, 'dialogue-production-body');
  if (firstLine) await expect.poll(body).toBe(firstLine);
  else await expect.poll(body).not.toBe('');
  for (let i = 0; i < 5; i += 1) {
    const line = await body();
    if (!line) return;
    await page.keyboard.press('KeyE');
    await expect.poll(body).not.toBe(line);
  }
  expect(await body()).toBe('');
}

test('Pebble actual three glints, hand-in and repaired flag persist across reload', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const village = 'SunbeamVillageScene';
  await boot(page, 'village');
  await interact(page, village, 2220, 1200, 'Talk');
  await advanceDialogue(page, village, PEBBLE_COLLECTION_INTRO);
  await expect
    .poll(async () => (await saved(page)).quests.byQuestId[PEBBLE_COLLECTION_QUEST_ID]?.status)
    .toBe('active');
  const scenes = ['MoonflowerGladeScene', village, 'RainbowMeadowScene'];
  for (const [index, piece] of R4_PEBBLE_SECRET_DEFINITIONS.entries()) {
    const scene = scenes[index];
    await startScene(page, scene);
    await interact(page, scene, piece.position.x, piece.position.y, 'Pick up');
    await expect
      .poll(async () => (await saved(page)).inventory.itemQuantities[PEBBLE_PIECE_ITEM_IDS[index]])
      .toBe(1);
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
  await advanceDialogue(page, brook, RIPPLE_SHELL_INTRO);
  const spots = [
    { id: 'shell-reed-bank', x: 1980, y: 630 },
    { id: 'shell-lower-pool', x: 2790, y: 1510 },
  ];
  for (const [index, spot] of spots.entries()) {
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
