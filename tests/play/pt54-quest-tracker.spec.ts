import { expect, type Page, test } from '@playwright/test';
import {
  TANSY_MAP_HUNT_ACTIVE_FLAG,
  TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID,
} from '../../src/content/r6VillageContent';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { getQuestStepId } from '../../src/game/quests/QuestEngine';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';
import type { QuestId } from '../../src/content/contentTypes';

const world = 'SunbeamVillageScene',
  book = 'WonderbookScene',
  bag = 'InventoryScene';

async function seed(page: Page) {
  const save = createDefaultSave('2027-01-02T12:00:00.000Z');
  save.profile.name = 'Star';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  save.world.flags['flag:atmosphere-time-manual-morning'] = true;
  const active = (id: QuestId, index: number) => {
    save.quests.byQuestId[id] = {
      status: 'active',
      currentStepId: getQuestStepId(id, index),
      completedAt: null,
    };
  };
  active('quest:pebble-curious-pieces', 0);
  active('quest:ripple-brook-song', 1);
  active('quest:tansy-lost-map-corners', 3);
  save.inventory.itemQuantities['item:pebble-moon-glass-washer'] = 1;
  save.inventory.itemQuantities['item:brook-singing-shell'] = 1;
  save.world.flags['flag:r5-brook-shell-reed-bank'] = true;
  save.world.flags[TANSY_MAP_HUNT_ACTIVE_FLAG] = true;
  save.collections.discoveryIds.push(TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID);
  save.quests.byQuestId['quest:willows-moonflowers'] = {
    status: 'completed',
    currentStepId: null,
    completedAt: save.createdAt,
  };
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(value));
        localStorage.setItem(`${key}.schema.${value.schemaVersion}`, JSON.stringify(value));
      }
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?scene=village&diagnostics=1');
  await waitForNamedObject(page, world, 'world-player-unicorn');
}

async function state(page: Page) {
  return page.evaluate((key) => {
    const s = JSON.parse(localStorage.getItem(key) ?? '{}') as SaveGame;
    return { quests: s.quests, inventory: s.inventory, activities: s.activities };
  }, SAVE_STORAGE_KEY);
}

async function textFor(page: Page, scene: string, name: string): Promise<string> {
  return (
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === scene)
      ?.objects.find((o) => o.name === name && o.visible)?.text ?? ''
  );
}

async function openBook(page: Page) {
  await waitForNamedObject(
    page,
    'ExplorationHudOverlayScene',
    'exploration-hud-overlay-book-button',
  );
  await clickNamedObject(page, 'ExplorationHudOverlayScene', 'exploration-hud-overlay-book-button');
  await waitForScene(page, book);
}

test('PT54 actual desktop Book opens active quests, partial progress, completed and existing Goals', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  const before = await state(page);
  await openBook(page);
  await page.keyboard.press('Q');
  await waitForNamedObject(page, book, 'wonderbook-card:quest:pebble-curious-pieces');
  expect(
    await textFor(page, book, 'wonderbook-quest-objective:quest:pebble-curious-pieces'),
  ).toContain('Star-headed Screw');
  expect(
    await textFor(page, book, 'wonderbook-quest-progress:quest:pebble-curious-pieces'),
  ).toContain('1 of 3 collected');
  expect(await textFor(page, book, 'wonderbook-quest-hint:quest:pebble-curious-pieces')).toContain(
    'Bluebell Cottage',
  );
  const objects =
    (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === book)?.objects ?? [];
  for (const name of [
    'wonderbook-quest-hint:story:valley-lights',
    'wonderbook-quest-hint:quest:pebble-curious-pieces',
  ]) {
    const object = objects.find((o) => o.name === name);
    expect(object?.visible).toBe(true);
    expect((object?.boundsY ?? 1000) + (object?.boundsHeight ?? 1000)).toBeLessThan(546);
  }
  await page.screenshot({ path: test.info().outputPath('pt54-book-active-desktop.png') });
  await clickNamedObject(page, book, 'wonderbook-next-page');
  await waitForNamedObject(page, book, 'wonderbook-card:quest:tansy-lost-map-corners');
  expect(await textFor(page, book, 'wonderbook-quest-hint:quest:ripple-brook-song')).toContain(
    'lower pool',
  );
  expect(await textFor(page, book, 'wonderbook-quest-hint:quest:tansy-lost-map-corners')).toContain(
    'recipe shelf',
  );
  expect(
    await textFor(page, book, 'wonderbook-quest-progress:quest:tansy-lost-map-corners'),
  ).toContain('1 of 3 corners found');
  await clickNamedObject(page, book, 'wonderbook-quest-status-completed');
  await waitForNamedObject(page, book, 'wonderbook-card:quest:willows-moonflowers');
  expect(
    await textFor(page, book, 'wonderbook-quest-objective:quest:willows-moonflowers'),
  ).toContain('Finished');
  await clickNamedObject(page, book, 'wonderbook-section-goals');
  await waitForNamedObject(page, book, 'wonderbook-sticker:goal:ribbon-journey');
  expect(await state(page)).toEqual(before);
  await page.keyboard.press('Escape');
  await waitForScene(page, world);
});

test('PT54 actual Bag Quest pocket identifies Ripple shell and transfers to the same Quest book then back to world', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  const before = await state(page);
  await page.keyboard.press('I');
  await waitForNamedObject(page, bag, 'bag-pocket:quest');
  await clickNamedObject(page, bag, 'bag-pocket:quest');
  await waitForNamedObject(page, bag, 'bag-item-tile:item:brook-singing-shell');
  await clickNamedObject(page, bag, 'bag-item-tile:item:brook-singing-shell');
  await expect.poll(() => textFor(page, bag, 'bag-quest-item-purpose')).toContain('Ripple');
  await page.screenshot({ path: test.info().outputPath('pt54-bag-quest-desktop.png') });
  await page.getByRole('button', { name: 'Open My Quests in Wonderbook' }).click();
  await waitForScene(page, book);
  await waitForNamedObject(page, book, 'wonderbook-card:quest:pebble-curious-pieces');
  expect((await getDiagnosticSnapshot(page)).activeScenes).not.toContain(bag);
  await page.keyboard.press('Escape');
  await waitForScene(page, world);
  expect((await getDiagnosticSnapshot(page)).activeScenes).not.toContain(book);
  expect(await state(page)).toEqual(before);
  await page.reload();
  await waitForNamedObject(page, world, 'world-player-unicorn');
  await openBook(page);
  await clickNamedObject(page, book, 'wonderbook-section-quests');
  await waitForNamedObject(page, book, 'wonderbook-card:quest:pebble-curious-pieces');
  expect(
    await textFor(page, book, 'wonderbook-quest-progress:quest:pebble-curious-pieces'),
  ).toContain('1 of 3');
  expect(await state(page)).toEqual(before);
});

test.describe('PT54 portrait touch', () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true });
  test('Bag to native Quest book, readable inventory purpose and active/completed filters', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await seed(page);
    const before = await state(page);
    const dock = page.getByRole('navigation', { name: 'Adventure controls' });
    await expect(dock).toBeVisible();
    await dock.getByRole('button', { name: 'Bag' }).tap();
    await waitForScene(page, bag);
    const pocket = page.locator('[data-mobile-modal-companion="bag-quest-items"]');
    await expect(pocket).toBeVisible();
    await expect(
      pocket.locator('[data-mobile-modal-card="item:brook-singing-shell"]'),
    ).toContainText('Ripple');
    await expect(
      pocket.locator('[data-mobile-modal-card="item:pebble-moon-glass-washer"]'),
    ).toContainText('Pebble');
    await page.screenshot({ path: test.info().outputPath('pt54-bag-quest-portrait.png') });
    await pocket.locator('[data-mobile-modal-action="open-quest-book"]').tap();
    const root = page.locator('[data-mobile-modal-companion="wonderbook"]');
    await expect(root).toBeVisible();
    await expect(
      root.locator('[data-mobile-modal-card="quest:pebble-curious-pieces"]'),
    ).toContainText('Bluebell Cottage');
    await expect(pocket).toHaveCount(0);
    await root.locator('[data-mobile-modal-action="next"]').tap();
    await expect(
      root.locator('[data-mobile-modal-card="quest:tansy-lost-map-corners"]'),
    ).toContainText('recipe shelf');
    await page.screenshot({ path: test.info().outputPath('pt54-book-active-portrait.png') });
    await root.locator('[data-mobile-modal-action="quest-completed"]').tap();
    await expect(
      root.locator('[data-mobile-modal-card="quest:willows-moonflowers"]'),
    ).toBeVisible();
    await root.locator('[data-mobile-modal-action="close"]').tap();
    await waitForScene(page, world);
    expect(await state(page)).toEqual(before);
  });
});

test.describe('PT54 large portrait tablet', () => {
  test.use({ viewport: { width: 800, height: 1280 }, hasTouch: true });
  test('tablet quest book uses readable native cards and large touch actions', async ({ page }) => {
    test.setTimeout(90_000);
    await seed(page);
    await openBook(page);
    const root = page.locator(
      '[data-mobile-modal-companion="wonderbook"][data-tablet-modal-companion="true"]',
    );
    await expect(root).toBeVisible();
    await root.locator('[data-mobile-modal-action="section-quests"]').tap();
    await expect(
      root.locator('[data-mobile-modal-card="quest:pebble-curious-pieces"]'),
    ).toContainText('Bluebell Cottage');
    const next = root.locator('[data-mobile-modal-action="next"]');
    const bounds = await next.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
    await next.tap();
    await expect(
      root.locator('[data-mobile-modal-card="quest:tansy-lost-map-corners"]'),
    ).toContainText('recipe shelf');
    await page.screenshot({ path: test.info().outputPath('pt54-book-active-tablet.png') });
    await root.locator('[data-mobile-modal-action="close"]').tap();
    await waitForScene(page, world);
  });
});
