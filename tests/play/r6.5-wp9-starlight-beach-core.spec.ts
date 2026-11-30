import { expect, type Page, test } from '@playwright/test';
import { SHORELINE_SURGE_RACE_ID } from '../../src/content/r65RaceExpansion';
import {
  BEACH_RACE_ROUTE_READY_FLAG,
  DUNE_WIND_MARKER_DISCOVERY_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
} from '../../src/content/r65StarlightBeach';
import { getDiagnosticSnapshot, waitForNamedObject } from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  visible: boolean;
  active: boolean;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(expectedScene) === true;
  }, sceneKey);
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    diagnostics?.startScene(key);
  }, sceneKey);
  await waitForScene(page, sceneKey);
}

async function movePlayer(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ key, nextX, nextY }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      diagnostics?.setArcadeSpritePosition(key, 'world-player-unicorn', nextX, nextY);
    },
    { key: sceneKey, nextX: x, nextY: y },
  );
}

test('Starlight Beach boots as a playable first-class exploration region', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));

  await page.goto('/?scene=beach&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'StarlightBeachScene');
  await page.waitForTimeout(450);

  const snapshot = await page.evaluate(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot() ?? null;
  });
  const beach = snapshot?.scenes.find(({ key }) => key === 'StarlightBeachScene');
  const player = beach?.objects.find(({ name }) => name === 'world-player-unicorn');

  expect(browserErrors).toEqual([]);
  expect(beach).toBeTruthy();
  expect(player?.visible).toBe(true);
  expect(player?.active).toBe(true);
  expect(
    beach?.objects.some(({ name }) => name === 'gateway:starlight-beach-whispering-woods'),
  ).toBe(true);
});

test('Whispering Woods and Starlight Beach connect through the physical walk-through gateway', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  await startScene(page, 'WhisperingWoodsScene');

  await movePlayer(page, 'WhisperingWoodsScene', 3180, 1690);
  await waitForScene(page, 'StarlightBeachScene');

  await movePlayer(page, 'StarlightBeachScene', 120, 1140);
  await waitForScene(page, 'WhisperingWoodsScene');

  const activeScenes = await page.evaluate(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes ?? [];
  });
  expect(activeScenes).toContain('WhisperingWoodsScene');
  expect(activeScenes).not.toContain('StarlightBeachScene');
});

test('Skipper directs the player to the unlocked Shoreline Surge race in Star Dunes', async ({
  page,
}) => {
  const beach = 'StarlightBeachScene';
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, beach);
  await waitForNamedObject(page, beach, 'r6.5-wp12-race-entry:shoreline-surge');

  const observeBeach = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === beach)?.objects ?? [];

  const expectGuidance = async (expected: RegExp) => {
    await expect
      .poll(
        async () =>
          (await observeBeach()).find(
            ({ name, visible }) => name === 'world-feedback-guidance-text' && visible,
          )?.text ?? '',
        { timeout: 12_000 },
      )
      .toMatch(expected);
  };

  const holdKeyUntil = async (key: string, confirmed: () => Promise<void>) => {
    await page.keyboard.down(key);
    try {
      await confirmed();
    } finally {
      await page.keyboard.up(key);
    }
  };

  const interact = async (x: number, y: number, label: string, confirmed: () => Promise<void>) => {
    await movePlayer(page, beach, x, y);
    await expect
      .poll(
        async () =>
          (await observeBeach()).find(
            ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
          )?.text,
      )
      .toBe(label);
    await holdKeyUntil('KeyE', confirmed);
  };

  await movePlayer(page, beach, 2850, 720);
  await expect
    .poll(async () =>
      (await observeBeach()).some(
        ({ text, visible }) => visible && text?.includes('Help Skipper finish Follow the Wind'),
      ),
    )
    .toBe(true);

  await interact(2400, 940, 'Talk to Skipper', () =>
    expectGuidance(/Help me test a shoreline route/),
  );
  await interact(2760, 920, 'Listen', async () => {
    await expect
      .poll(() =>
        page.evaluate(
          (id) =>
            JSON.parse(
              localStorage.getItem('unicorn-valley.save') ?? '{}',
            ).collections?.discoveryIds.includes(id),
          DUNE_WIND_MARKER_DISCOVERY_ID,
        ),
      )
      .toBe(true);
  });
  await interact(3110, 1610, 'Feel', () => expectGuidance(/route sketch in Star Dunes/));
  await interact(2400, 940, 'Talk to Skipper', () =>
    expectGuidance(/Shoreline Surge is ready.*Star Dunes/),
  );
  await interact(2580, 820, 'Inspect', () =>
    expectGuidance(/For Shoreline Surge.*east.*Star Dunes/),
  );

  await page.reload();
  await waitForScene(page, beach);
  await expect
    .poll(() =>
      page.evaluate(
        ({ quest, flag }) => {
          const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
          return [save.quests?.byQuestId[quest]?.status, save.world?.flags[flag]];
        },
        { quest: SKIPPER_FOLLOW_THE_WIND_QUEST_ID, flag: BEACH_RACE_ROUTE_READY_FLAG },
      ),
    )
    .toEqual(['completed', true]);

  await interact(2850, 720, 'Race', () => waitForScene(page, 'RaceScene'));
  await waitForNamedObject(page, 'RaceScene', `r6.5-wp12-race-theme:${SHORELINE_SURGE_RACE_ID}`);
  await holdKeyUntil('Escape', () => waitForScene(page, beach));
});
