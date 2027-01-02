import { expect, type Page, test } from '@playwright/test';
import { LUMA_COMPANION_HATCHED_FLAG } from '../../src/content/r4EggArc';
import { CRYSTAL_GROTTO_GLOWING_FLAG } from '../../src/content/r6CrystalBrookDepthContent';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../src/content/r6GladeHomeContent';
import { FIREFLY_GROVE_LIT_FLAG } from '../../src/content/r6WhisperingWoodsDepthContent';
import { LIGHT_FOUND_SEA_QUEST_ID } from '../../src/content/r65CrossRegionFollowUp';
import {
  GRAND_FINAL_RACE_ID,
  RAINBOW_CUP_PENNANT_ITEM_ID,
} from '../../src/content/r65RaceExpansion';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../src/content/r5WhisperingWoods';
import { RACE_HUB_CUPS, RIDER_CUP_EVENT_IDS } from '../../src/game/racing/RaceHubCups';
import { VALLEY_RACING_PENNANT_EVENTS } from '../../src/game/racing/RainbowCup';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  isNamedObjectVisible,
  openDiagnostics,
  startScene,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

async function seedWonderbookProgress(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const timestamp = '2026-09-05T07:30:00.000Z';
    localStorage.setItem(
      'unicorn-valley.save',
      JSON.stringify({
        schemaVersion: 2,
        createdAt: timestamp,
        lastSavedAt: timestamp,
        profile: {
          name: 'Star',
          appearance: {},
          currentLocationId: 'moonflower-cottage',
          unlockedAbilityIds: [],
        },
        inventory: {
          itemQuantities: {},
          ownedCosmeticIds: [],
          ownedDecorationIds: [],
          specialItemIds: [],
        },
        relationships: {
          byCharacterId: {
            'character:pip': {
              friendshipPoints: 18,
              flags: [],
            },
          },
        },
        quests: { byQuestId: {} },
        world: {
          flags: {},
          discoveredZoneIds: [],
          changedObjectIds: ['wp13-persistent:shore-starwell-lantern'],
          uniqueDiscoveryIds: [],
        },
        home: {
          ownedFurnitureIds: [],
          furnitureBySlot: {},
          gardenFlags: {},
        },
        activities: {
          racesById: {
            'race-course:rainbow-meadow-petal-parade': {
              bestTimeMs: 81234,
              ribbonIds: ['item:petal-parade-finisher-ribbon'],
            },
          },
          miniGameRecords: {
            'minigame:maple-baking-table': 2,
            'minigame:coral-beachcombing': 1,
          },
        },
        collections: {
          discoveryIds: [
            'discovery:moonflower-glade',
            'discovery:sunshine-sprinkle-cake',
            'discovery:tidepool-star-notebook-page',
            'discovery:petal-parade-ribbons',
          ],
          memoryIds: ['memory:r65-wp14-maple-baking-first-completion'],
        },
      }),
    );
  });
}

async function startWonderbook(page: Page): Promise<void> {
  await startScene(page, 'WonderbookScene', { returnScene: 'MoonflowerGladeScene' });
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-section-friends');
}

async function visibleTexts(page: Page): Promise<string[]> {
  const snapshot = await getDiagnosticSnapshot(page);
  return (
    snapshot.scenes
      .find((scene) => scene.key === 'WonderbookScene')
      ?.objects.filter((object) => object.visible && object.text)
      .map((object) => object.text as string) ?? []
  );
}

test('WP15 Wonderbook surfaces friends, places, races and gentle long-term goals', async ({
  page,
}) => {
  await seedWonderbookProgress(page);
  await openDiagnostics(page);
  await startWonderbook(page);

  for (const section of ['friends', 'places', 'races', 'discoveries', 'goals']) {
    await waitForNamedObject(page, 'WonderbookScene', `wonderbook-section-${section}`);
  }

  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-section-friends');
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-sticker:character:pip');
  let texts = await visibleTexts(page);
  expect(texts).toContain('Pip');
  expect(texts).toContain('Good Friend');
  expect(texts).toContain('Someone to meet...');

  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-section-places');
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-sticker:region:sunbeam-village');
  texts = await visibleTexts(page);
  expect(texts).toContain('Sunbeam Village');
  expect(texts.some((text) => text.includes('Cake styles 2 of 3'))).toBe(true);

  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-next-page');
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-sticker:region:starlight-beach');
  texts = await visibleTexts(page);
  expect(texts).toContain('Starlight Beach');
  expect(texts.some((text) => text.includes('Beach notebook 1 of 3'))).toBe(true);

  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-section-races');
  await waitForNamedObject(
    page,
    'WonderbookScene',
    'wonderbook-sticker:race-course:rainbow-meadow-petal-parade',
  );
  texts = await visibleTexts(page);
  expect(texts).toContain('Petal Parade');
  expect(texts).toContain('Course finished ✨');

  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-section-goals');
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-sticker:goal:valley-explorer');
  texts = await visibleTexts(page);
  expect(texts).toContain('Valley Explorer');
  expect(texts).toContain('Friendship Garden');
  expect(texts).toContain('Ribbon Journey');
  expect(texts).toContain('Curiosity Cabinet');
  expect(texts.some((text) => text.includes('never chores'))).toBe(true);
  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-next-page');
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-sticker:goal:grand-final-express');
  texts = await visibleTexts(page);
  expect(texts).toContain('Grand Final Express');
  expect(texts.some((text) => text.includes('1 of 16 events finished'))).toBe(true);
  expect(texts.some((text) => text.includes('Any place counts'))).toBe(true);
});

test('Pip’s Cottage ending lights the lantern and updates the Wonderbook after a reload', async ({
  page,
}) => {
  const completedAt = '2026-12-10T12:00:00.000Z';
  const save = createDefaultSave(completedAt);
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  save.world.flags['flag:luma-stays-home'] = true;
  save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = true;
  save.world.flags[FIREFLY_GROVE_LIT_FLAG] = true;
  save.collections.discoveryIds.push(HOLLOW_TREE_HEART_DISCOVERY_ID);
  save.quests.byQuestId[LIGHT_FOUND_SEA_QUEST_ID] = {
    status: 'completed',
    currentStepId: null,
    completedAt,
  };
  await openDiagnostics(page);
  await page.evaluate((state) => {
    const serialised = JSON.stringify(state);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem(`unicorn-valley.save.schema.${state.schemaVersion}`, serialised);
  }, save);

  const cottage = 'CottageInteriorScene';
  const glow = 'cottage-valley-lights:glow';
  await startScene(page, cottage, { playerPosition: { x: 1034, y: 518 } });
  await waitForNamedObject(page, cottage, 'core-npc:pip:world');
  expect(await isNamedObjectVisible(page, cottage, glow)).toBe(false);
  await page.keyboard.down('KeyE');
  try {
    await waitForNamedObject(page, cottage, 'dialogue-production-continue', { polling: 70 });
  } finally {
    await page.keyboard.up('KeyE');
  }
  await clickNamedObject(page, cottage, 'dialogue-production-continue');
  await waitForNamedObject(page, cottage, glow);

  await page.reload();
  await waitForScene(page, 'TitleScene');
  await startScene(page, cottage);
  await waitForNamedObject(page, cottage, glow);
  await startWonderbook(page);
  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-section-goals');
  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-next-page');
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-sticker:goal:valley-lights');
  expect(await visibleTexts(page)).toContain('The lantern is home · Lovely!');
});

test('WP15 keeps the discovery secret filter and mystery presentation', async ({ page }) => {
  await seedWonderbookProgress(page);
  await openDiagnostics(page);
  await startWonderbook(page);

  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-section-discoveries');
  await waitForNamedObject(page, 'WonderbookScene', 'wonderbook-tab-secrets');
  await clickNamedObject(page, 'WonderbookScene', 'wonderbook-tab-secrets');

  await page.waitForFunction(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: {
        snapshot(): {
          scenes: Array<{
            key: string;
            objects: Array<{ visible: boolean; text?: string | null }>;
          }>;
        };
      };
    };
    const scene = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .scenes.find((candidate) => candidate.key === 'WonderbookScene');
    return (
      scene?.objects.some((object) => object.visible && object.text === 'A mystery...') ?? false
    );
  });

  const texts = await visibleTexts(page);
  expect(texts).toContain('A mystery...');
  expect(texts.some((text) => text.includes('Secret'))).toBe(true);
});

async function seedRaceRegister(page: Page): Promise<void> {
  let save = createDefaultSave('2026-12-30T08:00:00.000Z');
  save.profile.name = 'Star';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  // A legacy earned Pennant with a partial modern Cup register.
  for (const { courseId } of VALLEY_RACING_PENNANT_EVENTS) {
    save.activities.racesById[courseId] = { bestTimeMs: 23_000, ribbonIds: [] };
  }
  save.inventory.itemQuantities[RAINBOW_CUP_PENNANT_ITEM_ID] = 1;
  save.collections.discoveryIds.push(WHISPERING_WOODS_REGION_DISCOVERY_ID);
  save = recordCupTrail(save, 'woods', 0).save;
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem(
        `unicorn-valley.save.schema.${value.schemaVersion}`,
        JSON.stringify(value),
      );
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
}

async function openBookFromRealHud(page: Page, portrait = false): Promise<void> {
  await openDiagnostics(page);
  // Diagnostic starts deliberately stop all active scenes unless explicitly retaining the HUD.
  // This is a normal exploration-world entry; click the real Book control, not a diagnostic launch.
  await page.evaluate((usePortrait) => {
    const api = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: {
          startScene(sceneKey: string, data?: object, keepExplorationHud?: boolean): void;
        };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    api?.startScene(
      usePortrait ? 'SunbeamVillageScene' : 'VillageInteriorScene',
      usePortrait ? undefined : { interiorId: 'bakery', returnScene: 'SunbeamVillageScene' },
      true,
    );
  }, portrait);
  if (portrait) {
    await waitForScene(page, 'SunbeamVillageScene');
    const dock = page.getByRole('navigation', { name: 'Adventure controls' });
    await expect(dock).toBeVisible();
    await dock.getByRole('button', { name: 'Book' }).tap();
  } else {
    await waitForNamedObject(page, 'VillageInteriorScene', 'village-interior:bakery:room-shell');
    await waitForNamedObject(
      page,
      'ExplorationHudOverlayScene',
      'exploration-hud-overlay-book-button',
    );
    await clickNamedObject(
      page,
      'ExplorationHudOverlayScene',
      'exploration-hud-overlay-book-button',
    );
  }
  await waitForScene(page, 'WonderbookScene');
}

async function raceSaveState(page: Page) {
  return page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      activities: save.activities,
      pennant: save.inventory?.itemQuantities['item:rainbow-cup-pennant'],
      quest: save.quests?.byQuestId['quest:nova-first-race'],
    };
  }, SAVE_STORAGE_KEY);
}

test('PT-55 desktop Book button opens all four Cup spreads and a distinct Grand Final with legacy records intact', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seedRaceRegister(page);
  await openBookFromRealHud(page);
  const before = await raceSaveState(page);
  const scene = 'WonderbookScene';
  await clickNamedObject(page, scene, 'wonderbook-section-races');
  for (const [index, cup] of Object.values(RACE_HUB_CUPS).entries()) {
    if (index > 0) await clickNamedObject(page, scene, 'wonderbook-next-page');
    for (const id of cup.courseIds)
      await waitForNamedObject(page, scene, `wonderbook-sticker:${id}`);
    const texts = await visibleTexts(page);
    expect(texts).toContain(cup.title);
    expect(texts.some((text) => text.includes('6 of 16 Cup events finished'))).toBe(true);
    if (cup.courseIds.some((id) => id === RIDER_CUP_EVENT_IDS.woods)) {
      expect(texts.some((text) => text.includes('0/6 sparkles'))).toBe(true);
      await page.screenshot({ path: test.info().outputPath('pt55-woods-cup-desktop.png') });
    }
  }
  await clickNamedObject(page, scene, 'wonderbook-next-page');
  await waitForNamedObject(page, scene, `wonderbook-sticker:${GRAND_FINAL_RACE_ID}`);
  expect(await visibleTexts(page)).toContain('Locked · not finished yet');
  expect((await visibleTexts(page)).some((text) => text.includes('6/16 finished'))).toBe(true);
  await clickNamedObject(page, scene, 'wonderbook-section-goals');
  await waitForNamedObject(page, scene, 'wonderbook-sticker:goal:ribbon-journey');
  expect(await visibleTexts(page)).toContain('5 of 5 original courses finished · Lovely!');
  expect(await raceSaveState(page)).toEqual(before);
});

test.describe('PT-55 portrait touch', () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true });
  test('portrait Book button and native controls page through every Cup and the separate Final', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await seedRaceRegister(page);
    await openBookFromRealHud(page, true);
    const root = page.locator('[data-mobile-modal-companion="wonderbook"]');
    await expect(root).toBeVisible();
    await root.locator('[data-mobile-modal-action="section-races"]').click();
    for (const [index, cup] of Object.values(RACE_HUB_CUPS).entries()) {
      if (index > 0) await root.locator('[data-mobile-modal-action="next"]').click();
      await expect(root.locator('.mobile-modal-heading')).toContainText(cup.title);
      for (const id of cup.courseIds) {
        await expect(root.locator(`[data-mobile-modal-card="${id}"]`)).toBeVisible();
      }
      if (cup.courseIds.some((id) => id === RIDER_CUP_EVENT_IDS.woods))
        await expect(root).toContainText('0/6 sparkles');
    }
    await root.locator('[data-mobile-modal-action="next"]').click();
    await expect(root.locator(`[data-mobile-modal-card="${GRAND_FINAL_RACE_ID}"]`)).toBeVisible();
    await expect(root).toContainText('6/16 finished');
    await expect(root.locator('[data-mobile-modal-action="next"]')).toBeDisabled();
    await page.screenshot({ path: test.info().outputPath('pt55-grand-final-portrait.png') });
  });
});
