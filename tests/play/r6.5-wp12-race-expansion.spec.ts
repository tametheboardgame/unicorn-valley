import { expect, test, type Page } from '@playwright/test';
import { SUNRISE_SPRINT_RACE_ID } from '../../src/content/r3RaceIds';
import { CRYSTAL_CASCADE_RACE_ID } from '../../src/content/r5RaceIds';
import {
  RAINBOW_CUP_COMPLETE_FLAG,
  RAINBOW_CUP_PENNANT_ITEM_ID,
} from '../../src/content/r65RaceExpansion';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { RAINBOW_MEADOW_LOCATION_ID } from '../../src/game/world/RainbowMeadowMap';
import {
  RAINBOW_RUN_HUB_LAYOUT,
  RAINBOW_RUN_HUB_LOCATION_ID,
} from '../../src/game/world/RainbowRunHubMap';
import { clickNamedObject, waitForNamedObject } from '../support/browserDiagnostics';

const PETAL_PARADE_RACE_ID = 'race-course:rainbow-meadow-petal-parade';
const MOONCAP_TRAIL_RACE_ID = 'race-course:whispering-woods-mooncap-trail';
const SHORELINE_SURGE_RACE_ID = 'race-course:starlight-beach-shoreline-surge';

interface DiagnosticObject {
  name: string;
  text: string | null;
  interactive: boolean;
  visible: boolean;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
  state?: { raceStarted?: boolean };
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
  selectRaceCourse(courseId: string): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(key) ?? false;
  }, sceneKey);
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are not installed.');
    }
    diagnostics.startScene(key);
  }, sceneKey);
  await waitForScene(page, sceneKey);
}

async function movePlayer(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ key, nextX, nextY }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) {
        throw new Error('Browser diagnostics are not installed.');
      }
      diagnostics.setArcadeSpritePosition(key, 'world-player-unicorn', nextX, nextY);
    },
    { key: sceneKey, nextX: x, nextY: y },
  );
}

async function startRace(page: Page, courseId: string): Promise<void> {
  await page.evaluate((id) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are not installed.');
    }
    diagnostics.selectRaceCourse(id);
    diagnostics.startScene('RaceScene');
  }, courseId);
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes('RaceScene') ?? false;
  });
  await page.waitForFunction((id) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const race = diagnostics?.snapshot().scenes.find(({ key }) => key === 'RaceScene');
    return race?.objects.some(({ name }) => name === `r6.5-wp12-race-theme:${id}`) ?? false;
  }, courseId);
}

async function sceneSnapshot(page: Page, sceneKey: string): Promise<DiagnosticScene> {
  return page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = diagnostics?.snapshot().scenes.find((candidate) => candidate.key === key);
    if (!scene) {
      throw new Error(`Missing diagnostics for ${key}.`);
    }
    return scene;
  }, sceneKey);
}

test('WP12 exposes coherent regional race and Cup entry points', async ({ page }) => {
  await waitForDiagnostics(page);

  await startScene(page, 'RainbowRunEntryScene');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const hub = diagnostics?.snapshot().scenes.find(({ key }) => key === 'RainbowRunEntryScene');
    return (
      hub?.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:petal-parade') &&
      hub.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:rainbow-cup')
    );
  });
  const hub = await sceneSnapshot(page, 'RainbowRunEntryScene');
  expect(hub.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:petal-parade')).toBe(true);
  expect(hub.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:rainbow-cup')).toBe(true);

  await startScene(page, 'WhisperingWoodsScene');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const woods = diagnostics?.snapshot().scenes.find(({ key }) => key === 'WhisperingWoodsScene');
    return (
      woods?.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:mooncap-trail') ?? false
    );
  });

  // Starlight Beach is intentionally lazy-registered. Exercise the real Woods gateway so this
  // acceptance check preserves that loading contract rather than forcing the scene into startup.
  await movePlayer(page, 'WhisperingWoodsScene', 3180, 1690);
  await waitForScene(page, 'StarlightBeachScene');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const beach = diagnostics?.snapshot().scenes.find(({ key }) => key === 'StarlightBeachScene');
    return (
      beach?.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:shoreline-surge') ?? false
    );
  });
});

test('WP12 new courses reuse shared RaceScene controls and receive distinct themes', async ({
  page,
}) => {
  await waitForDiagnostics(page);

  const courses = [
    [PETAL_PARADE_RACE_ID, 'Petal Parade'],
    [MOONCAP_TRAIL_RACE_ID, 'Mooncap Trail'],
    [SHORELINE_SURGE_RACE_ID, 'Shoreline Surge'],
  ] as const;

  for (const [courseId, courseName] of courses) {
    await startRace(page, courseId);
    const race = await sceneSnapshot(page, 'RaceScene');
    expect(race.objects.some(({ name }) => name === `r6.5-wp12-race-theme:${courseId}`)).toBe(true);
    expect(race.objects.some(({ text }) => text?.includes(courseName))).toBe(true);
    expect(race.objects.some(({ name }) => name === 'race-assistance-control')).toBe(true);
    expect(
      race.objects.some(
        ({ name, interactive }) => name === 'race-assistance-toggle' && interactive,
      ),
    ).toBe(true);
  }
});

test('WP12 Mooncap Trail visibly exposes its Root Hop shortcut route', async ({ page }) => {
  await waitForDiagnostics(page);
  await startRace(page, MOONCAP_TRAIL_RACE_ID);
  const race = await sceneSnapshot(page, 'RaceScene');
  expect(race.objects.some(({ text }) => text?.includes('ROOT HOP'))).toBe(true);
  expect(race.objects.some(({ text }) => text?.includes('Jump into the glowing route'))).toBe(true);
});

test('the Rainbow Cup board reopens after Sunrise Sprint and records the final finish', async ({
  page,
}) => {
  test.setTimeout(75_000);
  const hub = 'RainbowRunEntryScene';
  const board = 'r6.5-wp12-rainbow-cup-overlay';
  const save = createDefaultSave();
  save.profile.name = 'Cup racer';
  save.profile.currentLocationId = RAINBOW_RUN_HUB_LOCATION_ID;
  for (const raceId of [
    SUNRISE_SPRINT_RACE_ID,
    PETAL_PARADE_RACE_ID,
    MOONCAP_TRAIL_RACE_ID,
    SHORELINE_SURGE_RACE_ID,
  ]) {
    save.activities.racesById[raceId] = { bestTimeMs: 18_000, ribbonIds: [] };
  }
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await waitForDiagnostics(page);
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:rainbow-cup');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const { x, y } = RAINBOW_RUN_HUB_LAYOUT.cupBoard.approach;
  await movePlayer(page, hub, x, y);
  await expect
    .poll(async () => {
      return (await sceneSnapshot(page, hub)).objects.find(
        (object) => object.name === 'exploration-tablet-hint' && object.visible,
      )?.text;
    })
    .toBe('Rainbow Cup');
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, hub, board);
  const before = await sceneSnapshot(page, hub);
  expect(before.objects.some(({ text }) => text === '4 of 5 finished. Every finish counts.')).toBe(
    true,
  );

  await clickNamedObject(page, hub, `rainbow-cup-race:${SUNRISE_SPRINT_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, board);

  await clickNamedObject(page, hub, `rainbow-cup-race:${CRYSTAL_CASCADE_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().scenes.find(({ key }) => key === 'RaceScene')?.state?.raceStarted;
  });
  await page.keyboard.down('ArrowRight');
  try {
    await waitForNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  const race = await sceneSnapshot(page, 'RaceScene');
  expect(race.objects.find(({ name }) => name === 'race-finish-rewards')?.text).toContain(
    'Rainbow Cup Pennant earned for your Cottage',
  );
  await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  await waitForNamedObject(page, hub, board);
  const after = await sceneSnapshot(page, hub);
  const crystalStatus = after.objects.find(
    ({ name }) => name === `rainbow-cup-status:${CRYSTAL_CASCADE_RACE_ID}`,
  );
  expect(crystalStatus?.text).toContain('Best');
  expect(after.objects.some(({ text }) => text?.includes('Rainbow Cup Complete!'))).toBe(true);

  await clickNamedObject(page, hub, 'rainbow-cup-close');
  await expect
    .poll(async () => (await sceneSnapshot(page, hub)).objects.some(({ name }) => name === board))
    .toBe(false);
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, 'RainbowMeadowScene', 'world-player-unicorn');
  await page.reload();
  const continuedSave = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(continuedSave.profile.currentLocationId).toBe(RAINBOW_MEADOW_LOCATION_ID);
  expect(continuedSave.world.flags[RAINBOW_CUP_COMPLETE_FLAG]).toBe(true);
  expect(continuedSave.inventory.itemQuantities[RAINBOW_CUP_PENNANT_ITEM_ID]).toBe(1);
});
