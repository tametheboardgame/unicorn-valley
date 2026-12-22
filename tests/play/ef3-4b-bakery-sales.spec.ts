import { test, expect } from '@playwright/test';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import {
  HONEY_OAT_LOAF_ITEM_ID,
  LEMON_SPARKLE_CUPCAKE_ITEM_ID,
} from '../../src/content/r6VillageContent';
import {
  getDiagnosticSnapshot,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import { movePlayer } from '../support/starlightWorld';

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
test('Cinnamon previews a mixed sale, cancels and settles once on touch', async ({ page }) => {
  const room = 'VillageInteriorScene';
  const save = createDefaultSave();
  save.profile.name = 'Baker';
  save.inventory.itemQuantities[HONEY_OAT_LOAF_ITEM_ID] = 3;
  save.inventory.itemQuantities[LEMON_SPARKLE_CUPCAKE_ITEM_ID] = 2;
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 6;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  const bag = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).inventory.itemQuantities,
      SAVE_STORAGE_KEY,
    );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await startScene(page, room, { interiorId: 'bakery' });
  await waitForNamedObject(page, room, 'world-player-unicorn');
  await movePlayer(page, room, 750, 545);
  const tap = async (name: string) => {
    await waitForNamedObject(page, room, name);
    const state = await getDiagnosticSnapshot(page);
    const target = state.scenes
      .find((s) => s.key === room)
      ?.objects.find((o) => o.name === name && o.visible && o.interactive);
    const bounds = await page.locator('#game-container canvas').boundingBox();
    if (!target || !bounds) throw new Error('Missing touch target ' + name);
    await page.touchscreen.tap(
      bounds.x + (target.x * bounds.width) / state.width,
      bounds.y + (target.y * bounds.height) / state.height,
    );
  };
  await waitForNamedObject(page, room, 'exploration-tablet-hint');
  await page.keyboard.press('Enter');
  await waitForNamedObject(page, room, 'dialogue-production-choice-1');
  await page.keyboard.press('Enter');
  await tap('bakery-tab-sell');
  await tap('bakery-plus-0');
  await tap('bakery-all-5');
  await tap('bakery-review');
  const label = async (name: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === room)
      ?.objects.find((o) => o.name === name)?.text;
  await expect.poll(() => label('bakery-proceeds')).toBe('You get 3 Shimmers');
  expect(await label('bakery-new-balance')).toBe('New balance  ·  9 Shimmers');
  await tap('bakery-edit');
  await expect.poll(() => label('bakery-quantity-5')).toBe('2');
  await tap('bakery-minus-5');
  await tap('bakery-review');
  await expect.poll(() => label('bakery-proceeds')).toBe('You get 2 Shimmers');
  await tap('bakery-cancel');
  await expect.poll(() => label('bakery-quantity-0')).toBe('0');
  expect(await bag()).toMatchObject({
    [HONEY_OAT_LOAF_ITEM_ID]: 3,
    [LEMON_SPARKLE_CUPCAKE_ITEM_ID]: 2,
    [SHIMMER_ITEM_ID]: 6,
  });
  await tap('bakery-plus-0');
  await tap('bakery-all-5');
  await tap('bakery-review');
  await tap('bakery-confirm');
  await expect.poll(() => label('bakery-wallet')).toBe('You have 9 Shimmers');
  await page.reload();
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  expect(await bag()).toMatchObject({ [HONEY_OAT_LOAF_ITEM_ID]: 2, [SHIMMER_ITEM_ID]: 9 });
  expect((await bag())[LEMON_SPARKLE_CUPCAKE_ITEM_ID]).toBeUndefined();
});
