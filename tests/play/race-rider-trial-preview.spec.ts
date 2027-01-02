import { expect, type Page, test } from '@playwright/test';
import { SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../src/content/r3Quests';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../src/content/r3RaceIds';
import {
  GLOWFERN_SPRINT_RACE_ID,
  MEADOW_CUP_TROPHY_ITEM_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  PETAL_PARADE_RACE_ID,
  WOODS_CUP_TROPHY_ITEM_ID,
} from '../../src/content/r65RaceExpansion';
import { RAINBOW_RUN_NPC_RACERS } from '../../src/game/racing/RaceCompetition';
import { RIDER_CUP_EVENT_IDS } from '../../src/game/racing/RaceHubCups';
import { getCupTrailBestScore, recordCupRace } from '../../src/game/racing/RainbowCupPoints';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import {
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_HUB_LOCATION_ID,
} from '../../src/game/world/CrystalCupHubMap';
import {
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_HUB_LAYOUT,
  RAINBOW_RUN_HUB_LOCATION_ID,
} from '../../src/game/world/RainbowRunHubMap';
import {
  WOODS_CUP_DOOR,
  WOODS_CUP_HUB_LOCATION_ID,
  WOODS_CUP_HUB_TITLE,
  WOODS_CUP_LAYOUT,
} from '../../src/game/world/WhisperingWoodsMap';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  waitForNamedObject,
} from '../support/browserDiagnostics';

const RIDER = 'RiderTrialScene';
const MEADOW_HUB = 'RainbowRunEntryScene';

async function progress(page: Page): Promise<number> {
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  return Number.parseInt(
    scene?.objects.find(({ name }) => name === 'rider-progress')?.text ?? '0',
    10,
  );
}

async function visibleRiderObject(page: Page, name: string): Promise<boolean> {
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  return scene?.objects.some((object) => object.name === name && object.visible) ?? false;
}

function reachProgress(page: Page, percent: number): Promise<void> {
  return expect
    .poll(() => progress(page), { timeout: 22_000, intervals: [25, 50, 75] })
    .toBeGreaterThanOrEqual(percent);
}

async function seedAdventure(
  page: Page,
  save: ReturnType<typeof createDefaultSave>,
): Promise<void> {
  save.profile.name = 'Trail rider';
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
}

async function continueAdventure(page: Page): Promise<void> {
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
}

async function openMeadowCup(page: Page): Promise<void> {
  const activateAt = async ({ x, y }: { x: number; y: number }, label: string) => {
    await setArcadeSpritePosition(page, MEADOW_HUB, 'world-player-unicorn', x, y);
    await expect
      .poll(async () => {
        const { scenes } = await getDiagnosticSnapshot(page);
        return scenes
          .find(({ key }) => key === MEADOW_HUB)
          ?.objects.find(({ name, visible }) => name === 'exploration-tablet-hint' && visible)
          ?.text;
      })
      .toBe(label);
    await page.keyboard.press('KeyE', { delay: 120 });
  };
  await waitForNamedObject(page, MEADOW_HUB, 'world-player-unicorn');
  const entrance = RAINBOW_RUN_HUB_LAYOUT.clubhouse.approach;
  await setArcadeSpritePosition(
    page,
    MEADOW_HUB,
    'world-player-unicorn',
    entrance.x,
    entrance.y + 90,
  );
  await page.keyboard.press('ArrowUp', { delay: 400 });
  await waitForNamedObject(page, MEADOW_HUB, 'rainbow-run-clubhouse:interior');
  const { x, y } = RAINBOW_RUN_CLUBHOUSE.records;
  await activateAt({ x, y: y + 30 }, 'Rainbow Meadow Cup');
  await waitForNamedObject(page, MEADOW_HUB, 'r6.5-wp12-rainbow-cup-overlay');
}

async function launchMeadowTrial(
  page: Page,
  save = createDefaultSave(),
  entry: 'gate' | 'board' = 'gate',
): Promise<void> {
  save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
  save.profile.currentLocationId = RAINBOW_RUN_HUB_LOCATION_ID;
  await seedAdventure(page, save);
  await page.goto('/?diagnostics=1');
  await continueAdventure(page);
  if (entry === 'board') {
    await openMeadowCup(page);
    await clickNamedObject(page, MEADOW_HUB, `rainbow-cup-race:${RIDER_CUP_EVENT_IDS.meadow}`);
  } else {
    const { x, y } = RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.meadowTrial;
    await waitForNamedObject(page, MEADOW_HUB, 'r6.5-wp12-race-entry:meadow-rider-trial');
    await waitForNamedObject(page, MEADOW_HUB, 'world-player-unicorn');
    await setArcadeSpritePosition(page, MEADOW_HUB, 'world-player-unicorn', x, y);
    await page.keyboard.press('KeyE', { delay: 120 });
  }
  await waitForNamedObject(page, RIDER, 'rider-notice');
}

async function expectResultActions(page: Page, primaryAction: 'return' | 'retry'): Promise<void> {
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  const returnButton = scene?.objects.find(({ name }) => name === 'rider-result-return');
  const retryButton = scene?.objects.find(({ name }) => name === 'rider-result-retry');
  const [primary, secondary] =
    primaryAction === 'return' ? [returnButton, retryButton] : [retryButton, returnButton];
  expect(primary?.x).toBe(0);
  expect(secondary?.x).toBe(0);
  const actionGap =
    (secondary?.y ?? 0) -
    (secondary?.displayHeight ?? 0) / 2 -
    ((primary?.y ?? 0) + (primary?.displayHeight ?? 0) / 2);
  expect(actionGap).toBeGreaterThanOrEqual(16);
  expect(primary?.displayWidth).toBeGreaterThan(secondary?.displayWidth ?? 0);
  expect(primary?.interactive).toBe(true);
  expect(secondary?.interactive).toBe(true);
  expect(scene?.objects.some(({ text }) => text === 'Back to Race Hub')).toBe(true);
  expect(scene?.objects.some(({ text }) => text === 'Race again')).toBe(true);
}

test('Meadow Ribbon Trail points a new player to Nova before offering a ride', async ({ page }) => {
  const save = createDefaultSave();
  save.profile.currentLocationId = RAINBOW_RUN_HUB_LOCATION_ID;
  await seedAdventure(page, save);
  await page.goto('/?diagnostics=1');
  await continueAdventure(page);
  const { x, y } = RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.meadowTrial;
  await waitForNamedObject(page, MEADOW_HUB, 'r6.5-wp12-race-entry:meadow-rider-trial');
  await waitForNamedObject(page, MEADOW_HUB, 'world-player-unicorn');
  await setArcadeSpritePosition(page, MEADOW_HUB, 'world-player-unicorn', x, y);
  await page.keyboard.press('KeyE', { delay: 120 });
  await expect
    .poll(async () => {
      const hub = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === MEADOW_HUB);
      return hub?.objects.some(({ text, visible }) => visible && text?.includes('Talk to Nova'));
    })
    .toBe(true);
  const snapshot = await getDiagnosticSnapshot(page);
  expect(snapshot.activeScenes).toContain(MEADOW_HUB);
  expect(snapshot.activeScenes).not.toContain(RIDER);
});

for (const trail of ['meadow', 'crystal']) {
  test(`${trail} rider reaches the centre of each marked lane`, async ({ page }) => {
    await page.goto(`/?scene=rider-trial&trail=${trail}&diagnostics=1`);
    await waitForNamedObject(page, RIDER, 'rider-notice');
    await page.keyboard.press('Enter');

    const riderX = async () => {
      const { scenes } = await getDiagnosticSnapshot(page);
      return scenes
        .find(({ key }) => key === RIDER)
        ?.objects.find(({ name }) => name === 'rider-unicorn')?.x;
    };
    const expectLane = (x: number) =>
      expect.poll(riderX, { intervals: [25, 50, 75] }).toBeCloseTo(x, 0);
    // The three lanes divide the 830 px road at its foreground edge.
    await expectLane(640);
    await page.keyboard.press('ArrowLeft');
    await expectLane(363.33);
    await clickNamedObject(page, RIDER, 'rider-right');
    await expectLane(640);
    await clickNamedObject(page, RIDER, 'rider-right');
    await expectLane(916.67);
  });
}

test('forward trail halts on a hit, then clears with real steering, jump and duck inputs', async ({
  page,
}) => {
  test.setTimeout(100_000);
  await launchMeadowTrial(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(() => progress(page), { timeout: 25_000 }).toBe(27);
  await waitForNamedObject(page, RIDER, 'rider-notice');
  expect(await visibleRiderObject(page, 'rider-sparkles')).toBe(true);

  await page.keyboard.press('Enter', { delay: 60 });
  await clickNamedObject(page, RIDER, 'rider-right');
  await reachProgress(page, 42);
  await page.keyboard.press('Space', { delay: 60 });
  await reachProgress(page, 58);
  await page.keyboard.down('ArrowDown');
  try {
    await expect.poll(() => visibleRiderObject(page, 'rider-ducking')).toBe(true);
    await reachProgress(page, 71);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  await waitForNamedObject(page, RIDER, 'rider-clear');
  expect(await progress(page)).toBe(100);
  expect(await visibleRiderObject(page, 'rider-finish-gate')).toBe(true);
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  expect(scene?.objects.find(({ name }) => name === 'rider-sparkles')?.text).toBe('✦ 2 / 4');
  await expectResultActions(page, 'retry');
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(() => progress(page)).toBeLessThan(27);
});

test('the diagnostic trail has its own Crystal course and returns to the title', async ({
  page,
}) => {
  await page.goto('/?scene=rider-trial&trail=crystal&diagnostics=1');
  await waitForNamedObject(page, RIDER, 'rider-notice');
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  expect(scene?.objects.some(({ text }) => text === 'Crystal Lantern Trail')).toBe(true);
  await page.keyboard.press('Escape', { delay: 60 });
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
});

for (const trail of ['meadow', 'crystal']) {
  test(`the ${trail} rider gallops in close view and fills the frame during a jump`, async ({
    page,
  }) => {
    await page.clock.install();
    await seedAdventure(page, createDefaultSave());
    await page.goto(`/?scene=rider-trial&trail=${trail}&diagnostics=1`);
    await waitForNamedObject(page, RIDER, 'rider-notice');
    const snapshot = async () => {
      const { height, scenes } = await getDiagnosticSnapshot(page);
      const objects = scenes.find(({ key }) => key === RIDER)?.objects;
      const rider = objects?.find(({ name }) => name === 'rider-unicorn');
      const body = objects?.find(({ name }) => name === 'rider-body');
      const mane = objects?.find(({ name }) => name === 'rider-mane');
      const tag = objects?.find(({ name }) => name === 'rider-name-tag');
      if (!rider || !body || !mane || !tag) throw new Error('Missing trail rider presentation');
      return { height, rider, body, mane, tag, objects };
    };
    // The notice exists before the first update positions the name tag.
    // Settle the clock jump before taking the ground reference.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    await page.clock.runFor(12 * 16);
    const ground = await snapshot();
    expect(ground.tag.y).toBeGreaterThan(0);
    expect(ground.body.textureKey).toBe('painted-trail-player');
    expect((ground.body.boundsY ?? 0) + (ground.body.boundsHeight ?? 0)).toBeGreaterThan(
      ground.height,
    );
    expect(ground.objects?.find(({ name }) => name === 'unicorn-name-tag-label')?.text).toBe(
      'Trail rider',
    );

    await page.keyboard.press('Enter');
    await expect
      .poll(
        async () => {
          await page.clock.runFor(32);
          const run = await snapshot();
          return (
            Math.abs(run.rider.y - ground.rider.y) > 4 &&
            Math.abs((run.mane.boundsWidth ?? 0) - (ground.mane.boundsWidth ?? 0)) > 3
          );
        },
        { intervals: [25, 50] },
      )
      .toBe(true);
    await page.keyboard.press(trail === 'crystal' ? 'ArrowUp' : 'Space');
    // Measure all three parts together near the peak of the 900 ms jump.
    await page.clock.runFor(28 * 16);
    const air = await snapshot();
    expect(air.rider.y).toBeLessThan(ground.rider.y - 83);
    expect((air.body.boundsY ?? 0) + (air.body.boundsHeight ?? 0)).toBeGreaterThan(air.height + 15);
    expect(air.tag.y).toBeLessThan(ground.tag.y - 77);
  });
}

test('the Crystal trail gate opens for a qualified Adventure and returns to its gate', async ({
  page,
}) => {
  const hub = 'CrystalCupEntryScene';
  const save = createDefaultSave();
  save.profile.currentLocationId = CRYSTAL_CUP_HUB_LOCATION_ID;
  for (const id of [SUNRISE_SPRINT_RACE_ID, PETAL_PARADE_RACE_ID]) {
    save.activities.racesById[id] = { bestTimeMs: 20_000, ribbonIds: [] };
  }
  await seedAdventure(page, save);
  await page.goto('/?diagnostics=1');
  await continueAdventure(page);
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:crystal-rider-trial');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const { x, y } = CRYSTAL_CUP_HUB_LAYOUT.regionalRaceGates.lantern;
  await setArcadeSpritePosition(page, hub, 'world-player-unicorn', x, y);
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, RIDER, 'rider-notice');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  const snapshot = await getDiagnosticSnapshot(page);
  const player = snapshot.scenes
    .find(({ key }) => key === hub)
    ?.objects.find(({ name }) => name === 'world-player-unicorn');
  expect(player?.x).toBeCloseTo(x, 0);
  expect(player?.y).toBeCloseTo(y + 76, 0);
});

async function ridePerfectMeadowTrail(page: Page): Promise<void> {
  await page.keyboard.press('Enter', { delay: 60 });
  await reachProgress(page, 14);
  await page.keyboard.press('ArrowRight');
  await reachProgress(page, 33);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await reachProgress(page, 42);
  await page.keyboard.press('Space', { delay: 60 });
  // Hold Duck after the log. Two separate steering events after the third
  // sparkle can consume the entire gap to the arch on a busy browser.
  await reachProgress(page, 53);
  await page.keyboard.down('ArrowDown');
  try {
    await reachProgress(page, 59);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await reachProgress(page, 71);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
}

test('an ordinary perfect trail still offers the hub as the main result action', async ({
  page,
}) => {
  await launchMeadowTrial(page);
  await ridePerfectMeadowTrail(page);
  await waitForNamedObject(page, RIDER, 'rider-clear');
  await expectResultActions(page, 'return');
});

test('a Meadow trail Cup win from the clubhouse board returns automatically to the outdoor gate', async ({
  page,
}) => {
  test.setTimeout(60_000);
  let save = createDefaultSave();
  save.activities.racesById[NOVA_TUTORIAL_RACE_ID] = { bestTimeMs: 21_000, ribbonIds: [] };
  const order = [{ id: 'player', name: 'You' }, ...RAINBOW_RUN_NPC_RACERS].map(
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
  save = recordCupRace(save, 'meadow', SUNRISE_SPRINT_RACE_ID, order).save;
  save = recordCupRace(save, 'meadow', PETAL_PARADE_RACE_ID, order).save;
  await launchMeadowTrial(page, save, 'board');
  await ridePerfectMeadowTrail(page);
  await waitForNamedObject(page, RIDER, 'race-cup-victory');
  await waitForNamedObject(page, RIDER, 'race-cup-victory-trophy');
  await waitForNamedObject(page, RIDER, 'race-cup-victory-medallist:You');
  const ceremony = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  expect(
    ceremony?.objects.filter(({ name, visible }) => name === 'race-announcer-caption' && visible),
  ).toHaveLength(1);
  expect(ceremony?.objects.find(({ name }) => name === 'race-announcer-caption')?.text).toMatch(
    /Cup winner(s)?: You/,
  );
  await expect
    .poll(async () => {
      const race = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
      return race?.objects.find(({ name }) => name === 'race-cup-victory-continue')?.interactive;
    })
    .toBe(true);
  const race = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  expect(race?.objects.some(({ name }) => name === 'rider-clear')).toBe(false);
  expect(race?.objects.find(({ name }) => name === 'rider-sparkles')?.text).toBe('✦ 4 / 4');

  const { x, y } = RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.meadowTrial;
  await waitForNamedObject(page, MEADOW_HUB, 'world-player-unicorn');
  await waitForNamedObject(page, MEADOW_HUB, 'r6.5-wp12-race-entry:meadow-rider-trial');
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === MEADOW_HUB);
  const player = scene?.objects.find(({ name }) => name === 'world-player-unicorn');
  expect(player?.x).toBeCloseTo(x, 0);
  expect(player?.y).toBeCloseTo(y + 76, 0);

  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SAVE_STORAGE_KEY,
  );
  expect(saved.inventory.itemQuantities[MEADOW_CUP_TROPHY_ITEM_ID]).toBe(1);
  expect(getCupTrailBestScore(saved, 'meadow')).toBe(4);
  await page.reload();
  await continueAdventure(page);
  await openMeadowCup(page);
  await waitForNamedObject(page, MEADOW_HUB, 'rainbow-cup-podium:You');
  const hub = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === MEADOW_HUB);
  expect(hub?.objects.some(({ name }) => name === 'race-announcer-caption')).toBe(false);
  expect(hub?.objects.find(({ name }) => name === 'rainbow-cup-points:You')?.text).toBe('1.  You');
  expect(hub?.objects.find(({ name }) => name === 'rainbow-cup-score:You')?.text).toBe('19 pts');
});

test('a trail score survives a failed write and can be saved without racing again', async ({
  page,
}) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => pageErrors.push(error));
  await page.addInitScript((saveKey) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith(saveKey) && sessionStorage.getItem('deny-trail-save') === 'true') {
        throw new DOMException('Simulated storage quota exceeded', 'QuotaExceededError');
      }
      write.call(this, key, value);
    };
  }, SAVE_STORAGE_KEY);
  await launchMeadowTrial(page);
  await page.evaluate(() => sessionStorage.setItem('deny-trail-save', 'true'));
  await ridePerfectMeadowTrail(page);
  await waitForNamedObject(page, RIDER, 'rider-save-error');
  await waitForNamedObject(page, RIDER, 'rider-save-retry');
  expect(await visibleRiderObject(page, 'rider-clear')).toBe(false);
  expect(await progress(page)).toBe(100);

  const readScore = async () => {
    const stored = await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
    return getCupTrailBestScore(JSON.parse(stored ?? '{}'), 'meadow');
  };
  expect(await readScore()).toBeNull();
  await page.evaluate(() => sessionStorage.removeItem('deny-trail-save'));
  await page.keyboard.press('Enter');
  await waitForNamedObject(page, RIDER, 'rider-clear');
  expect(await readScore()).toBe(4);
  expect(pageErrors).toEqual([]);
});

test('Just Games runs the Meadow trail and returns to the catalogue without writing a Cup score', async ({
  page,
}) => {
  const save = createDefaultSave();
  save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
  await seedAdventure(page, save);
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
  const readSave = () => page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  const initialSave = await readSave();
  await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
  const catalogue = 'JustGamesScene';
  await waitForNamedObject(page, catalogue, 'just-games-card:rainbow-run-racing');
  await clickNamedObject(page, catalogue, 'just-games-card:rainbow-run-racing');
  await waitForNamedObject(page, catalogue, 'just-games-cup:meadow');
  await clickNamedObject(page, catalogue, 'just-games-cup:meadow');
  await waitForNamedObject(page, catalogue, `just-games-variant:${RIDER_CUP_EVENT_IDS.meadow}`);
  await clickNamedObject(page, catalogue, `just-games-variant:${RIDER_CUP_EVENT_IDS.meadow}`);
  await clickNamedObject(page, catalogue, 'just-games-play');
  await waitForNamedObject(page, RIDER, 'rider-notice');
  await ridePerfectMeadowTrail(page);
  await waitForNamedObject(page, RIDER, 'rider-clear');
  await page.keyboard.press('Enter');
  await waitForNamedObject(page, catalogue, 'just-games-play');
  expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(catalogue);
  expect(await readSave()).toBe(initialSave);
});

test.describe('Woods Cup on a tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });

  test('Firefly Lantern Trail scores a Cup win and returns to the right arch', async ({ page }) => {
    test.setTimeout(70_000);
    const woods = 'WhisperingWoodsScene';
    const hub = 'WoodsCupEntryScene';
    let save = createDefaultSave();

    const order = [{ id: 'player', name: 'You' }, ...RAINBOW_RUN_NPC_RACERS].map(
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
    for (const course of [
      MOONCAP_TRAIL_RACE_ID,
      MOSSY_HOLLOW_DASH_RACE_ID,
      GLOWFERN_SPRINT_RACE_ID,
    ]) {
      save = recordCupRace(save, 'woods', course, order).save;
    }
    await seedAdventure(page, save);
    await page.goto('/?scene=woods&diagnostics=1');
    await waitForNamedObject(page, woods, 'woods-cup-door');
    const approach = WOODS_CUP_DOOR.returnPoint;
    await setArcadeSpritePosition(page, woods, 'world-player-unicorn', approach.x, approach.y);
    await expect
      .poll(
        async () =>
          (await getDiagnosticSnapshot(page)).scenes
            .find(({ key }) => key === woods)
            ?.objects.find(({ name, visible }) => name === 'exploration-tablet-hint' && visible)
            ?.text,
      )
      .toBe(WOODS_CUP_HUB_TITLE);
    await page.keyboard.press('KeyE', { delay: 90 });

    const openWoodsBoard = async () => {
      await waitForNamedObject(page, hub, 'world-player-unicorn');
      await setArcadeSpritePosition(
        page,
        hub,
        'world-player-unicorn',
        WOODS_CUP_LAYOUT.boardApproach.x,
        WOODS_CUP_LAYOUT.boardApproach.y,
      );
      await expect
        .poll(
          async () =>
            (await getDiagnosticSnapshot(page)).scenes
              .find(({ key }) => key === hub)
              ?.objects.find(({ name, visible }) => name === 'exploration-tablet-hint' && visible)
              ?.text,
        )
        .toBe('Whispering Woods Cup');
      await page.keyboard.press('KeyE', { delay: 90 });
      await waitForNamedObject(page, hub, 'r6.5-wp12-rainbow-cup-overlay');
    };
    await openWoodsBoard();
    await clickNamedObject(page, hub, `rainbow-cup-race:${RIDER_CUP_EVENT_IDS.woods}`);
    const control = (name: string) => page.locator(`[data-rider-action="rider-${name}"]`);
    await control('start').tap();
    const buttons = await Promise.all(
      ['left', 'right', 'jump', 'duck'].map(async (name) => {
        const box = await control(name).boundingBox();
        if (!box) throw new Error(`Missing tablet ${name} control`);
        return [name, { x: box.x + box.width / 2, y: box.y + box.height / 2 }] as const;
      }),
    );
    const positions = Object.fromEntries(buttons);
    const press = async (name: string) => {
      const { x, y } = positions[name];
      await page.touchscreen.tap(x, y);
    };
    await reachProgress(page, 10);
    await press('left');
    await reachProgress(page, 30);
    await press('jump');
    await reachProgress(page, 37);
    await press('right');
    await press('right');
    await reachProgress(page, 46);

    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [positions.duck],
    });
    try {
      await reachProgress(page, 54);
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await press('left');
    await reachProgress(page, 68);
    await press('left');
    await reachProgress(page, 78);
    await press('jump');
    await reachProgress(page, 87);
    await press('right');

    await waitForNamedObject(page, RIDER, 'race-cup-victory-trophy');
    await waitForNamedObject(page, hub, 'world-player-unicorn');
    const player = (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === hub)
      ?.objects.find(({ name }) => name === 'world-player-unicorn');
    expect(player?.x).toBeCloseTo(WOODS_CUP_LAYOUT.lantern.x, 0);
    expect(player?.y).toBeCloseTo(WOODS_CUP_LAYOUT.lantern.y + 95, 0);
    const stored = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
      SAVE_STORAGE_KEY,
    );
    expect(stored.profile.currentLocationId).toBe(WOODS_CUP_HUB_LOCATION_ID);
    expect(stored.inventory.itemQuantities[WOODS_CUP_TROPHY_ITEM_ID]).toBe(1);
    expect(getCupTrailBestScore(stored, 'woods')).toBe(6);

    // Start from the title to exercise Continue with the saved hub location.
    await page.goto('/?diagnostics=1');
    await continueAdventure(page);
    await openWoodsBoard();
    await waitForNamedObject(page, hub, 'rainbow-cup-podium:You');
    const board = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === hub);
    expect(
      board?.objects.find(({ name }) => name === `rainbow-cup-status:${RIDER_CUP_EVENT_IDS.woods}`)
        ?.text,
    ).toContain('Best 6 / 6 sparkles');
  });
});

test.describe('forward trail touch controls', () => {
  test.use({ hasTouch: true });

  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
  ]) {
    test(`keeps the two thumb groups at the bottom corners at ${viewport.width} × ${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto('/?scene=rider-trial&diagnostics=1');
      await page.locator('[data-rider-action="rider-start"]').tap();
      const bounds = async (action: string) => {
        const box = await page.locator(`[data-rider-action="rider-${action}"]`).boundingBox();
        if (!box) throw new Error(`Missing visible trail control for ${action}`);
        return box;
      };
      const [left, right, jump, duck, back] = await Promise.all(
        ['left', 'right', 'jump', 'duck', 'home'].map(bounds),
      );
      for (const target of [left, right, jump, duck]) {
        expect(target.width).toBeGreaterThanOrEqual(56);
        expect(target.height).toBeGreaterThanOrEqual(60);
        expect(viewport.height - target.y - target.height).toBeLessThanOrEqual(32);
      }
      expect(left.x).toBeLessThanOrEqual(24);
      expect(right.x + right.width).toBeLessThan(viewport.width / 2);
      expect(duck.x).toBeGreaterThan(viewport.width / 2);
      expect(viewport.width - jump.x - jump.width).toBeLessThanOrEqual(24);
      expect(back.y + back.height).toBeLessThan(left.y);
    });
  }

  test('returns home by tapping Back during an active trail', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/?scene=rider-trial&diagnostics=1');
    await page.locator('[data-rider-action="rider-start"]').tap();
    await page.locator('[data-rider-action="rider-home"]').tap();
    await expect(page.getByRole('region', { name: 'Trail controls' })).toHaveCount(0);
    await expect
      .poll(async () => (await getDiagnosticSnapshot(page)).activeScenes)
      .toContain('TitleScene');
  });

  test('steers on touch-down while the other thumb holds Duck', async ({ page }) => {
    await page.clock.install();
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/?scene=rider-trial&diagnostics=1');
    const control = (name: string) => page.locator(`[data-rider-action="${name}"]`);
    // Ensure the two-thumb gesture finishes before the first obstacle.
    // A result freezes the rider midway through a lane change.
    await waitForNamedObject(page, RIDER, 'rider-notice');
    await control('rider-start').tap();
    await expect.poll(() => progress(page)).toBeGreaterThan(0);
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 350);
    await page.clock.runFor(192);
    const touchPoint = async (name: string, id: number) => {
      const box = await control(name).boundingBox();
      if (!box) throw new Error(`Missing visible trail control ${name}`);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
    };
    const duck = await touchPoint('rider-duck', 1);
    const right = await touchPoint('rider-right', 2);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [duck],
    });
    await expect(control('rider-duck')).toHaveClass(/is-active/);
    const ducking = async () => {
      await page.clock.runFor(64);
      return visibleRiderObject(page, 'rider-ducking');
    };
    await expect.poll(ducking).toBe(true);
    // Inspect the native-menu default while the thumb is still holding Duck.
    const menuIsAllowed = (element: Element) =>
      element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(await control('rider-duck').locator('span').evaluate(menuIsAllowed)).toBe(false);
    expect(await control('rider-home').evaluate(menuIsAllowed)).toBe(false);
    expect(await page.locator('canvas').evaluate(menuIsAllowed)).toBe(false);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [duck, right] });
    const riderX = async () => {
      await page.clock.runFor(64);
      const { scenes } = await getDiagnosticSnapshot(page);
      return scenes
        .find(({ key }) => key === RIDER)
        ?.objects.find(({ name }) => name === 'rider-unicorn')?.x;
    };
    await page.clock.runFor(352);
    await expect.poll(riderX).toBeCloseTo(916.67, 0);
    expect(await visibleRiderObject(page, 'rider-ducking')).toBe(true);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await expect(control('rider-duck')).not.toHaveClass(/is-active/);
    await expect.poll(ducking).toBe(false);
    await control('rider-left').tap();
    await page.clock.runFor(352);
    await expect.poll(riderX).toBeCloseTo(640, 0);
    expect(await progress(page)).toBeLessThan(27);
    await page.getByRole('button', { name: 'Back to Home', exact: true }).tap();
    await page.clock.runFor(384);
    await expect(page.getByRole('region', { name: 'Trail controls' })).toHaveCount(0);
  });
});

test('PT-20 Rider Trail clears the full course with WASD and overlapping duck aliases', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await launchMeadowTrial(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await reachProgress(page, 14);
  await page.keyboard.press('KeyD');
  await reachProgress(page, 33);
  await page.keyboard.press('KeyA');
  await page.keyboard.press('KeyA');
  await reachProgress(page, 42);
  await page.keyboard.press('KeyW', { delay: 60 });
  await reachProgress(page, 53);
  await page.keyboard.down('KeyS');
  try {
    await expect.poll(() => visibleRiderObject(page, 'rider-ducking')).toBe(true);
    await page.keyboard.down('ArrowDown');
    await page.keyboard.up('KeyS');
    // Releasing S cannot cancel a still-held Down alias.
    await expect.poll(() => visibleRiderObject(page, 'rider-ducking')).toBe(true);
    await reachProgress(page, 59);
    await page.keyboard.press('KeyD');
    await page.keyboard.press('KeyD');
    await reachProgress(page, 71);
  } finally {
    await page.keyboard.up('KeyS');
    await page.keyboard.up('ArrowDown');
  }
  await expect.poll(() => visibleRiderObject(page, 'rider-ducking')).toBe(false);
  await waitForNamedObject(page, RIDER, 'rider-clear');
  expect(await progress(page)).toBe(100);
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  expect(scene?.objects.find(({ name }) => name === 'rider-sparkles')?.text).toBe('✦ 4 / 4');
});
