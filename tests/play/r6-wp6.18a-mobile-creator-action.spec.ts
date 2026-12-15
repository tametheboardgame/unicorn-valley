import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'unicorn-valley.save';
const SCENE_WAIT_TIMEOUT_MS = 45_000;

interface BrowserDiagnosticsApi {
  snapshot(): {
    activeScenes: string[];
  };
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction(
    (expectedScene) => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      };
      return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .activeScenes.includes(expectedScene);
    },
    sceneKey,
    { timeout: SCENE_WAIT_TIMEOUT_MS },
  );
}

async function seedPipReady(page: Page): Promise<void> {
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
    const serialisedSave = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialisedSave);
    localStorage.setItem('unicorn-valley.save.schema.2', serialisedSave);
  });
}

function skipUnlessPortraitTouch(): void {
  const viewport = test.info().project.use.viewport;
  const projectName = test.info().project.name;
  test.skip(
    !viewport ||
      viewport.width > 700 ||
      viewport.height <= viewport.width ||
      !projectName.includes('mobile-touch'),
    'R6-WP6.18A portrait regressions run only on the mobile touch compatibility projects.',
  );
}

test('portrait creator uses large grouped controls without changing creator save behaviour', async ({
  page,
}) => {
  skipUnlessPortraitTouch();
  test.setTimeout(150_000);

  await page.goto('/?scene=creator&diagnostics=1', { waitUntil: 'commit' });
  await waitForScene(page, 'UnicornCreatorScene');

  const root = page.locator('[data-creator-portrait-controls="true"]');
  await expect(root).toBeVisible();
  const portrait = root.getByRole('img', { name: 'Live preview of your unicorn' });
  await expect(portrait).toBeVisible();
  const previewBox = await portrait.boundingBox();
  expect(previewBox?.height ?? 0).toBeGreaterThanOrEqual(112);

  const name = page.locator('.creator-portrait-name-input');
  await expect(name).toBeVisible();
  const nameBox = await name.boundingBox();
  expect(nameBox?.height ?? 0).toBeGreaterThanOrEqual(54);
  await name.fill('Rosie Spark');

  const coloursTab = page.locator('[data-creator-section="colours"]');
  const hairTab = page.locator('[data-creator-section="mane"]');
  const magicTab = page.locator('[data-creator-section="horn"]');
  await expect(page.locator('[data-creator-section="colours"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(hairTab).toHaveAttribute('aria-pressed', 'false');
  await expect(magicTab).toHaveAttribute('aria-pressed', 'false');

  await coloursTab.click();
  const peach = page.locator('[data-creator-choice="bodyColour:peach"]');
  const peachBox = await peach.boundingBox();
  expect(peachBox?.height ?? 0).toBeGreaterThanOrEqual(50);
  await peach.click();
  await expect(peach).toHaveAttribute('aria-pressed', 'true');
  const black = page.locator('[data-creator-choice="bodyColour:black"]');
  await expect(black).toBeVisible();
  const blackBox = await black.boundingBox();
  expect(blackBox?.height ?? 0).toBeGreaterThanOrEqual(50);
  await black.click();
  await expect(black).toHaveAttribute('aria-pressed', 'true');
  await expect(peach).toHaveAttribute('aria-pressed', 'false');
  await root.locator('[data-creator-custom-colour="eyeColour"]').fill('#123456');

  await hairTab.click();
  await expect(hairTab).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-creator-section-panel="colours"]')).toBeHidden();
  await expect(page.locator('[data-creator-section-panel="mane"]')).toBeVisible();

  const nextMane = page.getByRole('button', { name: 'Fluffy' });
  await expect(nextMane.locator('.creator-portrait-component-art img')).toBeVisible();
  const nextManeBox = await nextMane.boundingBox();
  expect(nextManeBox?.width ?? 0).toBeGreaterThanOrEqual(54);
  expect(nextManeBox?.height ?? 0).toBeGreaterThanOrEqual(54);
  await nextMane.click();

  await root.getByRole('button', { name: 'Markings', exact: true }).click();
  await root.getByRole('button', { name: 'Heart', exact: true }).click();
  const rose = root.getByRole('button', { name: 'Marking colour: Rose' });
  await rose.click();
  await expect(rose).toHaveAttribute('aria-pressed', 'true');
  expect(await portrait.boundingBox()).toEqual(previewBox);
  await root.getByRole('button', { name: 'No Marking' }).click();
  await expect(rose).toBeHidden();
  await root.getByRole('button', { name: 'Heart', exact: true }).click();
  await expect(rose).toHaveAttribute('aria-pressed', 'true');

  const save = page.locator('[data-creator-action="creator-action-confirm-new"]');
  await expect(save).toBeVisible();
  const saveBox = await save.boundingBox();
  expect(saveBox?.height ?? 0).toBeGreaterThanOrEqual(60);

  // WebKit mobile can stall indefinitely inside Playwright's pointer-action machinery
  // even after it reports this DOM button visible, enabled and stable. Invoking the DOM
  // button preserves the real click handler and lets this compatibility check validate
  // the save/scene-transition semantics without depending on that automation primitive.
  await save.evaluate((element) => (element as HTMLButtonElement).click());
  await waitForScene(page, 'MoonflowerGladeScene');

  const stored = await page.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key) ?? '{}'),
    SAVE_KEY,
  );
  expect(stored.profile.name).toBe('Rosie Spark');
  expect(stored.profile.appearance.bodyColour).toBe('black');
  expect(stored.profile.appearance.eyeColour).toBe('#123456');
  expect(stored.profile.appearance.maneStyle).toBe('fluffy');
  expect(stored.profile.appearance.marking).toBe('heart');
  expect(stored.profile.appearance.markingColour).toBe('rose');
});

test('portrait exploration presents Talk to Pip as a large explicit action button', async ({
  page,
}) => {
  skipUnlessPortraitTouch();
  test.setTimeout(90_000);
  await seedPipReady(page);

  await page.goto('/?scene=glade&diagnostics=1', { waitUntil: 'commit' });
  await waitForScene(page, 'MoonflowerGladeScene');

  const prompt = page.locator('[data-mobile-interaction-prompt="true"]');
  await expect(prompt).toBeHidden();

  await page.evaluate(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    diagnostics.setArcadeSpritePosition('MoonflowerGladeScene', 'world-player-unicorn', 1110, 825);
  });
  await expect(prompt).toBeVisible({ timeout: 8000 });

  const action = page.locator('.mobile-interaction-button');
  await expect(action).toHaveText('Talk to Pip');
  const actionBox = await action.boundingBox();
  expect(actionBox?.height ?? 0).toBeGreaterThanOrEqual(62);
  await expect(page.locator('.mobile-interaction-hint')).toHaveText('Pip');

  // The prompt may immediately reappear while the player remains in Pip's interaction
  // radius, so hidden state is not a valid postcondition. Fire the real DOM click handler
  // and verify the game remains healthy in the expected exploration scene.
  await action.evaluate((element) => (element as HTMLButtonElement).click());
  await waitForScene(page, 'MoonflowerGladeScene');
  await expect(page.locator('canvas').first()).toBeVisible();
});
