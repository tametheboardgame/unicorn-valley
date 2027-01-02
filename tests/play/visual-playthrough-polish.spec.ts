import { expect, test, type Page } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import {
  PEBBLE_COLLECTION_QUEST_ID,
  PEBBLE_FOUNTAIN_REPAIRED_FLAG,
  PEBBLE_PIECE_ITEM_IDS,
} from '../../src/content/r4PebbleStory';
import { getQuestStepId } from '../../src/game/quests/QuestEngine';
import { JUNIPER_BUTTERFLY_TRAIL_FLAG } from '../../src/content/r6GladeHomeContent';
import { ACCESSIBILITY_SETTINGS_STORAGE_KEY } from '../../src/game/accessibility/AccessibilitySettings';
import {
  getDiagnosticSnapshot,
  startScene,
  waitForDiagnostics,
  waitForNamedObject,
} from '../support/browserDiagnostics';

async function seed(page: Page, repaired = false, reduced = false, readyToRepair = false) {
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
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  save.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG] = repaired;
  save.world.flags[JUNIPER_BUTTERFLY_TRAIL_FLAG] = true;
  if (readyToRepair) {
    save.quests.byQuestId[PEBBLE_COLLECTION_QUEST_ID] = {
      status: 'active',
      currentStepId: getQuestStepId(PEBBLE_COLLECTION_QUEST_ID, 1),
      completedAt: null,
    };
    for (const id of PEBBLE_PIECE_ITEM_IDS) save.inventory.itemQuantities[id] = 1;
  }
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
  await seed(page, false, false, true);
  const scene = 'SunbeamVillageScene',
    water = 'sunbeam-fountain:water:0:0';
  await startScene(page, scene);
  await waitForNamedObject(page, scene, 'sunbeam-fountain:basin');
  expect(await obj(page, scene, water)).toBeUndefined();
  // A real pre-owned save hands the three pieces back; the quest engine is
  // the only owner of the repair flag. Verify animation same visit and reload.
  await position(page, scene, 2220, 1200);
  await expect
    .poll(async () => (await obj(page, scene, 'exploration-interaction-prompt-label'))?.text)
    .toBe('Talk');
  await page.keyboard.press('KeyE');
  const body = async () => {
    const line = await obj(page, scene, 'dialogue-production-body');
    return line?.visible ? (line.text ?? '') : '';
  };
  await expect.poll(body).not.toBe('');
  for (let step = 0; step < 5; step++) {
    const line = await body();
    if (!line) break;
    await page.keyboard.press('KeyE');
    await expect.poll(body).not.toBe(line);
  }
  await expect
    .poll(async () =>
      page.evaluate(
        (flag) => JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}').world.flags[flag],
        PEBBLE_FOUNTAIN_REPAIRED_FLAG,
      ),
    )
    .toBe(true);
  await position(page, scene, 1550, 1190);
  await waitForNamedObject(page, scene, water);
  const before = coords(await obj(page, scene, water));
  await expect.poll(async () => coords(await obj(page, scene, water))).not.toEqual(before);
  await page.screenshot({ path: test.info().outputPath('fountain-repaired-flow.png') });
  await page.reload();
  await waitForDiagnostics(page);
  await startScene(page, scene);
  await waitForNamedObject(page, scene, water);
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
  // Capture the actual tiny painted animation texture after its normal frame
  // drawing, rather than a slow external screenshot after the modal has opened.
  await page.addInitScript(() => {
    const scope = window as typeof window & {
      captureBagFrame?: boolean;
      capturedBagFrame?: string;
      captureBagCanvas?: HTMLCanvasElement;
    };
    const original = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (
      imageData: ImageData,
      dx: number,
      dy: number,
      dirtyX?: number,
      dirtyY?: number,
      dirtyWidth?: number,
      dirtyHeight?: number,
    ) {
      const result =
        dirtyX !== undefined &&
        dirtyY !== undefined &&
        dirtyWidth !== undefined &&
        dirtyHeight !== undefined
          ? original.call(this, imageData, dx, dy, dirtyX, dirtyY, dirtyWidth, dirtyHeight)
          : original.call(this, imageData, dx, dy, 0, 0, imageData.width, imageData.height);
      if (scope.captureBagFrame && this.canvas.width === 244 && this.canvas.height === 202) {
        const canvas = this.canvas;
        scope.captureBagCanvas ??= canvas;
        if (scope.captureBagCanvas === canvas) {
          queueMicrotask(() => {
            if (scope.captureBagFrame && canvas.width === 244 && canvas.height === 202) {
              scope.capturedBagFrame = canvas.toDataURL('image/png');
            }
          });
        }
      }
      return result;
    };
  });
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
    await expect
      .poll(async () => ((await obj(page, meadow, player)) as { flipX?: boolean })?.flipX)
      .toBe(direction === 'ArrowLeft');
    await page.evaluate(() => {
      const scope = window as typeof window & {
        captureBagFrame?: boolean;
        capturedBagFrame?: string;
        captureBagCanvas?: HTMLCanvasElement;
      };
      scope.captureBagFrame = true;
      scope.capturedBagFrame = undefined;
      scope.captureBagCanvas = undefined;
    });
    await page.keyboard.press('KeyI');
    await waitForNamedObject(page, 'InventoryScene', 'bag-summon');
    expect(((await obj(page, 'InventoryScene', 'bag-summon')) as { flipX?: boolean })?.flipX).toBe(
      direction === 'ArrowLeft',
    );
    await waitForNamedObject(page, 'InventoryScene', 'inventory-modal-panel');
    const captured = await page.evaluate(() => {
      const scope = window as typeof window & {
        captureBagFrame?: boolean;
        capturedBagFrame?: string;
        captureBagCanvas?: HTMLCanvasElement;
      };
      scope.captureBagFrame = false;
      scope.captureBagCanvas = undefined;
      return scope.capturedBagFrame;
    });
    expect(captured).toMatch(/^data:image\/png;base64,/);
    const png = Buffer.from(captured?.split(',')[1] ?? '', 'base64');
    expect(png.readUInt32BE(16)).toBe(244);
    expect(png.readUInt32BE(20)).toBe(202);
    await test.info().attach(`bag-native-bow-${direction}.png`, {
      body: png,
      contentType: 'image/png',
    });
    await page.keyboard.press('Escape');
    await expect
      .poll(async () => (await getDiagnosticSnapshot(page)).activeScenes)
      .toContain(meadow);
    expect((await obj(page, meadow, player))?.visible).toBe(true);
    expect(await saveState()).toEqual(prior);
  }
});
