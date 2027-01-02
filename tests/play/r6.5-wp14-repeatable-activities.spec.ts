import { walkThroughDoor } from '../support/walkThroughDoor';
import { expect, type Page, test } from '@playwright/test';
import {
  CORAL_SHELL_STORIES_QUEST_ID,
  MOON_SPECKLE_SHELL_ITEM_ID,
  SHELL_STORY_CARD_ITEM_ID,
  SUNRISE_SPIRAL_SHELL_ITEM_ID,
  WAVE_FAN_SHELL_ITEM_ID,
} from '../../src/content/r65StarlightBeach';
import { SAVE_SCHEMA_CHECKPOINT_STORAGE_KEY_PREFIX } from '../../src/game/save/SaveRepository';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import {
  BEACHCOMBING_BASKET,
  BEACHCOMBING_NOTEBOOK,
  STARLIGHT_BEACH_MAP,
} from '../../src/game/world/StarlightBeachMap';
import {
  clickNamedObject,
  dragNamedObjectTo,
  getDiagnosticSnapshot,
  openDiagnostics,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';
import { tapWorldPoint } from '../support/starlightWorld';

interface SavedActivityState {
  inventory: {
    itemQuantities: Record<string, number>;
  };
  activities: {
    miniGameRecords: Record<string, number>;
  };
  collections: {
    discoveryIds: string[];
    memoryIds: string[];
  };
}

async function seedActivityPrerequisites(page: Page, initialShimmer = 0): Promise<void> {
  await page.addInitScript((seedShimmer) => {
    if (localStorage.getItem('unicorn-valley.save')) return;
    const timestamp = '2026-09-04T20:30:00.000Z';
    localStorage.setItem(
      'unicorn-valley.save',
      JSON.stringify({
        schemaVersion: 2,
        createdAt: timestamp,
        lastSavedAt: timestamp,
        profile: {
          name: 'Star',
          appearance: {},
          currentLocationId: 'location:sunbeam-village',
          unlockedAbilityIds: [],
        },
        inventory: {
          itemQuantities: seedShimmer > 0 ? { 'item:rainbow-run-sparkle': seedShimmer } : {},
          ownedCosmeticIds: [],
          ownedDecorationIds: [],
          specialItemIds: [],
        },
        relationships: { byCharacterId: {} },
        quests: {
          byQuestId: {
            'quest:maple-wobbly-cake-plan': {
              status: 'completed',
              currentStepId: null,
              completedAt: timestamp,
            },
            'quest:coral-shells-with-stories': {
              status: 'completed',
              currentStepId: null,
              completedAt: timestamp,
            },
          },
        },
        world: {
          flags: {
            'flag:beachcombing-ready': true,
            'flag:coral-shell-stories-complete': true,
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
          memoryIds: [
            'memory:economy-reward:completed:quest:maple-wobbly-cake-plan',
            'memory:economy-reward:completed:quest:coral-shells-with-stories',
            'memory:economy-reward:activity:maple-baking:first-complete',
          ],
        },
      }),
    );
  }, initialShimmer);
}

async function readSave(page: Page): Promise<SavedActivityState> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}'));
}

async function holdMeasure(page: Page, objectName: string, milliseconds: number): Promise<void> {
  await waitForNamedObject(page, 'MapleBakingActivityScene', objectName);
  await page.keyboard.down('Space');
  await page.waitForTimeout(milliseconds);
  await page.keyboard.up('Space');
}

test('WP14 Maple baking reuses the cake table and rewards a strong repeat bake', async ({
  page,
}) => {
  // Full keyboard/drag recipe and save assertions passed within 90 seconds on
  // the CI software renderer; only the final return ran out of test time.
  // Keep every real user interaction and reward assertion in this long E2E.
  test.setTimeout(120_000);
  await seedActivityPrerequisites(page, 2);
  await openDiagnostics(page);
  await startScene(page, 'VillageInteriorScene', {
    interiorId: 'bakery',
    returnScene: 'SunbeamVillageScene',
  });
  const startingBalance =
    (await readSave(page)).inventory.itemQuantities['item:rainbow-run-sparkle'] ?? 0;

  await setArcadeSpritePosition(page, 'VillageInteriorScene', 'world-player-unicorn', 750, 835);
  await page.waitForTimeout(120);
  await page.keyboard.press('e');
  await waitForNamedObject(page, 'VillageInteriorScene', 'h3-r2-repeat-confirm:yes');
  await clickNamedObject(page, 'VillageInteriorScene', 'h3-r2-repeat-confirm:yes');
  await waitForScene(page, 'MapleBakingActivityScene');

  await waitForNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-stage:recipe');
  await clickNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-recipe:sunshine');

  await holdMeasure(page, 'h3-r2-baking-measure:flour', 1470);
  await holdMeasure(page, 'h3-r2-baking-measure:milk', 1120);
  await holdMeasure(page, 'h3-r2-baking-measure:sparkle', 860);

  await waitForNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-stage:mix');
  for (let stir = 0; stir < 24; stir += 1) {
    await page.keyboard.press('ArrowRight');
  }

  await waitForNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-stage:stack');
  const stackSnapshot = await getDiagnosticSnapshot(page);
  const initialLayerTwo = stackSnapshot.scenes
    .find((scene) => scene.key === 'MapleBakingActivityScene')
    ?.objects.find((object) => object.name === 'h3-r2-baking-layer:2');
  expect(initialLayerTwo?.interactive).toBe(false);

  for (const [layer, x, y] of [
    [1, 616, 520],
    [2, 668, 456],
    [3, 622, 392],
  ] as const) {
    await dragNamedObjectTo(page, 'MapleBakingActivityScene', `h3-r2-baking-layer:${layer}`, x, y);
    await page.waitForTimeout(220);
  }

  await waitForNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-stage:icing');
  for (let trace = 0; trace < 20; trace += 1) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(60);
  }

  await waitForNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-topping:clouds');
  await clickNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-topping:clouds');
  await waitForNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-finish:ribbon');
  await clickNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-finish:ribbon');
  await waitForNamedObject(page, 'MapleBakingActivityScene', 'h3-r2-baking-result');

  const saved = await readSave(page);
  expect(saved.activities.miniGameRecords['minigame:maple-baking-table']).toBe(1);
  expect(saved.collections.discoveryIds).toContain('discovery:sunshine-sprinkle-cake');
  expect(saved.collections.memoryIds).toContain('memory:r65-wp14-maple-baking-first-completion');
  const endingBalance = saved.inventory.itemQuantities['item:rainbow-run-sparkle'] ?? 0;
  expect(endingBalance).toBeGreaterThanOrEqual(startingBalance + 1);
  expect(endingBalance).toBeLessThanOrEqual(startingBalance + 2);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
  expect((await readSave(page)).inventory.itemQuantities['item:rainbow-run-sparkle']).toBe(
    endingBalance,
  );

  await page.keyboard.press('Escape');
  await waitForScene(page, 'VillageInteriorScene');
});

test('WP14 repeat baking shows the 1 Shimmer confirmation and blocks an unaffordable bake', async ({
  page,
}) => {
  await seedActivityPrerequisites(page, 0);
  await openDiagnostics(page);
  await startScene(page, 'VillageInteriorScene', {
    interiorId: 'bakery',
    returnScene: 'SunbeamVillageScene',
  });

  await setArcadeSpritePosition(page, 'VillageInteriorScene', 'world-player-unicorn', 750, 835);
  await page.waitForTimeout(120);
  await page.keyboard.press('e');

  await waitForNamedObject(page, 'VillageInteriorScene', 'h3-r2-repeat-confirm:title');
  await waitForNamedObject(page, 'VillageInteriorScene', 'h3-r2-repeat-confirm:yes');
  const snapshot = await getDiagnosticSnapshot(page);
  const yesButton = snapshot.scenes
    .find((scene) => scene.key === 'VillageInteriorScene')
    ?.objects.find((object) => object.name === 'h3-r2-repeat-confirm:yes');
  expect(yesButton?.visible).toBe(true);
  expect(yesButton?.interactive).toBe(false);
  expect(snapshot.activeScenes).not.toContain('MapleBakingActivityScene');

  await clickNamedObject(page, 'VillageInteriorScene', 'h3-r2-repeat-confirm:no');
});

async function findPicture(page: Page, index: number) {
  await clickNamedObject(page, 'CoralBeachcombingActivityScene', `wp14-beachcombing-spot:${index}`);
}

test('WP14 Coral beachcombing records a notebook page and returns safely to the Beach', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seedActivityPrerequisites(page);
  await openDiagnostics(page);

  await startScene(page, 'WhisperingWoodsScene');
  await setArcadeSpritePosition(page, 'WhisperingWoodsScene', 'world-player-unicorn', 2940, 1690);
  await walkThroughDoor(page, 'ArrowRight', 'StarlightBeachScene');
  await waitForScene(page, 'StarlightBeachScene');
  await waitForNamedObject(page, 'StarlightBeachScene', 'wp14-activity-entry:coral-beachcombing');

  for (const [x, y, id] of [
    [820, 760, 'shell-cove'],
    [1900, 1630, 'tide-pools'],
    [2480, 760, 'star-dunes'],
    [3130, 1510, 'moonlit-point'],
  ] as const) {
    await setArcadeSpritePosition(page, 'StarlightBeachScene', 'world-player-unicorn', x, y);
    await expect
      .poll(async () => (await readSave(page)).collections.discoveryIds)
      .toContain('discovery:beach-' + id);
  }
  await setArcadeSpritePosition(
    page,
    'StarlightBeachScene',
    'world-player-unicorn',
    BEACHCOMBING_NOTEBOOK.x,
    BEACHCOMBING_NOTEBOOK.y,
  );
  await page.waitForTimeout(120);
  await page.keyboard.press('e');
  await waitForScene(page, 'CoralBeachcombingActivityScene');
  await waitForNamedObject(
    page,
    'CoralBeachcombingActivityScene',
    'wp14-beachcombing-trail:crab-tracks',
  );

  const room = 'CoralBeachcombingActivityScene';
  const visits = (await getDiagnosticSnapshot(page)).scenes
    .find((s) => s.key === room)
    ?.objects.filter((o) => o.name?.startsWith('coral-visit:'));
  expect(visits?.map((o) => o.text)).toEqual(['Visited', 'Visited', 'Visited', 'Visited']);
  // The region plus its four landmarks already earned the separate five-discovery bonus.
  const walk = await readSave(page);
  expect(walk.inventory.itemQuantities['item:rainbow-run-sparkle']).toBe(1);
  expect(walk.activities.miniGameRecords['minigame:coral-beachcombing']).toBeUndefined();
  await clickNamedObject(page, room, 'coral-play');
  await waitForNamedObject(page, room, 'coral-targets');

  for (const index of [1, 2, 3, 4]) {
    await clickNamedObject(
      page,
      'CoralBeachcombingActivityScene',
      `wp14-beachcombing-spot:${index}`,
    );
  }
  await waitForNamedObject(page, 'CoralBeachcombingActivityScene', 'wp14-beachcombing-result');

  const saved = await readSave(page);
  expect(saved.activities.miniGameRecords['minigame:coral-beachcombing']).toBe(1);
  expect(saved.collections.discoveryIds).toContain('discovery:crab-track-notebook-page');
  expect(saved.collections.memoryIds).toContain(
    'memory:r65-wp14-coral-beachcombing-first-completion',
  );
  expect(saved.inventory.itemQuantities['item:rainbow-run-sparkle']).toBe(3);

  await page.keyboard.press('Escape');
  await waitForScene(page, 'StarlightBeachScene');
  await waitForNamedObject(page, 'StarlightBeachScene', 'wp14-activity-entry:coral-beachcombing');
});

test('Coral’s three-shell story unlocks Adventure beachcombing and keeps the collected shells', async ({
  page,
}, testInfo) => {
  const beach = 'StarlightBeachScene';
  const activityEntry = 'wp14-activity-entry:coral-beachcombing';
  await openDiagnostics(page, '/?scene=beach&diagnostics=1');
  await waitForScene(page, beach);
  await waitForNamedObject(page, beach, 'beach-content:coral-story-table');

  const objects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === beach)?.objects ?? [];
  const move = (x: number, y: number) =>
    setArcadeSpritePosition(page, beach, 'world-player-unicorn', x, y);
  const interact = async (x: number, y: number, label: string) => {
    await move(x, y);
    await expect
      .poll(async () =>
        (await objects()).some(
          ({ name, text, visible }) =>
            name === 'exploration-interaction-prompt-label' && text === label && visible,
        ),
      )
      .toBe(true);
    await page.keyboard.press('KeyE');
  };
  const questStatus = () =>
    page.evaluate(
      (id) =>
        JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}').quests?.byQuestId[id]
          ?.status,
      CORAL_SHELL_STORIES_QUEST_ID,
    );

  expect((await objects()).some(({ name }) => name === activityEntry)).toBe(false);
  await interact(900, 1050, 'Talk to Coral');
  await expect.poll(questStatus).toBe('active');

  const shells = [
    { x: 1030, y: 900, id: SUNRISE_SPIRAL_SHELL_ITEM_ID },
    { x: 2080, y: 1710, id: MOON_SPECKLE_SHELL_ITEM_ID },
    { x: 2970, y: 1640, id: WAVE_FAN_SHELL_ITEM_ID },
  ];
  const markerNames = [
    'shell-cove:sunrise-spiral',
    'beach-shell:moon-speckle-shell',
    'beach-shell:wave-fan-shell',
  ];
  for (const [index, { x, y, id }] of shells.entries()) {
    await waitForNamedObject(page, beach, markerNames[index]);
    await move(x, y);
    await expect.poll(async () => (await readSave(page)).inventory.itemQuantities[id]).toBe(1);
    await expect
      .poll(async () => (await objects()).some((o) => o.name === markerNames[index] && o.visible))
      .toBe(false);
  }

  await interact(900, 820, 'Arrange');
  await interact(900, 1050, 'Talk to Coral');
  await expect.poll(questStatus).toBe('completed');
  await waitForNamedObject(page, beach, activityEntry);
  await waitForNamedObject(page, beach, 'beach-content:beachcombing-basket');
  expect((await objects()).find((o) => o.name === activityEntry)).toMatchObject({
    x: BEACHCOMBING_NOTEBOOK.x,
    y: BEACHCOMBING_NOTEBOOK.y,
    visible: true,
  });
  expect(
    (await objects()).find((o) => o.name === 'beach-content:beachcombing-basket'),
  ).toMatchObject({ x: BEACHCOMBING_BASKET.x, y: BEACHCOMBING_BASKET.y, visible: true });
  await move(BEACHCOMBING_BASKET.x + 100, BEACHCOMBING_BASKET.y + 100);
  await page.waitForTimeout(350);
  await page.screenshot({ path: testInfo.outputPath('coral-grounded-supplies.png') });
  await interact(BEACHCOMBING_BASKET.x, BEACHCOMBING_BASKET.y, 'Beachcomb');
  await expect
    .poll(async () => (await readSave(page)).collections.discoveryIds)
    .toContain('discovery:beachcombing-basics');
  await interact(BEACHCOMBING_NOTEBOOK.x, BEACHCOMBING_NOTEBOOK.y, 'Start beachcombing');
  await waitForScene(page, 'CoralBeachcombingActivityScene');
  await waitForNamedObject(
    page,
    'CoralBeachcombingActivityScene',
    'wp14-beachcombing-trail:crab-tracks',
  );
  await page.keyboard.press('Escape');
  await waitForScene(page, beach);

  await page.reload();
  await waitForScene(page, beach);
  await waitForNamedObject(page, beach, activityEntry);
  const saved = await readSave(page);
  expect(await questStatus()).toBe('completed');
  for (const id of [...shells.map(({ id }) => id), SHELL_STORY_CARD_ITEM_ID]) {
    expect(saved.inventory.itemQuantities[id]).toBe(1);
  }
});

test('Coral pays only for four different observations on a fresh Adventure page', async ({
  page,
}) => {
  // Two full Adventure pages can exceed the default 45s under the hosted runner.
  // Keep the exact duplicate, receipt and wallet assertions with a bounded test budget.
  test.setTimeout(75_000);
  await seedActivityPrerequisites(page);
  await openDiagnostics(page);
  const room = 'CoralBeachcombingActivityScene';
  const balance = async () =>
    (await readSave(page)).inventory.itemQuantities['item:rainbow-run-sparkle'] ?? 0;
  await startScene(page, room);
  await page.keyboard.press('Enter');
  await waitForNamedObject(page, room, 'coral-targets');
  for (const key of ['1', '2', '3', '4']) await page.keyboard.press(key);
  const objects = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === room)!.objects;
  expect(objects.find((o) => o.name === 'coral-targets')?.text).toContain('0/4');
  await clickNamedObject(page, room, objects.find((o) => o.name?.startsWith('coral-cell:'))!.name!);
  for (const index of [1, 2, 2, 3]) await findPicture(page, index);
  expect(await balance()).toBe(0);
  await findPicture(page, 4);
  await waitForNamedObject(page, room, 'coral-page-receipt');
  await page.keyboard.press('5');
  expect(await balance()).toBe(2);
  await clickNamedObject(page, room, 'coral-next-page');
  await waitForNamedObject(page, room, 'coral-targets');
  expect(await balance()).toBe(2);
  for (const index of [2, 1, 4, 4, 3]) await findPicture(page, index);
  await waitForNamedObject(page, room, 'coral-page-receipt');
  expect(await balance()).toBe(4);
  expect((await readSave(page)).activities.miniGameRecords['minigame:coral-beachcombing']).toBe(2);
});

test('Coral practice pages never change the Adventure notebook or wallet', async ({ page }) => {
  await seedActivityPrerequisites(page, 6);
  await openDiagnostics(page);
  const room = 'CoralBeachcombingActivityScene';
  await startScene(page, room, {
    miniGameSession: {
      gameId: 'coral-beachcombing',
      source: 'just-games',
      sideEffectPolicy: 'sandbox',
      returnTarget: { sceneKey: 'JustGamesScene', mode: 'start' },
    },
  });
  const before = await readSave(page);
  await clickNamedObject(page, room, 'coral-play');
  await waitForNamedObject(page, room, 'coral-targets');
  for (const index of [1, 2, 3, 4]) await findPicture(page, index);
  await waitForNamedObject(page, room, 'wp14-beachcombing-result');
  const after = await readSave(page);
  expect(after.inventory).toEqual(before.inventory);
  expect(after.collections).toEqual(before.collections);
  expect(after.activities).toEqual(before.activities);
});

test('Coral retries a failed fourth clue and cannot pay again on reload', async ({ page }) => {
  const room = 'CoralBeachcombingActivityScene';
  await seedActivityPrerequisites(page);
  await openDiagnostics(page);
  await startScene(page, room);
  await waitForNamedObject(page, room, 'coral-page-offer');
  await clickNamedObject(page, room, 'coral-play');
  await waitForNamedObject(page, room, 'coral-targets');
  for (const index of [1, 2, 3]) await findPicture(page, index);
  const before = await readSave(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('unicorn-valley.save.schema.')) {
        Storage.prototype.setItem = original;
        throw new DOMException('Full', 'QuotaExceededError');
      }
      return original.call(this, key, value);
    };
  });
  await findPicture(page, 4);
  await expect
    .poll(async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find((scene) => scene.key === room)
        ?.objects.some((o) => o.text?.includes('Could not save this page')),
    )
    .toBe(true);
  expect(await readSave(page)).toEqual(before);
  await findPicture(page, 4);
  await waitForNamedObject(page, room, 'coral-page-receipt');
  const saved = await readSave(page);
  expect(saved.inventory.itemQuantities['item:rainbow-run-sparkle']).toBe(2);
  await page.reload();
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await startScene(page, room);
  await waitForNamedObject(page, room, 'wp14-beachcombing-trail:tidepool-star');
  expect((await readSave(page)).activities.miniGameRecords['minigame:coral-picture-hunt']).toBe(1);
  expect((await readSave(page)).inventory).toEqual(saved.inventory);
});

test('WP07B Expert practice needs a continuous icing path and offers a free replay', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openDiagnostics(page);
  const scene = 'MapleBakingActivityScene';
  const read = () => page.evaluate(() => localStorage.getItem('unicorn-valley.save'));
  const original = await read();
  for (const [key, name] of [
    ['TitleScene', 'title-menu-just-games'],
    ['JustGamesScene', 'just-games-card:wobbly-cake'],
    ['JustGamesScene', 'just-games-play'],
    [scene, 'baking-level:Expert'],
    [scene, 'h3-r2-baking-recipe:rainbow'],
  ]) {
    await waitForNamedObject(page, key, name);
    await clickNamedObject(page, key, name);
  }
  for (const id of ['flour', 'milk', 'sparkle'])
    await holdMeasure(page, 'h3-r2-baking-measure:' + id, 375);
  await waitForNamedObject(page, scene, 'h3-r2-baking-stage:mix');
  for (let i = 0; i < 36; i++) await page.keyboard.press('ArrowRight');
  for (const [layer, x, y] of [
    [1, 616, 520],
    [2, 668, 456],
    [3, 622, 392],
  ]) {
    const object = 'h3-r2-baking-layer:' + layer;
    await waitForNamedObject(page, scene, object);
    await dragNamedObjectTo(page, scene, object, x, y);
    await page.waitForTimeout(220);
  }
  const icing = 'h3-r2-baking-icing-trace';
  await waitForNamedObject(page, scene, icing);
  const rect = await page.locator('#game-container canvas').boundingBox();
  if (!rect) throw Error('Missing cake table');
  const move = (t: number) =>
    page.mouse.move(
      rect.x + (rect.width * (420 + 440 * t)) / 1280,
      rect.y + (rect.height * (420 + 28 * Math.sin(t * Math.PI * 7))) / 720,
    );
  await move(1);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(350);
  const objects = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === scene)?.objects;
  expect(objects?.some((o) => o.visible && o.name === icing)).toBe(true);
  for (const section of [0, 1]) {
    await move(section / 2);
    await page.mouse.down();
    for (let step = 1; step <= 20; step++) await move(section / 2 + step / 40);
    await page.mouse.up();
  }
  for (const action of ['topping:stars', 'finish:swirl']) {
    await waitForNamedObject(page, scene, 'h3-r2-baking-' + action);
    await clickNamedObject(page, scene, 'h3-r2-baking-' + action);
  }
  await waitForNamedObject(page, scene, 'baking-technique');
  const report = (await getDiagnosticSnapshot(page)).scenes
    .find((s) => s.key === scene)
    ?.objects.find((o) => o.name === 'baking-technique');
  expect(report?.text).toContain('Expert');
  await clickNamedObject(page, scene, 'baking-again');
  await waitForNamedObject(page, scene, 'baking-level:Guided');
  await clickNamedObject(page, scene, 'baking-level:Guided');
  await page.keyboard.press('Escape');
  await waitForScene(page, 'JustGamesScene');
  expect(await read()).toBe(original);
});

async function startPaidBakeAtFlour(page: Page) {
  await seedActivityPrerequisites(page, 2);
  await openDiagnostics(page);
  const bakery = 'VillageInteriorScene';
  const activity = 'MapleBakingActivityScene';
  await startScene(page, bakery, { interiorId: 'bakery', returnScene: 'SunbeamVillageScene' });
  const balance = async () =>
    (await readSave(page)).inventory.itemQuantities['item:rainbow-run-sparkle'] ?? 0;
  const before = await balance();
  expect(before).toBe(2);
  await setArcadeSpritePosition(page, bakery, 'world-player-unicorn', 750, 835);
  await waitForNamedObject(page, bakery, 'world-player-unicorn');
  await page.keyboard.press('e');
  await waitForNamedObject(page, bakery, 'h3-r2-repeat-confirm:yes');
  await clickNamedObject(page, bakery, 'h3-r2-repeat-confirm:yes');
  await waitForNamedObject(page, activity, 'h3-r2-baking-stage:recipe');
  expect(await balance()).toBe(before - 1);
  await clickNamedObject(page, activity, 'h3-r2-baking-recipe:sunshine');
  await waitForNamedObject(page, activity, 'h3-r2-baking-measure:flour');
  return { balance, before, bakery };
}

test('WP07B cancelling a paid repeat bake returns exactly one Shimmer across reload', async ({
  page,
}) => {
  const { balance, before, bakery } = await startPaidBakeAtFlour(page);
  await page.keyboard.press('Escape');
  await waitForScene(page, bakery);
  expect(await balance()).toBe(before);
  await page.reload();
  await waitForScene(page, 'TitleScene');
  expect(await balance()).toBe(before);
});

test('WP07B reloading mid-bake refunds once without recording a cake', async ({ page }) => {
  const { balance, before } = await startPaidBakeAtFlour(page);
  const charged = await readSave(page);
  // A cached document can resume the same paid bake.
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })),
  );
  expect(await balance()).toBe(before - 1);
  await page.reload();
  await waitForScene(page, 'TitleScene');
  const reopened = await readSave(page);
  expect(reopened.activities.miniGameRecords).toEqual(charged.activities.miniGameRecords);
  expect(reopened.collections).toEqual(charged.collections);
  expect(await balance()).toBe(before);
  await page.reload();
  await waitForScene(page, 'TitleScene');
  expect(await balance()).toBe(before);
});

test('WP07B an old baking tab cannot refund a different Adventure', async ({ page }) => {
  const { balance, before } = await startPaidBakeAtFlour(page);
  const createdAt = '2026-09-05T12:00:00.000Z';
  // A real replacement writes the authoritative schema checkpoint as well as the primary.
  await page.evaluate(
    ({ key, prefix, createdAt }) => {
      const original = localStorage.getItem(key);
      if (!original) throw new Error('Missing paid Adventure');
      const replacement = JSON.parse(original);
      replacement.createdAt = createdAt;
      const value = JSON.stringify(replacement);
      localStorage.setItem(prefix + replacement.schemaVersion, value);
      localStorage.setItem(key, value);
    },
    { key: SAVE_STORAGE_KEY, prefix: SAVE_SCHEMA_CHECKPOINT_STORAGE_KEY_PREFIX, createdAt },
  );
  await page.reload();
  await waitForScene(page, 'TitleScene');
  expect(await readSave(page)).toMatchObject({ createdAt });
  expect(await balance()).toBe(before - 1);
});

test.describe('PT-38 shell props on sand', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('walking to the visible physical shells with real touch collects each identity once', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const beach = 'StarlightBeachScene';
    await openDiagnostics(page, '/?scene=beach&diagnostics=1');
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    const shells = STARLIGHT_BEACH_MAP.discoverySpots.filter((spot) => 'itemId' in spot);
    for (const [index, spot] of shells.entries()) {
      const names = [
        'shell-cove:sunrise-spiral',
        'beach-shell:moon-speckle-shell',
        'beach-shell:wave-fan-shell',
      ];
      await waitForNamedObject(page, beach, names[index]);
      const before = { x: spot.position.x, y: spot.position.y + 145 };
      await setArcadeSpritePosition(page, beach, 'world-player-unicorn', before.x, before.y);
      expect((await readSave(page)).inventory.itemQuantities[spot.itemId] ?? 0).toBe(0);
      await tapWorldPoint(page, beach, spot.position, true);
      await expect
        .poll(async () => (await readSave(page)).inventory.itemQuantities[spot.itemId], {
          timeout: 15_000,
        })
        .toBe(1);
      await expect
        .poll(async () =>
          (await getDiagnosticSnapshot(page)).scenes
            .find((s) => s.key === beach)
            ?.objects.some((o) => o.name === names[index] && o.visible),
        )
        .toBe(false);
      await tapWorldPoint(page, beach, spot.position, true);
      expect((await readSave(page)).inventory.itemQuantities[spot.itemId]).toBe(1);
    }
  });
});
