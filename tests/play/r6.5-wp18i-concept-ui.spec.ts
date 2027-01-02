import { walkThroughDoor } from '../support/walkThroughDoor';
import { MAPLE_CAKE_QUEST_ID } from '../../src/content/r6VillageContent';
import { PICNIC_READY_FLAG, PICNIC_RAINBOW_FLAG } from '../../src/content/r4PicnicEvent';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { RAINBOW_MEADOW_LAYOUT } from '../../src/game/world/RainbowMeadowMap';
import { mkdirSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const SCREENSHOT_DIR = 'playtest-artifacts/screenshots';
const WORLD_PLAYER_NAME = 'world-player-unicorn';

interface DiagnosticObjectSnapshot {
  name: string;
  text: string | null;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight: number;
  visible: boolean;
}

interface DiagnosticSceneSnapshot {
  key: string;
  objects: DiagnosticObjectSnapshot[];
}

interface BrowserDiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticSceneSnapshot[];
}

interface BrowserDiagnosticsApi {
  snapshot(): BrowserDiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function seedIntroducedPip(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.clear();
    const timestamp = new Date().toISOString();
    const save = {
      schemaVersion: 2,
      createdAt: timestamp,
      lastSavedAt: timestamp,
      profile: {
        name: null,
        appearance: {},
        currentLocationId: 'location:moonflower-glade',
        unlockedAbilityIds: [],
      },
      inventory: {
        itemQuantities: {},
        ownedCosmeticIds: [],
        ownedDecorationIds: [],
        specialItemIds: [],
      },
      relationships: { byCharacterId: {} },
      quests: { byQuestId: {} },
      world: {
        flags: {
          'flag:pip-intro-appeared': true,
          'flag:pip-welcome-complete': true,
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
        memoryIds: [],
      },
    };
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem('unicorn-valley.save.schema.2', serialised);
  });
}

async function seedMeadowPicnic(page: Page): Promise<void> {
  const save = createDefaultSave();
  save.quests.byQuestId[MAPLE_CAKE_QUEST_ID] = {
    status: 'completed',
    currentStepId: null,
    completedAt: new Date().toISOString(),
  };
  save.world.flags[PICNIC_READY_FLAG] = true;
  save.world.flags[PICNIC_RAINBOW_FLAG] = true;
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.clear();
      const serialised = JSON.stringify(value);
      localStorage.setItem(key, serialised);
      localStorage.setItem(`${key}.schema.${value.schemaVersion}`, serialised);
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
}

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    diagnostics.startScene(key);
  }, sceneKey);
  await page.waitForFunction((expectedScene) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(expectedScene) === true;
  }, sceneKey);
}

async function positionPlayer(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ key, objectName, targetX, targetY }) => {
      const diagnostics = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      diagnostics.setArcadeSpritePosition(key, objectName, targetX, targetY);
    },
    { key: sceneKey, objectName: WORLD_PLAYER_NAME, targetX: x, targetY: y },
  );
}

async function getScene(page: Page, sceneKey: string): Promise<DiagnosticSceneSnapshot> {
  return page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = diagnostics?.snapshot().scenes.find((candidate) => candidate.key === key);
    if (!scene) {
      throw new Error(`Missing scene ${key}.`);
    }
    return scene;
  }, sceneKey);
}

async function waitForActionLabel(page: Page, expected: string): Promise<void> {
  await expect
    .poll(async () => {
      const scene = await getScene(page, 'MoonflowerGladeScene');
      return scene.objects.find(
        (object) => object.name === 'exploration-interaction-prompt-label' && object.visible,
      )?.text;
    })
    .toBe(expected);
}

async function captureEvidence(page: Page, filename: string): Promise<void> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: `${SCREENSHOT_DIR}/${filename}`, fullPage: true });
}

function objectByName(scene: DiagnosticSceneSnapshot, name: string): DiagnosticObjectSnapshot {
  const object = scene.objects.find((candidate) => candidate.name === name);
  if (!object) {
    throw new Error(`Missing ${name}.`);
  }
  return object;
}

const TABLET_VIEWPORTS = [
  { name: '16:9', width: 1280, height: 720 },
  { name: '16:10 reference', width: 1280, height: 800 },
  { name: '4:3', width: 1024, height: 768 },
  { name: 'small landscape', width: 960, height: 600 },
  { name: 'large landscape', width: 1600, height: 1000 },
] as const;

const CORE_HUD_OBJECTS = [
  'exploration-shell-map-button',
  'exploration-shell-bag-button',
  'exploration-shell-book-button',
  'exploration-shell-settings-nav-button',
  'exploration-shell-shimmer-panel',
  'exploration-location-title-panel',
  'tablet-movement-pad',
  'touch-movement-gallop',
  'exploration-tablet-hint-panel',
] as const;

test.describe('R6.5-WP18I concept-grade tablet HUD', () => {
  test.use({ viewport: { width: 1280, height: 800 }, hasTouch: true });

  test('uses the approved concept hierarchy instead of scattered HUD boxes', async ({ page }) => {
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await startScene(page, 'MoonflowerGladeScene');
    const scene = await getScene(page, 'MoonflowerGladeScene');

    const map = objectByName(scene, 'exploration-shell-map-button');
    const bag = objectByName(scene, 'exploration-shell-bag-button');
    const book = objectByName(scene, 'exploration-shell-book-button');
    const settings = objectByName(scene, 'exploration-shell-settings-nav-button');
    for (const item of [map, bag, book, settings]) {
      expect(item.visible).toBe(true);
      expect(item.y).toBeCloseTo(52, 0);
      expect(item.displayHeight).toBeGreaterThanOrEqual(64);
    }
    expect(map.x).toBeLessThan(bag.x);
    expect(bag.x).toBeLessThan(book.x);
    expect(book.x).toBeLessThan(settings.x);
    expect(settings.x - map.x).toBeLessThan(430);

    const shimmer = objectByName(scene, 'exploration-shell-shimmer-panel');
    const location = objectByName(scene, 'exploration-location-title-panel');
    expect(shimmer.visible).toBe(true);
    expect(location.visible).toBe(true);
    expect(shimmer.y).toBeCloseTo(52, 0);
    expect(location.y).toBeCloseTo(52, 0);
    expect(shimmer.x).toBeGreaterThan(settings.x);
    expect(location.x).toBeGreaterThan(shimmer.x);

    const movementPad = objectByName(scene, 'tablet-movement-pad');
    const gallop = objectByName(scene, 'touch-movement-gallop');
    const hint = objectByName(scene, 'exploration-tablet-hint-panel');
    expect(movementPad.visible).toBe(true);
    expect(movementPad.x).toBeLessThan(280);
    expect(movementPad.y).toBeGreaterThan(470);
    expect(gallop.visible).toBe(true);
    expect(gallop.x).toBeGreaterThan(1120);
    expect(gallop.y).toBeGreaterThan(500);
    expect(hint.visible).toBe(false);
    expect(hint.x).toBeGreaterThan(420);
    expect(hint.x).toBeLessThan(860);
    expect(hint.y).toBeGreaterThan(630);

    const contextualAction = objectByName(scene, 'exploration-interaction-prompt');
    expect(contextualAction.x).toBeGreaterThan(930);
    expect(contextualAction.x).toBeLessThan(gallop.x);
    expect(contextualAction.y).toBeGreaterThan(500);

    await captureEvidence(page, 'wp18i-exploration-idle.png');
  });

  test('renders explicit Talk while the cottage door uses actual movement without an action button', async ({
    page,
  }) => {
    await seedIntroducedPip(page);
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await startScene(page, 'MoonflowerGladeScene');

    await positionPlayer(page, 'MoonflowerGladeScene', 1110, 825);
    await waitForActionLabel(page, 'Talk');
    const scene = await getScene(page, 'MoonflowerGladeScene');
    expect(objectByName(scene, 'exploration-interaction-prompt').visible).toBe(true);
    expect(objectByName(scene, 'exploration-tablet-hint').text).toBe('Pip');
    await captureEvidence(page, 'wp18i-talk.png');

    await positionPlayer(page, 'MoonflowerGladeScene', 560, 790);
    await expect
      .poll(
        async () =>
          objectByName(
            await getScene(page, 'MoonflowerGladeScene'),
            'exploration-interaction-prompt',
          ).visible,
      )
      .toBe(false);
    await captureEvidence(page, 'wp18i-enter.png');
    await walkThroughDoor(page, 'ArrowUp', 'CottageInteriorScene');
  });

  test('keeps the concept composition contained across the landscape tablet matrix', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await seedMeadowPicnic(page);
    for (const viewport of TABLET_VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/?diagnostics=1');
      await waitForDiagnostics(page);
      await startScene(page, 'RainbowMeadowScene');

      const metrics = await page.evaluate(() => ({
        width: innerWidth,
        height: innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
      }));
      expect(metrics.scrollWidth, `${viewport.name} horizontal overflow`).toBeLessThanOrEqual(
        metrics.width,
      );
      expect(metrics.scrollHeight, `${viewport.name} vertical overflow`).toBeLessThanOrEqual(
        metrics.height,
      );

      // Meadow's default arrival is the movement-only Sunbeam gateway, not a
      // contextual action. Keep the blank panel hidden instead of manufacturing
      // a button for a physical walk-through threshold.
      const arrival = await getScene(page, 'RainbowMeadowScene');
      const player = objectByName(arrival, WORLD_PLAYER_NAME);
      expect(player.x).toBeCloseTo(RAINBOW_MEADOW_LAYOUT.sunbeamGateway.approach.x, 0);
      expect(player.y).toBeCloseTo(RAINBOW_MEADOW_LAYOUT.sunbeamGateway.approach.y, 0);
      expect(objectByName(arrival, 'exploration-tablet-hint-panel').visible).toBe(false);
      expect(objectByName(arrival, 'exploration-interaction-prompt').visible).toBe(false);

      // Exercise an actual explicit Talk target at every viewport. The canonical
      // completed Maple/picnic fixture places Marigold at the fixed picnic hill.
      const marigold = RAINBOW_MEADOW_LAYOUT.picnicHill.marigold;
      await positionPlayer(page, 'RainbowMeadowScene', marigold.x - 190, marigold.y);
      await page.keyboard.down('ArrowRight');
      try {
        await expect
          .poll(async () => {
            const world = await getScene(page, 'RainbowMeadowScene');
            const hint = objectByName(world, 'exploration-tablet-hint');
            const action = objectByName(world, 'exploration-interaction-prompt-label');
            return {
              hint: hint.visible ? hint.text : null,
              action: action.visible ? action.text : null,
              panel: objectByName(world, 'exploration-tablet-hint-panel').visible,
            };
          })
          .toEqual({ hint: 'Marigold', action: 'Talk', panel: true });
      } finally {
        await page.keyboard.up('ArrowRight');
      }
      const scene = await getScene(page, 'RainbowMeadowScene');
      for (const name of CORE_HUD_OBJECTS) {
        expect(objectByName(scene, name).visible, `${viewport.name}: ${name}`).toBe(true);
      }
      expect(objectByName(scene, 'exploration-interaction-prompt').visible).toBe(true);
      await captureEvidence(page, `wp18i-matrix-talk-${viewport.width}x${viewport.height}.png`);
    }
  });

  test('keeps scene-owned Bag and Settings controls in the concept surface system', async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await page.waitForTimeout(700);

    await startScene(page, 'InventoryScene');
    await page.waitForTimeout(250);
    const bag = await getScene(page, 'InventoryScene');
    for (const name of [
      'inventory-modal-panel',
      'bag-close-button',
      'bag-list-panel',
      'bag-detail-panel',
      'wp18j-inventory-close-icon',
    ]) {
      expect(objectByName(bag, name).visible, name).toBe(true);
    }
    expect(bag.objects.some(({ name }) => name === 'bag-shop-button')).toBe(false);
    expect(bag.objects.some(({ name }) => name.startsWith('concept-modal-surface:'))).toBe(false);
    await captureEvidence(page, 'wp18i-bag.png');

    await page.goto('/?scene=glade&diagnostics=1');
    await waitForDiagnostics(page);
    await expect
      .poll(async () => {
        try {
          return (await getScene(page, 'ExplorationHudOverlayScene')).objects.length;
        } catch {
          return 0;
        }
      })
      .toBeGreaterThan(0);
    const overlay = await getScene(page, 'ExplorationHudOverlayScene');
    const settingsButton = objectByName(overlay, 'exploration-hud-overlay-settings-nav-button');
    const canvasBox = await page.locator('canvas').boundingBox();
    if (!canvasBox) {
      throw new Error('Game canvas has no browser bounds.');
    }
    await page.mouse.click(
      canvasBox.x + (settingsButton.x / 1280) * canvasBox.width,
      canvasBox.y + (settingsButton.y / 720) * canvasBox.height,
    );
    await page.waitForFunction(() => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return diagnostics?.snapshot().activeScenes.includes('SettingsScene') === true;
    });
    await page.waitForTimeout(250);
    const settings = await getScene(page, 'SettingsScene');
    for (const name of [
      'settings-panel',
      'settings-done-surface',
      'settings-row-surface-muted',
      'settings-tab-sound',
      'settings-tab-world',
    ]) {
      expect(objectByName(settings, name).visible, name).toBe(true);
    }
    await captureEvidence(page, 'wp18i-settings.png');
  });

  test('captures decoration and race surfaces in the same touch-first visual family', async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await page.waitForTimeout(700);

    await page.goto('/?scene=cottage&diagnostics=1');
    await waitForDiagnostics(page);
    await page.evaluate(() => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      diagnostics?.startScene('CottageDecorateScene', {
        slotId: 'cottage-slot:centre-rug',
      });
    });
    await page.waitForFunction(() => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return diagnostics?.snapshot().activeScenes.includes('CottageDecorateScene') === true;
    });
    await page.waitForTimeout(300);
    await captureEvidence(page, 'wp18i-decoration.png');

    await page.goto('/?scene=race&diagnostics=1');
    await waitForDiagnostics(page);
    await page.waitForFunction(() => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return diagnostics?.snapshot().activeScenes.includes('RaceScene') === true;
    });
    const raceControls = page.locator('[data-race-mobile-controls="true"]');
    await expect(raceControls).toBeVisible();
    await expect(raceControls).toHaveClass(/is-landscape-tablet/);
    const run = page.locator('[data-race-action="run"]');
    const jump = page.locator('[data-race-action="jump"]');
    await expect(run).toBeVisible();
    await expect(jump).toBeVisible();
    expect(await run.evaluate((element) => getComputedStyle(element).backgroundImage)).toContain(
      'linear-gradient',
    );
    expect(await jump.evaluate((element) => getComputedStyle(element).backgroundImage)).toContain(
      'linear-gradient',
    );
    await captureEvidence(page, 'wp18i-race.png');
  });
});
