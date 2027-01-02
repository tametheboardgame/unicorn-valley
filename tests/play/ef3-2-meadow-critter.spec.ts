import { expect, test } from '@playwright/test';
import { dottie, DOTTIE_QUEST, wiggle, pipkin } from '../../src/content/valleyCritters';

import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import {
  type BrowserDiagnosticSnapshot,
  getDiagnosticSnapshot,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import { movePlayer, tapWorldPoint } from '../support/starlightWorld';

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
test('Dottie follows after reload and has one home after the rescue', async ({ page }) => {
  test.setTimeout(85000);
  const key = 'RainbowMeadowScene';
  const { den, lost: pond } = dottie;
  const ready = () => waitForNamedObject(page, key, 'dottie');
  const progress = () =>
    page.evaluate(
      ({ storage, id }) => JSON.parse(localStorage.getItem(storage) ?? '{}').quests.byQuestId[id],
      { storage: SAVE_STORAGE_KEY, id: DOTTIE_QUEST },
    );
  const critters = async () =>
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === key)
      ?.objects.filter((o) => o.name === 'dottie' && o.visible);
  const visit = async (p: typeof den | typeof pond) => {
    await movePlayer(page, key, p.x, p.y + 84);
    await tapWorldPoint(page, key, { x: p.x, y: p.y - 36 }, true);
  };
  await page.goto('/?scene=meadow&diagnostics=1');
  await ready();
  await movePlayer(page, key, den.x, den.y - 115);
  await page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
  const building = (await getDiagnosticSnapshot(page)).scenes
    .find((s) => s.key === key)
    ?.objects.find((o) => o.name === 'dottie-den');
  expect(building?.alpha).toBe(1);
  await visit(den);
  await expect
    .poll(progress)
    .toMatchObject({ status: 'active', currentStepId: 'quest-step:dottie-home:0' });
  await visit(pond);
  await expect.poll(progress).toMatchObject({ currentStepId: 'quest-step:dottie-home:1' });
  await page.reload();
  await ready();
  await expect.poll(async () => (await critters())?.[0].x).toBeLessThan(800);
  await visit(den);
  await expect.poll(progress).toMatchObject({ status: 'completed' });
  const finished = await progress();
  await page.reload();
  await ready();
  expect(await critters()).toHaveLength(1);
  expect((await critters())?.[0].x).toBeCloseTo(den.x + 89);
  await visit(den);
  expect(await progress()).toEqual(finished);
});

for (const [scene, key, c] of [
  ['brook', 'CrystalBrookScene', wiggle],
  ['woods', 'WhisperingWoodsScene', pipkin],
] as const) {
  test(c.name + ' can be found, reloaded and brought home by touch', async ({ page }) => {
    test.setTimeout(85000);
    const visit = async (p: { x: number; y: number }) => {
      await movePlayer(page, key, p.x, p.y + 84);
      await tapWorldPoint(page, key, { x: p.x, y: p.y - 36 }, true);
    };
    const progress = () =>
      page.evaluate(
        ({ storage, id }) => JSON.parse(localStorage.getItem(storage) ?? '{}').quests.byQuestId[id],
        { storage: SAVE_STORAGE_KEY, id: c.quest },
      );
    await page.goto('/?scene=' + scene + '&diagnostics=1');
    await waitForNamedObject(page, key, c.id);
    await visit(c.den);
    await expect
      .poll(progress)
      .toMatchObject({ status: 'active', currentStepId: 'quest-step:' + c.id + '-home:0' });
    await visit(c.lost);
    await expect.poll(progress).toMatchObject({ currentStepId: 'quest-step:' + c.id + '-home:1' });
    await page.reload();
    await waitForNamedObject(page, key, c.id);
    await visit(c.den);
    await expect.poll(progress).toMatchObject({ status: 'completed' });
    // Observe the trip home in the page. Serialising the whole Brook or Woods
    // for every position check can consume the animation's observation window.
    const homeX = c.den.x + 89;
    const arrived = await page.waitForFunction(
      ({ key, id, homeX }) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const positions = api
          ?.snapshot()
          .scenes.find((scene) => scene.key === key)
          ?.objects.filter((o) => o.name === id && o.visible)
          .map((o) => Math.round(o.x));
        return positions?.length === 1 && positions[0] === homeX ? positions : false;
      },
      { key, id: c.id, homeX },
      { timeout: 6000 },
    );
    expect(await arrived.jsonValue()).toEqual([homeX]);
  });
}

import { critters } from '../../src/content/valleyCritters';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { CROSSING_CABINET } from '../../src/game/world/StarlightArcadeMap';
import {
  BEACH_ARCADE_DOOR,
  STARLIGHT_BEACH_LOCATION_ID,
} from '../../src/game/world/StarlightBeachMap';
import { clickNamedObject } from '../support/browserDiagnostics';
import { arcadeCanvas } from '../support/arcadeCanvas';

test('a returning rescuer can play six crossings for one Shimmer and collect one reward', async ({
  page,
}) => {
  test.setTimeout(120000);
  const save = createDefaultSave();
  save.profile.name = 'River';
  save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 5;
  for (const c of critters)
    save.quests.byQuestId[c.quest] = {
      status: 'completed',
      completedAt: '2026-12-21T12:00:00.000Z',
      currentStepId: null,
    };
  await page.addInitScript(
    ({ key, seed }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
    },
    { key: SAVE_STORAGE_KEY, seed: save },
  );
  const wallet = () =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
  const beach = 'StarlightBeachScene',
    hall = 'StarlightArcadeScene',
    game = 'CritterCrossingScene';
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  await movePlayer(page, beach, BEACH_ARCADE_DOOR.outside.x, BEACH_ARCADE_DOOR.outside.y);
  await page.keyboard.down('ArrowUp');
  try {
    await waitForNamedObject(page, hall, 'crossing-cabinet');
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await movePlayer(page, hall, CROSSING_CABINET.approach.x, CROSSING_CABINET.approach.y);
  await tapWorldPoint(page, hall, CROSSING_CABINET.display, true);
  const find = async (name: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === game)
      ?.objects.find((o) => o.name === name && o.visible);
  const action = 'critter-crossing-action-label';
  await waitForNamedObject(page, game, action);
  expect((await wallet()).inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(5);
  const canvas = await arcadeCanvas(page);
  const targets = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === game)?.objects;
  const tap = async (name: string) => {
    const o = targets?.find((t) => t.name === name);
    if (!o) throw new Error('Missing ' + name);
    await canvas.tap(o.x, o.y);
  };
  await tap(action);
  const moves = [['0-0'], ['0-1'], ['2-1'], ['0-1', '1-0'], ['2-1'], ['0-0']];
  for (const [i, bridges] of moves.entries()) {
    await expect
      .poll(async () => (await find('critter-crossing-tally'))?.text, { timeout: 16000 })
      .toContain('Trip ' + (i + 1));
    for (const bridge of bridges) await tap('crossing-bridge-' + bridge);
    await tap(action);
  }
  await waitForNamedObject(page, game, 'critter-crossing-result-score');
  const next = await find('critter-crossing-result-action-label');
  if (!next) throw new Error('Missing next level');
  expect(next.text).toBe('Next level');
  await canvas.tap(next.x, next.y);
  await expect.poll(async () => (await find('crossing-level'))?.text).toContain('Level 2');
  expect((await find('critter-crossing-level-3'))?.interactive).toBe(false);
  const back = await find('critter-crossing-back-label');
  if (!back) throw new Error('Missing return button');
  await canvas.tap(back.x, back.y);
  await waitForNamedObject(page, hall, 'world-player-unicorn');
  const paid = await wallet();
  expect(paid.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(4);
  expect(paid.activities.starlightArcade.tickets).toBe(12);
  expect(paid.activities.starlightArcade.crossingCleared).toBe(1);
});
