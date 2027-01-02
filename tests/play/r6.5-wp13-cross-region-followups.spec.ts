import { LIGHT_FOUND_SEA_QUEST_ID } from '../../src/content/r65CrossRegionFollowUp';
import { getQuestStepId } from '../../src/game/quests/QuestEngine';
import { walkThroughDoor } from '../support/walkThroughDoor';
import { expect, test, type Page } from '@playwright/test';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  isNamedObjectVisible,
} from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  interactive: boolean;
  visible: boolean;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function seedFollowUpPrerequisites(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (localStorage.getItem('unicorn-valley.save')) return;
    const timestamp = '2026-09-04T14:00:00.000Z';
    localStorage.setItem(
      'unicorn-valley.save',
      JSON.stringify({
        schemaVersion: 2,
        createdAt: timestamp,
        lastSavedAt: timestamp,
        profile: {
          name: 'Star',
          appearance: {},
          currentLocationId: 'location:whispering-woods',
          unlockedAbilityIds: [],
        },
        inventory: {
          itemQuantities: {},
          ownedCosmeticIds: [],
          ownedDecorationIds: [],
          specialItemIds: [],
        },
        relationships: {
          byCharacterId: {},
        },
        quests: {
          byQuestId: {
            'quest:pips-strange-egg': {
              status: 'completed',
              currentStepId: null,
              completedAt: timestamp,
            },
            'quest:coral-shells-with-stories': {
              status: 'completed',
              currentStepId: null,
              completedAt: timestamp,
            },
          },
        },
        world: {
          flags: {
            'flag:r5-woods-starwell-revealed': true,
            'flag:pip-intro-appeared': true,
            'flag:pip-welcome-complete': true,
            'flag:pip-strange-egg-found': true,
            'flag:companion-luma-hatched': true,
            'flag:r6-crystal-grotto-glowing': true,
            'flag:r6-firefly-grove-lit': true,
          },
          discoveredZoneIds: [],
          changedObjectIds: [],
          uniqueDiscoveryIds: [],
        },
        home: {
          ownedFurnitureIds: [],
          furnitureBySlot: {},
          gardenFlags: {},
        },
        activities: {
          racesById: {},
          miniGameRecords: {},
        },
        collections: {
          discoveryIds: ['discovery:moonflower-sparkle', 'discovery:hollow-tree-heart-light'],
          memoryIds: [],
        },
      }),
    );
  });
}

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(key) ?? false;
  }, sceneKey);
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are not installed.');
    }
    diagnostics.startScene(key);
  }, sceneKey);
  await waitForScene(page, sceneKey);
}

async function movePlayer(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ key, nextX, nextY }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) {
        throw new Error('Browser diagnostics are not installed.');
      }
      diagnostics.setArcadeSpritePosition(key, 'world-player-unicorn', nextX, nextY);
    },
    { key: sceneKey, nextX: x, nextY: y },
  );
}

async function waitForObject(page: Page, sceneKey: string, objectName: string): Promise<void> {
  await page.waitForFunction(
    ({ key, name }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const scene = diagnostics?.snapshot().scenes.find((candidate) => candidate.key === key);
      return scene?.objects.some((object) => object.name === name && object.visible) ?? false;
    },
    { key: sceneKey, name: objectName },
  );
}

async function interactAt(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await movePlayer(page, sceneKey, x, y);
  await page.waitForTimeout(120);
  await page.keyboard.press('e');
  await page.waitForTimeout(180);
}

test('WP13 resumes after the hatch and Grove, explains missing Lumi talk and lights the home lantern', async ({
  page,
}) => {
  // Both exact-baseline and candidate exhausted the 45s journey-wide budget;
  // the candidate screenshot showed the expected final Pip line. Keep every
  // interaction assertion and allow time for the real scene transitions.
  test.setTimeout(90_000);
  await seedFollowUpPrerequisites(page);
  await waitForDiagnostics(page);

  const glade = 'MoonflowerGladeScene';
  const woods = 'WhisperingWoodsScene';
  const beach = 'StarlightBeachScene';
  const cottage = 'CottageInteriorScene';
  const speaker = async (scene: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === scene)
      ?.objects.find(({ name, visible }) => name === 'dialogue-production-speaker-name' && visible)
      ?.text;
  const body = async (scene: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === scene)
      ?.objects.find(({ name, visible }) => name === 'dialogue-production-body' && visible)?.text;
  const closeLine = async (scene: string) =>
    clickNamedObject(page, scene, 'dialogue-production-continue');
  const save = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}'));

  await startScene(page, glade);
  await interactAt(page, glade, 970, 900);
  await expect.poll(() => speaker(glade)).toBe('Pip');
  await expect.poll(() => body(glade)).toContain('Talk to Lumi');
  await closeLine(glade);
  await expect.poll(() => body(glade)).toBeUndefined();
  expect((await save()).quests.byQuestId['quest:pips-strange-egg'].status).toBe('completed');

  // The glimmer must not appear before the real introduction dialogue has been completed.
  await startScene(page, woods);
  await movePlayer(page, woods, 2940, 1690);
  await walkThroughDoor(page, 'ArrowRight', beach);
  await waitForScene(page, beach);
  expect(await isNamedObjectVisible(page, beach, 'wp13-story:moonlit-shell-glimmer')).toBe(false);
  await movePlayer(page, beach, 300, 1140);
  await page.keyboard.down('ArrowLeft');
  try {
    await waitForScene(page, woods);
  } finally {
    await page.keyboard.up('ArrowLeft');
  }

  await interactAt(page, woods, 2980, 1598);
  await expect.poll(() => speaker(woods)).toBe('Lumi');
  await expect.poll(() => body(woods)).toContain('spiral');
  await closeLine(woods);
  await expect.poll(() => body(woods)).toContain('I am Lumi');
  await closeLine(woods);
  await expect.poll(() => body(woods)).toContain('not trying to trick you');
  await closeLine(woods);
  await expect
    .poll(async () => (await save()).relationships.byCharacterId['character:lumi']?.flags)
    .toContain('r5:lumi-intro-complete');
  await movePlayer(page, woods, 2940, 1690);
  await walkThroughDoor(page, 'ArrowRight', 'StarlightBeachScene');
  await waitForScene(page, 'StarlightBeachScene');

  await waitForObject(page, 'StarlightBeachScene', 'wp13-story:moonlit-shell-glimmer');
  await interactAt(page, 'StarlightBeachScene', 2860, 1800);
  await waitForObject(page, 'StarlightBeachScene', 'wp13-story:ask-coral-about-glimmer');
  await interactAt(page, 'StarlightBeachScene', 1110, 1050);

  await movePlayer(page, beach, 300, 1140);
  await page.keyboard.down('ArrowLeft');
  try {
    await waitForScene(page, woods);
  } finally {
    await page.keyboard.up('ArrowLeft');
  }
  await waitForObject(page, woods, 'wp13-story:ask-lumi-about-glimmer');
  await interactAt(page, 'WhisperingWoodsScene', 2735, 1510);
  await waitForObject(page, 'WhisperingWoodsScene', 'wp13-story:starwell-sea-reflection');
  await interactAt(page, 'WhisperingWoodsScene', 2920, 1700);
  await expect
    .poll(async () => (await save()).quests.byQuestId[LIGHT_FOUND_SEA_QUEST_ID]?.currentStepId)
    .toBe(getQuestStepId(LIGHT_FOUND_SEA_QUEST_ID, 4));

  await movePlayer(page, woods, 2940, 1690);
  await walkThroughDoor(page, 'ArrowRight', beach);
  await waitForScene(page, beach);
  await waitForObject(
    page,
    'StarlightBeachScene',
    'wp13-story:return-to-coral-with-starwell-answer',
  );
  await interactAt(page, 'StarlightBeachScene', 1110, 1050);
  await waitForObject(page, 'StarlightBeachScene', 'wp13-persistent:shore-starwell-lantern');

  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}'),
  );
  expect(saved.quests.byQuestId['quest:lumi-coral-light-found-sea'].status).toBe('completed');
  expect(saved.world.flags['flag:r65-wp13-light-found-sea-complete']).toBe(true);
  expect(saved.inventory.itemQuantities['item:shore-and-starwell-lantern']).toBe(1);
  expect(saved.world.flags['flag:valley-lights-home']).not.toBe(true);

  // Stage the long journey back to the Glade only. Enter the Cottage through its
  // physical door and complete the final Pip conversation, without setting flags.
  await startScene(page, glade);
  await movePlayer(page, glade, 560, 790);
  await walkThroughDoor(page, 'ArrowUp', cottage);
  await waitForScene(page, cottage);
  await interactAt(page, cottage, 1034, 510);
  await expect.poll(() => speaker(cottage)).toBe('Pip');
  await expect.poll(() => body(cottage)).toContain('Shall we light the lantern?');
  expect((await save()).world.flags['flag:valley-lights-home']).not.toBe(true);
  await closeLine(cottage);
  await expect.poll(async () => (await save()).world.flags['flag:valley-lights-home']).toBe(true);
  await waitForObject(page, cottage, 'cottage-valley-lights:glow');
  await page.reload();
  await waitForDiagnostics(page);
  await startScene(page, cottage);
  await waitForObject(page, cottage, 'cottage-valley-lights:glow');
  expect((await save()).world.flags['flag:valley-lights-home']).toBe(true);
  expect((await save()).inventory.itemQuantities['item:shore-and-starwell-lantern']).toBe(1);
});
