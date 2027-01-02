import { expect, test, type Page } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { PEBBLE_FOUNTAIN_REPAIRED_FLAG } from '../../src/content/r4PebbleStory';
import { JUNIPER_BUTTERFLY_TRAIL_FLAG } from '../../src/content/r6GladeHomeContent';
import { ACCESSIBILITY_SETTINGS_STORAGE_KEY } from '../../src/game/accessibility/AccessibilitySettings';
import {
  getDiagnosticSnapshot,
  startScene,
  waitForDiagnostics,
  waitForNamedObject,
} from '../support/browserDiagnostics';

async function seed(page: Page, repaired = false, reduced = false) {
  const save = createDefaultSave('2027-01-02T12:00:00.000Z');
  save.profile.name = 'Moon';
  save.profile.appearance = {
    bodyColour: 'lavender',
    maneColour: 'coral',
    maneStyle: 'cascade',
    hornStyle: 'star',
    marking: 'heart',
    accessory: 'crown',
  };
  save.inventory.itemQuantities['item:berry-bun'] = 2;
  save.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG] = repaired;
  save.world.flags[JUNIPER_BUTTERFLY_TRAIL_FLAG] = true;
  await page.addInitScript(
    ({ save, key, reduced }) => {
      if (!localStorage.getItem('unicorn-valley.save'))
        localStorage.setItem('unicorn-valley.save', JSON.stringify(save));
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({ reducedMotion: reduced, highVisibilityInteractions: false }),
        );
    },
    { save, key: ACCESSIBILITY_SETTINGS_STORAGE_KEY, reduced },
  );
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
}
async function obj(page: Page, scene: string, name: string) {
  return (await getDiagnosticSnapshot(page)).scenes
    .find((s) => s.key === scene)
    ?.objects.find((o) => o.name === name);
}
async function position(page: Page, scene: string, x: number, y: number) {
  await page.evaluate(
    ({ scene, x, y }) => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: {
            setArcadeSpritePosition: (key: string, name: string, x: number, y: number) => void;
          };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.setArcadeSpritePosition(scene, 'world-player-unicorn', x, y);
    },
    { scene, x, y },
  );
}
const coords = (o: Awaited<ReturnType<typeof obj>>) => (o ? [o.x, o.y] : null);

test('butterflies flutter in bounded foreground flight and stop updating off-screen', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await seed(page);
  const scene = 'RainbowMeadowScene',
    name = 'meadow-depth:butterfly-parade-physical';
  await startScene(page, scene);
  await waitForNamedObject(page, scene, name);
  await position(page, scene, 780, 850);
  const before = coords(await obj(page, scene, name));
  await expect.poll(async () => coords(await obj(page, scene, name))).not.toEqual(before);
  const moving = await obj(page, scene, name);
  expect(Math.abs((moving?.x ?? 99999) - 700)).toBeLessThanOrEqual(28.1);
  expect(Math.abs((moving?.y ?? 99999) - 850)).toBeLessThanOrEqual(18.1);
  await page.screenshot({ path: test.info().outputPath('butterflies-moving.png') });
  await position(page, scene, 3100, 1850);
  await page.waitForTimeout(1250);
  const outside = coords(await obj(page, scene, name));
  await page.waitForTimeout(400);
  expect(coords(await obj(page, scene, name))).toEqual(outside);
});

test('repaired fountain emits visible moving water, unrepaired fountain stays still and telescope has headroom', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  const scene = 'SunbeamVillageScene',
    water = 'sunbeam-fountain:water:0:0';
  await startScene(page, scene);
  await waitForNamedObject(page, scene, 'sunbeam-fountain:basin');
  expect(await obj(page, scene, water)).toBeUndefined();
  await page.evaluate((flag) => {
    const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
    save.world.flags[flag] = true;
    localStorage.setItem('unicorn-valley.save', JSON.stringify(save));
  }, PEBBLE_FOUNTAIN_REPAIRED_FLAG);
  await page.reload();
  await waitForDiagnostics(page);
  await startScene(page, scene);
  await waitForNamedObject(page, scene, 'world-player-unicorn');
  await position(page, scene, 1550, 1190);
  await waitForNamedObject(page, scene, water);
  const before = coords(await obj(page, scene, water));
  await expect.poll(async () => coords(await obj(page, scene, water))).not.toEqual(before);
  await page.screenshot({ path: test.info().outputPath('fountain-repaired-flow.png') });
  await startScene(page, 'WindmillLookoutScene');
  await waitForNamedObject(page, 'WindmillLookoutScene', 'windmill-lookout:spyglass');
  expect(
    (await obj(page, 'WindmillLookoutScene', 'windmill-lookout:spyglass'))?.displayHeight,
  ).toBe(178);
  await page.screenshot({ path: test.info().outputPath('lookout-spyglass.png') });
});

test('reduced motion leaves butterfly/fountain still; instant bag remains accessible', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seed(page, true, true);
  const meadow = 'RainbowMeadowScene',
    butterfly = 'meadow-depth:butterfly-parade-physical';
  await startScene(page, meadow);
  await waitForNamedObject(page, meadow, butterfly);
  await position(page, meadow, 780, 850);
  const before = coords(await obj(page, meadow, butterfly));
  await page.waitForTimeout(500);
  expect(coords(await obj(page, meadow, butterfly))).toEqual(before);
  // Native Bag still opens without running the look-in animation.
  await page.keyboard.press('KeyI');
  await waitForNamedObject(page, 'InventoryScene', 'inventory-modal-panel');
  expect(await obj(page, 'InventoryScene', 'bag-summon')).toBeUndefined();
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await getDiagnosticSnapshot(page)).activeScenes).toContain(meadow);
  const village = 'SunbeamVillageScene';
  const water = 'sunbeam-fountain:water:0:0';
  await startScene(page, village);
  await waitForNamedObject(page, village, water);
  const stillWater = coords(await obj(page, village, water));
  await page.waitForTimeout(500);
  expect(coords(await obj(page, village, water))).toEqual(stillWater);
  const glade = 'MoonflowerGladeScene';
  await startScene(page, glade);
  await waitForNamedObject(page, glade, 'glade-depth:butterfly-0');
  await position(page, glade, 1535, 900);
  const still = coords(await obj(page, glade, 'glade-depth:butterfly-0'));
  await page.waitForTimeout(500);
  expect(coords(await obj(page, glade, 'glade-depth:butterfly-0'))).toEqual(still);
});

test('real custom painted player performs bag look-in facing either way and returns unchanged', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seed(page);
  const meadow = 'RainbowMeadowScene',
    player = 'world-player-unicorn';
  await startScene(page, meadow);
  await waitForNamedObject(page, meadow, player);
  await position(page, meadow, 780, 850);
  const saveState = () =>
    page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
      return {
        appearance: save.profile.appearance,
        quantity: save.inventory.itemQuantities['item:berry-bun'],
      };
    });
  const prior = await saveState();
  for (const direction of ['ArrowLeft', 'ArrowRight']) {
    await page.keyboard.down(direction);
    await page.waitForTimeout(90);
    await page.keyboard.up(direction);
    await page.keyboard.press('KeyI');
    await waitForNamedObject(page, 'InventoryScene', 'bag-summon');
    await page.waitForTimeout(220);
    await page.screenshot({ path: test.info().outputPath('bag-look-' + direction + '.png') });
    await waitForNamedObject(page, 'InventoryScene', 'inventory-modal-panel');
    await page.keyboard.press('Escape');
    await expect
      .poll(async () => (await getDiagnosticSnapshot(page)).activeScenes)
      .toContain(meadow);
    expect((await obj(page, meadow, player))?.visible).toBe(true);
    expect(await saveState()).toEqual(prior);
  }
});
