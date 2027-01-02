import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { NOVA_FIRST_RACE_QUEST_ID, SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../src/content/r3Quests';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../src/content/r3RaceIds';
import {
  LUMA_COMPANION_HATCHED_FLAG,
  PIP_STRANGE_EGG_FOUND_FLAG,
  PIP_STRANGE_EGG_QUEST_ID,
} from '../../src/content/r4EggArc';
import {
  CRYSTAL_GROTTO_GLOWING_FLAG,
  ECHO_CRYSTAL_SONG_QUEST_ID,
} from '../../src/content/r6CrystalBrookDepthContent';
import {
  CLOVER_CHARACTER_ID,
  NO_FINISH_POND_TURN_DISCOVERY_ID,
  NOVA_NO_FINISH_LINE_QUEST_ID,
} from '../../src/content/r6ExistingValleyQuestPack';
import {
  HOLLOW_TREE_HEART_DISCOVERY_ID,
  PIP_HOLLOW_TREE_QUEST_ID,
} from '../../src/content/r6GladeHomeContent';
import { FIREFLY_GROVE_LIT_FLAG } from '../../src/content/r6WhisperingWoodsDepthContent';
import { getQuestStepId } from '../../src/game/quests/QuestEngine';
import { applyRaceResultToSave } from '../../src/game/racing/RaceResults';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { getValleyLightsProgress } from '../../src/game/story/ValleyLightsProgress';
import { movePlayer } from '../support/starlightWorld';

const ACCESSIBILITY_KEY = 'unicorn-valley:accessibility-settings:v1';
const AUDIO_KEY = 'unicorn-valley:audio-settings:v1';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
  interactive: boolean;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight: number;
}

interface DiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: Array<{
    key: string;
    objects: DiagnosticObject[];
  }>;
}

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expected) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(expected) === true;
  }, sceneKey);
}

async function waitForSceneGone(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expected) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(expected) === false;
  }, sceneKey);
}

async function waitForObject(page: Page, sceneKey: string, objectName: string): Promise<void> {
  await page.waitForFunction(
    ({ expectedScene, expectedName }) => {
      const diagnostics = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return (
        diagnostics
          ?.snapshot()
          .scenes.find(({ key }) => key === expectedScene)
          ?.objects.some(({ name }) => name === expectedName) === true
      );
    },
    { expectedScene: sceneKey, expectedName: objectName },
  );
}

async function waitForInteractiveObject(
  page: Page,
  sceneKey: string,
  objectName: string,
): Promise<void> {
  await page.waitForFunction(
    ({ expectedScene, expectedName }) => {
      const diagnostics = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return (
        diagnostics
          ?.snapshot()
          .scenes.find(({ key }) => key === expectedScene)
          ?.objects.some(
            ({ name, visible, interactive }) => name === expectedName && visible && interactive,
          ) === true
      );
    },
    { expectedScene: sceneKey, expectedName: objectName },
  );
}

async function tapObject(page: Page, sceneKey: string, objectName: string): Promise<void> {
  const current = await snapshot(page);
  const target = current.scenes
    .find((scene) => scene.key === sceneKey)
    ?.objects.find((object) => object.name === objectName && object.visible && object.interactive);
  if (!target) {
    throw new Error(`Missing interactive ${sceneKey} object: ${objectName}`);
  }

  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (target.x / current.width) * bounds.width,
    bounds.y + (target.y / current.height) * bounds.height,
  );
}

async function tapTitleText(page: Page, text: string): Promise<void> {
  const current = await snapshot(page);
  const target = current.scenes
    .find((scene) => scene.key === 'TitleScene')
    ?.objects.find((object) => object.visible && object.interactive && object.text === text);
  if (!target) {
    throw new Error(`Missing interactive TitleScene text: ${text}`);
  }

  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (target.x / current.width) * bounds.width,
    bounds.y + (target.y / current.height) * bounds.height,
  );
}

function sceneText(current: DiagnosticSnapshot, sceneKey: string): string[] {
  return (
    current.scenes
      .find((scene) => scene.key === sceneKey)
      ?.objects.filter((object) => object.visible && object.text)
      .map((object) => object.text as string) ?? []
  );
}

test('title launches canonical settings with fullscreen and persistent accessibility choices', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await tapTitleText(page, 'Settings');
  await waitForScene(page, 'SettingsScene');
  await waitForObject(page, 'SettingsScene', 'settings-tab-world');

  let current = await snapshot(page);
  expect(current.activeScenes).not.toContain('TitleScene');
  expect(
    current.scenes
      .find((scene) => scene.key === 'TitleScene')
      ?.objects.some((object) => object.name === 'title-setting-fullscreen') ?? false,
  ).toBe(false);

  await tapObject(page, 'SettingsScene', 'settings-tab-accessibility');
  await tapObject(page, 'SettingsScene', 'settings-row-reduced-motion');
  await expect
    .poll(async () => sceneText(await snapshot(page), 'SettingsScene'))
    .toContain('Reduced motion: On');

  const storedAccessibility = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    ACCESSIBILITY_KEY,
  );
  expect(JSON.parse(storedAccessibility ?? '{}')).toMatchObject({ reducedMotion: true });

  await tapObject(page, 'SettingsScene', 'settings-tab-world');
  current = await snapshot(page);
  expect(
    sceneText(current, 'SettingsScene').some((value) => value.startsWith('Fullscreen: ')),
  ).toBe(true);

  await page.keyboard.press('Escape');
  await waitForScene(page, 'TitleScene');
  await page.reload();
  await waitForScene(page, 'TitleScene');
  await tapTitleText(page, 'Settings');
  await waitForScene(page, 'SettingsScene');
  await tapObject(page, 'SettingsScene', 'settings-tab-accessibility');
  expect(sceneText(await snapshot(page), 'SettingsScene')).toContain('Reduced motion: On');
});

test('exploration can pause into the full settings screen and return with persisted choices', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/?scene=glade&diagnostics=1');
  await waitForScene(page, 'MoonflowerGladeScene');
  await waitForInteractiveObject(
    page,
    'ExplorationHudOverlayScene',
    'exploration-hud-overlay-settings-nav-button',
  );
  await tapObject(
    page,
    'ExplorationHudOverlayScene',
    'exploration-hud-overlay-settings-nav-button',
  );
  await waitForScene(page, 'SettingsScene');

  let current = await snapshot(page);
  const settings = current.scenes.find((scene) => scene.key === 'SettingsScene');
  expect(settings).toBeTruthy();
  for (const name of ['settings-row-muted', 'settings-tab-music', 'settings-done']) {
    const target = settings?.objects.find((object) => object.name === name);
    expect(target?.interactive, `${name} should be interactive`).toBe(true);
    expect(target?.displayHeight ?? 0, `${name} should be child-sized`).toBeGreaterThanOrEqual(48);
  }

  await tapObject(page, 'SettingsScene', 'settings-tab-music');
  await tapObject(page, 'SettingsScene', 'settings-row-music');

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  current = await snapshot(page);
  let accessibility = current.scenes.find((scene) => scene.key === 'SettingsScene');
  const reducedMotion = accessibility?.objects.find(
    (object) => object.name === 'settings-row-reduced-motion',
  );
  expect(reducedMotion?.visible).toBe(true);
  expect(reducedMotion?.interactive).toBe(true);
  expect(reducedMotion?.displayHeight ?? 0).toBeGreaterThanOrEqual(48);

  await page.keyboard.press('ArrowDown');
  current = await snapshot(page);
  accessibility = current.scenes.find((scene) => scene.key === 'SettingsScene');
  const highVisibility = accessibility?.objects.find(
    (object) => object.name === 'settings-row-high-visibility',
  );
  expect(highVisibility?.visible).toBe(true);
  expect(highVisibility?.interactive).toBe(true);
  expect(highVisibility?.displayHeight ?? 0).toBeGreaterThanOrEqual(48);

  await page.keyboard.press('Enter');

  await expect
    .poll(async () => sceneText(await snapshot(page), 'SettingsScene'))
    .toContain('High visibility: On');

  const [storedAudio, storedAccessibility] = await page.evaluate(
    ([audioKey, accessibilityKey]) => [
      window.localStorage.getItem(audioKey),
      window.localStorage.getItem(accessibilityKey),
    ],
    [AUDIO_KEY, ACCESSIBILITY_KEY],
  );
  expect(JSON.parse(storedAudio ?? '{}')).toMatchObject({ musicEnabled: false });
  expect(JSON.parse(storedAccessibility ?? '{}')).toMatchObject({
    highVisibilityInteractions: true,
  });

  await page.keyboard.press('Escape');
  await waitForSceneGone(page, 'SettingsScene');
  await waitForScene(page, 'MoonflowerGladeScene');
  await page.reload();
  await waitForScene(page, 'MoonflowerGladeScene');
  await waitForInteractiveObject(
    page,
    'ExplorationHudOverlayScene',
    'exploration-hud-overlay-settings-nav-button',
  );
  await tapObject(
    page,
    'ExplorationHudOverlayScene',
    'exploration-hud-overlay-settings-nav-button',
  );
  await waitForScene(page, 'SettingsScene');

  await tapObject(page, 'SettingsScene', 'settings-tab-music');
  current = await snapshot(page);
  expect(sceneText(current, 'SettingsScene')).toContain('Music: Chosen track');
  await tapObject(page, 'SettingsScene', 'settings-tab-accessibility');
  current = await snapshot(page);
  expect(sceneText(current, 'SettingsScene')).toContain('High visibility: On');
});

// This journey opens Settings three times on two origins. Resolve the active
// scene, interactive control and rendered canvas bounds in one browser frame.
// Keep real mouse input and the same download, cancel, import and reload checks.
async function tapTransferControl(
  page: Page,
  key: 'TitleScene' | 'SettingsScene',
  control: string,
) {
  const position = await page.evaluate(
    ({ key, control }) =>
      new Promise<{ x: number; y: number }>((resolve) => {
        const locate = () => {
          const current = (
            window as typeof window & {
              __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
            }
          ).__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot();
          const target = current?.scenes
            .find((scene) => scene.key === key)
            ?.objects.find(
              (object) =>
                object.visible &&
                object.interactive &&
                (key === 'TitleScene' ? object.text === control : object.name === control),
            );
          const canvas = document.querySelector('canvas')?.getBoundingClientRect();
          if (
            !current?.activeScenes.includes(key) ||
            !target ||
            !canvas?.width ||
            !canvas.height ||
            !current.width ||
            !current.height
          ) {
            requestAnimationFrame(locate);
            return;
          }
          resolve({
            x: canvas.x + (target.x * canvas.width) / current.width,
            y: canvas.y + (target.y * canvas.height) / current.height,
          });
        };
        locate();
      }),
    { key, control },
  );
  await page.mouse.click(position.x, position.y);
}

async function openTransfer(page: Page) {
  await tapTransferControl(page, 'TitleScene', 'Settings');
  await tapTransferControl(page, 'SettingsScene', 'settings-tab-world');
  await tapTransferControl(page, 'SettingsScene', 'settings-row-transfer');
  await expect(page.getByRole('dialog', { name: 'Transfer adventure' })).toBeVisible();
}

test('transfer an adventure between origins with preview, cancellation and reload', async ({
  page,
}) => {
  const save = createDefaultSave();
  save.profile.name = 'Comet';
  save.profile.currentLocationId = 'location:starlight-beach';
  await page.addInitScript(
    ({ key, data }) => {
      if (location.hostname === '127.0.0.1') localStorage.setItem(key, data);
    },
    { key: SAVE_STORAGE_KEY, data: JSON.stringify(save) },
  );
  await page.goto('/?diagnostics=1');
  await openTransfer(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download adventure' }).click();
  const path = await (await download).path();
  await page.goto('http://localhost:4173/?diagnostics=1');
  await openTransfer(page);
  const chooser = page.getByLabel('Choose adventure file');
  await chooser.setInputFiles(path);
  await expect(page.getByRole('dialog')).toContainText('Comet');
  await expect(page.getByRole('dialog')).toContainText('Starlight Beach');
  await page.getByRole('button', { name: 'Cancel' }).click();
  const read = () => page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  expect(await read()).toBeNull();
  await tapTransferControl(page, 'SettingsScene', 'settings-row-transfer');
  await chooser.setInputFiles(path);
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Import adventure' }).click(),
  ]);
  await waitForScene(page, 'TitleScene');
  expect(JSON.parse((await read()) ?? '{}').profile).toMatchObject({
    name: 'Comet',
    currentLocationId: 'location:starlight-beach',
  });
  await openTransfer(page);
  await chooser.setInputFiles(path);
  await expect(page.getByRole('button', { name: 'Replace this adventure' })).toBeVisible();
});

// Disposable, partially progressed Adventure only: prior quest/race records are
// reconstructed with the production reward reducer; real player actions on the
// source origin advance the route and consume food before any file is exported.
// The two loopback hostnames have separate localStorage. Neither is a real save.
test('a progressed Adventure transfers across origins and Continues without duplicate rewards', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const origin = 'http://127.0.0.1:4173';
  const destination = 'http://localhost:4173';
  const meadow = 'RainbowMeadowScene';
  const time = '2026-12-31T10:00:00.000Z';
  let save = createDefaultSave(time);
  save.profile.name = 'Transfer rehearsal Comet';
  save.profile.currentLocationId = 'location:rainbow-meadow';
  save.world.discoveredZoneIds = [
    'location:moonflower-glade',
    'location:sunbeam-village',
    'location:rainbow-meadow',
    'location:crystal-brook',
    'location:whispering-woods',
  ];
  save.world.flags = {
    [PIP_STRANGE_EGG_FOUND_FLAG]: true,
    [LUMA_COMPANION_HATCHED_FLAG]: true,
    [CRYSTAL_GROTTO_GLOWING_FLAG]: true,
    [FIREFLY_GROVE_LIT_FLAG]: true,
    [SUNRISE_SPRINT_UNLOCKED_FLAG]: true,
    'flag:nova-first-race-won': true,
  };
  save.collections.discoveryIds.push(HOLLOW_TREE_HEART_DISCOVERY_ID);
  save.world.uniqueDiscoveryIds.push(HOLLOW_TREE_HEART_DISCOVERY_ID);
  for (const id of [
    PIP_STRANGE_EGG_QUEST_ID,
    PIP_HOLLOW_TREE_QUEST_ID,
    ECHO_CRYSTAL_SONG_QUEST_ID,
    NOVA_FIRST_RACE_QUEST_ID,
  ]) {
    save.quests.byQuestId[id] = { status: 'completed', currentStepId: null, completedAt: time };
  }
  save.quests.byQuestId[NOVA_NO_FINISH_LINE_QUEST_ID] = {
    status: 'active',
    currentStepId: getQuestStepId(NOVA_NO_FINISH_LINE_QUEST_ID, 1),
    completedAt: null,
  };
  save.relationships.byCharacterId['character:nova'] = { friendshipPoints: 8, flags: [] };
  save.relationships.byCharacterId[CLOVER_CHARACTER_ID] = { friendshipPoints: 3, flags: [] };
  for (const raceId of [NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID]) {
    save = applyRaceResultToSave(save, {
      raceId,
      finishTimeMs: 24_500,
      place: 1,
      participantCount: 4,
    }).save;
  }
  save.inventory.itemQuantities['item:berry-bun'] = 3;
  save.inventory.itemQuantities['currency:shimmer'] = 37;
  save.activities.starlightArcade = { tickets: 19 };
  expect(getValleyLightsProgress(save).chapter).toBe(4);
  const sourceSnapshot = () =>
    page.evaluate(
      ({ key }) => {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as SaveGame) : null;
      },
      { key: SAVE_STORAGE_KEY },
    );
  const readSave = async () => {
    const stored = await sourceSnapshot();
    if (!stored) throw new Error('Expected persisted disposable Adventure');
    return stored;
  };
  // Inject once into this freshly isolated test context, never on reload or destination.
  await page.goto(origin + '/?diagnostics=1');
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), {
    key: SAVE_STORAGE_KEY,
    value: save,
  });
  await page.reload();
  await tapTransferControl(page, 'TitleScene', 'Continue');
  await waitForScene(page, meadow);
  await waitForObject(page, meadow, 'world-player-unicorn');
  await waitForObject(page, meadow, 'luma-valley-companion');
  // Approach only is diagnostic; the normal native interaction advances the
  // actual Quest Engine + DiscoveryService and persists the new milestone.
  await movePlayer(page, meadow, 1770, 770);
  await waitForInteractiveObject(
    page,
    meadow,
    'interaction-direct-zone:interaction:quest-pack:no-finish-pond-turn',
  );
  await page.keyboard.press('KeyE', { delay: 120 });
  await expect
    .poll(
      async () => (await readSave()).quests.byQuestId[NOVA_NO_FINISH_LINE_QUEST_ID].currentStepId,
    )
    .toBe(getQuestStepId(NOVA_NO_FINISH_LINE_QUEST_ID, 2));
  expect((await readSave()).collections.discoveryIds).toContain(NO_FINISH_POND_TURN_DISCOVERY_ID);

  // Spend a food item by actual keyboard/Bag controls, not by mutating storage.
  await page.keyboard.press('KeyI', { delay: 120 });
  await waitForScene(page, 'InventoryScene');
  await waitForInteractiveObject(page, 'InventoryScene', 'bag-pocket:food');
  await tapObject(page, 'InventoryScene', 'bag-pocket:food');
  await waitForInteractiveObject(page, 'InventoryScene', 'bag-item-tile:item:berry-bun');
  await tapObject(page, 'InventoryScene', 'bag-item-tile:item:berry-bun');
  await waitForInteractiveObject(page, 'InventoryScene', 'bag-eat-button:item:berry-bun');
  await tapObject(page, 'InventoryScene', 'bag-eat-button:item:berry-bun');
  await expect
    .poll(async () => (await readSave()).inventory.itemQuantities['item:berry-bun'])
    .toBe(2);
  await page.goto(origin + '/?diagnostics=1');
  await openTransfer(page);
  const source = await readSave();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download adventure' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('everhorn-adventure.json');
  const path = await download.path();
  const file = JSON.parse(await readFile(path, 'utf8')) as { save: SaveGame };
  const progression = (state: SaveGame) => ({
    profile: state.profile,
    inventory: state.inventory,
    relationships: state.relationships,
    quests: state.quests,
    flags: state.world.flags,
    activities: state.activities,
    collections: state.collections,
    home: state.home,
    storyReading: state.storyReading,
  });
  expect(progression(file.save)).toEqual(progression(source));
  expect(getValleyLightsProgress(file.save).chapter).toBe(4);
  await page.goto(destination + '/?diagnostics=1');
  expect(await sourceSnapshot()).toBeNull();
  await openTransfer(page);
  const chooser = page.getByLabel('Choose adventure file');
  await chooser.setInputFiles(path);
  await expect(page.getByRole('dialog')).toContainText('Transfer rehearsal Comet');
  await expect(page.getByRole('dialog')).toContainText('Rainbow Meadow');
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(await sourceSnapshot()).toBeNull();
  await tapTransferControl(page, 'SettingsScene', 'settings-row-transfer');
  await chooser.setInputFiles(path);
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Import adventure' }).click(),
  ]);
  await waitForScene(page, 'TitleScene');
  expect(progression(await readSave())).toEqual(progression(file.save));
  for (let round = 0; round < 2; round++) {
    if (round) await page.reload();
    await tapTransferControl(page, 'TitleScene', 'Continue');
    await waitForScene(page, meadow);
    await waitForObject(page, meadow, 'luma-valley-companion');
    await waitForObject(page, meadow, 'wp11-story:no-finish-picnic-turn');
    const continued = await readSave();
    expect(progression(continued)).toEqual(progression(file.save));
    expect(getValleyLightsProgress(continued).chapter).toBe(4);
  }
  // Original origin retains its independent checkpoint and remains playable.
  await page.goto(origin + '/?diagnostics=1');
  await tapTransferControl(page, 'TitleScene', 'Continue');
  await waitForScene(page, meadow);
  await waitForObject(page, meadow, 'luma-valley-companion');
  expect(progression(await readSave())).toEqual(progression(source));
});
