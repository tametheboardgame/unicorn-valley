import { expect, type Page, test } from '@playwright/test';
import { LUMA_COMPANION_HATCHED_FLAG } from '../../src/content/r4EggArc';
import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_EXPRESS_TICKET_ITEM_ID,
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_TROPHY_ITEM_ID,
  GRAND_FINAL_UNICART_ITEM_ID,
  MOONLIT_POINT_SURF_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
  STAR_DUNES_DASH_RACE_ID,
  TIDE_POOL_SURF_RACE_ID,
} from '../../src/content/r65RaceExpansion';
import {
  BEACH_RACE_ROUTE_READY_FLAG,
  DUNE_WIND_MARKER_DISCOVERY_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
  STARLIGHT_FERRY_ADVANCE_TICKET_ITEM_ID,
} from '../../src/content/r65StarlightBeach';
import { getDailyArcadePrizes } from '../../src/content/starlightArcadePrizes';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { applyGrandFinalInvitation } from '../../src/game/racing/GrandFinalProgression';
import { getRiderTrailKey, RACE_HUB_CUPS } from '../../src/game/racing/RaceHubCups';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { LUMA_STAYS_HOME_FLAG } from '../../src/game/story/LumaCompanionState';
import {
  GRAND_FINAL_BUILDING_FOOTPRINTS,
  GRAND_FINAL_PLATFORM_BOARD_POINT,
  GRAND_FINAL_VENUE_LAYOUT,
  GRAND_FINAL_VENUE_LOCATION_ID,
} from '../../src/game/world/GrandFinalLocation';
import {
  GRAND_FINAL_ROOM_EXHIBIT,
  GRAND_FINAL_ROOM_EXIT,
  GRAND_FINAL_ROOM_RESIDENT,
  GRAND_FINAL_ROOMS,
} from '../../src/game/world/GrandFinalRooms';
import {
  arcadeBayEntrance,
  arcadeVendingApproach,
  CLOUD_CLAW_CABINET,
  PEARL_PITCH_CABINET,
  PIER_PUCK_CABINET,
  STARLIGHT_ARCADE_BAYS,
  STARLIGHT_ARCADE_CABINETS,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_STAIRS,
  STARLIGHT_GOLF_HOLES,
  STARLIGHT_ARCADE_VENDING,
  STARLIGHT_PRIZE_COUNTER,
  STARLIGHT_REELS_CABINET,
  STARLIGHT_REELS_CABINETS,
} from '../../src/game/world/StarlightArcadeMap';
import {
  BEACH_ARCADE_DOOR,
  BEACH_COAST,
  BEACH_CUP_DOOR,
  BEACH_CUP_HUB_LOCATION_ID,
  BEACH_CUP_LAYOUT,
  BEACH_FERRY_GATE,
  BEACH_STATION,
  BEACH_TRANSPORT,
  STARLIGHT_BEACH_LOCATION_ID,
  STARLIGHT_BEACH_MAP,
} from '../../src/game/world/StarlightBeachMap';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  startScene as startDiagnosticScene,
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
  ): {
    x: number;
    y: number;
    speed: number;
    camera: { worldX: number; worldY: number; worldWidth: number; worldHeight: number };
  } | null;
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

async function readBeachMotion(page: Page) {
  return page.evaluate(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.arcadeSpriteMotion('StarlightBeachScene', 'world-player-unicorn');
  });
}

// Use a settled camera and a genuine ground click. Unlike holding a direction until an
// external poll returns, the game's own navigation stops at the destination.
async function clickBeachGround(page: Page, x: number, y: number): Promise<void> {
  let previousCamera: { x: number; y: number } | undefined;
  await expect
    .poll(
      async () => {
        const player = await readBeachMotion(page);
        if (!player) return false;
        const camera = { x: player.camera.worldX, y: player.camera.worldY };
        const stable =
          previousCamera !== undefined &&
          Math.hypot(camera.x - previousCamera.x, camera.y - previousCamera.y) < 1;
        previousCamera = camera;
        return stable && player.speed < 4;
      },
      { intervals: [300], timeout: 12_000 },
    )
    .toBe(true);
  const player = await readBeachMotion(page);
  const bounds = await page.locator('#game-container canvas').boundingBox();
  if (!player || !bounds) throw new Error('Missing Beach player or canvas');
  const { worldX, worldY, worldWidth, worldHeight } = player.camera;
  await page.mouse.click(
    bounds.x + ((x - worldX) / worldWidth) * bounds.width,
    bounds.y + ((y - worldY) / worldHeight) * bounds.height,
  );
}

async function waitForBeachRaceState(
  page: Page,
  field: 'raceStarted' | 'raceFinished',
  timeout: number,
): Promise<void> {
  await page.waitForFunction(
    (state) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.sceneState('RaceScene')?.[state] === true;
    },
    field,
    { polling: 150, timeout },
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

test('Beach residents, closed transport and optional ferry advance ticket persist correctly', async ({
  page,
}) => {
  // The journey verifies two residents, the ticket transaction and a full reload.
  test.setTimeout(75_000);
  const beach = 'StarlightBeachScene';
  const save = createDefaultSave();
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 12;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  const objects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === beach)?.objects ?? [];

  for (const id of ['marina', 'copper', 'sandy', 'splash', 'sundae', 'seaglass']) {
    await waitForNamedObject(page, beach, `supporting-resident:resident:${id}`);
  }
  const ticketState = () =>
    page.evaluate(
      ({ key, currency, ticket }) => {
        const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
        const quantities = saved.inventory?.itemQuantities ?? {};
        return [quantities[currency] ?? 0, quantities[ticket] ?? 0];
      },
      {
        key: SAVE_STORAGE_KEY,
        currency: SHIMMER_ITEM_ID,
        ticket: STARLIGHT_FERRY_ADVANCE_TICKET_ITEM_ID,
      },
    );
  const body = async () =>
    (await objects()).find((object) => object.name === 'dialogue-production-body' && object.visible)
      ?.text;
  const talk = async (id: string, name: string, offset: number) => {
    await waitForNamedObject(page, beach, `supporting-resident:resident:${id}`);
    const resident = (await objects()).find(
      (object) => object.name === `supporting-resident:resident:${id}`,
    );
    if (!resident) throw new Error(`Missing resident ${id}`);
    await movePlayer(page, beach, resident.x + offset, resident.y);
    await expect
      .poll(
        async () =>
          (await objects()).find(
            ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
          )?.text,
      )
      .toBe(name);
    await page.keyboard.press('KeyE', { delay: 120 });
    await expect
      .poll(
        async () =>
          (await objects()).find(
            (object) => object.name === 'dialogue-production-speaker-name' && object.visible,
          )?.text,
      )
      .toBe(name);
  };
  const talkToMarina = () => talk('marina', 'Captain Marina', -96);

  await talk('copper', 'Conductor Copper', 96);
  await expect.poll(body).toMatch(/No trains are running/);
  await clickNamedObject(page, beach, 'dialogue-production-continue');
  await talkToMarina();
  await expect.poll(body).toMatch(/boat is not ready.*5 sparkles/);
  expect(await body()).not.toContain('50');
  await page.keyboard.press('Enter');
  await expect.poll(body).toBeUndefined();
  await expect.poll(ticketState).toEqual([12, 0]);

  await talkToMarina();
  await clickNamedObject(page, beach, 'dialogue-production-choice-2');
  await expect.poll(body).toMatch(/ticket.*safe in your bag/);
  await expect.poll(ticketState).toEqual([7, 1]);
  await clickNamedObject(page, beach, 'dialogue-production-continue');

  await page.reload();
  await talkToMarina();
  await expect.poll(body).toMatch(/already have your advance ticket/);
  expect((await objects()).some(({ name }) => name === 'dialogue-production-choice-2')).toBe(false);
  await expect.poll(ticketState).toEqual([7, 1]);
  await clickNamedObject(page, beach, 'dialogue-production-continue');
});

test('Whispering Woods and Starlight Beach connect through the physical walk-through gateway', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  await startScene(page, 'WhisperingWoodsScene');

  await waitForNamedObject(page, 'WhisperingWoodsScene', 'woods-beach-passage-boardwalk');
  await waitForNamedObject(
    page,
    'WhisperingWoodsScene',
    'gateway:whispering-woods-starlight-beach:sign',
  );
  await movePlayer(page, 'WhisperingWoodsScene', 2940, 1690);
  await page.keyboard.down('ArrowRight');
  try {
    await waitForScene(page, 'StarlightBeachScene');
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await waitForNamedObject(page, 'StarlightBeachScene', 'world-player-unicorn');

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

  await waitForNamedObject(
    page,
    'StarlightBeachScene',
    'gateway:starlight-beach-whispering-woods:sign',
  );
  await page.keyboard.down('ArrowLeft');
  try {
    await waitForScene(page, 'WhisperingWoodsScene');
  } finally {
    await page.keyboard.up('ArrowLeft');
  }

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
  // Hosted software rendering can advance Arcade physics much slower than wall time.
  // Keep the real held-key traversals and endpoints, with bounded per-leg deadlines.
  test.setTimeout(90_000);
  const travelPolling = { intervals: [400], timeout: 20_000 };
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

  const { station, pier } = BEACH_TRANSPORT;
  await waitForNamedObject(page, beach, `beach-landmark:${station.label}`);
  for (const name of [
    'beach-sign:Starlight Station',
    'beach-sign:Platform 1',
    'beach-departures-board',
    'beach-cup-sandcastle',
    'beach-sign:Shell Cove',
    'beach-sign:Driftwood Walk',
    'beach-sign:Tide Pools',
    'beach-sign:Star Dunes',
    'beach-sign:Moonlit Point',
  ]) {
    await waitForNamedObject(page, beach, name);
  }
  expect(
    (await objects()).some(({ name }) => name === 'beach-landmark:Entrance • Platform 1'),
  ).toBe(false);
  // Traverse the real ticket hall rather than teleporting onto the platform.
  await movePlayer(page, beach, BEACH_STATION.centreX, 795);
  await page.keyboard.down('ArrowUp');
  try {
    await expect
      .poll(async () => (await readBeachMotion(page))?.y, travelPolling)
      .toBeLessThan(395);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  // Stay on the platform and navigate to clear ground beside the noticeboard.
  // The real ground click prevents held-key overshoot when the runner speeds up.
  const stationApproachX = station.position.x + 80;
  await clickBeachGround(page, stationApproachX, station.position.y);
  await expect
    .poll(async () => {
      const player = await readBeachMotion(page);
      return (
        !!player &&
        player.x > station.position.x - 48 &&
        Math.hypot(player.x - stationApproachX, player.y - station.position.y) < 26 &&
        player.speed < 4
      );
    }, travelPolling)
    .toBe(true);
  await focus('Station noticeboard');
  await expect
    .poll(guidance)
    .toContain('Trains beyond Starlight Beach will run in a future update.');

  await movePlayer(page, beach, BEACH_COAST.pierX, 1930);
  await page.keyboard.down('ArrowDown');
  try {
    await expect
      .poll(async () => (await readBeachMotion(page))?.y, travelPolling)
      .toBeGreaterThanOrEqual(2240);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  await movePlayer(page, beach, pier.position.x, pier.position.y);
  await focus('Island chart');
  await expect.poll(guidance).toContain('Ferries will sail in a future update.');
  await waitForNamedObject(page, beach, 'beach-sign:Starlight Arcade');
  await waitForNamedObject(page, beach, 'beach-sign:FREE PLAY');

  // Reach the jetty from the deck, then physically stop at the closed boarding gate.
  await movePlayer(page, beach, BEACH_COAST.deckRight - 120, BEACH_FERRY_GATE.position.y);
  await page.keyboard.down('ArrowRight');
  try {
    await expect
      .poll(async () => (await readBeachMotion(page))?.x, travelPolling)
      .toBeGreaterThan(BEACH_FERRY_GATE.position.x - 15);
    await page.waitForTimeout(500);
    expect((await readBeachMotion(page))?.x).toBeLessThan(BEACH_COAST.gateX - 10);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await focus(BEACH_FERRY_GATE.label);
  await expect.poll(guidance).toContain('The boat is not ready to sail yet');
  expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(beach);
});

test('Skipper unlocks Shoreline Surge inside the separate Beach Cup hub', async ({ page }) => {
  // Allow for the observed slow countdown and the existing full race and reload phases.
  test.setTimeout(150_000);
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
  // All rear and front lane contact shadows must lie within the sand racing surface.
  const raceObjects = await observe('RaceScene');
  const track = raceObjects.find(({ name }) => name === 'race-land-track');
  expect(track?.displayHeight).toBe(138);
  for (const [id, lane] of [
    ['racer:nova', -34],
    ['racer:clover', 18],
    ['racer:breeze', 48],
  ] as const) {
    const shadow = raceObjects.find(({ name }) => name === `race-ground-shadow:${id}`);
    expect(shadow?.visible).toBe(true);
    expect(shadow?.y).toBeCloseTo(575 + lane + 6, 0);
    expect(shadow?.y ?? 0).toBeGreaterThan((track?.y ?? 0) - 69);
    expect(shadow?.y ?? 0).toBeLessThan((track?.y ?? 0) + 69);
  }
  // Observe the actual countdown and race state in the browser, without repeated IPC.
  await waitForBeachRaceState(page, 'raceStarted', 30_000);
  await page.keyboard.down('ArrowRight');
  try {
    await waitForBeachRaceState(page, 'raceFinished', 45_000);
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

test('Beach Cup physical board, host and Star Dunes race preserve standings and return', async ({
  page,
}) => {
  // Includes hub interactions and the additional full land race and result phase.
  test.setTimeout(150_000);
  const beach = 'StarlightBeachScene';
  const hub = 'BeachCupEntryScene';
  const save = createDefaultSave();
  save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
  save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  await movePlayer(page, beach, BEACH_CUP_DOOR.approach.x, BEACH_CUP_DOOR.approach.y);
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === beach)
          ?.objects.find(
            ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
          )?.text,
      { timeout: 12_000 },
    )
    .toBe('Enter Race Hub');
  await page.keyboard.down('KeyE');
  try {
    await waitForNamedObject(page, hub, 'beach-cup-hub:host');
  } finally {
    await page.keyboard.up('KeyE');
  }
  await waitForNamedObject(page, hub, 'beach-cup-hub:trophy');
  await waitForNamedObject(page, hub, 'beach-cup-hub:trophy-plaque');
  await waitForNamedObject(page, hub, 'beach-cup-hub:records-board-title');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:beach-cup');
  const objects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === hub)?.objects ?? [];
  const hosts = (await objects()).filter(({ name }) => name === 'beach-cup-hub:host');
  expect(hosts).toHaveLength(1);
  expect(hosts[0].displayHeight).toBe(116);
  const boardCollider = (await objects()).find(
    ({ name }) => name === 'beach-cup-hub:records-board',
  );
  expect(boardCollider?.visible).toBe(false);
  expect(boardCollider?.displayWidth).toBe(216);
  const board = (await objects()).find(({ name }) => name === 'r6.5-wp12-race-entry:beach-cup');
  expect(board?.x).toBeCloseTo(BEACH_CUP_LAYOUT.board.x, 0);
  expect(board?.y).toBeCloseTo(BEACH_CUP_LAYOUT.board.y, 0);
  const plaque = (await objects()).find(({ name }) => name === 'beach-cup-hub:trophy-plaque');
  expect(plaque?.text).toBe('Starlight Beach Cup');
  expect(plaque?.x).toBeCloseTo(BEACH_CUP_LAYOUT.plinth.x, 0);
  expect(plaque?.y).toBeCloseTo(BEACH_CUP_LAYOUT.plinth.y - 3, 0);
  expect((await objects()).some(({ text, y }) => text === 'Starlight Beach Cup' && y === 92)).toBe(
    false,
  );
  const interact = async (x: number, y: number, label: string, object: string) => {
    await movePlayer(page, hub, x, y);
    await expect
      .poll(
        async () =>
          (await objects()).find(
            ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
          )?.text,
        { timeout: 12_000 },
      )
      .toBe(label);
    await page.keyboard.down('KeyE');
    try {
      await waitForNamedObject(page, hub, object);
    } finally {
      await page.keyboard.up('KeyE');
    }
  };
  const approach = BEACH_CUP_LAYOUT.boardApproach;
  await interact(approach.x, approach.y, 'View Cup', 'r6.5-wp12-rainbow-cup-overlay');
  for (const courseId of [
    SHORELINE_SURGE_RACE_ID,
    STAR_DUNES_DASH_RACE_ID,
    TIDE_POOL_SURF_RACE_ID,
    MOONLIT_POINT_SURF_RACE_ID,
  ]) {
    await waitForNamedObject(page, hub, `rainbow-cup-status:${courseId}`);
  }
  await page.keyboard.press('Escape');
  await expect
    .poll(async () =>
      (await objects()).some(({ name }) => name === 'r6.5-wp12-rainbow-cup-overlay'),
    )
    .toBe(false);
  const host = BEACH_CUP_LAYOUT.host;
  await interact(host.x, host.y + 55, 'Talk', 'dialogue-production-portrait-resident:shellby');
  await page.keyboard.press('Escape');
  const dunes = BEACH_CUP_LAYOUT.dunes;
  await movePlayer(page, hub, dunes.x, dunes.y + 95);
  await expect
    .poll(
      async () =>
        (await objects()).find(
          ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
        )?.text,
      { timeout: 12_000 },
    )
    .toBe('Race');
  await page.keyboard.down('KeyE');
  try {
    await waitForNamedObject(page, 'RaceScene', 'race-land-track');
  } finally {
    await page.keyboard.up('KeyE');
  }
  await waitForBeachRaceState(page, 'raceStarted', 30_000);
  await page.keyboard.down('ArrowRight');
  try {
    await waitForBeachRaceState(page, 'raceFinished', 45_000);
    await waitForNamedObject(page, 'RaceScene', 'race-finish-exit-zone', { polling: 150 });
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const returned = (await objects()).find(({ name }) => name === 'world-player-unicorn');
  expect(returned?.x).toBeCloseTo(dunes.x, 0);
  expect(returned?.y).toBeCloseTo(dunes.y + 95, 0);
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(saved.activities.racesById[STAR_DUNES_DASH_RACE_ID]?.bestTimeMs).toBeGreaterThan(0);
  expect(
    saved.activities.miniGameRecords[`activity:cup:beach/${STAR_DUNES_DASH_RACE_ID}/player`],
  ).toBeGreaterThan(0);
});

for (const event of [
  {
    courseId: TIDE_POOL_SURF_RACE_ID,
    gateId: 'tide-pool-surf',
    gate: BEACH_CUP_LAYOUT.tidePool,
  },
  {
    courseId: MOONLIT_POINT_SURF_RACE_ID,
    gateId: 'moonlit-point-surf',
    gate: BEACH_CUP_LAYOUT.moonlit,
  },
]) {
  test(`Beach Cup ${event.gateId} has rolling water, airborne tricks and a saved race result`, async ({
    page,
  }) => {
    test.setTimeout(110_000);
    const hub = 'BeachCupEntryScene';
    const race = 'RaceScene';
    const save = createDefaultSave();
    save.profile.name = 'Surf explorer';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] = true;
    await page.addInitScript(
      ({ key, value }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      },
      { key: SAVE_STORAGE_KEY, value: save },
    );
    await page.goto('/?scene=beach&diagnostics=1');
    await waitForNamedObject(page, 'StarlightBeachScene', 'world-player-unicorn');
    await movePlayer(
      page,
      'StarlightBeachScene',
      BEACH_CUP_DOOR.approach.x,
      BEACH_CUP_DOOR.approach.y,
    );
    const objects = async (scene: string) =>
      (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene)?.objects ?? [];
    const interact = async (scene: string, label: string, ready: () => Promise<void>) => {
      await expect
        .poll(
          async () =>
            (await objects(scene)).find(
              ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
            )?.text,
          { timeout: 12_000, intervals: [200, 400] },
        )
        .toBe(label);
      await page.keyboard.down('KeyE');
      try {
        await ready();
      } finally {
        await page.keyboard.up('KeyE');
      }
    };
    await interact('StarlightBeachScene', 'Enter Race Hub', () =>
      waitForNamedObject(page, hub, `r6.5-wp12-race-entry:${event.gateId}`),
    );
    for (const id of [
      'shoreline-surge',
      'star-dunes-dash',
      'tide-pool-surf',
      'moonlit-point-surf',
    ]) {
      await waitForNamedObject(page, hub, `r6.5-wp12-race-entry:${id}`);
    }
    await waitForNamedObject(page, hub, 'beach-cup-hub:trophy');
    await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:beach-cup');
    await movePlayer(page, hub, event.gate.x, event.gate.y + 95);
    await interact(hub, 'Surf race', () => waitForNamedObject(page, race, 'surf-player-board'));
    await waitForNamedObject(page, race, 'surf-ocean-backdrop');
    await waitForNamedObject(page, race, 'surf-wave-surface');
    await waitForNamedObject(page, race, 'surf-trick-target');
    await waitForBeachRaceState(page, 'raceStarted', 30_000);
    const surfMotion = async () => {
      const current = await objects(race);
      const buoy = current.find(({ name }) => name === 'surf-start-buoy');
      const foam = current.find(({ name }) => name === 'surf-wave-foam:first');
      if (!buoy || !foam) throw new Error('Missing surf start buoy or surface foam.');
      return { buoyY: buoy.y, foamX: foam.x };
    };
    // The fixed buoy rises and falls with the swell. The foam drifts with the water
    // and can stay near the same crest height even as the surface rolls underneath.
    const before = await surfMotion();
    await expect
      .poll(
        async () => {
          const current = await surfMotion();
          return {
            swell: Math.abs(current.buoyY - before.buoyY) > 12,
            drift: Math.abs(current.foamX - before.foamX) > 10,
          };
        },
        { timeout: 12_000, intervals: [200, 400] },
      )
      .toEqual({ swell: true, drift: true });
    const start = (await objects(race)).find(({ name }) => name === 'race-player-unicorn');
    expect(start).toBeDefined();
    await page.keyboard.down('ArrowRight');
    try {
      await expect
        .poll(
          async () =>
            (await objects(race)).find(({ name }) => name === 'race-player-unicorn')?.x ?? 0,
          { timeout: 12_000, intervals: [200, 400] },
        )
        .toBeGreaterThan((start?.x ?? 260) + 40);
      // The board can take off on a crest or by jumping. Perform a real trick in an
      // airborne window; the count changes only when the completed flip lands.
      const trickCount = async () =>
        (await objects(race)).find(({ name }) => name === 'surf-trick-count')?.text;
      for (let attempt = 0; attempt < 5 && (await trickCount()) === 'Tricks: 0'; attempt++) {
        await page.keyboard.press('Space');
        const ready = await page
          .waitForFunction(
            () => {
              const api = (
                window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
              ).__UNICORN_VALLEY_DIAGNOSTICS__;
              const current = api?.snapshot().scenes.find(({ key }) => key === 'RaceScene');
              return current?.objects.some(
                (object) =>
                  object.name === 'surf-trick-ready' &&
                  (object as { text?: string }).text === 'Trick ready',
              );
            },
            undefined,
            { polling: 50, timeout: 1800 },
          )
          .then(() => true)
          .catch(() => false);
        if (ready) {
          await page.keyboard.press('KeyT');
          await page.waitForTimeout(850);
        }
      }
      expect(await trickCount()).toMatch(/^Tricks: [1-9]\d*$/);
      const current = await objects(race);
      const player = current.find(({ name }) => name === 'race-player-unicorn');
      const board = current.find(({ name }) => name === 'surf-player-board');
      expect(player).toBeDefined();
      expect(board).toBeDefined();
      expect(
        Math.hypot((board?.x ?? 0) - (player?.x ?? 0), (board?.y ?? 0) - (player?.y ?? 0)),
      ).toBeCloseTo(7, 0);
      await waitForBeachRaceState(page, 'raceFinished', 45_000);
      await waitForNamedObject(page, race, 'race-finish-exit-zone', { polling: 150 });
    } finally {
      await page.keyboard.up('ArrowRight');
    }
    await clickNamedObject(page, race, 'race-finish-exit-zone');
    await waitForNamedObject(page, hub, 'world-player-unicorn');
    const returned = (await objects(hub)).find(({ name }) => name === 'world-player-unicorn');
    expect(returned?.x).toBeCloseTo(event.gate.x, 0);
    expect(returned?.y).toBeCloseTo(event.gate.y + 95, 0);
    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
      SAVE_STORAGE_KEY,
    );
    expect(saved.activities.racesById[event.courseId]?.bestTimeMs).toBeGreaterThan(0);
    expect(
      saved.activities.miniGameRecords[`activity:cup:beach/${event.courseId}/player`],
    ).toBeGreaterThan(0);
  });
}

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

test('Beach timber retains normal movement speed for manual and real ground clicks', async ({
  page,
}) => {
  // Both surfaces still require their exact speeds and completed ground-click arrivals.
  test.setTimeout(90_000);
  const beach = 'StarlightBeachScene';
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForNamedObject(page, beach, 'world-player-unicorn');

  for (const { y, speed } of [
    { y: 1126, speed: 300 },
    // Use clear sand away from the new children's play routines.
    { y: 1270, speed: 270 },
  ]) {
    await movePlayer(page, beach, 420, y);
    await page.keyboard.down('ArrowRight');
    try {
      await expect
        .poll(
          async () => {
            const player = await readBeachMotion(page);
            return !!player && player.x > 470 && Math.abs(player.speed - speed) < 8;
          },
          { intervals: [150], timeout: 12_000 },
        )
        .toBe(true);
    } finally {
      await page.keyboard.up('ArrowRight');
    }

    await movePlayer(page, beach, 420, y);
    await clickBeachGround(page, 760, y);
    await expect
      .poll(
        async () => {
          const current = await readBeachMotion(page);
          return !!current && current.x > 465 && Math.abs(current.speed - speed) < 8;
        },
        { intervals: [150], timeout: 12_000 },
      )
      .toBe(true);
    await expect
      .poll(
        async () => {
          const current = await readBeachMotion(page);
          return !!current && Math.abs(current.x - 760) < 60 && current.speed < 4;
        },
        { intervals: [250], timeout: 20_000 },
      )
      .toBe(true);
  }
});

test.describe('Beach Cup tablet surf controls', () => {
  test.use({ viewport: { width: 1024, height: 600 }, hasTouch: true });

  test('keeps three touch controls separate and performs a real jump and trick', async ({
    page,
  }) => {
    test.setTimeout(110_000);
    const hub = 'BeachCupEntryScene';
    const race = 'RaceScene';
    const save = createDefaultSave();
    save.profile.name = 'Surf explorer';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] = true;
    await page.addInitScript(
      ({ key, value }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      },
      { key: SAVE_STORAGE_KEY, value: save },
    );
    await page.goto('/?scene=beach&diagnostics=1');
    await waitForNamedObject(page, 'StarlightBeachScene', 'world-player-unicorn');
    await movePlayer(
      page,
      'StarlightBeachScene',
      BEACH_CUP_DOOR.approach.x,
      BEACH_CUP_DOOR.approach.y,
    );
    const objects = async (scene: string) =>
      (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene)?.objects ?? [];
    const interact = async (scene: string, label: string, ready: () => Promise<void>) => {
      await expect
        .poll(
          async () =>
            (await objects(scene)).find(
              ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
            )?.text,
          { timeout: 12_000, intervals: [200, 400] },
        )
        .toBe(label);
      await page.keyboard.down('KeyE');
      try {
        await ready();
      } finally {
        await page.keyboard.up('KeyE');
      }
    };
    await interact('StarlightBeachScene', 'Enter Race Hub', () =>
      waitForNamedObject(page, hub, `r6.5-wp12-race-entry:tide-pool-surf`),
    );
    for (const id of [
      'shoreline-surge',
      'star-dunes-dash',
      'tide-pool-surf',
      'moonlit-point-surf',
    ]) {
      await waitForNamedObject(page, hub, `r6.5-wp12-race-entry:${id}`);
    }
    await waitForNamedObject(page, hub, 'beach-cup-hub:trophy');
    await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:beach-cup');
    await movePlayer(page, hub, BEACH_CUP_LAYOUT.tidePool.x, BEACH_CUP_LAYOUT.tidePool.y + 95);
    await interact(hub, 'Surf race', () => waitForNamedObject(page, race, 'surf-player-board'));
    await waitForNamedObject(page, race, 'surf-ocean-backdrop');
    await waitForNamedObject(page, race, 'surf-wave-surface');
    await waitForBeachRaceState(page, 'raceStarted', 30_000);
    const deck = page.locator('[data-race-mobile-controls="true"]');
    const surf = deck.locator('[data-race-action="run"]');
    const jump = deck.locator('[data-race-action="jump"]');
    const trick = deck.locator('[data-race-action="trick"]');
    await expect(deck).toHaveClass(/is-surf/);
    await expect(surf).toHaveText(/SURF.*Hold to surf/);
    await expect(jump).toHaveText(/JUMP.*Catch some air/);
    await expect(deck.locator('.race-mobile-copy')).toContainText('Hold SURF to ride');
    await expect(trick).toBeVisible();
    const jumpBox = await jump.boundingBox();
    const trickBox = await trick.boundingBox();
    expect(jumpBox).not.toBeNull();
    expect(trickBox).not.toBeNull();
    if (!jumpBox || !trickBox) throw new Error('Missing surf touch controls');
    expect(trickBox.y + trickBox.height).toBeLessThan(jumpBox.y);
    const canvasTrick = (await objects(race)).find(({ name }) => name === 'surf-trick-plate');
    expect(canvasTrick?.visible).toBe(false);
    const canvasTarget = (await objects(race)).find(({ name }) => name === 'surf-trick-target');
    expect(canvasTarget?.visible).toBe(false);
    expect(canvasTarget?.interactive).toBe(false);
    await surf.dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', buttons: 1 });
    try {
      await expect
        .poll(
          async () =>
            (await objects(race)).find(({ name }) => name === 'race-player-unicorn')?.x ?? 0,
          { timeout: 12_000 },
        )
        .toBeGreaterThan(340);
      for (let attempt = 0; attempt < 5; attempt++) {
        await jump.tap();
        const ready = await expect(trick)
          .toContainText('Trick ready', { timeout: 1800 })
          .then(() => true)
          .catch(() => false);
        if (ready) {
          await trick.tap();
          await page.waitForTimeout(1000);
        }
        const count = (await objects(race)).find(({ name }) => name === 'surf-trick-count')?.text;
        if (/^Tricks: [1-9]\d*$/.test(count ?? '')) {
          break;
        }
      }
      expect((await objects(race)).find(({ name }) => name === 'surf-trick-count')?.text).toMatch(
        /^Tricks: [1-9]\d*$/,
      );
    } finally {
      await surf.dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch', buttons: 0 });
    }
    await deck.locator('[data-race-action="pause"]').tap();
    await expect(trick).toBeHidden();
  });
});

function createQualifiedGrandFinalSave(location: string, name: string) {
  let save = createDefaultSave();
  save.profile.name = name;
  save.profile.currentLocationId = location;
  for (const cup of Object.values(RACE_HUB_CUPS)) {
    for (const courseId of cup.courseIds) {
      const trail = getRiderTrailKey(courseId);
      if (trail) {
        save = recordCupTrail(save, trail, 0).save;
      } else {
        save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
      }
    }
  }
  return applyGrandFinalInvitation(save, 'world').save;
}

test('Grand Final Express grants a return ticket and preserves both travel checkpoints', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const beach = 'StarlightBeachScene';
  const express = 'GrandFinalExpressScene';
  const venue = 'GrandFinalVenueScene';
  const save = createQualifiedGrandFinalSave(STARLIGHT_BEACH_LOCATION_ID, 'Grand Final traveller');
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  const objects = async (scene: string) =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene)?.objects ?? [];
  const interactAt = async (scene: string, point: { x: number; y: number }, label: string) => {
    await movePlayer(page, scene, point.x, point.y);
    await expect
      .poll(
        async () =>
          (await objects(scene)).find(
            ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
          )?.text,
        { timeout: 12_000 },
      )
      .toBe(label);
    await page.keyboard.press('KeyE', { delay: 120 });
  };
  const readTravel = () =>
    page.evaluate(
      ({ key, ticket }) => {
        const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
        return {
          location: stored.profile?.currentLocationId,
          tickets: stored.inventory?.itemQuantities?.[ticket] ?? 0,
          activities: stored.activities,
        };
      },
      { key: SAVE_STORAGE_KEY, ticket: GRAND_FINAL_EXPRESS_TICKET_ITEM_ID },
    );

  await waitForNamedObject(page, beach, 'grand-final-express-train');
  expect(
    (await objects(beach)).find(({ name }) => name === 'beach-departures-service')?.text,
  ).toContain('GRAND FINAL EXPRESS');
  const departure = await readTravel();
  expect(departure).toMatchObject({ location: STARLIGHT_BEACH_LOCATION_ID, tickets: 1 });
  await interactAt(beach, GRAND_FINAL_PLATFORM_BOARD_POINT, 'Grand Final Express');
  await waitForNamedObject(page, express, 'grand-final-train-luma');
  expect(await readTravel()).toEqual(departure);
  await waitForNamedObject(page, venue, 'world-player-unicorn');
  expect(await readTravel()).toEqual({
    ...departure,
    location: GRAND_FINAL_VENUE_LOCATION_ID,
  });
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, venue, 'luma-valley-companion');
  await interactAt(venue, GRAND_FINAL_VENUE_LAYOUT.returnTrain, 'Return Express');
  await waitForNamedObject(page, express, 'grand-final-train-skip');
  await waitForNamedObject(page, express, 'grand-final-train-luma');
  await clickNamedObject(page, express, 'grand-final-train-skip');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  expect(await readTravel()).toEqual(departure);
});

test('Grand Final Express leaves the seat empty when Luma is home', async ({ page }) => {
  const express = 'GrandFinalExpressScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Returning finalist');
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  save.world.flags[LUMA_STAYS_HOME_FLAG] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await startDiagnosticScene(page, express, { direction: 'return' });
  await waitForNamedObject(page, express, 'grand-final-train-status');
  const carriage = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === express);
  expect(carriage?.objects.some(({ name }) => name === 'grand-final-train-luma')).toBe(false);
});

test('Maple cannot push the player through the Victory Café wall', async ({ page }) => {
  const venue = 'GrandFinalVenueScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Café visitor');
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await startDiagnosticScene(page, venue);
  await waitForNamedObject(page, venue, 'grand-final-visitor:maple');
  const objects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === venue)?.objects ?? [];
  const maple = (await objects()).find(({ name }) => name === 'grand-final-visitor:maple');
  if (!maple) throw new Error('Maple is missing outside Victory Café.');
  const facade = GRAND_FINAL_BUILDING_FOOTPRINTS.cafe;
  const front = facade.y + facade.height / 2;

  // This used to reset the player north of Maple inside the collision rectangle.
  await movePlayer(page, venue, maple.x, maple.y - 24);
  await expect
    .poll(async () => {
      const player = (await objects()).find(({ name }) => name === 'world-player-unicorn');
      if (!player) return null;
      return {
        separated: Math.hypot(player.x - maple.x, player.y - maple.y) > 63,
        outside: player.y > front,
      };
    })
    .toEqual({ separated: true, outside: true });

  await movePlayer(page, venue, facade.x + 130, front + 38);
  await page.keyboard.down('ArrowUp');
  try {
    await page.waitForTimeout(750);
    const player = (await objects()).find(({ name }) => name === 'world-player-unicorn');
    expect(player?.y).toBeGreaterThanOrEqual(front);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
});

async function tapWorldPoint(
  page: Page,
  sceneKey: string,
  point: { x: number; y: number },
  waitForCamera = false,
): Promise<void> {
  const canvas = await page.locator('#game-container canvas').boundingBox();
  const camera = await page.evaluate(
    async ({ key, x, y, settle }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const readCamera = () => api?.arcadeSpriteMotion(key, 'world-player-unicorn')?.camera;
      const deadline = performance.now() + 12_000;
      let previous: ReturnType<typeof readCamera>;
      do {
        const view = readCamera();
        if (view) {
          const screenX = x - view.worldX;
          const screenY = y - view.worldY;
          const steady =
            previous &&
            Math.hypot(view.worldX - previous.worldX, view.worldY - previous.worldY) <= 1;
          if (
            (!settle || steady) &&
            screenX > 32 &&
            screenX < view.worldWidth - 32 &&
            screenY > 32 &&
            screenY < view.worldHeight - 32
          ) {
            return view;
          }
        }
        previous = view;
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      } while (performance.now() < deadline);
      return null;
    },
    { key: sceneKey, ...point, settle: waitForCamera },
  );
  if (!camera || !canvas) throw new Error('Missing world camera view');
  await page.touchscreen.tap(
    canvas.x + ((point.x - camera.worldX) / camera.worldWidth) * canvas.width,
    canvas.y + ((point.y - camera.worldY) / camera.worldHeight) * canvas.height,
  );
}

test.describe('Starlight Arcade touch play', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  async function visibleObject(page: Page, scene: string, name: string) {
    const object = await page.waitForFunction(
      ({ key, name }) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        return api
          ?.snapshot()
          .scenes.find((scene) => scene.key === key)
          ?.objects.find((object) => object.name === name && object.visible);
      },
      { key: scene, name },
    );
    const result = await object.jsonValue();
    await object.dispose();
    return result;
  }

  async function enterArcadeFromBeach(page: Page, portrait = false): Promise<void> {
    const beach = 'StarlightBeachScene';
    if (portrait) {
      await page.getByRole('button', { name: /^Continue\b/ }).tap();
    } else {
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
    }
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await movePlayer(page, beach, BEACH_ARCADE_DOOR.outside.x, BEACH_ARCADE_DOOR.outside.y);
    await page.keyboard.down('ArrowUp');
    try {
      await waitForNamedObject(page, 'StarlightArcadeScene', 'starlight-arcade-interior');
    } finally {
      await page.keyboard.up('ArrowUp');
    }
  }

  async function tapArcadePoint(page: Page, point: { x: number; y: number }): Promise<void> {
    await tapWorldPoint(page, 'StarlightArcadeScene', point, true);
  }

  async function touchArcadeControl(page: Page, scene: string, name: string): Promise<void> {
    const object = await visibleObject(page, scene, name);
    const canvas = await page.locator('#game-container canvas').boundingBox();
    if (!object || !canvas) throw new Error(`Missing ${name}`);
    await page.touchscreen.tap(
      canvas.x + (object.x / 1280) * canvas.width,
      canvas.y + (object.y / 720) * canvas.height,
    );
  }

  test('uses both vending keypads and recovers from a jam without charging', async ({ page }) => {
    test.setTimeout(85_000);
    const scene = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Vending playtest';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.activities.starlightArcade = { tickets: 7 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    const stored = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
    const feedback = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === scene)
        ?.objects.find(({ name }) => name === 'starlight-vending-feedback')?.text;
    const random = await page.evaluateHandle(() => Math.random);
    const forceJam = (jam: boolean) =>
      page.evaluate(
        ({ random, jam }) => {
          Math.random = () => (jam ? random() * 0.095 : 0.12 + random() * 0.88);
        },
        { random, jam },
      );
    const press = (key: string) => touchArcadeControl(page, scene, `starlight-vending-key-${key}`);
    const open = async (machine: (typeof STARLIGHT_ARCADE_VENDING)[number]) => {
      const approach = arcadeVendingApproach(machine);
      await movePlayer(page, scene, approach.x, approach.y);
      await tapArcadePoint(page, machine);
      expect((await visibleObject(page, scene, 'starlight-vending-title'))?.text).toBe(
        machine.title,
      );
    };

    await open(STARLIGHT_ARCADE_VENDING[0]);
    await press('9');
    await press('9');
    await press('ok');
    await expect.poll(feedback).toContain('Choose one of the numbers');
    // Keep Phaser's randomly generated texture keys distinct while forcing each outcome.
    await forceJam(true);
    await press('1');
    await press('1');
    await press('ok');
    await expect.poll(feedback).toContain('Dispensing');
    await expect.poll(feedback).toContain('No tickets spent');
    expect((await visibleObject(page, scene, 'starlight-vending-display'))?.text).toBe(
      'OUT OF SERVICE',
    );
    await forceJam(false);
    await press('1');
    await press('2');
    await press('ok');
    const jammed = await stored();
    expect(jammed.activities.starlightArcade.tickets).toBe(7);
    expect(jammed.inventory.itemQuantities['item:pier-fizz']).toBeUndefined();
    await expect.poll(feedback, { timeout: 20_000 }).toContain('Back in service');

    await press('1');
    await press('3');
    await press('ok');
    expect((await stored()).activities.starlightArcade.tickets).toBe(7);
    await expect.poll(feedback).toBe('Apple Pop added to your Bag.');
    const drinks = await stored();
    expect(drinks.inventory.itemQuantities['item:arcade-apple-pop']).toBe(1);
    expect(drinks.activities.starlightArcade.tickets).toBe(4);
    await touchArcadeControl(page, scene, 'starlight-vending-close');

    await open(STARLIGHT_ARCADE_VENDING[1]);
    await page.keyboard.press('2');
    await page.keyboard.press('2');
    await page.keyboard.press('Enter');
    await expect.poll(feedback).toBe('Berry Bun added to your Bag.');
    const snacks = await stored();
    expect(snacks.inventory.itemQuantities['item:berry-bun']).toBe(1);
    expect(snacks.activities.starlightArcade.tickets).toBe(0);
    await page.keyboard.press('2');
    await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await expect.poll(feedback).toContain('You need more arcade tickets');
    expect(await stored()).toEqual(snacks);
    await touchArcadeControl(page, scene, 'starlight-vending-close');
  });

  test('opens all four new downstairs games by touch and pays only once per cabinet', async ({
    page,
  }) => {
    test.setTimeout(210_000);
    const arcade = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Downstairs cabinet tour';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 4;
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    const wallet = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    let sparkles = 4;
    for (const [id, scene, firstAction] of [
      ['tidepool-billiards', 'TidepoolBilliardsScene', 'Shoot'],
      ['pier-pulse', 'PierPulseScene', 'Pause'],
      ['moonlight-maze', 'MoonlightMazeScene', 'Pause'],
      ['lantern-darts', 'LanternDartsScene', 'Set angle'],
    ] as const) {
      const cabinet = STARLIGHT_ARCADE_CABINETS.find((candidate) => candidate.id === id);
      if (!cabinet) throw new Error(`Missing ${id} cabinet`);
      await movePlayer(page, arcade, cabinet.approach.x, cabinet.approach.y);
      await tapArcadePoint(page, cabinet.display);
      const action = async () => (await visibleObject(page, scene, `${id}-action-label`))?.text;
      expect(await action()).toBe('Start · 1 sparkle');
      if (id === 'pier-pulse') {
        const activePads = async () =>
          (await getDiagnosticSnapshot(page)).scenes
            .find(({ key }) => key === scene)
            ?.objects.filter(({ name, visible }) => visible && name.startsWith('pier-pulse-pad:'))
            .map(({ name }) => name.split(':')[1]);
        expect(await activePads()).toEqual(['A', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-buttons-3');
        expect(await activePads()).toEqual(['A', 'S', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-buttons-4');
        expect(await activePads()).toEqual(['A', 'S', 'W', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-speed-fast');
        expect(await activePads()).toEqual(['A', 'S', 'W', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-speed-slow');
      }
      expect((await wallet()).inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(sparkles);
      await touchArcadeControl(page, scene, `${id}-action`);
      await expect.poll(action).toBe(firstAction);
      sparkles--;
      const paid = await wallet();
      expect(paid.inventory.itemQuantities[SHIMMER_ITEM_ID] ?? 0).toBe(sparkles);
      expect(paid.activities.starlightArcade.rounds[id]).toEqual({ id: 1, settled: false });
      await touchArcadeControl(page, scene, `${id}-back`);
      await waitForNamedObject(page, arcade, 'world-player-unicorn');
      await tapArcadePoint(page, cabinet.display);
      expect(await action()).toBe('Resume round');
      await touchArcadeControl(page, scene, `${id}-action`);
      await expect.poll(action).toBe(firstAction);
      expect(await wallet()).toEqual(paid);
      if (id === 'lantern-darts') {
        for (let toss = 0; toss < 5; toss++) {
          await expect.poll(action).toBe('Set angle');
          await touchArcadeControl(page, scene, `${id}-action`);
          await expect.poll(action).toBe('Throw');
          await touchArcadeControl(page, scene, `${id}-action`);
        }
        const result = await visibleObject(page, scene, `${id}-result-score`);
        const earned = Number(result?.text?.match(/^\d+/)?.[0]);
        const settled = await wallet();
        expect(earned).toBeGreaterThanOrEqual(0);
        expect(settled.activities.starlightArcade.tickets).toBe(earned);
        expect(settled.activities.starlightArcade.rounds[id]).toEqual({ id: 1, settled: true });
        await touchArcadeControl(page, scene, `${id}-result-back`);
      } else {
        await touchArcadeControl(page, scene, `${id}-back`);
      }
      await waitForNamedObject(page, arcade, 'world-player-unicorn');
    }
  });

  test('opens mini golf by touch, charges the group once and returns downstairs with Luma', async ({
    page,
  }) => {
    test.setTimeout(65_000);
    const arcade = 'StarlightArcadeScene';
    const overlay = 'ExplorationHudOverlayScene';
    const save = createDefaultSave();
    save.profile.name = 'Arcade staircase review';
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 3;
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    save.activities.starlightArcade = { tickets: 25 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    await waitForNamedObject(page, arcade, 'luma-valley-companion');
    const before = await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);

    const balance = await visibleObject(page, overlay, 'exploration-hud-overlay-tickets-label');
    expect(balance?.text).toBe('25 arcade tickets');
    const shimmer = await visibleObject(page, overlay, 'exploration-hud-overlay-shimmer-label');
    expect(balance?.y).toBeGreaterThan(shimmer?.y ?? Infinity);
    const ground = STARLIGHT_ARCADE_STAIRS.ground;
    await movePlayer(page, arcade, ground.x, ground.y + 100);
    await tapArcadePoint(page, { x: ground.x, y: ground.y - 5 });
    await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
    await waitForNamedObject(page, arcade, 'moonbeam-start-guide');
    await waitForNamedObject(page, arcade, 'luma-valley-companion');
    const tee = STARLIGHT_GOLF_HOLES[0];
    await movePlayer(page, arcade, tee.x + 342, tee.y);
    const open = async () => tapArcadePoint(page, { x: tee.x + 214, y: tee.y });
    const tap = async (name: string) => page.getByRole('button', { name, exact: true }).tap();
    await open();
    await tap('Solo');
    await tap('Back');
    await tap('Multiplayer · 2–10');
    await tap('10 players');
    await tap('Confirm · 10 players');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBe(before);
    await tap('Pay 1 sparkle and play');
    await tap('Putt');
    await tap('Save and exit');
    await expect(page.locator('dialog')).toHaveCount(0);
    await open();
    await tap('Resume for free');
    await expect(page.locator('dialog #turn')).toHaveText('Player 2 · Your turn');
    await tap('Exit');
    await tap('Save and exit');
    await expect(page.locator('dialog')).toHaveCount(0);
    const upper = STARLIGHT_ARCADE_STAIRS.upper;
    await movePlayer(page, arcade, upper.x, upper.y - 85);
    await page.keyboard.down('ArrowDown');
    try {
      await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    } finally {
      await page.keyboard.up('ArrowDown');
    }
    await waitForNamedObject(page, arcade, 'luma-valley-companion');
    const after = JSON.parse(
      await page.evaluate((key) => localStorage.getItem(key) ?? '{}', SAVE_STORAGE_KEY),
    );
    expect(after.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(2);
    expect(after.activities.starlightArcade).toMatchObject({
      tickets: 25,
      golf: { players: 10, results: [1], closed: false },
    });
    expect(after.profile.currentLocationId).toBe(STARLIGHT_BEACH_LOCATION_ID);
  });

  test('shows tickets in the portrait arcade HUD and in the Bag outside', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const beach = 'StarlightBeachScene';
    const save = createDefaultSave();
    save.profile.name = 'Arcade portrait';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.activities.starlightArcade = { tickets: 1000 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page, true);
    const liveBalance = page.locator('.mobile-exploration-tickets');
    await expect(liveBalance).toHaveText('1,000 arcade tickets');
    await expect(liveBalance).toBeVisible();
    expect(await liveBalance.evaluate((pill) => pill.scrollWidth <= pill.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await expect(page.locator('.mobile-exploration-tickets')).toBeHidden();
    await page.getByRole('button', { name: 'Bag', exact: true }).tap();
    const balance = await visibleObject(page, 'InventoryScene', 'bag-arcade-ticket-balance');
    expect(balance?.text).toBe('1,000 arcade tickets');
  });

  test('drags the Pier Puck mallet and reopens the paid match on the same receipt', async ({
    page,
  }) => {
    test.setTimeout(65_000);
    const arcade = 'StarlightArcadeScene';
    const game = 'PierPuckScene';
    const save = createDefaultSave();
    save.profile.name = 'Pier Puck player';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 1;
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    const readSave = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
    await page.clock.install();
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    await movePlayer(page, arcade, 1620, 1155);
    await tapArcadePoint(page, PIER_PUCK_CABINET.display);
    expect((await visibleObject(page, game, 'pier-puck-action-label'))?.text).toBe(
      'Start · 1 sparkle',
    );
    const before = await readSave();
    expect(before.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(1);
    const canvas = await page.locator('#game-container canvas').boundingBox();
    if (!canvas) throw new Error('Missing Pier Puck canvas');
    const point = (x: number, y: number) => ({
      x: canvas.x + (x * canvas.width) / 1280,
      y: canvas.y + (y * canvas.height) / 720,
    });
    const tap = (x: number, y: number) => {
      const position = point(x, y);
      return page.touchscreen.tap(position.x, position.y);
    };
    // Advance the match a few frames per input so the keeper cannot finish
    // the live match while the test runner is inspecting the controls.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    // Flush the clock jump through Phaser's ten-frame history before starting
    // the round. The four 64 ms input windows then run on consecutive frames.
    await page.clock.runFor(12 * 16);
    await tap(640, 658);
    await page.clock.runFor(48);
    await expect
      .poll(async () => (await visibleObject(page, game, 'pier-puck-action-label'))?.text)
      .toBe('Pause');
    const paid = await readSave();
    expect(paid.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBeUndefined();
    expect(paid.activities.starlightArcade.rounds['pier-puck']).toEqual({ id: 1, settled: false });

    for (const [key, axis, direction] of [
      ['a', 'x', -1],
      ['ArrowRight', 'x', 1],
      ['w', 'y', -1],
      ['s', 'y', 1],
    ] as const) {
      const before = (await visibleObject(page, game, 'pier-puck-player'))?.[axis] ?? 0;
      await page.keyboard.down(key);
      try {
        await page.clock.runFor(64);
        await expect
          .poll(async () => {
            const position =
              (await visibleObject(page, game, 'pier-puck-player'))?.[axis] ?? before;
            return (position - before) * direction;
          })
          .toBeGreaterThan(10);
      } finally {
        await page.keyboard.up(key);
      }
    }

    const touch = await page.context().newCDPSession(page);
    try {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [point(640, 500)],
      });
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [point(850, 400)],
      });
      await page.clock.runFor(340);
      await expect
        .poll(async () => (await visibleObject(page, game, 'pier-puck-player'))?.x)
        .toBeGreaterThan(800);
    } finally {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touch.detach();
    }
    await tap(640, 658);
    await page.clock.runFor(48);
    await expect
      .poll(async () => (await visibleObject(page, game, 'pier-puck-serve'))?.text)
      .toBe('Paused');
    await page.clock.resume();
    await tap(1122, 59);
    await waitForNamedObject(page, arcade, 'world-player-unicorn');
    await tapArcadePoint(page, PIER_PUCK_CABINET.display);
    expect((await visibleObject(page, game, 'pier-puck-action-label'))?.text).toBe('Resume round');
    await tap(640, 658);
    expect(await readSave()).toEqual(paid);
    await tap(870, 523);
    await expect
      .poll(
        async () => {
          const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === game);
          return scene?.objects.find(({ name }) => name === 'pier-puck-result-action-label')?.text;
        },
        { timeout: 30_000 },
      )
      .toBe('Play again');
    expect((await visibleObject(page, game, 'pier-puck-result-title'))?.text).toBe(
      'The Harbour Keeper wins!',
    );
    expect((await visibleObject(page, game, 'pier-puck-result-score'))?.text).toBe(
      'You  0  –  3  Harbour Keeper',
    );
    expect((await visibleObject(page, game, 'pier-puck-result-tally'))?.text).toBe(
      '0 tickets earned',
    );
    const settled = await readSave();
    expect(settled.activities.starlightArcade.rounds['pier-puck']).toEqual({
      id: 1,
      settled: true,
    });
    expect(settled.activities.starlightArcade.tickets).toBe(0);
    // The result panel is created in update. Phaser admits its hit targets
    // to the input list in the next pre-update, after the labels are visible.
    await waitForNamedObject(page, game, 'pier-puck-result-back');
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    const back = (await getDiagnosticSnapshot(page)).scenes
      .find((scene) => scene.key === game)
      ?.objects.find(
        (object) => object.name === 'pier-puck-result-back' && object.visible && object.interactive,
      );
    if (!back) throw new Error('Missing interactive Pier Puck return button');
    await tap(back.x, back.y);
    await waitForNamedObject(page, arcade, 'world-player-unicorn');
    expect(await readSave()).toEqual(settled);
  });

  test('plays all three paid cabinets, talks to Starling and redeems a daily prize', async ({
    page,
  }) => {
    // This route finances and plays each cabinet before redeeming and reloading the save.
    // Allow for its real travel and cabinet animations under the software renderer.
    test.setTimeout(300_000);
    const beach = 'StarlightBeachScene';
    const arcade = 'StarlightArcadeScene';
    const pearl = 'PearlPitchScene';
    const reels = 'StarlightReelsScene';
    const claw = 'CloudClawScene';
    const prizes = getDailyArcadePrizes();
    const save = createDefaultSave();
    save.profile.name = 'Arcade player';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 3;
    save.activities.starlightArcade = { tickets: 25 };
    save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    await page.addInitScript(
      ({ key, seed }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
      },
      { key: SAVE_STORAGE_KEY, seed: save },
    );
    const readSave = () => page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
    const resume = async () => {
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
      await waitForNamedObject(page, beach, 'world-player-unicorn');
    };
    const touchControl = async (scene: string, name: string) => {
      await waitForNamedObject(page, scene, name);
      const snapshot = await getDiagnosticSnapshot(page);
      const button = snapshot.scenes
        .find(({ key }) => key === scene)
        ?.objects.find((object) => object.name === name && object.interactive);
      const bounds = await page.locator('#game-container canvas').boundingBox();
      if (!bounds || !button) throw new Error(`Touch control ${name} was missing.`);
      await page.touchscreen.tap(
        bounds.x + (button.x / snapshot.width) * bounds.width,
        bounds.y + (button.y / snapshot.height) * bounds.height,
      );
    };
    const assertPosition = async (
      scene: string,
      point: { x: number; y: number },
      radius: number,
    ) => {
      await expect
        .poll(
          () =>
            page.evaluate(
              ({ key, x, y }) => {
                const api = (
                  window as typeof window & {
                    __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
                  }
                ).__UNICORN_VALLEY_DIAGNOSTICS__;
                const player = api?.arcadeSpriteMotion(key, 'world-player-unicorn');
                return player ? Math.hypot(player.x - x, player.y - y) : Infinity;
              },
              { key: scene, ...point },
            ),
          { timeout: 15_000 },
        )
        .toBeLessThan(radius);
    };

    await page.goto('/?diagnostics=1');
    await resume();
    await assertPosition(beach, STARLIGHT_BEACH_MAP.playerSpawn, 4);
    const originalSave = await readSave();
    await movePlayer(page, beach, BEACH_ARCADE_DOOR.outside.x, BEACH_ARCADE_DOOR.outside.y);
    await assertPosition(beach, BEACH_ARCADE_DOOR.outside, 4);
    await page.keyboard.down('ArrowUp');
    try {
      await waitForNamedObject(page, arcade, 'starlight-arcade-interior');
    } finally {
      await page.keyboard.up('ArrowUp');
    }
    await waitForNamedObject(page, arcade, 'luma-valley-companion');

    await tapArcadePoint(page, PEARL_PITCH_CABINET.display);
    await waitForNamedObject(page, pearl, 'pearl-pitch-ring');
    const sceneText = async (scene: string, name: string) =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === scene)
        ?.objects.find((object) => object.name === name)?.text;

    expect(await readSave()).toBe(originalSave);
    await expect.poll(() => sceneText(pearl, 'pearl-pitch-throw-label')).toBe('Start · 1 sparkle');
    await touchControl(pearl, 'pearl-pitch-throw');
    await expect.poll(() => sceneText(pearl, 'pearl-pitch-throw-label')).toBe('Pitch');
    const canvas = await page.locator('#game-container canvas').boundingBox();
    if (!canvas) throw new Error('Missing Pearl Pitch canvas');
    const tapPitch = (x: number, y: number) =>
      page.touchscreen.tap(
        canvas.x + (x * canvas.width) / 1280,
        canvas.y + (y * canvas.height) / 720,
      );
    for (let shot = 0; shot < 5; shot++) {
      const aim = shot % 2 === 0 ? 990 : 290;
      await tapPitch(aim, 464);
      const peak = await page.waitForFunction(
        ({ key, target }) => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          const ring = api
            ?.snapshot()
            .scenes.find((scene) => scene.key === key)
            ?.objects.find((object) => object.name === 'pearl-pitch-ring') as
            | { x?: number }
            | undefined;
          return Math.abs((ring?.x ?? 640) - target) < 16;
        },
        { key: pearl, target: aim },
      );
      await tapPitch(640, 653);
      await peak.dispose();
      await expect
        .poll(() => sceneText(pearl, 'pearl-pitch-tally'))
        .toContain(`${4 - shot} pearls left`);
    }
    await waitForNamedObject(page, pearl, 'pearl-pitch-result');
    const paid = JSON.parse((await readSave()) ?? '{}');
    const tickets = paid.activities.starlightArcade.tickets;
    expect(tickets).toBeGreaterThan(25);
    expect(paid.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(2);
    await touchControl(pearl, 'pearl-pitch-replay');
    await expect.poll(() => sceneText(pearl, 'pearl-pitch-tally')).toBe('Your sparkles: 2');
    await touchControl(pearl, 'pearl-pitch-back');
    await waitForNamedObject(page, arcade, 'world-player-unicorn');
    await assertPosition(arcade, PEARL_PITCH_CABINET.approach, 72);

    await tapArcadePoint(page, CLOUD_CLAW_CABINET.display);
    await expect.poll(() => sceneText(claw, 'cloud-claw-action-label')).toBe('Start · 1 sparkle');
    await touchControl(claw, 'cloud-claw-action');
    const gantryX = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === claw)
        ?.objects.find(({ name }) => name === 'cloud-claw-gantry')?.x ?? 0;
    await tapPitch(338, 470);
    expect(await gantryX()).toBe(650);

    const touchscreen = await page.context().newCDPSession(page);
    const leverPoint = (x: number) => ({
      x: canvas.x + (x * canvas.width) / 1280,
      y: canvas.y + (634 * canvas.height) / 720,
    });
    try {
      await touchscreen.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [leverPoint(398)],
      });
      await touchscreen.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [leverPoint(380)],
      });
      await expect.poll(gantryX).toBeLessThan(636);
    } finally {
      await touchscreen.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touchscreen.detach();
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      await expect.poll(() => sceneText(claw, 'cloud-claw-action-label')).toBe('Drop claw');
      await touchControl(claw, 'cloud-claw-action');
      await expect.poll(() => sceneText(claw, 'cloud-claw-action-label')).not.toBe('Grabbing…');
    }
    const plushies = (await sceneText(claw, 'cloud-claw-tally'))?.match(
      /Plushies caught: (\d) of 3/,
    );
    expect(plushies).not.toBeNull();
    const clawTickets = Number(plushies?.[1]) * 2;
    expect(await sceneText(claw, 'cloud-claw-status')).toBe(`${clawTickets} tickets earned`);
    expect(JSON.parse((await readSave()) ?? '{}').activities.starlightArcade.tickets).toBe(
      tickets + clawTickets,
    );
    await touchControl(claw, 'cloud-claw-back');
    await assertPosition(arcade, CLOUD_CLAW_CABINET.approach, 72);
    for (const aisle of [
      { x: 902, y: 1240 },
      { x: 1250, y: 1151 },
      { x: 1360, y: 1000 },
      { x: 1518, y: 862 },
      { x: 1760, y: 750 },
    ]) {
      await tapArcadePoint(page, aisle);
      await assertPosition(arcade, aisle, 34);
    }
    await tapArcadePoint(page, STARLIGHT_REELS_CABINET.display);
    await expect
      .poll(() => sceneText(reels, 'starlight-reels-action-label'))
      .toBe('Start · 1 sparkle');
    await touchControl(reels, 'starlight-reels-action');
    const reelY = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === reels)
        ?.objects.find(({ name }) => name === 'starlight-reel:0')?.y ?? 363;
    await expect.poll(async () => Math.abs((await reelY()) - 363)).toBeGreaterThan(8);
    for (let reel = 0; reel < 3; reel++) {
      await expect
        .poll(() => sceneText(reels, 'starlight-reels-action-label'))
        .toBe(`Stop reel ${reel + 1}`);
      await page.waitForFunction(
        ({ key, name }) => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          return api
            ?.snapshot()
            .scenes.find((scene) => scene.key === key)
            ?.objects.some(
              (object) => object.name === name && 'text' in object && object.text === 'Star',
            );
        },
        { key: reels, name: `starlight-reel:${reel}` },
      );
      await tapPitch(640, 654);
    }
    await expect.poll(() => sceneText(reels, 'starlight-reels-action-label')).toBe('Play again');
    const rows = await Promise.all(
      [':0', '', ':2'].map((suffix) =>
        Promise.all([0, 1, 2].map((reel) => sceneText(reels, `starlight-reel:${reel}${suffix}`))),
      ),
    );
    expect(rows.flat()).not.toContain(undefined);
    const matched = rows.filter(([first, second, third]) => first === second && second === third);
    const afterReels = JSON.parse((await readSave()) ?? '{}');
    const total = afterReels.activities.starlightArcade.tickets;
    expect(total).toBe(tickets + clawTickets + matched.length * 2);
    expect(await reelY()).toBe(363);
    expect(total).toBeGreaterThanOrEqual(3);
    expect(afterReels.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBeUndefined();
    await touchControl(reels, 'starlight-reels-action');
    await touchControl(reels, 'starlight-reels-action');
    await expect
      .poll(() => sceneText(reels, 'starlight-reels-tally'))
      .toBe('You need 1 sparkle to play.');
    expect(JSON.parse((await readSave()) ?? '{}')).toEqual(afterReels);
    await touchControl(reels, 'starlight-reels-back');
    await assertPosition(arcade, STARLIGHT_REELS_CABINET.approach, 72);
    for (const cabinet of STARLIGHT_REELS_CABINETS.slice(1)) {
      await tapArcadePoint(page, cabinet.display);
      await expect.poll(() => sceneText(reels, 'starlight-reels-title')).toBe(cabinet.title);
      await expect
        .poll(() => sceneText(reels, 'starlight-reels-action-label'))
        .toBe('Start · 1 sparkle');
      await touchControl(reels, 'starlight-reels-action');
      await expect
        .poll(() => sceneText(reels, 'starlight-reels-tally'))
        .toBe('You need 1 sparkle to play.');
      expect(JSON.parse((await readSave()) ?? '{}')).toEqual(afterReels);
      await touchControl(reels, 'starlight-reels-back');
      await assertPosition(arcade, cabinet.approach, 72);
    }

    const gallery = STARLIGHT_ARCADE_BAYS.ground.find(({ id }) => id === 'reels');
    if (!gallery) throw new Error('Missing Reel Gallery');
    const entrance = arcadeBayEntrance(gallery);
    const galleryExit = { x: entrance.x - 110, y: entrance.y };
    await tapArcadePoint(page, galleryExit);
    await assertPosition(arcade, galleryExit, 34);
    await tapArcadePoint(page, { x: 1360, y: 676 });
    await assertPosition(arcade, { x: 1360, y: 676 }, 34);
    await tapArcadePoint(page, { x: 1360, y: 523 });
    await assertPosition(arcade, { x: 1360, y: 523 }, 34);
    await tapArcadePoint(page, STARLIGHT_PRIZE_COUNTER.display);
    await waitForNamedObject(page, arcade, 'dialogue-production-choice-2');
    await expect.poll(() => sceneText(arcade, 'dialogue-production-speaker-name')).toBe('Starling');
    await waitForNamedObject(page, arcade, 'dialogue-production-portrait-resident:starling');
    await touchControl(arcade, 'dialogue-production-choice-2');
    await expect
      .poll(() => sceneText(arcade, 'dialogue-production-body'))
      .toContain('changes each day');
    await touchControl(arcade, 'dialogue-production-continue');
    await tapArcadePoint(page, STARLIGHT_PRIZE_COUNTER.display);
    await touchControl(arcade, 'dialogue-production-choice-1');
    for (const { id } of prizes) {
      await waitForNamedObject(page, arcade, `starlight-prize-redeem:${id}`);
    }
    await expect
      .poll(() => sceneText(arcade, 'starlight-prize-balance'))
      .toBe(`${total} arcade tickets`);
    await touchControl(arcade, `starlight-prize-redeem:${prizes[0].id}`);
    await expect
      .poll(() => sceneText(arcade, 'starlight-prize-feedback'))
      .toContain('added to your Bag');
    await touchControl(arcade, 'starlight-prize-close');
    const newBalance = total - 25;
    const ticketLabel = `${newBalance} arcade ${newBalance === 1 ? 'ticket' : 'tickets'}`;
    await expect
      .poll(() => sceneText('ExplorationHudOverlayScene', 'exploration-hud-overlay-tickets-label'))
      .toBe(ticketLabel);
    const redeemed = JSON.parse((await readSave()) ?? '{}');
    const original = JSON.parse(originalSave ?? '{}');
    expect(redeemed.inventory.itemQuantities).toEqual({
      ...afterReels.inventory.itemQuantities,
      [prizes[0].id]: 1,
    });
    expect(redeemed.activities.starlightArcade).toEqual({
      tickets: total - 25,
      rounds: {
        'pearl-pitch': { id: 1, settled: true },
        'starlight-reels': { id: 1, settled: true },
        'cloud-claw': { id: 1, settled: true },
      },
    });
    expect(redeemed.quests).toEqual(original.quests);

    await movePlayer(page, arcade, STARLIGHT_ARCADE_EXIT.x, STARLIGHT_ARCADE_EXIT.y - 134);
    await tapArcadePoint(page, STARLIGHT_ARCADE_EXIT);
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await assertPosition(beach, BEACH_ARCADE_DOOR.outside, 4);
    await page.reload();
    await resume();
    await assertPosition(beach, STARLIGHT_BEACH_MAP.playerSpawn, 4);
    const reloaded = JSON.parse((await readSave()) ?? '{}');
    expect(reloaded.activities.starlightArcade).toEqual(redeemed.activities.starlightArcade);
    expect(reloaded.inventory.itemQuantities).toEqual(redeemed.inventory.itemQuantities);
  });
});

test.describe('Championship Village first rooms', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  for (const outcome of ['finalist', 'finisher', 'champion'] as const) {
    test(`opens the walk-in rooms for a ${outcome} and keeps Continue safe`, async ({ page }) => {
      test.setTimeout(65_000);
      const venue = 'GrandFinalVenueScene';
      const room = 'GrandFinalRoomScene';
      const overlay = 'ExplorationHudOverlayScene';
      let save = createDefaultSave();
      save.profile.name = 'Village visitor';
      save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
      for (const cup of Object.values(RACE_HUB_CUPS)) {
        for (const courseId of cup.courseIds) {
          const trail = getRiderTrailKey(courseId);
          if (trail) save = recordCupTrail(save, trail, 0).save;
          else save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
        }
      }
      save = applyGrandFinalInvitation(save, 'world').save;
      if (outcome !== 'finalist') {
        save.world.flags[GRAND_FINAL_COMPLETED_FLAG] = true;
        save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 100_000, ribbonIds: [] };
      }
      if (outcome === 'champion') save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] = 1;
      await page.addInitScript(
        ({ key, value }) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
        },
        { key: SAVE_STORAGE_KEY, value: save },
      );

      const resume = async () => {
        await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
        await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
        await waitForNamedObject(page, venue, 'world-player-unicorn');
      };
      const player = async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === venue)
          ?.objects.find(({ name }) => name === 'world-player-unicorn');
      const dialogue = async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === room)
          ?.objects.find(({ name }) => name === 'dialogue-production-body')?.text ?? '';
      const readSave = () =>
        page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);

      await page.goto('/?diagnostics=1');
      await resume();
      const arrival = await readSave();
      const welcome = GRAND_FINAL_ROOMS.welcome;
      await movePlayer(page, venue, welcome.entrance.x, welcome.entrance.y + 105);
      await page.keyboard.down('ArrowUp');
      try {
        await waitForNamedObject(page, room, 'grand-final-room:welcome');
      } finally {
        await page.keyboard.up('ArrowUp');
      }
      if (outcome === 'finalist') {
        await expect
          .poll(async () => {
            const scenes = (await getDiagnosticSnapshot(page)).scenes;
            return {
              fixedTitle: scenes
                .find(({ key }) => key === overlay)
                ?.objects.find(
                  ({ name, visible }) =>
                    name === 'exploration-hud-overlay-location-label' && visible,
                )?.text,
              sourceHidden:
                (scenes
                  .find(({ key }) => key === room)
                  ?.objects.find(({ name }) => name === 'exploration-shell-nav-group')?.alpha ??
                  1) <= 0.01,
            };
          })
          .toEqual({ fixedTitle: 'Champions Welcome', sourceHidden: true });
      }
      await tapWorldPoint(page, room, { x: GRAND_FINAL_ROOM_EXHIBIT.x, y: 252 });
      await expect.poll(dialogue, { timeout: 12_000 }).toContain('The stadium is north');
      await page.keyboard.press('Escape');
      await expect.poll(dialogue).toBe('');
      await tapWorldPoint(page, room, GRAND_FINAL_ROOM_EXIT);
      await waitForNamedObject(page, venue, 'world-player-unicorn');
      await expect.poll(async () => (await player())?.x).toBeCloseTo(welcome.outside.x);

      // Use the normal exterior spawn to stage the touch entry at the opposite door.
      // A long diagnostic warp across the village would also move the camera.
      const club = GRAND_FINAL_ROOMS.clubhouse;
      await startDiagnosticScene(page, venue, { fromRoom: 'clubhouse' });
      await expect.poll(async () => (await player())?.x).toBeCloseTo(club.outside.x);
      await expect.poll(async () => (await player())?.y).toBeCloseTo(club.outside.y);
      await tapWorldPoint(page, venue, club.entrance);
      await waitForNamedObject(page, room, 'grand-final-room:clubhouse');
      if (outcome === 'finalist') {
        for (const cup of ['meadow', 'crystal', 'woods', 'beach']) {
          await waitForNamedObject(page, room, `grand-final-exhibit-trophy:${cup}`);
        }
        const title = (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === room)
          ?.objects.find(({ name }) => name === 'exploration-location-title');
        expect(title?.text).toBe('Athletes Clubhouse');
      }
      await tapWorldPoint(page, room, GRAND_FINAL_ROOM_RESIDENT);
      const expected = {
        finalist: 'Hello, finalist!',
        finisher: 'You finished the Grand Final!',
        champion: 'Welcome back, Champion of the Valley!',
      }[outcome];
      await expect.poll(dialogue, { timeout: 12_000 }).toContain(expected);
      expect(await readSave()).toEqual(arrival);

      await page.reload();
      await resume();
      await expect
        .poll(async () => (await player())?.x)
        .toBeCloseTo(GRAND_FINAL_VENUE_LAYOUT.spawn.x);
      await expect
        .poll(async () => (await player())?.y)
        .toBeCloseTo(GRAND_FINAL_VENUE_LAYOUT.spawn.y);
      expect(await readSave()).toEqual(arrival);
    });
  }
});

test.describe('Championship Village Café and Showroom', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  test('buys café treats and fits owned Unicart styles without paying twice', async ({ page }) => {
    test.setTimeout(75_000);
    const venue = 'GrandFinalVenueScene';
    const room = 'GrandFinalRoomScene';
    const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Champion shopper');
    save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] = 1;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 16;
    await page.addInitScript(
      ({ key, value }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      },
      { key: SAVE_STORAGE_KEY, value: save },
    );
    const resume = async () => {
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
      await waitForNamedObject(page, venue, 'world-player-unicorn');
    };
    const enterShop = async (id: 'cafe' | 'showroom') => {
      await startDiagnosticScene(page, venue, { fromRoom: id });
      await tapWorldPoint(page, venue, GRAND_FINAL_ROOMS[id].entrance);
      await waitForNamedObject(page, room, `grand-final-room:${id}`);
      await tapWorldPoint(page, room, GRAND_FINAL_ROOM_RESIDENT);
      await waitForNamedObject(page, room, 'championship-shop-title');
    };
    const textFor = async (name: string) =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === room)
        ?.objects.find((object) => object.name === name)?.text;
    const readSave = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);

    await page.goto('/?diagnostics=1');
    await resume();
    await enterShop('cafe');
    await clickNamedObject(page, room, 'victory-cafe-buy:item:victory-star-biscuit');
    await expect.poll(() => textFor('championship-shop-balance')).toBe('14 Shimmer');
    expect((await readSave()).inventory.itemQuantities['item:victory-star-biscuit']).toBe(1);
    await clickNamedObject(page, room, 'championship-shop-close');
    await tapWorldPoint(page, room, GRAND_FINAL_ROOM_EXIT);
    await waitForNamedObject(page, venue, 'world-player-unicorn');

    await enterShop('showroom');
    await clickNamedObject(page, room, 'unicart-paint:crystal-blue');
    await expect.poll(() => textFor('championship-shop-balance')).toBe('6 Shimmer');
    await clickNamedObject(page, room, 'unicart-accessory:star');
    await expect.poll(() => textFor('championship-shop-balance')).toBe('1 Shimmer');
    await clickNamedObject(page, room, 'unicart-paint:sunset-coral');
    await expect.poll(() => textFor('championship-shop-feedback')).toContain('7 more Shimmer');
    await clickNamedObject(page, room, 'unicart-paint:royal-purple');
    await expect.poll(() => textFor('unicart-paint:crystal-blue-label')).toBe('Fit for free');
    await clickNamedObject(page, room, 'unicart-paint:crystal-blue');
    await expect.poll(() => textFor('unicart-paint:crystal-blue-label')).toBe('Fitted');

    await page.reload();
    await resume();
    const after = await readSave();
    expect(after.profile.currentLocationId).toBe(GRAND_FINAL_VENUE_LOCATION_ID);
    expect(after.profile.unicart).toEqual({ paint: 'crystal-blue', accessory: 'star' });
    expect(after.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(1);
    expect(after.inventory.itemQuantities['item:unicart-crystal-blue']).toBe(1);
    await enterShop('showroom');
    expect(await textFor('unicart-paint:crystal-blue-label')).toBe('Fitted');
    expect(await textFor('unicart-accessory:star-label')).toBe('Fitted');
  });

  for (const outcome of ['finalist', 'champion'] as const) {
    test(`opens both new doors and reads the ${outcome} save without changing it`, async ({
      page,
    }) => {
      test.setTimeout(70_000);
      const venue = 'GrandFinalVenueScene';
      const room = 'GrandFinalRoomScene';
      const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Festival visitor');
      const champion = outcome === 'champion';
      save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
      if (champion) {
        save.world.flags[GRAND_FINAL_COMPLETED_FLAG] = true;
        save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] = 1;
        save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] = 1;
        save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 100_000, ribbonIds: [] };
      }
      await page.addInitScript(
        ({ key, value }) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
        },
        { key: SAVE_STORAGE_KEY, value: save },
      );
      const resume = async () => {
        await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
        await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
        await waitForNamedObject(page, venue, 'world-player-unicorn');
      };
      const readSave = () => page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
      const objects = async (key: string) =>
        (await getDiagnosticSnapshot(page)).scenes.find((entry) => entry.key === key)?.objects ??
        [];
      const dialogue = async () =>
        (await objects(room)).find(({ name }) => name === 'dialogue-production-body')?.text ?? '';
      const assertAtVenue = async ({ x, y }: { x: number; y: number }) => {
        await waitForNamedObject(page, venue, 'world-player-unicorn');
        await expect
          .poll(async () => {
            const player = (await objects(venue)).find(
              ({ name }) => name === 'world-player-unicorn',
            );
            return player ? Math.hypot(player.x - x, player.y - y) : Infinity;
          })
          .toBeLessThan(4);
      };

      await page.goto('/?diagnostics=1');
      await resume();
      const original = await readSave();
      for (const id of ['cafe', 'showroom'] as const) {
        const definition = GRAND_FINAL_ROOMS[id];
        await startDiagnosticScene(page, venue, { fromRoom: id });
        await assertAtVenue(definition.outside);
        if (id === 'cafe') {
          await tapWorldPoint(page, venue, definition.entrance);
          await waitForNamedObject(page, room, 'grand-final-cafe-treats');
        } else {
          await page.keyboard.down('ArrowUp');
          try {
            await waitForNamedObject(page, room, 'grand-final-room:showroom');
          } finally {
            await page.keyboard.up('ArrowUp');
          }
          await waitForNamedObject(
            page,
            room,
            champion ? 'grand-final-owned-unicart' : 'grand-final-unicart-vacant-bay',
          );
        }
        await waitForNamedObject(page, room, 'luma-valley-companion');
        await tapWorldPoint(page, room, { x: GRAND_FINAL_ROOM_EXHIBIT.x, y: 252 });
        const expected =
          id === 'cafe'
            ? 'Berry buns'
            : champion
              ? 'already in your Bag'
              : 'Win the Valley Grand Final';
        await expect.poll(dialogue, { timeout: 12_000 }).toContain(expected);
        await page.keyboard.press('Escape');
        await expect.poll(dialogue).toBe('');
        expect(await readSave()).toBe(original);
        if (id === 'showroom' && champion) {
          await page.reload();
          await resume();
          await assertAtVenue(GRAND_FINAL_VENUE_LAYOUT.spawn);
        } else {
          await tapWorldPoint(page, room, GRAND_FINAL_ROOM_EXIT);
          await assertAtVenue(definition.outside);
        }
      }
      expect(await readSave()).toBe(original);
    });
  }
});

async function exerciseGrandFinalPause(page: Page, requireTouch: boolean): Promise<void> {
  const venue = 'GrandFinalVenueScene';
  const race = 'GrandFinalRaceScene';
  let save = createDefaultSave();
  save.profile.name = 'Finalist';
  save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
  for (const cup of Object.values(RACE_HUB_CUPS)) {
    for (const courseId of cup.courseIds) {
      const trail = getRiderTrailKey(courseId);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
    }
  }
  save = applyGrandFinalInvitation(save, 'world').save;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, venue, 'world-player-unicorn');
  const gate = GRAND_FINAL_VENUE_LAYOUT.startGate;
  await movePlayer(page, venue, gate.x, gate.y);
  await expect
    .poll(async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === venue)
        ?.objects.some(
          ({ name, visible, text }) =>
            visible &&
            (name === 'exploration-tablet-hint' ||
              name === 'exploration-interaction-prompt-label') &&
            text === 'Valley Grand Final',
        ),
    )
    .toBe(true);
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, race, 'grand-final-discipline');
  const raceText = async (objectName: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === race)
      ?.objects.find(({ name }) => name === objectName)?.text;
  expect(await raceText('grand-final-discipline')).toContain('Valley Gallop');
  const raceObjects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === race)?.objects ?? [];
  expect((await raceObjects()).some(({ name }) => name === 'grand-final-changeover')).toBe(false);
  expect(
    (await raceObjects()).some(({ name, visible }) => name === 'grand-final-grandstand' && visible),
  ).toBe(true);
  await waitForNamedObject(page, race, 'grand-final-start-line');
  await waitForNamedObject(page, race, 'grand-final-name-tag:player');

  const mobilePause = page.locator('[data-race-action="pause"]');
  const mobileResume = page.locator('[data-race-action="resume"]');
  const mobileRestart = page.locator('[data-race-action="restart"]');
  const mobileLeave = page.locator('[data-race-action="leave"]');
  if (requireTouch) {
    await expect(mobilePause).toBeVisible();
    await expect(page.locator('.race-mobile-copy p')).toContainText('Ready');
    expect(
      (await raceObjects()).find(({ name }) => name === 'grand-final-instruction')?.visible,
    ).toBe(false);
    const snapshot = await getDiagnosticSnapshot(page);
    const timer = snapshot.scenes
      .find(({ key }) => key === race)
      ?.objects.find(({ name }) => name === 'grand-final-timer-plate');
    const canvas = await page.locator('#game-container canvas').boundingBox();
    const pause = await mobilePause.boundingBox();
    if (
      !timer ||
      !canvas ||
      !pause ||
      timer.boundsX === undefined ||
      timer.boundsWidth === undefined
    ) {
      throw new Error('Missing HUD geometry');
    }
    const timerRight =
      canvas.x + ((timer.boundsX + timer.boundsWidth) * canvas.width) / snapshot.width;
    expect(pause.x).toBeGreaterThan(timerRight + 3);
  }

  await expect.poll(() => raceText('grand-final-time'), { timeout: 15_000 }).not.toBe('0:00');
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowRight');
  if (await mobilePause.isVisible()) await mobilePause.click();
  else await page.keyboard.press('Escape');
  await expect.poll(() => raceText('grand-final-instruction')).toBe('Paused');
  if (requireTouch) {
    await expect(mobileResume).toBeVisible();
    await expect(mobileRestart).toBeVisible();
    await expect(mobileLeave).toBeVisible();
    await expect(page.locator('[data-race-action="help"]')).toBeHidden();
    const boxes = await Promise.all(
      [mobileResume, mobileRestart, mobileLeave].map((button) => button.boundingBox()),
    );
    const [resume, restart, leave] = boxes;
    if (!resume || !restart || !leave) throw new Error('Missing pause menu geometry');
    expect(restart.y).toBeGreaterThan(resume.y + resume.height);
    expect(leave.y).toBeGreaterThan(restart.y + restart.height);
    expect(Math.abs(resume.x + resume.width / 2 - (restart.x + restart.width / 2))).toBeLessThan(2);
    expect(Math.abs(resume.x + resume.width / 2 - (leave.x + leave.width / 2))).toBeLessThan(2);
  }
  if (await mobileRestart.isVisible()) await mobileRestart.click();
  else await clickNamedObject(page, race, 'grand-final-restart');
  await expect.poll(() => raceText('grand-final-time')).toBe('0:00');
  await waitForNamedObject(page, race, 'grand-final-start-line');
  await expect.poll(() => raceText('grand-final-instruction')).toContain('Ready');
  await expect(mobileRestart).toBeHidden();
  if (await mobilePause.isVisible()) await mobilePause.click();
  else await page.keyboard.press('Escape');
  await expect.poll(() => raceText('grand-final-instruction')).toBe('Paused');
  if (await mobileLeave.isVisible()) await mobileLeave.click();
  else await clickNamedObject(page, race, 'grand-final-leave');
  await waitForNamedObject(page, venue, 'world-player-unicorn');
  const record = await page.evaluate(
    ({ key, raceId }) =>
      JSON.parse(localStorage.getItem(key) ?? '{}').activities?.racesById?.[raceId] ?? null,
    { key: SAVE_STORAGE_KEY, raceId: GRAND_FINAL_RACE_ID },
  );
  expect(record).toBeNull();
}

test('qualified Grand Final gate starts the real race, accepts movement, restarts and safely aborts', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await exerciseGrandFinalPause(page, false);
});

test.describe('Grand Final tablet pause layout', () => {
  test.use({ viewport: { width: 1024, height: 600 }, hasTouch: true });

  test('reserves the timer and stacks Resume, Restart and Leave without overlap', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await exerciseGrandFinalPause(page, true);
  });
});
