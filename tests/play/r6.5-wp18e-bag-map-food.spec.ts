import { expect, test, type Page } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';

interface DiagnosticObject {
  name: string;
  visible: boolean;
  interactive: boolean;
  x: number;
  y: number;
  boundsX: number;
  boundsY: number;
  boundsWidth: number;
  boundsHeight: number;
  textureKey: string | null;
  text: string | null;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface BrowserDiagnosticsApi {
  snapshot(): {
    activeScenes: string[];
    scenes: DiagnosticScene[];
  };
  startScene(sceneKey: string, data?: object): void;
}

test.use({ viewport: { width: 1280, height: 720 }, hasTouch: true });

async function seedLargeInventory(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const timestamp = '2026-09-06T09:30:00.000Z';
    localStorage.setItem(
      'unicorn-valley.save',
      JSON.stringify({
        schemaVersion: 2,
        createdAt: timestamp,
        lastSavedAt: timestamp,
        profile: {
          name: 'Star',
          appearance: {},
          currentLocationId: 'location:moonflower-glade',
          unlockedAbilityIds: [],
        },
        inventory: {
          itemQuantities: {
            'item:berry-bun': 2,
            'item:willow-moonflower': 1,
            'item:sunbeam-cushion': 1,
            'item:moonflower-lantern': 1,
            'item:cloud-cushion': 1,
            'item:starlight-lamp': 1,
            'item:rainbow-rug': 1,
            'item:sunbeam-picnic-basket': 1,
            'item:hollow-tree-star-jar': 1,
            'item:butterfly-window-charm': 1,
          },
          ownedCosmeticIds: [],
          ownedDecorationIds: [],
          specialItemIds: [],
        },
        relationships: { byCharacterId: {} },
        quests: { byQuestId: {} },
        world: {
          flags: {},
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
      }),
    );
  });
}

async function diagnostics(page: Page): Promise<void> {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
}

async function startScene(page: Page, sceneKey: string, data?: object): Promise<void> {
  await page.evaluate(
    ({ key, sceneData }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!api) {
        throw new Error('Browser diagnostics are not installed.');
      }
      api.startScene(key, sceneData);
    },
    { key: sceneKey, sceneData: data },
  );
  await page.waitForFunction((key) => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes(key) ?? false;
  }, sceneKey);
}

async function objectVisible(page: Page, sceneKey: string, objectName: string): Promise<boolean> {
  return page.evaluate(
    ({ key, name }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const scene = api?.snapshot().scenes.find((candidate) => candidate.key === key);
      return scene?.objects.some((object) => object.name === name && object.visible) ?? false;
    },
    { key: sceneKey, name: objectName },
  );
}

async function waitForObject(page: Page, sceneKey: string, objectName: string): Promise<void> {
  await page.waitForFunction(
    ({ key, name }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const scene = api?.snapshot().scenes.find((candidate) => candidate.key === key);
      return scene?.objects.some((object) => object.name === name && object.visible) ?? false;
    },
    { key: sceneKey, name: objectName },
  );
}

async function expectCardArtworkContained(
  page: Page,
  component: string,
  ids: readonly string[],
): Promise<void> {
  const objects = await page.evaluate(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return (
      api?.snapshot().scenes.find((scene) => scene.key === 'UnicornCreatorScene')?.objects ?? []
    );
  });
  for (const id of ids) {
    const art = objects.find((object) => object.name === `creator-card-art-${component}-${id}`);
    const card = objects.find((object) => object.name === `creator-card-${component}-${id}`);
    expect(art, `${component}:${id} artwork exists`).toBeDefined();
    expect(card, `${component}:${id} card exists`).toBeDefined();
    if (!art || !card) continue;
    expect(art.textureKey).toBe(`painted-creator-choice:${component}:${id}`);
    const cardLeft = card.x - card.boundsWidth / 2;
    const cardTop = card.y - card.boundsHeight / 2;
    expect(art.boundsX, `${component}:${id} left`).toBeGreaterThanOrEqual(cardLeft + 7);
    expect(art.boundsY, `${component}:${id} top`).toBeGreaterThanOrEqual(cardTop + 5);
    expect(art.boundsX + art.boundsWidth, `${component}:${id} right`).toBeLessThanOrEqual(
      cardLeft + card.boundsWidth - 7,
    );
    expect(
      art.boundsY + art.boundsHeight,
      `${component}:${id} label clearance`,
    ).toBeLessThanOrEqual(card.y + 17);
  }
}

async function clickCanvasLogical(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error('Game canvas is not visible.');
  }
  await canvas.click({
    position: {
      x: (box.width * x) / 1280,
      y: (box.height * y) / 720,
    },
  });
}

async function clickNamedObject(page: Page, sceneKey: string, objectName: string): Promise<void> {
  const object = await page.evaluate(
    ({ key, name }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api
        ?.snapshot()
        .scenes.find((candidate) => candidate.key === key)
        ?.objects.find(
          (candidate) => candidate.name === name && candidate.visible && candidate.interactive,
        );
    },
    { key: sceneKey, name: objectName },
  );
  if (!object) {
    throw new Error(`Interactive ${sceneKey}/${objectName} is not visible.`);
  }
  await clickCanvasLogical(page, object.x, object.y);
}

test('Bag exposes categories, safely scrolls past six items and consumes Food explicitly', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await seedLargeInventory(page);
  await diagnostics(page);
  await startScene(page, 'InventoryScene', { returnScene: 'TitleScene', initialTab: 'items' });

  await waitForObject(page, 'InventoryScene', 'bag-pocket:food');
  await waitForObject(page, 'InventoryScene', 'bag-pocket:decor');
  await clickNamedObject(page, 'InventoryScene', 'bag-pocket:decor');
  await waitForObject(page, 'InventoryScene', 'bag-scroll-down');
  expect(
    await objectVisible(page, 'InventoryScene', 'bag-item-tile:item:sunbeam-picnic-basket'),
  ).toBe(false);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (await objectVisible(page, 'InventoryScene', 'bag-item-tile:item:sunbeam-picnic-basket')) {
      break;
    }
    if (!(await objectVisible(page, 'InventoryScene', 'bag-scroll-down'))) {
      break;
    }
    await clickNamedObject(page, 'InventoryScene', 'bag-scroll-down');
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
  }
  expect(
    await objectVisible(page, 'InventoryScene', 'bag-item-tile:item:sunbeam-picnic-basket'),
  ).toBe(true);

  await clickNamedObject(page, 'InventoryScene', 'bag-pocket:food');
  await waitForObject(page, 'InventoryScene', 'bag-item-tile:item:berry-bun');
  await clickNamedObject(page, 'InventoryScene', 'bag-item-tile:item:berry-bun');
  await waitForObject(page, 'InventoryScene', 'bag-eat-button:item:berry-bun');
  await clickNamedObject(page, 'InventoryScene', 'bag-eat-button:item:berry-bun');
  await waitForObject(page, 'InventoryScene', 'bag-action-feedback');

  const berryBuns = await page.evaluate(() => {
    const raw = localStorage.getItem('unicorn-valley.save');
    if (!raw) {
      return null;
    }
    return JSON.parse(raw).inventory?.itemQuantities?.['item:berry-bun'] ?? 0;
  });
  expect(berryBuns).toBe(1);
});

test('Bag previews owned accessories, cancels safely and keeps a confirmed change on reload', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const save = createDefaultSave();
  save.profile.name = 'Starlight';
  save.profile.appearance = { accessory: 'crown', marking: 'heart' };
  save.inventory.ownedCosmeticIds.push('item:starlight-bow');
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('unicorn-valley.save')) {
      localStorage.setItem('unicorn-valley.save', JSON.stringify(initial));
    }
  }, save);

  const entry = page.getByRole('button', { name: /name and accessories/i });
  const dialog = page.getByRole('dialog', { name: 'My unicorn' });
  const name = dialog.getByRole('textbox', { name: 'Name' });
  const bow = dialog.getByRole('button', { name: 'Starlight Bow' });
  async function openBag() {
    await waitForObject(page, 'RainbowMeadowScene', 'exploration-shell-bag-button');
    await clickNamedObject(page, 'RainbowMeadowScene', 'exploration-shell-bag-button');
    await entry.tap();
    await expect(dialog).toBeVisible();
  }
  async function checkPlayerTag(sceneKey: string) {
    await page.waitForFunction((key) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api
        ?.snapshot()
        .scenes.find((scene) => scene.key === key)
        ?.objects.some(
          (object) =>
            object.name === 'unicorn-name-tag-label' && object.visible && object.text === 'Moon',
        );
    }, sceneKey);
  }
  await page.goto('/?diagnostics=1&scene=meadow');
  await openBag();
  await expect(dialog.getByRole('button', { name: 'Tiny Crown' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(dialog.getByRole('button', { name: /ribbon/i })).toHaveCount(0);
  const preview = dialog.locator('.bag-profile-mirror canvas');
  const pixels = () => preview.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  const before = await pixels();
  await bow.tap();
  expect(await pixels()).not.toBe(before);
  await name.fill('Moon');
  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  await entry.tap();
  await expect(name).toHaveValue('Starlight');
  await expect(bow).toHaveAttribute('aria-pressed', 'false');
  await page.setViewportSize({ width: 768, height: 1024 });
  await name.fill('Moon');
  await bow.tap();
  await dialog.getByRole('button', { name: 'Save changes' }).tap();
  await expect(entry).toContainText('Moon');
  await page.keyboard.press('Escape');
  await expect(entry).toHaveCount(0);
  await checkPlayerTag('RainbowMeadowScene');
  await page.setViewportSize({ width: 1280, height: 720 });
  await startScene(page, 'RaceScene');
  await checkPlayerTag('RaceScene');
  await expect(entry).toHaveCount(0);
  await page.reload();
  await openBag();
  await expect(name).toHaveValue('Moon');
  await expect(bow).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'No accessory' }).tap();
  await dialog.getByRole('button', { name: 'Save changes' }).tap();
  await entry.tap();
  await expect(dialog.getByRole('button', { name: 'No accessory' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(bow).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(entry).toBeVisible();
});

test('Bag retains a quick Escape press between game frames', async ({ page }) => {
  const save = createDefaultSave();
  save.profile.name = 'Starlight';
  await page.addInitScript((initial) => {
    localStorage.setItem('unicorn-valley.save', JSON.stringify(initial));
  }, save);
  await page.goto('/?diagnostics=1&scene=meadow');
  await waitForObject(page, 'RainbowMeadowScene', 'exploration-shell-bag-button');
  const entry = page.getByRole('button', { name: /name and accessories/i });

  await clickNamedObject(page, 'RainbowMeadowScene', 'exploration-shell-bag-button');
  await expect(entry).toBeVisible();
  await entry.focus();
  // Deliver both edges in one browser task: a slow game frame must not lose Escape.
  await entry.evaluate((button) => {
    for (const type of ['keydown', 'keyup']) {
      button.dispatchEvent(
        new KeyboardEvent(type, { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }),
      );
    }
  });
  await expect(entry).toHaveCount(0);
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const active = api?.snapshot().activeScenes;
    return active?.includes('RainbowMeadowScene') && !active.includes('InventoryScene');
  });

  // A reopened Bag must not inherit the previous Escape edge.
  await clickNamedObject(page, 'RainbowMeadowScene', 'exploration-shell-bag-button');
  await expect(entry).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(entry).toHaveCount(0);
});

test('the landscape exploration Map action opens a distinct Map surface rather than a Bag tab', async ({
  page,
}) => {
  await seedLargeInventory(page);
  await diagnostics(page);
  await startScene(page, 'MoonflowerGladeScene');
  await waitForObject(page, 'MoonflowerGladeScene', 'exploration-shell-map-button');

  await clickNamedObject(page, 'MoonflowerGladeScene', 'exploration-shell-map-button');
  await waitForObject(page, 'InventoryScene', 'bag-map-current-location');
  expect(await objectVisible(page, 'InventoryScene', 'bag-pocket:food')).toBe(false);
  expect(await objectVisible(page, 'InventoryScene', 'bag-map-guidance')).toBe(true);
});

test('landscape Creator progressively reveals one approved category at a time', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await diagnostics(page);
  await startScene(page, 'UnicornCreatorScene');

  await waitForObject(page, 'UnicornCreatorScene', 'creator-category-colours');
  const coat = page.locator('[data-creator-custom-colour="bodyColour"]');
  const eyes = page.locator('[data-creator-custom-colour="eyeColour"]');
  await expect(coat).toBeVisible();
  await expect(eyes).toBeVisible();
  await coat.fill('#ffeecc');
  await waitForObject(page, 'UnicornCreatorScene', 'creator-action-back');
  await expect(page.locator('.unicorn-name-input')).toBeHidden();
  await page.locator('.creator-landscape-rename-button').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.unicorn-name-input')).toBeFocused();
  expect(await objectVisible(page, 'UnicornCreatorScene', 'creator-bodyColour-peach')).toBe(false);
  expect(await objectVisible(page, 'UnicornCreatorScene', 'creator-maneStyle-next')).toBe(false);

  await clickNamedObject(page, 'UnicornCreatorScene', 'creator-category-mane');
  await waitForObject(page, 'UnicornCreatorScene', 'creator-card-maneStyle-soft');
  await expect(coat).toBeHidden();
  await expect(eyes).toBeHidden();
  await expect(page.locator('[data-creator-custom-colour="maneColour"]')).toBeVisible();
  await expectCardArtworkContained(page, 'maneStyle', [
    'soft',
    'fluffy',
    'swept',
    'braid',
    'crest',
    'cascade',
  ]);
  expect(await objectVisible(page, 'UnicornCreatorScene', 'creator-bodyColour-peach')).toBe(false);

  await clickNamedObject(page, 'UnicornCreatorScene', 'creator-category-tail');
  await waitForObject(page, 'UnicornCreatorScene', 'creator-card-tailStyle-swish');
  await expectCardArtworkContained(page, 'tailStyle', [
    'swish',
    'curl',
    'ribbon',
    'braid',
    'puff',
    'plume',
  ]);

  await clickNamedObject(page, 'UnicornCreatorScene', 'creator-category-horn');
  await waitForObject(page, 'UnicornCreatorScene', 'creator-card-hornStyle-classic');
  await expectCardArtworkContained(page, 'hornStyle', [
    'classic',
    'spiral',
    'short',
    'star',
    'crystal',
    'moon',
  ]);
  expect(await objectVisible(page, 'UnicornCreatorScene', 'creator-marking-next')).toBe(false);

  await clickNamedObject(page, 'UnicornCreatorScene', 'creator-category-markings');
  await waitForObject(page, 'UnicornCreatorScene', 'creator-card-marking-none');
  await expectCardArtworkContained(page, 'marking', [
    'none',
    'star',
    'heart',
    'moon',
    'freckles',
    'sparkles',
  ]);
  expect(await objectVisible(page, 'UnicornCreatorScene', 'creator-hornStyle-next')).toBe(false);

  await clickNamedObject(page, 'UnicornCreatorScene', 'creator-category-accessories');
  await waitForObject(page, 'UnicornCreatorScene', 'creator-card-accessory-none');
  await expectCardArtworkContained(page, 'accessory', [
    'none',
    'flower',
    'bow',
    'bell',
    'crown',
    'ribbon',
    'scarf',
    'glasses',
  ]);
  expect(await objectVisible(page, 'UnicornCreatorScene', 'creator-marking-next')).toBe(false);

  await clickNamedObject(page, 'UnicornCreatorScene', 'creator-category-colours');
  await expect(coat).toBeVisible();
  await expect(coat).toHaveValue('#ffeecc');
  await expect(eyes).toBeVisible();
  expect(await objectVisible(page, 'UnicornCreatorScene', 'creator-card-accessory-none')).toBe(
    false,
  );
});
