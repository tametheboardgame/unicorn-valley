import { expect, type Page, test } from '@playwright/test';
import { SUNRISE_SPRINT_RACE_ID } from '../../src/content/r3RaceIds';
import { CRYSTAL_CASCADE_RACE_ID } from '../../src/content/r5RaceIds';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../src/content/r5WhisperingWoods';
import {
  MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID,
  RAINBOW_CUP_COMPLETE_FLAG,
  RAINBOW_CUP_PENNANT_ITEM_ID,
  RAINBOW_LEAGUE_TROPHY_ITEM_ID,
} from '../../src/content/r65RaceExpansion';
import { RAINBOW_RUN_NPC_RACERS } from '../../src/game/racing/RaceCompetition';
import { REGULAR_RACE_COURSES } from '../../src/game/racing/RaceCourse';
import { RIDER_CUP_EVENT_IDS } from '../../src/game/racing/RaceHubCups';
import { recordCupRace } from '../../src/game/racing/RainbowCupPoints';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { CRYSTAL_CUP_HUB_LAYOUT } from '../../src/game/world/CrystalCupHubMap';
import { RAINBOW_MEADOW_LOCATION_ID } from '../../src/game/world/RainbowMeadowMap';
import {
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_HUB_LAYOUT,
  RAINBOW_RUN_HUB_LOCATION_ID,
} from '../../src/game/world/RainbowRunHubMap';
import { WHISPERING_WOODS_LOCATION_ID } from '../../src/game/world/WhisperingWoodsMap';
import { clickNamedObject, waitForNamedObject } from '../support/browserDiagnostics';

const PETAL_PARADE_RACE_ID = 'race-course:rainbow-meadow-petal-parade';
const MOONCAP_TRAIL_RACE_ID = 'race-course:whispering-woods-mooncap-trail';
const SHORELINE_SURGE_RACE_ID = 'race-course:starlight-beach-shoreline-surge';

interface DiagnosticObject {
  name: string;
  x: number;
  y: number;
  text: string | null;
  interactive: boolean;
  visible: boolean;
  displayWidth: number;
  displayHeight: number;
  textureKey: string | null;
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

async function startRace(page: Page, courseId: string, courseName?: string): Promise<void> {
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
  await page.waitForFunction(
    ({ id, name }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const race = diagnostics?.snapshot().scenes.find(({ key }) => key === 'RaceScene');
      return (
        race?.objects.some((object) =>
          name
            ? object.text === `Rainbow Run • ${name}`
            : object.name === `r6.5-wp12-race-theme:${id}`,
        ) ?? false
      );
    },
    { id: courseId, name: courseName },
  );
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
    return hub?.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:petal-parade');
  });
  const hub = await sceneSnapshot(page, 'RainbowRunEntryScene');
  expect(hub.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:petal-parade')).toBe(true);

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
    expect(race.objects.some(({ text }) => text === `Rainbow Run • ${courseName}`)).toBe(true);
    expect(race.objects.some(({ text }) => text?.includes('Meadow petals, breezes'))).toBe(false);
    expect(race.objects.some(({ name }) => name === 'race-boost-sign')).toBe(true);
    expect(race.objects.some(({ name }) => name === 'race-hud-sparkles-plate')).toBe(true);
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

test('Nova uses her full-size racing sprite in all five regular races', async ({ page }) => {
  // All five real countdowns must complete on slow renderers before checking the gallop frames.
  test.setTimeout(90_000);
  await waitForDiagnostics(page);

  for (const { id, name } of REGULAR_RACE_COURSES) {
    await startRace(page, id, name);
    await waitForNamedObject(page, 'RaceScene', 'nova-modern-racer');
    const getRacers = async () => {
      const { objects } = await sceneSnapshot(page, 'RaceScene');
      return {
        nova: objects.find(({ name }) => name === 'nova-modern-racer'),
        player: objects.find(({ name }) => name === 'race-player-unicorn'),
        label: objects.find(({ name }) => name === 'nova-race-name'),
      };
    };
    const idle = await getRacers();
    expect(idle.nova?.textureKey, name).toBe('nova-modern:race:idle');
    expect(idle.label?.text, name).toBe('Nova');
    await waitForRegularRaceStart(page);
    await expect
      .poll(async () => (await getRacers()).nova?.textureKey, { message: name })
      .toMatch(/^nova-modern:race:gallop-/);
    const { nova, player } = await getRacers();
    expect(nova?.displayWidth, name).toBe(idle.nova?.displayWidth);
    expect(nova?.displayHeight, name).toBe(idle.nova?.displayHeight);
    const widthRatio = (nova?.displayWidth ?? 0) / (player?.displayWidth ?? 0);
    const heightRatio = (nova?.displayHeight ?? 0) / (player?.displayHeight ?? 0);
    for (const ratio of [widthRatio, heightRatio]) {
      expect(ratio, name).toBeGreaterThanOrEqual(0.95);
      expect(ratio, name).toBeLessThanOrEqual(1.06);
    }
  }
});

test('the last Rainbow League race plays the ceremony and returns to the course’s own gate', async ({
  page,
}) => {
  test.setTimeout(75_000);
  const hub = 'RainbowRunEntryScene';
  const board = 'r6.5-wp12-rainbow-cup-overlay';
  let save = createDefaultSave();
  save.profile.name = 'Cup racer';
  const standings = [{ id: 'player', name: 'You' }, ...RAINBOW_RUN_NPC_RACERS].map(
    ({ id, name }, index) => ({
      id,
      name,
      place: index + 1,
      isPlayer: id === 'player',
      finished: true,
      finishTimeSeconds: 21 + index,
      progress: 3600,
    }),
  );
  save.profile.currentLocationId = RAINBOW_RUN_HUB_LOCATION_ID;
  for (const raceId of [
    SUNRISE_SPRINT_RACE_ID,
    PETAL_PARADE_RACE_ID,
    MOONCAP_TRAIL_RACE_ID,
    SHORELINE_SURGE_RACE_ID,
  ]) {
    save.activities.racesById[raceId] = { bestTimeMs: 18_000, ribbonIds: [] };
    save = recordCupRace(save, 'league', raceId, standings).save;
  }
  save.activities.racesById[CRYSTAL_CASCADE_RACE_ID] = { bestTimeMs: 18_000, ribbonIds: [] };
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await waitForDiagnostics(page);
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const hubHint = async () =>
    (await sceneSnapshot(page, hub)).objects.find(
      ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
    )?.text;
  const openLeague = async (): Promise<void> => {
    const entrance = RAINBOW_RUN_HUB_LAYOUT.clubhouse.approach;
    await movePlayer(page, hub, entrance.x, entrance.y);
    await expect.poll(hubHint).toBe('Rainbow Run Clubhouse');
    await page.keyboard.press('KeyE', { delay: 120 });
    await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:meadow-cup');
    const { x, y } = RAINBOW_RUN_CLUBHOUSE.records;
    await movePlayer(page, hub, x, y + 30);
    await expect.poll(hubHint).toBe('Rainbow Meadow Cup');
    await page.keyboard.press('KeyE', { delay: 120 });
    await waitForNamedObject(page, hub, 'rainbow-cup-switch');
    await clickNamedObject(page, hub, 'rainbow-cup-switch');
  };
  await openLeague();
  await expect
    .poll(async () =>
      (await sceneSnapshot(page, hub)).objects.some(
        ({ text }) => text === 'Five races across the valley. Start here to score League points.',
      ),
    )
    .toBe(true);

  const leagueBoard = await sceneSnapshot(page, hub);
  expect(leagueBoard.objects.some(({ text }) => text === 'League standings')).toBe(true);
  expect(leagueBoard.objects.some(({ text }) => text === '4 of 5 races scored')).toBe(true);
  expect(
    leagueBoard.objects.find(({ name }) => name === `rainbow-cup-status:${CRYSTAL_CASCADE_RACE_ID}`)
      ?.text,
  ).toContain('Best 18.0s • No League result yet');

  // The last unlocked event wraps back to Sunrise Sprint.
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter', { delay: 120 });
  await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
  const sunrise = await sceneSnapshot(page, 'RaceScene');
  expect(sunrise.objects.some(({ text }) => text?.includes('Sunrise Sprint'))).toBe(true);
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const sunriseReturn = (await sceneSnapshot(page, hub)).objects.find(
    ({ name }) => name === 'world-player-unicorn',
  );
  expect(sunriseReturn?.x).toBeCloseTo(RAINBOW_RUN_HUB_LAYOUT.raceGate.approach.x, 0);
  await openLeague();
  await clickNamedObject(page, hub, `rainbow-cup-race:${CRYSTAL_CASCADE_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
  await runRegularRaceToFinish(page, 'race-cup-victory');
  await waitForNamedObject(page, 'RaceScene', 'race-cup-victory-medallist:You');
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, 'RaceScene')).objects.find(
          ({ name }) => name === 'race-cup-victory-continue',
        )?.interactive,
    )
    .toBe(true);
  expect(
    (await sceneSnapshot(page, 'RaceScene')).objects.some(
      ({ text }) => text === 'Returning to the race gate…',
    ),
  ).toBe(true);
  const crystalHub = 'CrystalCupEntryScene';
  await waitForNamedObject(page, crystalHub, 'world-player-unicorn');
  const cascadeReturn = (await sceneSnapshot(page, crystalHub)).objects.find(
    ({ name }) => name === 'world-player-unicorn',
  );
  expect(cascadeReturn?.x).toBeCloseTo(CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach.x, 0);
  expect(cascadeReturn?.y).toBeCloseTo(CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach.y, 0);
  await page.goto('/?scene=race-hub&diagnostics=1');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  await openLeague();
  const after = await sceneSnapshot(page, hub);
  expect(after.objects.some(({ name }) => name === 'rainbow-cup-podium:You')).toBe(true);
  const points = after.objects
    .filter(({ name }) => name.startsWith('rainbow-cup-score:'))
    .map(({ text }) => Number.parseInt(text ?? '', 10));
  expect(points.reduce((sum, points) => sum + points, 0)).toBe(55);
  const crystalStatus = after.objects.find(
    ({ name }) => name === `rainbow-cup-status:${CRYSTAL_CASCADE_RACE_ID}`,
  );
  expect(crystalStatus?.text).toContain('Best');
  expect(after.objects.some(({ text }) => text?.includes('Valley race pennant earned'))).toBe(true);

  await page.keyboard.press('Escape', { delay: 120 });
  await expect
    .poll(async () => (await sceneSnapshot(page, hub)).objects.some(({ name }) => name === board))
    .toBe(false);
  // Close the board, then leave the clubhouse and the plaza separately.
  await waitForNamedObject(page, hub, 'rainbow-run-clubhouse:interior');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'rainbow-run-hub:promenade');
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
  expect(continuedSave.inventory.itemQuantities[RAINBOW_LEAGUE_TROPHY_ITEM_ID]).toBe(1);
});

async function waitForRegularRaceStart(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().scenes.find(({ key }) => key === 'RaceScene')?.state?.raceStarted;
  });
}

async function runRegularRaceToFinish(
  page: Page,
  finishMarker = 'race-finish-exit-zone',
): Promise<void> {
  await waitForRegularRaceStart(page);
  await page.keyboard.down('ArrowRight');
  try {
    await waitForNamedObject(page, 'RaceScene', finishMarker);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
}

test('Mooncap Trail records a finish and returns to Whispering Woods', async ({ page }) => {
  test.setTimeout(75_000);
  const woods = 'WhisperingWoodsScene';
  await page.goto('/?scene=woods&diagnostics=1');
  await waitForNamedObject(page, woods, 'world-player-unicorn');
  await waitForNamedObject(page, woods, 'r6.5-wp12-race-entry:mooncap-trail');
  await movePlayer(page, woods, 1500, 650);
  await expect
    .poll(async () => {
      return (await sceneSnapshot(page, woods)).objects.find(
        ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
      )?.text;
    })
    .toBe('Mooncap Trail');
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, 'RaceScene', `r6.5-wp12-race-theme:${MOONCAP_TRAIL_RACE_ID}`);
  await runRegularRaceToFinish(page);
  await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  await waitForNamedObject(page, woods, 'world-player-unicorn');

  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(saved.profile.currentLocationId).toBe(WHISPERING_WOODS_LOCATION_ID);
  expect(saved.collections.discoveryIds).toContain(WHISPERING_WOODS_REGION_DISCOVERY_ID);
  expect(saved.activities.racesById[MOONCAP_TRAIL_RACE_ID]?.bestTimeMs).toBeGreaterThan(0);
  expect(saved.inventory.itemQuantities[MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID]).toBe(1);
});

test('Crystal Cup shows its own gates and opens once both Meadow races are finished', async ({
  page,
}) => {
  test.setTimeout(75_000);
  const hub = 'CrystalCupEntryScene';
  const board = 'r6.5-wp12-rainbow-cup-overlay';
  await page.goto('/?scene=crystal-cup&diagnostics=1');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:crystal-mooncap');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:crystal-shoreline');
  await movePlayer(page, hub, 900, 555);
  await page.keyboard.press('KeyE', { delay: 120 });
  await expect
    .poll(async () =>
      (await sceneSnapshot(page, hub)).objects.some(
        ({ text, visible }) => visible && text?.includes('Finish Sunrise Sprint and Petal Parade'),
      ),
    )
    .toBe(true);
  expect((await sceneSnapshot(page, hub)).objects.some(({ name }) => name === board)).toBe(false);

  const save = createDefaultSave();
  save.profile.name = 'Meadow qualifier';
  for (const id of [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID]) {
    save.activities.racesById[id] = { bestTimeMs: 24_000, ribbonIds: [] };
  }
  await page.evaluate(
    ({ key, checkpoint, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem(checkpoint, JSON.stringify(value));
    },
    {
      key: SAVE_STORAGE_KEY,
      checkpoint: `${SAVE_STORAGE_KEY}.schema.${save.schemaVersion}`,
      value: save,
    },
  );
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, hub, board);
  const events = (await sceneSnapshot(page, hub)).objects
    .map(({ name }) => name)
    .filter((name) => name.startsWith('rainbow-cup-status:'));
  expect(events).toEqual(
    [
      CRYSTAL_CASCADE_RACE_ID,
      MOONCAP_TRAIL_RACE_ID,
      SHORELINE_SURGE_RACE_ID,
      RIDER_CUP_EVENT_IDS.crystal,
    ].map((id) => `rainbow-cup-status:${id}`),
  );
  await clickNamedObject(page, hub, `rainbow-cup-race:${RIDER_CUP_EVENT_IDS.crystal}`);
  await waitForNamedObject(page, 'RiderTrialPreviewScene', 'rider-notice');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const lanternReturn = (await sceneSnapshot(page, hub)).objects.find(
    ({ name }) => name === 'world-player-unicorn',
  );
  expect(lanternReturn?.x).toBeCloseTo(CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.lantern.x, 0);
  expect(lanternReturn?.y).toBeCloseTo(CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.lantern.y + 76, 0);
  await movePlayer(page, hub, 900, 555);
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, hub, board);
  await clickNamedObject(page, hub, `rainbow-cup-race:${CRYSTAL_CASCADE_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-hud-card');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-player-unicorn');
});
