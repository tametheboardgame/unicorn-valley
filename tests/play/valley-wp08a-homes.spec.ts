import { expect, type Page, test } from '@playwright/test';
import {
  BREEZE_WINDMILL_QUEST_ID,
  WINDMILL_LOOKOUT_OPEN_FLAG,
  WINDMILL_SKY_PENNANT_ITEM_ID,
} from '../../src/content/r6MeadowRunContent';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import type { BrowserDiagnosticsApi } from '../../src/game/testing/BrowserDiagnostics';
import {
  type BrowserDiagnosticSnapshot,
  clickNamedObject,
  waitForNamedObject,
  waitForReadySceneSnapshot,
} from '../support/browserDiagnostics';
import { movePlayer, tapWorldPoint } from '../support/starlightWorld';

const village = 'SunbeamVillageScene';
const room = 'VillageInteriorScene';
const meadow = 'RainbowMeadowScene';
const mill = 'WindmillLookoutScene';
const player = 'world-player-unicorn';
const homes = [
  {
    name: 'Rosehip',
    door: [1594, 1500],
    outside: [1630, 1630],
    choice: [1189, 458],
    make: [1030, 738],
    result: 'tea',
  },
  {
    name: 'Bluebell',
    door: [2093, 1528],
    outside: [2045, 1680],
    choice: [348, 446],
    make: [770, 592],
    result: 'ribbon',
  },
  {
    name: 'Sunpetal',
    door: [2508, 1270],
    outside: [2580, 1400],
    choice: [1234, 469],
    make: [1165, 669],
    result: 'blooms',
  },
] as const;
const readSave = (page: Page): Promise<SaveGame> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), SAVE_STORAGE_KEY);
// Keep large scene lists inside the page, especially the return to the Meadow.
const find = (page: Page, key: string, name: string) =>
  page.evaluate(
    ({ key, name }) => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!api) throw new Error('Missing browser diagnostics');
      return api
        .snapshot()
        .scenes.find((s) => s.key === key)
        ?.objects.find((o) => o.name === name && o.visible);
    },
    { key, name },
  );
async function preparePlayer(page: Page, region: typeof village | typeof meadow) {
  const save = createDefaultSave();
  save.profile.name = 'Star';
  save.profile.currentLocationId =
    region === village ? 'location:sunbeam-village' : 'location:rainbow-meadow';
  save.world.flags['flag:atmosphere-time-manual-sunset'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 37;
  await page.addInitScript(
    ({ key, data }) => {
      if (sessionStorage.getItem('wp08-player')) return;
      sessionStorage.setItem('wp08-player', 'created');
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
    },
    { key: SAVE_STORAGE_KEY, data: save },
  );
  return save;
}
async function resume(page: Page, region: string) {
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  const screen = page.viewportSize();
  if (screen && screen.height > screen.width) {
    // The portrait menu mounts after the canvas title is ready. Tap the
    // visible button, never the canvas coordinates behind the overlay.
    await page.locator('[data-title-action="title-menu-continue"]').tap();
  } else {
    await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  }
  await waitForNamedObject(page, region, player);
}
async function tap(page: Page, scene: string, [x, y]: readonly [number, number]) {
  // The lookout is one fixed screen. Project directly from the current canvas
  // after each visible milestone. Only the scrolling maps need camera settling.
  if (scene === mill) {
    const point = await page.evaluate(
      ({ x, y }) => {
        const canvas = document.querySelector<HTMLCanvasElement>('#game-container canvas');
        if (!canvas) throw new Error('No lookout canvas');
        const bounds = canvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) throw new Error('Hidden lookout canvas');
        return {
          x: bounds.left + (x * bounds.width) / canvas.width,
          y: bounds.top + (y * bounds.height) / canvas.height,
        };
      },
      { x, y },
    );
    return page.touchscreen.tap(point.x, point.y);
  }
  return tapWorldPoint(page, scene, { x, y }, true);
}
// The browser can report portrait before Phaser has re-fitted the canvas.
// Reading its old rectangle would project the next touch onto the wrong control.
async function turnTablet(page: Page) {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#game-container canvas');
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    return (
      Math.abs(rect.width - innerWidth) < 2 &&
      Math.abs(rect.height - (rect.width * canvas.height) / canvas.width) < 2 &&
      rect.top >= 0 &&
      rect.bottom <= innerHeight + 1
    );
  });
}
async function checkReturn(page: Page, key: string, [x, y]: readonly [number, number]) {
  await waitForNamedObject(page, key, player);
  await expect
    .poll(async () => {
      const position = await find(page, key, player);
      return position ? Math.hypot(position.x - x, position.y - y) : Infinity;
    })
    .toBeLessThan(25);
}

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });

for (const home of homes) {
  test(
    home.name + ' remembers the visit while indoors and leaves the save alone',
    async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const save = await preparePlayer(page, village);
      await resume(page, village);
      const id = home.name.toLowerCase();
      const prefix = 'village-interior:' + id + '-cottage:';
      // Stage only the outdoor approach. The house, actions, conversation and return use real input.
      await movePlayer(page, village, home.outside[0], home.outside[1] + 86);
      await tap(page, village, home.door);
      await waitForNamedObject(page, room, prefix + 'room-shell');
      const resident = 'village-interior-resident:resident:' + id;
      // The room owns the resident, but the HUD attaches on a later update.
      // Check both in the same ready frame before the first touch.
      await waitForNamedObject(page, room, resident);
      const arrival = await waitForReadySceneSnapshot(page, room, 'exploration-location-title');
      expect(arrival.objects.some((o) => o.visible && o.name === resident)).toBe(true);
      expect(
        arrival.objects.find((o) => o.name === 'exploration-location-title' && o.visible)?.text,
      ).toBe(home.name + ' Cottage');
      await tap(page, room, home.choice);
      await waitForNamedObject(page, room, prefix + 'choice-2');
      await tap(page, room, home.make);
      await waitForNamedObject(page, room, prefix + home.result + '-2');
      await turnTablet(page);
      const friend = await find(page, room, resident);
      if (!friend) throw new Error(home.name + ' vanished on rotation');
      if (id === 'sunpetal') {
        // Even if a particular path leaves her head above the up arrow,
        // her seat must stay to the right of the whole movement pad.
        const padRight = await page.evaluate((key) => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          const scene = api?.snapshot().scenes.find((s) => s.key === key);
          const pad = scene?.objects.find((o) => o.visible && o.name === 'tablet-movement-pad');
          if (!scene || !pad || !pad.displayWidth) throw new Error('Missing tablet movement pad');
          return scene.camera.worldX + pad.x + pad.displayWidth / 2;
        }, room);
        expect(friend.x).toBeGreaterThan(padRight);
      }
      await tap(page, room, [friend.x, friend.y - 22]);
      const dialogue = await waitForReadySceneSnapshot(
        page,
        room,
        'dialogue-production-speaker-name',
      );
      expect(
        dialogue.objects.find((o) => o.name === 'dialogue-production-speaker-name' && o.visible)
          ?.text,
      ).toBe(home.name);
      await clickNamedObject(page, room, 'dialogue-production-continue');
      await waitForNamedObject(
        page,
        room,
        'interaction-direct-zone:interaction:village-interior:' + id + '-cottage:exit',
      );
      await tap(page, room, [750, 957]);
      await checkReturn(page, village, home.outside);
      await tap(page, village, home.door);
      await waitForNamedObject(page, room, resident);
      expect(await find(page, room, prefix + home.result + '-2')).toBeUndefined();
      await resume(page, village);
      const restored = await readSave(page);
      expect(restored.inventory).toEqual(save.inventory);
      expect(restored.profile.name).toBe('Star');
      expect(errors).toEqual([]);
    },
  );
}

// Wait for changes on the frame the game makes them, without sending
// the full save or the Lookout display list over the wire on each poll.
async function waitForWindmillStep(page: Page, step: 'ribbon' | 'bell') {
  await page.waitForFunction(
    ({ key, quest, flag, step }) => {
      const save: SaveGame = JSON.parse(localStorage.getItem(key) ?? 'null');
      return step === 'ribbon'
        ? save?.quests.byQuestId[quest]?.status === 'active'
        : save?.world.flags[flag] === true;
    },
    {
      key: SAVE_STORAGE_KEY,
      quest: BREEZE_WINDMILL_QUEST_ID,
      flag: WINDMILL_LOOKOUT_OPEN_FLAG,
      step,
    },
    { timeout: 6000 },
  );
}

async function waitForLookoutGuidance(page: Page, words: string) {
  await page.waitForFunction(
    ({ mill, words }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api
        ?.snapshot()
        .scenes.find(({ key }) => key === mill)
        ?.objects.some(
          (o) => o.name === 'world-feedback-guidance-text' && o.visible && o.text?.includes(words),
        );
    },
    { mill, words },
    { timeout: 6000 },
  );
}

test('the ribbon, bell and telescope give one pennant and restore the open flight of steps', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await preparePlayer(page, meadow);
  await resume(page, meadow);
  await waitForNamedObject(page, meadow, 'meadow-depth:windmill-bell-physical');
  const path = 'meadow-depth:windmill-open-path';
  const closed = await waitForReadySceneSnapshot(page, meadow, 'meadow-depth:windmill-landmark');
  expect(closed.objects.some((o) => o.name === path && o.visible)).toBe(false);
  await movePlayer(page, meadow, 1080, 622);
  await tap(page, meadow, [930, 530]);
  await waitForWindmillStep(page, 'ribbon');
  await tap(page, meadow, [1094, 400]);
  await waitForWindmillStep(page, 'bell');
  await tap(page, meadow, [1190, 380]);
  await waitForNamedObject(page, mill, 'windmill-lookout:chimes');
  await tap(page, mill, [325, 269]);
  await waitForNamedObject(page, mill, 'world-feedback-reaction-text');
  await tap(page, mill, [640, 339]);
  await waitForLookoutGuidance(page, 'Rainbow Pond');
  await turnTablet(page);
  await tap(page, mill, [854, 254]);
  await waitForNamedObject(page, mill, 'windmill-lookout:flower-trail');
  const pennants = async () =>
    (await readSave(page)).inventory.itemQuantities[WINDMILL_SKY_PENNANT_ITEM_ID];
  expect(await pennants()).toBe(1);
  await tap(page, mill, [640, 606]);
  await checkReturn(page, meadow, [1190, 525]);
  await waitForNamedObject(page, meadow, path);
  await tap(page, meadow, [1190, 380]);
  await waitForNamedObject(page, mill, 'windmill-lookout:flower-trail');
  await tap(page, mill, [925, 335]);
  await waitForLookoutGuidance(page, 'Sky Pennant');
  await resume(page, meadow);
  const restored = await readSave(page);
  expect(restored.inventory.itemQuantities[WINDMILL_SKY_PENNANT_ITEM_ID]).toBe(1);
  expect(restored.world.flags[WINDMILL_LOOKOUT_OPEN_FLAG]).toBe(true);
  expect(restored.quests.byQuestId[BREEZE_WINDMILL_QUEST_ID].status).toBe('completed');
  expect(errors).toEqual([]);
});
