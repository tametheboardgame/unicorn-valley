import { expect, type Page, test } from '@playwright/test';
import { SHORELINE_SURGE_RACE_ID } from '../../src/content/r65RaceExpansion';
import {
  BEACH_RACE_ROUTE_READY_FLAG,
  DUNE_WIND_MARKER_DISCOVERY_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
} from '../../src/content/r65StarlightBeach';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import {
  BEACH_COAST,
  BEACH_CUP_DOOR,
  BEACH_CUP_HUB_LOCATION_ID,
  BEACH_CUP_LAYOUT,
  BEACH_TRANSPORT,
  STARLIGHT_BEACH_LOCATION_ID,
} from '../../src/game/world/StarlightBeachMap';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  waitForNamedObject,
} from '../support/browserDiagnostics';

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
  sceneState(
    sceneKey: string,
  ): { raceStarted: boolean | null; raceFinished: boolean | null } | null;
  arcadeSpriteMotion(
    sceneKey: string,
    objectName: string,
  ): { x: number; y: number; speed: number } | null;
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

  await movePlayer(page, 'StarlightBeachScene', 300, 1140);
  const promptName = 'gateway:starlight-beach-whispering-woods:prompt';
  await waitForNamedObject(page, 'StarlightBeachScene', promptName);
  await expect
    .poll(async () => {
      const beach = (await getDiagnosticSnapshot(page)).scenes.find(
        ({ key }) => key === 'StarlightBeachScene',
      );
      const prompt = beach?.objects.find(({ name, visible }) => name === promptName && visible);
      return prompt?.boundsX;
    })
    .toBeGreaterThanOrEqual(12);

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

test('Starlight Beach has an explorable pier and station with clearly closed travel', async ({
  page,
}) => {
  const beach = 'StarlightBeachScene';
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForNamedObject(page, beach, 'world-player-unicorn');

  const objects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === beach)?.objects ?? [];
  const focus = async (label: string) => {
    await expect
      .poll(
        async () =>
          (await objects()).find(
            ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
          )?.text,
      )
      .toBe(label);
    await page.keyboard.press('KeyE', { delay: 120 });
  };
  const guidance = async () =>
    (await objects()).find(
      ({ name, visible }) => name === 'world-feedback-guidance-text' && visible,
    )?.text;

  const { station, pier, arcade } = BEACH_TRANSPORT;
  await waitForNamedObject(page, beach, `beach-landmark:${station.label}`);
  await movePlayer(page, beach, station.position.x, station.position.y);
  await focus('Station noticeboard');
  await expect
    .poll(guidance)
    .toContain('Trains beyond Starlight Beach will run in a future update.');

  await movePlayer(page, beach, BEACH_COAST.pierX, 1930);
  await page.keyboard.down('ArrowDown');
  try {
    await expect
      .poll(async () => (await objects()).find(({ name }) => name === 'world-player-unicorn')?.y)
      .toBeGreaterThanOrEqual(2240);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  await movePlayer(page, beach, pier.position.x, pier.position.y);
  await focus('Island chart');
  await expect.poll(guidance).toContain('Ferries will sail in a future update.');
  await movePlayer(page, beach, arcade.position.x, arcade.position.y);
  await focus('Starlight Arcade');
  await expect.poll(guidance).toContain('Starlight Arcade is coming soon!');
  expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(beach);
});

test('Skipper unlocks Shoreline Surge inside the separate Beach Cup hub', async ({ page }) => {
  test.setTimeout(120_000);
  const beach = 'StarlightBeachScene';
  const hub = 'BeachCupEntryScene';
  const save = createDefaultSave();
  save.profile.name = 'Shoreline explorer';
  save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  const observe = async (scene: string) =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene)?.objects ?? [];
  const expectGuidance = async (scene: string, expected: RegExp) => {
    await expect
      .poll(
        async () =>
          (await observe(scene)).find(
            ({ name, visible }) => name === 'world-feedback-guidance-text' && visible,
          )?.text ?? '',
        { timeout: 12_000 },
      )
      .toMatch(expected);
  };
  const interact = async (
    scene: string,
    x: number,
    y: number,
    label: string,
    confirmed: () => Promise<void>,
  ) => {
    await movePlayer(page, scene, x, y);
    await expect
      .poll(
        async () =>
          (await observe(scene)).find(
            ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
          )?.text,
      )
      .toBe(label);
    await page.keyboard.down('KeyE');
    try {
      await confirmed();
    } finally {
      await page.keyboard.up('KeyE');
    }
  };
  const enterHub = () =>
    interact(beach, BEACH_CUP_DOOR.approach.x, BEACH_CUP_DOOR.approach.y, 'Enter Race Hub', () =>
      waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:shoreline-surge'),
    );
  const gate = BEACH_CUP_LAYOUT.shoreline;
  expect(
    (await observe(beach)).some(({ name }) => name === 'r6.5-wp12-race-entry:shoreline-surge'),
  ).toBe(false);
  await enterHub();
  await interact(hub, gate.x, gate.y + 95, 'Check unlock', () =>
    expectGuidance(hub, /Help Skipper finish Follow the Wind/),
  );
  await interact(hub, BEACH_CUP_LAYOUT.exit.x, BEACH_CUP_LAYOUT.exit.y, 'Return to Beach', () =>
    waitForNamedObject(page, beach, 'world-player-unicorn'),
  );
  await interact(beach, 2400, 940, 'Talk to Skipper', () =>
    expectGuidance(beach, /Help me test a shoreline route/),
  );
  await interact(beach, 2760, 920, 'Listen', async () => {
    await expect
      .poll(() =>
        page.evaluate(
          ({ key, id }) =>
            JSON.parse(localStorage.getItem(key) ?? '{}').collections?.discoveryIds.includes(id),
          { key: SAVE_STORAGE_KEY, id: DUNE_WIND_MARKER_DISCOVERY_ID },
        ),
      )
      .toBe(true);
  });
  await interact(beach, 3110, 1610, 'Feel', () =>
    expectGuidance(beach, /route sketch in Star Dunes/),
  );
  await interact(beach, 2400, 940, 'Talk to Skipper', () =>
    expectGuidance(beach, /Shoreline Surge is ready.*Starlight Beach Cup/),
  );
  await interact(beach, 2580, 820, 'Inspect', () =>
    expectGuidance(beach, /For Shoreline Surge.*Starlight Beach Cup/),
  );
  await page.reload();
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  await expect
    .poll(() =>
      page.evaluate(
        ({ key, quest, flag }) => {
          const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
          return [saved.quests?.byQuestId[quest]?.status, saved.world?.flags[flag]];
        },
        {
          key: SAVE_STORAGE_KEY,
          quest: SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
          flag: BEACH_RACE_ROUTE_READY_FLAG,
        },
      ),
    )
    .toEqual(['completed', true]);
  await enterHub();
  await interact(hub, gate.x, gate.y + 95, 'Race', () =>
    waitForNamedObject(page, 'RaceScene', `r6.5-wp12-race-theme:${SHORELINE_SURGE_RACE_ID}`),
  );
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          return api?.sceneState('RaceScene')?.raceStarted;
        }),
      { intervals: [150], timeout: 10_000 },
    )
    .toBe(true);
  await page.keyboard.down('ArrowRight');
  try {
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const api = (
              window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
            ).__UNICORN_VALLEY_DIAGNOSTICS__;
            return api?.sceneState('RaceScene')?.raceFinished;
          }),
        { intervals: [150], timeout: 45_000 },
      )
      .toBe(true);
    await waitForNamedObject(page, 'RaceScene', 'race-finish-exit-zone', { polling: 150 });
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const returned = (await observe(hub)).find(({ name }) => name === 'world-player-unicorn');
  expect(returned?.x).toBeCloseTo(gate.x, 0);
  expect(returned?.y).toBeCloseTo(gate.y + 95, 0);
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(saved.profile.currentLocationId).toBe(BEACH_CUP_HUB_LOCATION_ID);
  expect(saved.activities.racesById[SHORELINE_SURGE_RACE_ID]?.bestTimeMs).toBeGreaterThan(0);
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const restored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(restored.activities.racesById[SHORELINE_SURGE_RACE_ID]).toEqual(
    saved.activities.racesById[SHORELINE_SURGE_RACE_ID],
  );
  await interact(hub, BEACH_CUP_LAYOUT.exit.x, BEACH_CUP_LAYOUT.exit.y, 'Return to Beach', () =>
    waitForNamedObject(page, beach, 'world-player-unicorn'),
  );
  const outdoor = (await observe(beach)).find(({ name }) => name === 'world-player-unicorn');
  expect(outdoor?.x).toBeCloseTo(BEACH_CUP_DOOR.returnPoint.x, 0);
  expect(outdoor?.y).toBeCloseTo(BEACH_CUP_DOOR.returnPoint.y, 0);
});

test('visible dunes, headland and deep sea stop real galloping movement', async ({ page }) => {
  const beach = 'StarlightBeachScene';
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  const readPlayer = () =>
    page.evaluate((key) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.arcadeSpriteMotion(key, 'world-player-unicorn');
    }, beach);
  const edges = [
    { x: 2200, y: 520, key: 'ArrowUp', axis: 'y', min: 250, max: 320 },
    { x: 400, y: 420, key: 'ArrowLeft', axis: 'x', min: 180, max: 250 },
    { x: 3220, y: 1120, key: 'ArrowRight', axis: 'x', min: 3370, max: 3460 },
    { x: 2600, y: 1720, key: 'ArrowDown', axis: 'y', min: 1890, max: BEACH_COAST.waterY },
    { x: 1280, y: 2570, key: 'ArrowDown', axis: 'y', min: 2660, max: BEACH_COAST.deckEnd },
  ] as const;
  for (const edge of edges) {
    await movePlayer(page, beach, edge.x, edge.y);
    await page.keyboard.down('Shift');
    await page.keyboard.down(edge.key);
    try {
      await expect
        .poll(
          async () => {
            const player = await readPlayer();
            const position = player?.[edge.axis];
            return (
              position !== undefined &&
              position >= edge.min &&
              position <= edge.max &&
              Math.abs(position - edge[edge.axis]) > 100
            );
          },
          { timeout: 8_000, intervals: [100] },
        )
        .toBe(true);
      // Remain held after reaching the boundary to catch tunnelling or gaps.
      await page.waitForTimeout(550);
      const stopped = await readPlayer();
      expect(stopped?.[edge.axis]).toBeGreaterThanOrEqual(edge.min);
      expect(stopped?.[edge.axis]).toBeLessThanOrEqual(edge.max);
      expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(beach);
    } finally {
      await page.keyboard.up(edge.key);
      await page.keyboard.up('Shift');
    }
  }
});
