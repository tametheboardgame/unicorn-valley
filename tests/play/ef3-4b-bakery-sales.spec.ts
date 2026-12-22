import { test, expect, type Page } from '@playwright/test';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import {
  HONEY_OAT_LOAF_ITEM_ID,
  LEMON_SPARKLE_CUPCAKE_ITEM_ID,
} from '../../src/content/r6VillageContent';
import {
  type BrowserDiagnosticSnapshot,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import { movePlayer } from '../support/starlightWorld';

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
async function reviewBasket(page: Page) {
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
  const bounds = await page.locator('#game-container canvas').boundingBox();
  if (!bounds) throw new Error('Missing game canvas');
  const lookup = (name: string) =>
    page.evaluate(
      ({ room, name }) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__: { snapshot(): BrowserDiagnosticSnapshot };
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const state = api.snapshot();
        const target = state.scenes
          .find((s) => s.key === room)
          ?.objects.find((o) => o.name === name && o.visible);
        if (target)
          return {
            x: target.x / state.width,
            y: target.y / state.height,
            text: target.text,
            interactive: target.interactive,
          };
      },
      { room, name },
    );
  const tap = async (name: string) => {
    let target = await lookup(name);
    if (!target?.interactive) {
      await waitForNamedObject(page, room, name);
      target = await lookup(name);
    }
    if (!target?.interactive) throw new Error('Missing touch target ' + name);
    await page.touchscreen.tap(
      bounds.x + target.x * bounds.width,
      bounds.y + target.y * bounds.height,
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
  const label = async (name: string) => (await lookup(name))?.text;
  await expect.poll(() => label('bakery-proceeds')).toBe('You get 3 Shimmers');
  expect(await label('bakery-new-balance')).toBe('New balance  ·  9 Shimmers');
  return { tap, label, bag };
}
test('Cinnamon edits and cancels a mixed sale on touch', async ({ page }) => {
  const { tap, label, bag } = await reviewBasket(page);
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
});
test('Cinnamon settles a mixed sale once and preserves it on reload', async ({ page }) => {
  const { tap, label, bag } = await reviewBasket(page);
  await tap('bakery-confirm');
  await expect.poll(() => label('bakery-wallet')).toBe('You have 9 Shimmers');
  await page.reload();
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  expect(await bag()).toMatchObject({ [HONEY_OAT_LOAF_ITEM_ID]: 2, [SHIMMER_ITEM_ID]: 9 });
  expect((await bag())[LEMON_SPARKLE_CUPCAKE_ITEM_ID]).toBeUndefined();
});
