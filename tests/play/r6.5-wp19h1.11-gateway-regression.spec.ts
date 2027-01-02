import { pointerWorldPoint } from '../support/starlightWorld';
import { expect, type Page, test } from '@playwright/test';
import { waitForDiagnostics, waitForNamedObject } from '../support/browserDiagnostics';

const PLAYER_NAME = 'world-player-unicorn';

interface DiagnosticObject {
  name: string;
  text: string | null;
  x: number;
  y: number;
  visible: boolean;
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: Array<{ key: string; objects: DiagnosticObject[] }>;
}

interface DiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function seedIntroducedPip(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.clear();
    const timestamp = new Date().toISOString();
    const save = {
      schemaVersion: 2,
      createdAt: timestamp,
      lastSavedAt: timestamp,
      profile: {
        name: null,
        appearance: {},
        currentLocationId: 'location:moonflower-glade',
        unlockedAbilityIds: [],
      },
      inventory: {
        itemQuantities: {},
        ownedCosmeticIds: [],
        ownedDecorationIds: [],
        specialItemIds: [],
      },
      relationships: { byCharacterId: {} },
      quests: { byQuestId: {} },
      world: {
        flags: {
          'flag:pip-intro-appeared': true,
          'flag:pip-welcome-complete': true,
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
        discoveryIds: [],
        memoryIds: [],
      },
    };
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem('unicorn-valley.save.schema.2', serialised);
  });
}

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await expect
    .poll(async () => (await snapshot(page)).activeScenes.includes(sceneKey), { timeout: 8_000 })
    .toBe(true);
}

async function setPlayerPosition(
  page: Page,
  sceneKey: string,
  x: number,
  y: number,
): Promise<void> {
  await page.evaluate(
    ({ key, playerName, targetX, targetY }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      diagnostics.setArcadeSpritePosition(key, playerName, targetX, targetY);
    },
    { key: sceneKey, playerName: PLAYER_NAME, targetX: x, targetY: y },
  );
}

async function playerPosition(page: Page, sceneKey: string): Promise<{ x: number; y: number }> {
  const scene = (await snapshot(page)).scenes.find((candidate) => candidate.key === sceneKey);
  const player = scene?.objects.find((object) => object.name === PLAYER_NAME && object.visible);
  if (!player) {
    throw new Error(`Missing visible player in ${sceneKey}.`);
  }
  return { x: player.x, y: player.y };
}

test('Moonflower Glade and Sunbeam Village gateways cross automatically without bouncing back', async ({
  page,
}) => {
  await seedIntroducedPip(page);
  await page.goto('/?scene=glade&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'MoonflowerGladeScene');

  // Cross from the real eastward Glade path; standing idle inside the
  // threshold is not an intentional journey.
  await setPlayerPosition(page, 'MoonflowerGladeScene', 2470, 900);
  await pointerWorldPoint(page, 'MoonflowerGladeScene', { x: 2680, y: 900 });
  await waitForScene(page, 'SunbeamVillageScene');
  await expect(page.locator('.world-door-transition')).toHaveCount(0);

  let position = await playerPosition(page, 'SunbeamVillageScene');
  expect(position.x).toBeCloseTo(330, 0);
  expect(position.y).toBeCloseTo(950, 0);
  await page.waitForTimeout(450);
  expect((await snapshot(page)).activeScenes).toContain('SunbeamVillageScene');

  // Return west using the actual village approach and ordinary movement.
  await setPlayerPosition(page, 'SunbeamVillageScene', 330, 950);
  await pointerWorldPoint(page, 'SunbeamVillageScene', { x: 120, y: 950 });
  await waitForScene(page, 'MoonflowerGladeScene');
  await expect(page.locator('.world-door-transition')).toHaveCount(0);

  position = await playerPosition(page, 'MoonflowerGladeScene');
  expect(position.x).toBeCloseTo(2470, 0);
  expect(position.y).toBeCloseTo(900, 0);
  await page.waitForTimeout(450);
  expect((await snapshot(page)).activeScenes).toContain('MoonflowerGladeScene');
});

test('the Old Garden Gate tells the player that its path is closed for now', async ({ page }) => {
  await seedIntroducedPip(page);
  await page.goto('/?scene=glade&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'MoonflowerGladeScene');

  await waitForNamedObject(page, 'MoonflowerGladeScene', PLAYER_NAME);
  await setPlayerPosition(page, 'MoonflowerGladeScene', 315, 900);
  await expect
    .poll(async () => {
      const glade = (await snapshot(page)).scenes.find(({ key }) => key === 'MoonflowerGladeScene');
      return glade?.objects.find(
        ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
      )?.text;
    })
    .toBe('Check gate');

  await page.keyboard.press('KeyE', { delay: 90 });
  await expect
    .poll(async () => {
      const glade = (await snapshot(page)).scenes.find(({ key }) => key === 'MoonflowerGladeScene');
      return glade?.objects.find(
        ({ name, visible }) => name === 'world-feedback-reaction-text' && visible,
      )?.text;
    })
    .toContain("This path is closed for now. There's more to explore in the Glade.");
});
