import { expect, type Page, test } from '@playwright/test';
import { RAINBOW_RUN_HUB_LAYOUT } from '../../src/game/world/RainbowRunHubMap';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  waitForNamedObject,
} from '../support/browserDiagnostics';

const RIDER = 'RiderTrialPreviewScene';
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

async function launchMeadowTrial(page: Page): Promise<void> {
  await page.goto('/?scene=race-hub&racingPreview=1&diagnostics=1');
  const { x, y } = RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.meadowTrial;
  await waitForNamedObject(page, MEADOW_HUB, 'r6.5-wp12-race-entry:meadow-rider-trial');
  await waitForNamedObject(page, MEADOW_HUB, 'world-player-unicorn');
  await setArcadeSpritePosition(page, MEADOW_HUB, 'world-player-unicorn', x, y);
  await page.keyboard.press('KeyE', { delay: 120 });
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

test('the crystal prototype has its own course and returns to the title', async ({ page }) => {
  await page.goto('/?scene=rider-trial&trail=crystal&diagnostics=1');
  await waitForNamedObject(page, RIDER, 'rider-notice');
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  expect(scene?.objects.some(({ text }) => text === 'Crystal Lantern Trail')).toBe(true);
  await page.keyboard.press('Escape', { delay: 60 });
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
});

test('a preview trail gate opens from its hub and returns there', async ({ page }) => {
  await page.goto('/?scene=crystal-cup&racingPreview=1&diagnostics=1');
  const hub = 'CrystalCupEntryScene';
  await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:crystal-rider-trial');
  await waitForNamedObject(page, hub, 'world-player-unicorn');
  await setArcadeSpritePosition(page, hub, 'world-player-unicorn', 1300, 755);
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, RIDER, 'rider-notice');
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-player-unicorn');
});

test('a perfect Meadow trail makes returning to its hub gate the primary action', async ({
  page,
}) => {
  await launchMeadowTrial(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await reachProgress(page, 14);
  await page.keyboard.press('ArrowRight');
  await reachProgress(page, 33);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await reachProgress(page, 42);
  await page.keyboard.press('Space', { delay: 60 });
  await reachProgress(page, 59);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.down('ArrowDown');
  try {
    await reachProgress(page, 71);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  await waitForNamedObject(page, RIDER, 'rider-clear');
  const race = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === RIDER);
  expect(race?.objects.find(({ name }) => name === 'rider-sparkles')?.text).toBe('✦ 4 / 4');
  await expectResultActions(page, 'return');

  await page.keyboard.press('Enter', { delay: 60 });
  const { x, y } = RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.meadowTrial;
  await waitForNamedObject(page, MEADOW_HUB, 'world-player-unicorn');
  const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === MEADOW_HUB);
  const player = scene?.objects.find(({ name }) => name === 'world-player-unicorn');
  expect(player?.x).toBeCloseTo(x, 0);
  expect(player?.y).toBeGreaterThan(y);
});
