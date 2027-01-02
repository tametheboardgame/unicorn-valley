import { PODIUM_LINES, PODIUM_ANNOUNCER_ID } from '../../src/game/racing/PodiumAnnouncer';
import {
  expectNewCastVoice,
  expectNewCastVoiceStopped,
  traceNewCastVoice,
} from '../support/newCastVoice';
import { pointerWorldPoint } from '../support/starlightWorld';
import { expect, type Page, test } from '@playwright/test';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../src/content/r3RaceIds';
import {
  BROOK_BRIDGE_RUN_RACE_ID,
  CRYSTAL_CASCADE_RACE_ID,
  GROTTO_GLOW_SPRINT_RACE_ID,
} from '../../src/content/r5RaceIds';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../src/content/r5WhisperingWoods';
import {
  BROOK_BRIDGE_RUN_FINISHER_ITEM_ID,
  GLOWFERN_SPRINT_RACE_ID,
  MEADOW_CUP_TROPHY_ITEM_ID,
  MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  RAINBOW_CUP_COMPLETE_FLAG,
  RAINBOW_CUP_PENNANT_ITEM_ID,
  RAINBOW_LEAGUE_TROPHY_ITEM_ID,
} from '../../src/content/r65RaceExpansion';
import { MOONCAP_TRAIL_RACE_COURSE } from '../../src/game/racing/R65RaceCourses';
import { RAINBOW_RUN_NPC_RACERS } from '../../src/game/racing/RaceCompetition';
import { REGULAR_RACE_COURSES } from '../../src/game/racing/RaceCourse';
import { RIDER_CUP_EVENT_IDS } from '../../src/game/racing/RaceHubCups';
import { raceRise } from '../../src/game/racing/RaceTerrain';
import { recordCupRace, recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { CRYSTAL_CUP_CLUBHOUSE } from '../../src/game/world/CrystalCupClubhouseMap';
import {
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_HUB_LOCATION_ID,
  CRYSTAL_CUP_RECORDS_POSITION,
} from '../../src/game/world/CrystalCupHubMap';
import {
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_HUB_LAYOUT,
  RAINBOW_RUN_HUB_LOCATION_ID,
} from '../../src/game/world/RainbowRunHubMap';
import { BEACH_CUP_DOOR } from '../../src/game/world/StarlightBeachMap';
import {
  WOODS_CUP_DOOR,
  WOODS_CUP_HUB_LOCATION_ID,
  WOODS_CUP_LAYOUT,
  WOODS_CUP_PATH,
} from '../../src/game/world/WhisperingWoodsMap';
import {
  clickNamedObject,
  openDiagnostics,
  waitForNamedObject,
  waitForReadySceneSnapshot,
} from '../support/browserDiagnostics';

const PETAL_PARADE_RACE_ID = 'race-course:rainbow-meadow-petal-parade';
const MOONCAP_TRAIL_RACE_ID = 'race-course:whispering-woods-mooncap-trail';
const WOODS = 'WhisperingWoodsScene';
const WOODS_HUB = 'WoodsCupEntryScene';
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
  camera: { scrollX: number; scrollY: number };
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
  arcadeSpriteMotion(sceneKey: string, objectName: string): { y: number } | null;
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
  const course = REGULAR_RACE_COURSES.find(({ id }) => id === courseId);
  const surf = course && 'surface' in course && course.surface === 'surf';
  const title = courseName ? `${surf ? 'Starlight Surf' : 'Rainbow Run'} • ${courseName}` : null;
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
    ({ id, title }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const race = diagnostics?.snapshot().scenes.find(({ key }) => key === 'RaceScene');
      return (
        race?.objects.some((object) =>
          title ? object.text === title : object.name === `r6.5-wp12-race-theme:${id}`,
        ) ?? false
      );
    },
    { id: courseId, title },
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
  await waitForScene(page, 'TitleScene');

  await startScene(page, 'RainbowRunEntryScene');
  const hub = await waitForReadySceneSnapshot(
    page,
    'RainbowRunEntryScene',
    'r6.5-wp12-race-entry:petal-parade',
  );
  expect(hub.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:petal-parade')).toBe(true);

  await openDiagnostics(page, '/?scene=woods&diagnostics=1');
  await waitForNamedObject(page, WOODS, 'woods-cup-door:sign');
  const { objects: woodsObjects } = await sceneSnapshot(page, WOODS);
  const sign = woodsObjects.find(({ name }) => name === 'woods-cup-door:sign');
  expect((sign?.y ?? 0) + 37 / 2).toBeLessThan(WOODS_CUP_DOOR.position.y - 151);
  await movePlayer(page, WOODS, WOODS_CUP_DOOR.position.x + 150, WOODS_CUP_DOOR.position.y + 70);
  await expect
    .poll(async () => (sign?.y ?? 0) - (await sceneSnapshot(page, WOODS)).camera.scrollY - 37 / 2)
    .toBeGreaterThan(95);
  const mute = page.locator('.global-mute-button');
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await expect(mute).not.toBeFocused();

  const [junction] = WOODS_CUP_PATH.points;
  await movePlayer(page, WOODS, junction.x, junction.y);
  await page.keyboard.down('ArrowUp');
  try {
    // Walk the entire physical cup approach, without an entrance prompt.
    await waitForNamedObject(page, WOODS_HUB, 'world-player-unicorn');
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  for (const entry of [
    'mooncap-trail',
    'mossy-hollow-dash',
    'glowfern-sprint',
    'woods-rider-trial',
    'woods-cup',
  ]) {
    await waitForNamedObject(page, WOODS_HUB, `r6.5-wp12-race-entry:${entry}`);
  }

  const { plinth, boardApproach } = WOODS_CUP_LAYOUT;
  const plinthFront = plinth.y + plinth.height / 2;
  await movePlayer(page, WOODS_HUB, boardApproach.x, boardApproach.y);
  const hubPlayerY = async () =>
    (await sceneSnapshot(page, WOODS_HUB)).objects.find(
      ({ name }) => name === 'world-player-unicorn',
    )?.y ?? 0;
  await page.keyboard.down('ArrowUp');
  try {
    await expect.poll(hubPlayerY).toBeLessThan(boardApproach.y - 10);
    await expect.poll(hubPlayerY, { timeout: 1800 }).toBeLessThanOrEqual(plinthFront + 28);
    await expect.poll(hubPlayerY).toBeGreaterThanOrEqual(plinthFront);
  } finally {
    await page.keyboard.up('ArrowUp');
  }

  const exit = WOODS_CUP_LAYOUT.exit;
  await movePlayer(page, WOODS_HUB, exit.x, exit.y - 85);
  await pointerWorldPoint(page, WOODS_HUB, exit);
  await waitForNamedObject(page, WOODS, 'world-player-unicorn');
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  const returned = (await sceneSnapshot(page, WOODS)).objects;
  expect(returned.find(({ name }) => name === 'world-player-unicorn')).toMatchObject(
    WOODS_CUP_DOOR.returnPoint,
  );
  expect(returned.filter(({ name }) => name === 'woods-cup-door')).toHaveLength(1);
  expect(returned.some(({ name }) => name.startsWith('r6.5-wp12-race-entry:'))).toBe(false);

  // Exercise the physical Woods gateway into the lazy Beach scene.
  await movePlayer(page, 'WhisperingWoodsScene', 3180, 1690);
  await waitForScene(page, 'StarlightBeachScene');
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  const beach = 'StarlightBeachScene';
  await waitForNamedObject(page, beach, 'beach-landmark:Starlight Beach Cup');
  expect(
    (await sceneSnapshot(page, beach)).objects.some(
      ({ name }) => name === 'r6.5-wp12-race-entry:shoreline-surge',
    ),
  ).toBe(false);
  await movePlayer(page, beach, BEACH_CUP_DOOR.returnPoint.x, BEACH_CUP_DOOR.returnPoint.y);
  await pointerWorldPoint(page, beach, BEACH_CUP_DOOR.position);
  await waitForNamedObject(page, 'BeachCupEntryScene', 'r6.5-wp12-race-entry:shoreline-surge');
});

test('WP12 new courses reuse shared RaceScene controls and receive distinct themes', async ({
  page,
}) => {
  await waitForDiagnostics(page);

  const courses = [
    [PETAL_PARADE_RACE_ID, 'Petal Parade'],
    [MOONCAP_TRAIL_RACE_ID, 'Mooncap Trail'],
    [SHORELINE_SURGE_RACE_ID, 'Shoreline Surge'],
    [BROOK_BRIDGE_RUN_RACE_ID, 'Brook Bridge Run'],
    [MOSSY_HOLLOW_DASH_RACE_ID, 'Mossy Hollow Dash'],
    [GLOWFERN_SPRINT_RACE_ID, 'Glowfern Sprint'],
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

test('the whole cast keeps the same full-size racing frames across side-on courses', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await waitForDiagnostics(page);

  const expectFullSize = ({ objects }: DiagnosticScene, racerCount: number, name: string) => {
    const racers = objects.filter(
      ({ name }) =>
        name === 'race-player-unicorn' ||
        name === 'nova-modern-racer' ||
        name.startsWith('race-racer:'),
    );
    expect(racers, name).toHaveLength(racerCount);
    for (const racer of racers) {
      expect(racer, `${name} / ${racer.name}`).toMatchObject({
        displayWidth: 168,
        displayHeight: 136,
      });
    }
  };

  for (const course of REGULAR_RACE_COURSES) {
    const { id, name } = course;
    const surf = 'surface' in course && course.surface === 'surf';
    await startRace(page, id, name);
    await waitForNamedObject(page, 'RaceScene', 'nova-modern-racer');
    const getRacers = async () => {
      const { objects } = await sceneSnapshot(page, 'RaceScene');
      return {
        nova: objects.find(({ name }) => name === 'nova-modern-racer'),
        label: objects.find(({ name }) => name === 'nova-race-name'),
      };
    };
    const idle = await getRacers();
    expect(idle.nova?.textureKey, name).toBe('painted-racer:nova');
    expect(idle.label?.text, name).toBe('Nova');
    await waitForRegularRaceStart(page);
    if (surf) {
      await waitForNamedObject(page, 'RaceScene', 'surf-board:racer:nova');
      await expect
        .poll(async () => (await getRacers()).nova?.textureKey, { message: name })
        .toMatch(/^painted-racer:nova(?:--(?:idle|celebrate))?$/);
    } else {
      await expect
        .poll(async () => (await getRacers()).nova?.textureKey, { message: name })
        .toMatch(/^painted-racer:nova--gallop-[ab]$/);
    }
    const snapshot = await sceneSnapshot(page, 'RaceScene');
    expectFullSize(snapshot, 4, name);
    if (!surf) {
      const track = snapshot.objects.find(({ name }) => name === 'race-land-track');
      if (!track) throw new Error(`Missing land track for ${name}`);
      expect(track.displayHeight).toBe(138);
      for (const { id } of RAINBOW_RUN_NPC_RACERS) {
        const shadow = snapshot.objects.find(({ name }) => name === `race-ground-shadow:${id}`);
        expect(shadow?.visible, `${name} / ${id}`).toBe(true);
        expect(shadow?.y, `${name} / ${id}`).toBeGreaterThan(track.y - 69);
        expect(shadow?.y, `${name} / ${id}`).toBeLessThan(track.y + 69);
      }
    }
  }
  await startScene(page, 'NovaTutorialRaceScene');
  await waitForNamedObject(page, 'NovaTutorialRaceScene', 'race-player-unicorn');
  expectFullSize(await sceneSnapshot(page, 'NovaTutorialRaceScene'), 2, "Nova's First Run");
});

test.describe('the Meadow Cup on a touch tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1180, height: 820 } });

  test('the Meadow board only shows its Cup and the win returns to the event gate', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await traceNewCastVoice(page);
    const hub = 'RainbowRunEntryScene';
    const board = 'r6.5-wp12-rainbow-cup-overlay';
    let save = createDefaultSave();
    save.profile.name = 'Cup racer';
    save.profile.currentLocationId = RAINBOW_RUN_HUB_LOCATION_ID;
    const standings = [{ id: 'player', name: 'You' }, ...RAINBOW_RUN_NPC_RACERS].map(
      ({ id, name }, index) => ({
        id,
        name,
        place: index + 1,
        isPlayer: index === 0,
        finished: true,
        finishTimeSeconds: 21 + index,
        progress: 3600,
      }),
    );
    for (const raceId of [NOVA_TUTORIAL_RACE_ID, ...REGULAR_RACE_COURSES.map(({ id }) => id)]) {
      save.activities.racesById[raceId] = { bestTimeMs: 18_000, ribbonIds: [] };
    }
    save.inventory.itemQuantities[RAINBOW_LEAGUE_TROPHY_ITEM_ID] = 1;
    save.activities.miniGameRecords[`activity:cup:league/${PETAL_PARADE_RACE_ID}/player`] = 5;
    save = recordCupRace(save, 'meadow', SUNRISE_SPRINT_RACE_ID, standings).save;
    save = recordCupTrail(save, 'meadow', 4).save;

    await page.addInitScript(
      ({ key, value }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      },
      { key: SAVE_STORAGE_KEY, value: save },
    );
    await waitForDiagnostics(page);
    await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
    await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
    const hubHint = async () =>
      (await sceneSnapshot(page, hub)).objects.find(
        ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
      )?.text;
    const openCup = async (): Promise<void> => {
      await waitForNamedObject(page, hub, 'world-player-unicorn');
      const entrance = RAINBOW_RUN_HUB_LAYOUT.clubhouse.approach;
      await movePlayer(page, hub, entrance.x, entrance.y + 90);
      await page.keyboard.press('ArrowUp', { delay: 400 });
      await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:meadow-cup');
      const { x, y } = RAINBOW_RUN_CLUBHOUSE.records;
      await movePlayer(page, hub, x, y + 30);
      await expect.poll(hubHint).toBe('Rainbow Meadow Cup');
      await page.keyboard.press('KeyE', { delay: 120 });
      await waitForNamedObject(page, hub, board);
    };
    await openCup();
    const before = await sceneSnapshot(page, hub);
    expect(before.objects.some(({ name }) => name === 'race-announcer-caption')).toBe(false);
    expect(before.objects.some(({ text }) => text === '3 of 4 events scored')).toBe(true);
    expect(before.objects.some(({ name }) => name === 'rainbow-cup-switch')).toBe(false);
    expect(before.objects.some(({ text }) => text?.includes('League'))).toBe(false);
    expect(
      before.objects.find(({ name }) => name === `rainbow-cup-status:${PETAL_PARADE_RACE_ID}`)
        ?.text,
    ).toContain('Best 18.0s • No Cup result yet');

    await clickNamedObject(page, hub, `rainbow-cup-race:${PETAL_PARADE_RACE_ID}`);
    const pause = page.locator('[data-race-action="pause"]');
    await expect(pause).toBeVisible();
    await runRegularRaceToFinish(page, 'race-cup-victory');
    await waitForNamedObject(page, 'RaceScene', 'race-cup-victory-medallist:You');
    const announcement = (await sceneSnapshot(page, 'RaceScene')).objects.filter(
      ({ name, visible }) => name === 'race-announcer-caption' && visible,
    );
    expect(announcement).toHaveLength(1);
    const spoken = Object.values(PODIUM_LINES).find((line) => announcement[0].text?.includes(line));
    if (!spoken) throw Error('Expected exact Cup announcer caption');
    const voice = await expectNewCastVoice(
      page,
      PODIUM_ANNOUNCER_ID,
      spoken,
      'legacy-npc-feedback',
    );
    expect(announcement[0].text).toMatch(/Cup winner(s)?: You/);
    await expect(page.locator('[data-race-mobile-controls]')).toBeHidden();
    await expect(pause).toBeHidden();
    // An input queued before the deck was hidden must not pause the ceremony.
    await pause.dispatchEvent('click');
    await waitForNamedObject(page, hub, 'world-player-unicorn');
    await expectNewCastVoiceStopped(page, voice);
    const player = (await sceneSnapshot(page, hub)).objects.find(
      ({ name }) => name === 'world-player-unicorn',
    );
    const gate = RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.petalParade;
    expect(player?.x).toBeCloseTo(gate.x, 0);
    expect(player?.y).toBeCloseTo(gate.y + 76, 0);
    await openCup();
    await waitForNamedObject(page, hub, 'rainbow-cup-podium:You');

    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
      SAVE_STORAGE_KEY,
    );
    expect(saved.inventory.itemQuantities[MEADOW_CUP_TROPHY_ITEM_ID]).toBe(1);
    expect(saved.inventory.itemQuantities[RAINBOW_LEAGUE_TROPHY_ITEM_ID]).toBe(1);
    expect(saved.world.flags[RAINBOW_CUP_COMPLETE_FLAG]).toBe(true);
    expect(saved.inventory.itemQuantities[RAINBOW_CUP_PENNANT_ITEM_ID]).toBe(1);
  });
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

async function activateAt(
  page: Page,
  scene: string,
  point: { x: number; y: number },
  label: string,
): Promise<void> {
  await movePlayer(page, scene, point.x, point.y);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, scene)).objects.find(
          ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
        )?.text,
    )
    .toBe(label);
  await page.keyboard.press('KeyE', { delay: 90 });
}

async function enterWoodsRaceHub(page: Page): Promise<void> {
  await waitForNamedObject(page, WOODS, 'woods-cup-door');
  await movePlayer(page, WOODS, WOODS_CUP_DOOR.returnPoint.x, WOODS_CUP_DOOR.returnPoint.y);
  await pointerWorldPoint(page, WOODS, WOODS_CUP_DOOR.position);
  await waitForNamedObject(page, WOODS_HUB, 'world-player-unicorn');
}

test('the Woods Cup launches Mooncap Trail and shows the result after returning', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await page.goto('/?scene=woods&diagnostics=1');
  await enterWoodsRaceHub(page);
  await activateAt(page, WOODS_HUB, WOODS_CUP_LAYOUT.boardApproach, 'Whispering Woods Cup');
  await waitForNamedObject(page, WOODS_HUB, 'r6.5-wp12-rainbow-cup-overlay');
  await clickNamedObject(page, WOODS_HUB, `rainbow-cup-race:${MOONCAP_TRAIL_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', `r6.5-wp12-race-theme:${MOONCAP_TRAIL_RACE_ID}`);
  await runRegularRaceToFinish(page);
  await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  await waitForNamedObject(page, WOODS_HUB, 'world-player-unicorn');

  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(saved.profile.currentLocationId).toBe(WOODS_CUP_HUB_LOCATION_ID);
  expect(saved.collections.discoveryIds).toContain(WHISPERING_WOODS_REGION_DISCOVERY_ID);
  expect(saved.activities.racesById[MOONCAP_TRAIL_RACE_ID]?.bestTimeMs).toBeGreaterThan(0);
  expect(saved.inventory.itemQuantities[MOONCAP_TRAIL_FINISHER_RIBBON_ITEM_ID]).toBe(1);
  await activateAt(page, WOODS_HUB, WOODS_CUP_LAYOUT.boardApproach, 'Whispering Woods Cup');
  await waitForNamedObject(page, WOODS_HUB, 'r6.5-wp12-rainbow-cup-overlay');
  const records = (await sceneSnapshot(page, WOODS_HUB)).objects;
  expect(records.some(({ name }) => name === 'race-announcer-caption')).toBe(false);
  expect(records.some(({ text }) => text?.includes('1 of 4 events scored'))).toBe(true);
});

for (const { gate, entry, id, label } of [
  {
    gate: WOODS_CUP_LAYOUT.hollow,
    entry: 'mossy-hollow-dash',
    id: MOSSY_HOLLOW_DASH_RACE_ID,
    label: 'Mossy Hollow Dash',
  },
  {
    gate: WOODS_CUP_LAYOUT.glowfern,
    entry: 'glowfern-sprint',
    id: GLOWFERN_SPRINT_RACE_ID,
    label: 'Glowfern Sprint',
  },
]) {
  test(`${label} saves a finish and returns to its own Woods gate`, async ({ page }) => {
    test.setTimeout(75_000);
    await page.goto('/?scene=woods&diagnostics=1');
    await enterWoodsRaceHub(page);
    await waitForNamedObject(page, WOODS_HUB, `r6.5-wp12-race-entry:${entry}`);
    await activateAt(page, WOODS_HUB, gate, label);
    await waitForNamedObject(page, 'RaceScene', `r6.5-wp12-race-theme:${id}`);
    await runRegularRaceToFinish(page);
    await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
    await waitForNamedObject(page, WOODS_HUB, 'world-player-unicorn');
    const player = (await sceneSnapshot(page, WOODS_HUB)).objects.find(
      ({ name }) => name === 'world-player-unicorn',
    );
    expect(player?.x).toBeCloseTo(gate.x, 0);
    expect(player?.y).toBeCloseTo(gate.y + 95, 0);
    const savedRace = await page.evaluate(
      ({ key, raceId }) =>
        JSON.parse(localStorage.getItem(key) ?? '{}').activities?.racesById[raceId],
      { key: SAVE_STORAGE_KEY, raceId: id },
    );
    expect(savedRace?.bestTimeMs).toBeGreaterThan(0);
  });
}

test('Crystal Raceway gives each host one spot and shows their portrait when they talk', async ({
  page,
}) => {
  const hub = 'CrystalCupEntryScene';
  const hostNames = async () => {
    const { objects } = await sceneSnapshot(page, hub);
    expect(objects.some(({ name }) => /:(clover|breeze)$/.test(name))).toBe(false);
    return objects
      .filter(({ name, visible }) => visible && name.startsWith('crystal-cup-hub:host:'))
      .map(({ name }) => name);
  };
  const talkTo = async (name: 'Facet' | 'Glint', position: { x: number; y: number }) => {
    await movePlayer(page, hub, position.x, position.y);
    await expect
      .poll(
        async () =>
          (await sceneSnapshot(page, hub)).objects.find(
            ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
          )?.text,
      )
      .toBe(name);
    await page.keyboard.press('KeyE', { delay: 120 });
    const id = name.toLowerCase();
    await waitForNamedObject(page, hub, `dialogue-production-portrait-resident:${id}`);
    const objects = (await sceneSnapshot(page, hub)).objects;
    const portrait = objects.find(
      ({ name }) => name === `dialogue-production-portrait-resident:${id}`,
    );
    const host = objects.find(({ name }) => name === `crystal-cup-hub:host:resident:${id}`);
    expect(host?.textureKey).toBe(`supporting-resident:resident:${id}:idle`);
    expect(host?.displayHeight).toBeCloseTo(
      objects.find(({ name }) => name === 'world-player-unicorn')?.displayHeight ?? 0,
      0,
    );
    expect(portrait?.textureKey).toBe(`dialogue-head:${host?.textureKey}`);
    expect(
      objects.find(({ name }) => name === 'dialogue-production-portrait-fallback')?.visible,
    ).toBe(false);
    await page.keyboard.press('Enter', { delay: 120 });
  };

  await waitForDiagnostics(page);
  await startScene(page, hub);
  await expect.poll(hostNames).toEqual(['crystal-cup-hub:host:resident:facet']);
  await talkTo('Facet', CRYSTAL_CUP_HUB_LAYOUT.host);

  const { x, y } = CRYSTAL_CUP_HUB_LAYOUT.clubhouse.approach;
  await movePlayer(page, hub, x, y + 90);
  await page.keyboard.press('ArrowUp', { delay: 400 });
  await waitForNamedObject(page, hub, 'crystal-cup-clubhouse:interior');
  await expect.poll(hostNames).toEqual(['crystal-cup-hub:host:resident:glint']);
  await talkTo('Glint', CRYSTAL_CUP_CLUBHOUSE.host);

  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'crystal-cup-hub:clubhouse');
  await expect.poll(hostNames).toEqual(['crystal-cup-hub:host:resident:facet']);
});

async function enterCrystalClubhouse(page: Page): Promise<void> {
  const hub = 'CrystalCupEntryScene';
  const { x, y } = CRYSTAL_CUP_HUB_LAYOUT.clubhouse.approach;
  await movePlayer(page, hub, x, y + 90);
  await page.keyboard.press('ArrowUp', { delay: 400 });
  await waitForNamedObject(page, hub, 'crystal-cup-clubhouse:interior');
  await waitForNamedObject(page, hub, 'crystal-cup-clubhouse:trophy');
  expect(
    (await sceneSnapshot(page, hub)).objects.some(
      ({ name }) => name === 'crystal-cup-hub:cascade-gate',
    ),
  ).toBe(false);
  const { x: boardX, y: boardY } = CRYSTAL_CUP_RECORDS_POSITION;
  await movePlayer(page, hub, boardX, boardY + 25);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, hub)).objects.find(
          ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
        )?.text,
    )
    .toBe('Crystal Cup');
  await page.keyboard.press('KeyE', { delay: 120 });
}

test('Crystal Cup shows its own gates and opens once both Meadow races are finished', async ({
  page,
}) => {
  test.setTimeout(75_000);
  const hub = 'CrystalCupEntryScene';
  const board = 'r6.5-wp12-rainbow-cup-overlay';
  const save = createDefaultSave();
  save.profile.name = 'Meadow qualifier';
  save.profile.currentLocationId = CRYSTAL_CUP_HUB_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, hub, 'exploration-location-title');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:brook-bridge-run');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:crystal-grotto-glow');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:crystal-rider-trial');
  const grotto = CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.grotto;
  await movePlayer(page, hub, grotto.x, grotto.y);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, hub)).objects.find(
          ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
        )?.text,
    )
    .toBe('Grotto Glow Sprint');
  await page.keyboard.press('KeyE', { delay: 120 });
  await expect
    .poll(async () =>
      (await sceneSnapshot(page, hub)).objects.some(
        ({ name, text, visible }) =>
          name === 'world-feedback-guidance-text' &&
          visible &&
          text?.includes('Finish Sunrise Sprint and Petal Parade'),
      ),
    )
    .toBe(true);
  await waitForScene(page, hub);

  const lantern = CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.lantern;
  await movePlayer(page, hub, lantern.x, lantern.y);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, hub)).objects.find(
          ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
        )?.text,
    )
    .toBe('Crystal Lantern Trail');
  await page.keyboard.press('KeyE', { delay: 120 });
  await expect
    .poll(async () =>
      (await sceneSnapshot(page, hub)).objects.some(
        ({ text, visible }) => visible && text?.includes('Finish Sunrise Sprint and Petal Parade'),
      ),
    )
    .toBe(true);
  expect((await sceneSnapshot(page, hub)).objects.some(({ name }) => name === board)).toBe(false);
  await enterCrystalClubhouse(page);
  await expect
    .poll(async () =>
      (await sceneSnapshot(page, hub)).objects.some(
        ({ text, visible }) => visible && text?.includes('Finish Sunrise Sprint and Petal Parade'),
      ),
    )
    .toBe(true);
  expect((await sceneSnapshot(page, hub)).objects.some(({ name }) => name === board)).toBe(false);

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
      BROOK_BRIDGE_RUN_RACE_ID,
      GROTTO_GLOW_SPRINT_RACE_ID,
      RIDER_CUP_EVENT_IDS.crystal,
    ].map((id) => `rainbow-cup-status:${id}`),
  );
  await clickNamedObject(page, hub, `rainbow-cup-race:${RIDER_CUP_EVENT_IDS.crystal}`);
  await waitForNamedObject(page, 'RiderTrialScene', 'rider-notice');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  await waitForNamedObject(page, hub, 'crystal-cup-hub:cascade-gate');
  const lanternReturn = (await sceneSnapshot(page, hub)).objects.find(
    ({ name }) => name === 'world-player-unicorn',
  );
  expect(lanternReturn?.x).toBeCloseTo(CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.lantern.x, 0);
  expect(lanternReturn?.y).toBeCloseTo(CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.lantern.y + 76, 0);
  await enterCrystalClubhouse(page);
  await waitForNamedObject(page, hub, board);
  await clickNamedObject(page, hub, `rainbow-cup-race:${CRYSTAL_CASCADE_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-hud-card');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  await waitForNamedObject(page, hub, 'crystal-cup-hub:cascade-gate');
  const cascadeReturn = (await sceneSnapshot(page, hub)).objects.find(
    ({ name }) => name === 'world-player-unicorn',
  );
  const { x, y } = CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach;
  expect(cascadeReturn?.x).toBeCloseTo(x, 0);
  expect(cascadeReturn?.y).toBeCloseTo(y, 0);
});

test('Grotto Glow reports a failed save and returns to its Crystal Cup gate', async ({ page }) => {
  test.setTimeout(75_000);
  const hub = 'CrystalCupEntryScene';
  const board = 'r6.5-wp12-rainbow-cup-overlay';
  const grotto = CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.grotto;
  const save = createDefaultSave();
  save.profile.name = 'Meadow qualifier';
  save.profile.currentLocationId = CRYSTAL_CUP_HUB_LOCATION_ID;
  for (const id of [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID]) {
    save.activities.racesById[id] = { bestTimeMs: 24_000, ribbonIds: [] };
  }
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (storageKey, data) {
        if (
          this === localStorage &&
          storageKey.startsWith(key) &&
          sessionStorage.getItem('deny-race-result-save') === 'true'
        ) {
          throw new DOMException('Simulated storage quota exceeded', 'QuotaExceededError');
        }
        write.call(this, storageKey, data);
      };
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, hub, 'exploration-location-title');
  await enterCrystalClubhouse(page);
  await waitForNamedObject(page, hub, board);
  await clickNamedObject(page, hub, `rainbow-cup-race:${GROTTO_GLOW_SPRINT_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-hud-card');
  await page.evaluate(() => sessionStorage.setItem('deny-race-result-save', 'true'));
  await runRegularRaceToFinish(page);
  const results = (await sceneSnapshot(page, 'RaceScene')).objects;
  expect(results.find(({ name }) => name === 'race-finish-rewards')?.text).toContain(
    'Couldn’t save this race result',
  );
  const savedRace = await page.evaluate(
    ({ key, raceId }) =>
      JSON.parse(localStorage.getItem(key) ?? '{}').activities?.racesById[raceId],
    { key: SAVE_STORAGE_KEY, raceId: GROTTO_GLOW_SPRINT_RACE_ID },
  );
  expect(savedRace).toBeUndefined();
  const exitLabel = results.find(({ name }) => name === 'race-finish-exit-label');
  expect(exitLabel?.text).toBe('Back to Crystal Cup Raceway');
  expect(exitLabel?.displayWidth).toBeLessThanOrEqual(198);
  expect(exitLabel?.displayHeight).toBeLessThan(70);
  await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const grottoReturn = (await sceneSnapshot(page, hub)).objects.find(
    ({ name }) => name === 'world-player-unicorn',
  );
  expect(grottoReturn?.x).toBeCloseTo(grotto.x, 0);
  expect(grottoReturn?.y).toBeCloseTo(grotto.y + 95, 0);
});

test('Brook Bridge Run saves a finish and returns to its Crystal Cup gate', async ({ page }) => {
  test.setTimeout(75_000);
  const hub = 'CrystalCupEntryScene';
  const save = createDefaultSave();
  save.profile.name = 'Bridge racer';
  save.profile.currentLocationId = CRYSTAL_CUP_HUB_LOCATION_ID;
  for (const id of [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID]) {
    save.activities.racesById[id] = { bestTimeMs: 24_000, ribbonIds: [] };
  }
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await waitForDiagnostics(page);
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:brook-bridge-run');

  const gate = CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.bridge;
  await movePlayer(page, hub, gate.x, gate.y);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, hub)).objects.find(
          ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
        )?.text,
    )
    .toBe('Brook Bridge Run');
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, 'RaceScene', `r6.5-wp12-race-theme:${BROOK_BRIDGE_RUN_RACE_ID}`);
  await runRegularRaceToFinish(page);
  await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  await waitForNamedObject(page, hub, 'world-player-unicorn');

  const player = (await sceneSnapshot(page, hub)).objects.find(
    ({ name }) => name === 'world-player-unicorn',
  );
  expect(player?.x).toBeCloseTo(gate.x, 0);
  expect(player?.y).toBeCloseTo(gate.y + 95, 0);
  const stored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(stored.activities.racesById[BROOK_BRIDGE_RUN_RACE_ID]?.bestTimeMs).toBeGreaterThan(0);
  expect(stored.inventory.itemQuantities[BROOK_BRIDGE_RUN_FINISHER_ITEM_ID]).toBe(1);
});

test('the Crystal Cup shortcut cannot change a pre-race Adventure checkpoint', async ({ page }) => {
  const save = createDefaultSave();
  save.profile.name = 'Pre-race Adventure';
  save.profile.currentLocationId = RAINBOW_RUN_HUB_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?scene=crystal-cup&diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, 'RainbowRunEntryScene', 'world-player-unicorn');
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(saved.profile.currentLocationId).toBe(RAINBOW_RUN_HUB_LOCATION_ID);
});
test.describe('WP07B race pause on a wide touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 720 } });
  test('WP07B Pause stays hidden while the first race is still loading', async ({ page }) => {
    // The deferred startup bridge has the same key as the race, but no input handlers.
    let release!: () => void;
    const loading = new Promise<void>((resolve) => {
      release = resolve;
    });
    let intercepted = false;
    await page.route(/\/DeferredStartupScenes(?:-[\w-]+\.js|\.ts)(?:\?.*)?$/, async (route) => {
      intercepted = true;
      await loading;
      await route.continue();
    });
    const pause = page.locator('[data-race-action="pause"]');
    try {
      await waitForDiagnostics(page);
      await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
      await startScene(page, 'RaceScene');
      await expect.poll(() => intercepted).toBe(true);
      // Observe several touch-deck refreshes before allowing the download to finish.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            const start = performance.now();
            const step = (now: number) => {
              if (now - start >= 320) resolve();
              else requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          }),
      );
      await expect(pause).toBeHidden();
    } finally {
      release();
    }
    await waitForNamedObject(page, 'RaceScene', 'race-player-unicorn');
    await pause.tap();
    await page.locator('[data-race-action="help"]').tap();
    await expect(page.locator('[data-race-action="help"]')).toContainText('Extra help');
  });
  for (const scene of ['NovaTutorialRaceScene', 'RaceScene']) {
    test(scene + ' leaves room for global controls and race help', async ({ page }) => {
      await waitForDiagnostics(page);
      if (scene === 'RaceScene') await startRace(page, SUNRISE_SPRINT_RACE_ID, 'Sunrise Sprint');
      else await startScene(page, scene);
      await waitForNamedObject(page, scene, 'race-panorama-meadow');
      const action = (name: string) => page.locator(`[data-race-action="${name}"]`);
      await expect(action('pause')).toBeVisible();
      await expect
        .poll(async () => {
          const global = await page.locator('.global-game-controls').boundingBox();
          const pause = await action('pause').boundingBox();
          if (!global || !pause) return -1;
          return pause.y - global.y - global.height;
        })
        .toBeGreaterThanOrEqual(7);
      await action('pause').tap();
      await expect(action('help')).toContainText('Standard');
      await action('help').tap();
      await expect(action('help')).toContainText('Extra help');
      await page.setViewportSize({ width: 720, height: 1280 });
      await expect(action('help')).toBeInViewport();
      await action('help').tap();
      await expect(action('help')).toContainText('Standard');
      await action('leave').tap();
      await expect(action('run')).toBeHidden();
    });
  }
});

test('WP07B a missing course picture preserves the track and playable start', async ({ page }) => {
  const missing = new Set<string>();
  await page.route('**/art/racing/{meadow,festival}.webp', async (route) => {
    missing.add(route.request().url().split('/').pop() ?? '');
    await route.abort();
  });
  await waitForDiagnostics(page);
  await startRace(page, SUNRISE_SPRINT_RACE_ID, 'Sunrise Sprint');
  await waitForNamedObject(page, 'RaceScene', 'race-player-unicorn');
  expect(missing).toEqual(new Set(['meadow.webp', 'festival.webp']));
  const { objects } = await sceneSnapshot(page, 'RaceScene');
  expect(objects.some((o) => o.name === 'race-panorama-meadow')).toBe(false);
  expect(objects.some((o) => o.name === 'race-boost-sign')).toBe(true);
  expect(objects.some((o) => o.visible && o.name.startsWith('race-obstacle:'))).toBe(true);
  expect(objects.some((o) => o.visible && o.name === 'race-obstacle-jump-marker')).toBe(true);
  expect(objects.some((o) => o.visible && o.name === 'race-land-track')).toBe(true);
  await page.keyboard.down('ArrowRight');
  await expect
    .poll(async () => (await sceneSnapshot(page, 'RaceScene')).state?.raceStarted)
    .toBe(true);
  await page.keyboard.up('ArrowRight');
});

for (const id of [PETAL_PARADE_RACE_ID, CRYSTAL_CASCADE_RACE_ID]) {
  const course = REGULAR_RACE_COURSES.find((c) => c.id === id);
  if (!course) throw new Error('Missing rolling course');
  test('WP07B ' + course.name + ' keeps the race and scenery on the hills', async ({ page }) => {
    await waitForDiagnostics(page);
    await startRace(page, id, course.name);
    const { objects } = await sceneSnapshot(page, 'RaceScene');
    const ground = (x: number) => 575 - raceRise(id, x - 260);
    const flags = objects.filter((o) => o.name === 'race-course-pennant');
    expect(flags.length).toBeGreaterThan(1);
    expect(flags.some((o) => ground(o.x) < 550)).toBe(true);
    for (const flag of flags) {
      expect(flag.textureKey).toBe('race-festival');
      expect(flag.y).toBeCloseTo(ground(flag.x) - 58, 0);
    }
    const plants = objects.filter((o) => o.name === 'visual-tightening-detail');
    expect(plants.length).toBeGreaterThanOrEqual(18);
    expect(plants.every((o) => o.textureKey === 'race-festival' && !o.interactive)).toBe(true);
    for (const obstacle of course.obstacles) {
      const x = 260 + obstacle.progress;
      const prop = objects.find((o) => o.name === 'race-obstacle:' + obstacle.id);
      expect(prop?.x).toBe(x);
      expect(prop?.y).toBeCloseTo(ground(x) + 5, 0);
      expect(
        objects.find((o) => o.name === 'race-obstacle-jump-marker' && o.x === x)?.y,
      ).toBeCloseTo(ground(x) - 196, 0);
    }
    for (const item of course.collectables) {
      const token = objects.find((o) => o.name === 'race-pickup:' + item.id);
      const base = ground(260 + item.progress) - item.heightAboveGround;
      expect(token?.y).toBeGreaterThanOrEqual(base - 10);
      expect(token?.y).toBeLessThanOrEqual(base + 1);
    }
    await waitForRegularRaceStart(page);
    await page.keyboard.down('ArrowRight');
    try {
      await page.waitForFunction(() => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        return api
          ?.snapshot()
          .scenes.find((s) => s.key === 'RaceScene')
          ?.objects.some((o) => o.name === 'race-player-unicorn' && o.x > 750 && o.y < 549);
      });
      const running = (await sceneSnapshot(page, 'RaceScene')).objects;
      const rider = running.find((o) => o.name === 'race-player-unicorn');
      if (!rider) throw new Error('Missing rider');
      expect(rider.y).toBeCloseTo(ground(rider.x), 0);
      for (const { id, laneOffset } of [
        ...RAINBOW_RUN_NPC_RACERS,
        { id: 'player', laneOffset: 0 },
      ]) {
        const shadow = running.find((o) => o.name === 'race-ground-shadow:' + id);
        if (!shadow) throw new Error('Missing shadow ' + id);
        expect(shadow.y).toBeCloseTo(ground(shadow.x) + laneOffset + 6, 0);
      }
    } finally {
      await page.keyboard.up('ArrowRight');
    }
  });
}

test('WP07B desktop Extra help tracks the camera and leaves the finish card clear', async ({
  page,
}) => {
  await waitForDiagnostics(page);
  await startRace(page, SHORELINE_SURGE_RACE_ID, 'Shoreline Surge');
  const race = () => sceneSnapshot(page, 'RaceScene');
  const mode = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('unicorn-valley:race-settings:v1') ?? '{}').assistanceMode,
    );
  await waitForRegularRaceStart(page);
  await page.keyboard.down('ArrowRight');
  try {
    await expect
      .poll(async () => (await race()).camera.scrollX, { timeout: 15000 })
      .toBeGreaterThan(350);
    await clickNamedObject(page, 'RaceScene', 'race-assistance-toggle');
    await expect.poll(mode).toBe('extra-help');
    expect(
      (await race()).objects.find((o) => o.name === 'race-assistance-toggle-label')?.text,
    ).toBe('ON');
    await clickNamedObject(page, 'RaceScene', 'race-assistance-toggle');
    await expect.poll(mode).toBe('standard');
    await waitForNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  const { objects } = await race();
  for (const name of [
    'race-hud-card',
    'race-run-button',
    'race-assistance-control',
    'race-canvas-back',
  ]) {
    expect(objects.find((o) => o.name === name)?.visible).toBe(false);
  }
  expect(objects.find((o) => o.name === 'race-assistance-toggle')?.interactive).toBe(false);
  expect(objects.some((o) => o.text?.includes('Finish order:'))).toBe(false);
  const actions = ['race-finish-exit-zone', 'race-finish-restart-zone'].map((name) =>
    objects.find((o) => o.name === name && o.interactive),
  );
  expect(actions[0]?.x).toBe(actions[1]?.x);
  expect(actions[0]?.y).toBeLessThan(actions[1]?.y ?? 0);
});

interface MooncapPlaythroughState {
  raceStarted: boolean;
  raceProgress: number;
  raceGrounded: boolean;
  raceFinished: boolean;
  raceUsedShortcutCount: number;
  raceHitObstacleCount: number;
}

async function mooncapState(page: Page) {
  return page.evaluate(() => {
    const api = (
      window as unknown as {
        __UNICORN_VALLEY_DIAGNOSTICS__: { sceneState(key: string): MooncapPlaythroughState };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api.sceneState('RaceScene');
  });
}

async function prepareMooncapRoute(page: Page) {
  await page.clock.install();
  await openDiagnostics(page);
  await page.evaluate((id) => {
    const api = (
      window as unknown as {
        __UNICORN_VALLEY_DIAGNOSTICS__: {
          selectRaceCourse(id: string): void;
          startScene(key: string): void;
        };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    api.selectRaceCourse(id);
    api.startScene('RaceScene');
  }, MOONCAP_TRAIL_RACE_ID);
  await waitForNamedObject(page, 'RaceScene', 'race-player-unicorn');
  await page.waitForFunction(
    () =>
      (
        window as unknown as {
          __UNICORN_VALLEY_DIAGNOSTICS__: { sceneState(key: string): MooncapPlaythroughState };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__.sceneState('RaceScene')?.raceStarted,
  );
  // Freeze after the race countdown (no fake positions or movement state).
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 200);
}

async function runMooncapRoute(page: Page, jump: () => Promise<void>, hop: boolean) {
  await page.keyboard.down('ArrowRight');
  let previousHop = false;
  const jumps: { target: string; progress: number; leadingEdge?: number }[] = [];
  const crossings: { progress: number; shortcutCount: number; hitCount: number }[] = [];
  let lastShortcutCount = 0;
  let lastHitCount = 0;
  try {
    for (let frame = 0; frame < 600; frame++) {
      const run = await mooncapState(page);
      if (
        run.raceUsedShortcutCount !== lastShortcutCount ||
        run.raceHitObstacleCount !== lastHitCount ||
        run.raceFinished
      ) {
        crossings.push({
          progress: run.raceProgress,
          shortcutCount: run.raceUsedShortcutCount,
          hitCount: run.raceHitObstacleCount,
        });
        lastShortcutCount = run.raceUsedShortcutCount;
        lastHitCount = run.raceHitObstacleCount;
      }
      if (run.raceFinished) return run;
      const progress = run.raceProgress;
      const next = MOONCAP_TRAIL_RACE_COURSE.obstacles.find(({ progress: x }) => x > progress);
      // Give a legitimate jump its run-up before the leading edge, not the
      // centre. The taller Moonfern gate begins 59 units before its centre:
      // a 118-unit centre trigger can miss on the next 32ms sample while rising.
      const leadingEdge = next ? next.progress - next.width / 2 : Infinity;
      const jumpProgress = leadingEdge - 85;
      const doHop = hop && !previousHop && progress >= 1440 && progress <= 1510;
      if (run.raceGrounded && (doHop || progress >= jumpProgress)) {
        if (doHop) previousHop = true;
        jumps.push({
          target: doHop ? 'Root Hop' : (next?.id ?? ''),
          progress,
          ...(!doHop && { leadingEdge }),
        });
        await jump();
        await page.clock.runFor(32);
      } else {
        const distance = Math.min(
          jumpProgress - progress,
          hop && !previousHop && progress < 1440 ? 1440 - progress : Infinity,
        );
        await page.clock.runFor(distance > 85 || !run.raceGrounded ? 96 : 32);
      }
    }
    throw new Error('Mooncap failed to finish within bounded virtual steps');
  } finally {
    await page.keyboard.up('ArrowRight');
    await test.info().attach('mooncap-native-jump-timing', {
      body: JSON.stringify({ jumps, crossings }),
      contentType: 'application/json',
    });
  }
}

test('PT-43 Mooncap Root Hop leaves room for the next deliberate keyboard jump', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await prepareMooncapRoute(page);
  const result = await runMooncapRoute(
    page,
    async () => {
      await page.keyboard.down('Space');
      await page.clock.runFor(32);
      await page.keyboard.up('Space');
    },
    true,
  );
  expect(result.raceUsedShortcutCount).toBe(1);
  expect(result.raceHitObstacleCount).toBe(0);
});

test.describe('Mooncap tablet jump', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('PT-43 real touch Jump clears the Root Hop landing and subsequent hurdle', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await prepareMooncapRoute(page);
    const control = page.locator('[data-race-action="jump"]');
    const box = await control.boundingBox();
    if (!box) throw new Error('Missing native tablet Jump control');
    const result = await runMooncapRoute(
      page,
      async () => {
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      },
      true,
    );
    expect(result.raceUsedShortcutCount).toBe(1);
    expect(result.raceHitObstacleCount).toBe(0);
  });
});

interface RaceKeyParityState {
  raceStarted: boolean;
  raceGrounded: boolean;
  raceProgress: number;
  forwardControlMultiplier: number;
}

async function parityRaceState(page: Page, scene: string) {
  return page.evaluate(
    (key) =>
      (
        window as unknown as {
          __UNICORN_VALLEY_DIAGNOSTICS__: { sceneState(key: string): RaceKeyParityState };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__.sceneState(key),
    scene,
  );
}

for (const course of [
  { name: "Nova's First Run", scene: 'NovaTutorialRaceScene', course: null },
  { name: 'Sunrise Sprint', scene: 'RaceScene', course: SUNRISE_SPRINT_RACE_ID },
  { name: 'Shoreline Surge surf', scene: 'RaceScene', course: SHORELINE_SURGE_RACE_ID },
]) {
  test(`PT-20 ${course.name} accepts W, Up and Space jumps plus D and Right run`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await waitForDiagnostics(page);
    if (course.course) await startRace(page, course.course);
    else await startScene(page, course.scene);
    await waitForNamedObject(page, course.scene, 'race-player-unicorn');
    await expect
      .poll(async () => (await parityRaceState(page, course.scene))?.raceStarted)
      .toBe(true);
    const read = () => parityRaceState(page, course.scene);
    for (const key of ['KeyW', 'ArrowUp', 'Space']) {
      await expect.poll(async () => (await read()).raceGrounded).toBe(true);
      await page.keyboard.press(key, { delay: 60 });
      await expect
        .poll(async () => (await read()).raceGrounded, { intervals: [25, 50, 75] })
        .toBe(false);
      await expect.poll(async () => (await read()).raceGrounded).toBe(true);
    }
    for (const key of ['KeyD', 'ArrowRight']) {
      const before = (await read()).raceProgress;
      await page.keyboard.down(key);
      try {
        await expect.poll(async () => (await read()).forwardControlMultiplier).toBe(1);
        await expect.poll(async () => (await read()).raceProgress).toBeGreaterThan(before + 10);
      } finally {
        await page.keyboard.up(key);
      }
      await expect.poll(async () => (await read()).forwardControlMultiplier).toBe(0);
    }
    for (const key of ['KeyA', 'ArrowLeft', 'KeyS', 'ArrowDown']) {
      await page.keyboard.down(key);
      try {
        await page.waitForTimeout(100);
        expect((await read()).forwardControlMultiplier).toBe(0);
      } finally {
        await page.keyboard.up(key);
      }
    }
  });
}
