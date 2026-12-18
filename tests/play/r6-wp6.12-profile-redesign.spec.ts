import { waitForNamedObject } from '../support/browserDiagnostics';
import { COTTAGE_STARTER_HOME_STYLE_IDS } from '../../src/content/cottageHomeStyleEntitlements';
import { CURRENT_SAVE_SCHEMA_VERSION } from '../../src/game/save/saveSchema';
import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'unicorn-valley.save';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
  interactive: boolean;
  x: number;
  y: number;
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

function createRichSave(appearance: Record<string, string> = {}): Record<string, unknown> {
  const timestamp = '2026-08-27T08:00:00.000Z';
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    createdAt: timestamp,
    lastSavedAt: timestamp,
    profile: {
      name: 'Starlight',
      appearance: {
        bodyColour: 'mint',
        eyeColour: 'green',
        maneStyle: 'fluffy',
        maneColour: 'aqua',
        tailStyle: 'curl',
        tailColour: 'plum',
        hornStyle: 'spiral',
        marking: 'heart',
        accessory: 'bow',
        ...appearance,
      },
      currentLocationId: 'location:moonflower-cottage-interior',
      unlockedAbilityIds: ['ability:rainbow-jump'],
    },
    inventory: {
      itemQuantities: { 'currency:shimmer': 42, 'item:moonflower': 3 },
      ownedCosmeticIds: ['item:star-hairclip'],
      ownedDecorationIds: ['furniture:moon-lamp'],
      specialItemIds: ['item:pebble'],
    },
    relationships: {
      byCharacterId: {
        willow: { friendshipPoints: 18, flags: ['shared-picnic'] },
      },
    },
    quests: {
      byQuestId: {
        'quest:test': { status: 'active', currentStepId: 'step:2', completedAt: null },
      },
    },
    world: {
      flags: { 'world:test': true },
      discoveredZoneIds: ['moonflower-glade', 'crystal-brook'],
      changedObjectIds: ['object:test'],
      uniqueDiscoveryIds: ['discovery:test'],
    },
    home: {
      ownedFurnitureIds: ['furniture:moon-lamp'],
      furnitureBySlot: { shelf: 'furniture:moon-lamp' },
      gardenFlags: { watered: true },
      unlockedStyleIds: [...COTTAGE_STARTER_HOME_STYLE_IDS],
      style: {
        walls: {
          back: {
            wallColourId: 'cottage-wall:moon-cream',
            wallpaperId: 'cottage-wallpaper:plain',
          },
          left: {
            wallColourId: 'cottage-wall:moon-cream',
            wallpaperId: 'cottage-wallpaper:plain',
          },
          right: {
            wallColourId: 'cottage-wall:moon-cream',
            wallpaperId: 'cottage-wallpaper:plain',
          },
          front: {
            wallColourId: 'cottage-wall:moon-cream',
            wallpaperId: 'cottage-wallpaper:plain',
          },
        },
        floorStyleId: 'cottage-floor:honey-oak',
        furnitureVariants: {
          bed: 'cottage-furniture:bed:moonflower',
          sofa: 'cottage-furniture:sofa:sage',
          teaSet: 'cottage-furniture:tea-set:honey-oak',
          fireplace: 'cottage-furniture:fireplace:warm-stone',
        },
      },
    },
    activities: {
      racesById: {
        'race:rainbow-run': { bestTimeMs: 54_321, ribbonIds: ['ribbon:gold'] },
      },
      miniGameRecords: { 'activity:firefly': 7 },
    },
    collections: {
      discoveryIds: ['discovery:test'],
      memoryIds: ['memory:test'],
    },
    shops: {
      morningSerial: 0,
      byShopId: {},
    },
    storyReading: {
      preferences: {
        fontSize: 20,
        lineHeight: 1.7,
        coverStyle: 'modern',
        illustrationSetByStoryEditionKey: {},
      },
      byStoryId: {},
    },
  };
}

async function getSnapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
    };
    const diagnostics = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
    };
    return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes(expectedScene);
  }, sceneKey);
}

async function tapObject(page: Page, sceneKey: string, objectName: string): Promise<void> {
  const snapshot = await getSnapshot(page);
  const scene = snapshot.scenes.find((candidate) => candidate.key === sceneKey);
  const target = scene?.objects.find(
    (object) => object.name === objectName && object.visible && object.interactive,
  );
  if (!target) {
    throw new Error(`Missing interactive ${sceneKey} object: ${objectName}`);
  }

  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (target.x / snapshot.width) * bounds.width,
    bounds.y + (target.y / snapshot.height) * bounds.height,
  );
}

async function tapTitleText(page: Page, text: string): Promise<void> {
  await expect
    .poll(async () => {
      const snapshot = await getSnapshot(page);
      const title = snapshot.scenes.find((scene) => scene.key === 'TitleScene');
      return title?.objects.some(
        (object) => object.visible && object.interactive && object.text === text,
      );
    })
    .toBe(true);

  const snapshot = await getSnapshot(page);
  const title = snapshot.scenes.find((scene) => scene.key === 'TitleScene');
  const target = title?.objects.find(
    (object) => object.visible && object.interactive && object.text === text,
  );
  if (!target) {
    throw new Error(`Missing interactive TitleScene text: ${text}`);
  }

  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (target.x / snapshot.width) * bounds.width,
    bounds.y + (target.y / snapshot.height) * bounds.height,
  );
}

async function seedSave(page: Page, save: Record<string, unknown>): Promise<void> {
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: SAVE_KEY, value: save },
  );
}

const readSave = (page: Page) => page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);

async function openBagProfile(page: Page) {
  await tapTitleText(page, 'Continue');
  await waitForNamedObject(page, 'CottageInteriorScene', 'exploration-shell-bag-button');
  await tapObject(page, 'CottageInteriorScene', 'exploration-shell-bag-button');
  await page.getByRole('button', { name: /name and accessories/i }).click();
  const dialog = page.getByRole('dialog', { name: 'My unicorn' });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('the Bag can rename without altering the appearance or the rest of the adventure', async ({
  page,
}) => {
  await seedSave(page, createRichSave({ markingColour: '#bb1458', hornWork: '123' }));
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  const dialog = await openBagProfile(page);
  const original = JSON.parse((await readSave(page)) ?? '{}');
  const name = dialog.getByRole('textbox', { name: 'Name' });
  await expect(name).toHaveValue('Starlight');
  await expect(dialog.getByRole('button', { name: 'Little Bow' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await name.fill('Moonlight Star');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(dialog).toHaveCount(0);
  const stored = JSON.parse((await readSave(page)) ?? '{}');
  expect(stored).toEqual({
    ...original,
    lastSavedAt: stored.lastSavedAt,
    profile: { ...original.profile, name: 'Moonlight Star' },
  });
});

test('cancelling a name and accessory preview leaves the whole save untouched', async ({
  page,
}) => {
  await seedSave(page, createRichSave());
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  const dialog = await openBagProfile(page);
  const original = await readSave(page);
  await dialog.getByRole('textbox').fill('Changed Locally');
  await dialog.getByRole('button', { name: 'No accessory' }).click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
  expect(await readSave(page)).toBe(original);
});

test('a direct creator link cannot edit an existing adventure, even with legacy cosmetics', async ({
  page,
}) => {
  const save = createRichSave({
    bodyColour: 'impossible-colour',
    maneStyle: 'missing-mane',
    accessory: 'missing-accessory',
  });
  await seedSave(page, save);
  await page.goto('/?diagnostics=1&scene=creator');
  await waitForScene(page, 'TitleScene');
  expect((await getSnapshot(page)).activeScenes).not.toContain('UnicornCreatorScene');
  await expect(page.locator('.unicorn-name-input')).toHaveCount(0);
  await expect(page.locator('[data-title-action="title-menu-my-unicorn"]')).toHaveCount(0);
  expect(await readSave(page)).toBe(JSON.stringify(save));
  const dialog = await openBagProfile(page);
  await expect(dialog.getByRole('button', { name: 'Flower Clip' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await dialog.getByRole('button', { name: 'Cancel' }).click();
});

test('New Game still needs two presses and only then opens the full maker', async ({ page }) => {
  await seedSave(page, createRichSave());
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');

  await tapTitleText(page, 'New Game');
  await waitForScene(page, 'TitleScene');
  const snapshot = await getSnapshot(page);
  const titleText = snapshot.scenes
    .find((scene) => scene.key === 'TitleScene')
    ?.objects.filter((object) => object.visible && object.text)
    .map((object) => object.text as string);
  expect(titleText).toContain('Tap again to start over');
  expect(titleText).toContain('This replaces your current adventure. Tap again to be sure.');
  expect(titleText).not.toContain('My Unicorn');
  expect(JSON.parse((await readSave(page)) ?? '{}').profile.name).toBe('Starlight');
  await tapObject(page, 'TitleScene', 'title-menu-new-game');
  await waitForScene(page, 'UnicornCreatorScene');
  expect(JSON.parse((await readSave(page)) ?? '{}').profile.name).toBeNull();
  await waitForNamedObject(page, 'UnicornCreatorScene', 'creator-category-markings');
});
