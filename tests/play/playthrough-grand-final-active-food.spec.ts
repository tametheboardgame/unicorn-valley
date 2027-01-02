import { expect, test, type Page } from '@playwright/test';
import {
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_VENUE_LOCATION_ID,
} from '../../src/content/r65RaceExpansion';
import { applyGrandFinalInvitation } from '../../src/game/racing/GrandFinalProgression';
import {
  createGrandFinalRun,
  grandFinalProgress,
  NEUTRAL_GRAND_FINAL_INPUT,
  stepGrandFinal,
  GRAND_FINAL_LENGTH,
  GRAND_FINAL_STEP,
} from '../../src/game/racing/GrandFinalRun';
import { RACE_HUB_CUPS, getRiderTrailKey } from '../../src/game/racing/RaceHubCups';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { GRAND_FINAL_VENUE_LAYOUT } from '../../src/game/world/GrandFinalLocation';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  waitForNamedObject,
} from '../support/browserDiagnostics';

const VENUE = 'GrandFinalVenueScene';
const RACE = 'GrandFinalRaceScene';
const FOOD = 'item:berry-bun';
const PROGRESS_WIDTH = 360;

type Mode = 'normal' | 'boosted' | 'gallop-only' | 'expiry';
function reference(mode: Mode, expiryAt = 72) {
  let run = createGrandFinalRun('Star');
  const progress = [grandFinalProgress(run.racers[0])];
  for (let tick = 1; tick <= Math.ceil(77 / GRAND_FINAL_STEP); tick++) {
    const boosted =
      mode === 'boosted' ||
      (mode === 'gallop-only' && run.racers[0].discipline === 'gallop') ||
      (mode === 'expiry' && run.elapsedSeconds < expiryAt);
    run = stepGrandFinal(run, {
      ...NEUTRAL_GRAND_FINAL_INPUT,
      throttle: 1,
      snackPaceMultiplier: boosted ? 1.18 : 1,
    });
    progress.push(grandFinalProgress(run.racers[0]));
  }
  return (time: number) =>
    progress[Math.min(progress.length - 1, Math.round(time / GRAND_FINAL_STEP))];
}
function qualifiedSave() {
  let save = createDefaultSave();
  save.profile.name = 'Star';
  save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
  for (const cup of Object.values(RACE_HUB_CUPS))
    for (const race of cup.courseIds) {
      const trail = getRiderTrailKey(race);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[race] = { bestTimeMs: 20_000, ribbonIds: [] };
    }
  save = applyGrandFinalInvitation(save, 'world').save;
  save.inventory.itemQuantities[FOOD] = 2;
  return save;
}
async function readSave(page: Page): Promise<SaveGame> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
}
async function enterRealGate(page: Page) {
  const { x, y } = GRAND_FINAL_VENUE_LAYOUT.startGate;
  await waitForNamedObject(page, VENUE, 'world-player-unicorn');
  await setArcadeSpritePosition(page, VENUE, 'world-player-unicorn', x, y + 65);
  await expect
    .poll(async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find((s) => s.key === VENUE)
        ?.objects.some(
          (o) =>
            o.visible &&
            o.text === 'Valley Grand Final' &&
            (o.name === 'exploration-tablet-hint' ||
              o.name === 'exploration-interaction-prompt-label'),
        ),
    )
    .toBe(true);
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, RACE, 'grand-final-name-tag:player');
}
async function leaveRace(page: Page) {
  await page.keyboard.press('Escape', { delay: 300 });
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find((s) => s.key === RACE)
          ?.objects.find((o) => o.name === 'grand-final-instruction')?.text,
    )
    .toBe('Paused');
  await clickNamedObject(page, RACE, 'grand-final-leave');
  await waitForNamedObject(page, VENUE, 'world-player-unicorn');
}
async function eatThroughBag(page: Page) {
  // The exploration shell's actual desktop Bag shortcut (I) avoids its
  // original canvas owner being hidden under the separate HUD overlay.
  await page.keyboard.press('KeyI', { delay: 100 });
  const bag = 'InventoryScene';
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find((s) => s.key === bag)
          ?.objects.some((o) => o.name === 'bag-pocket:food' && o.visible),
      { timeout: 15_000 },
    )
    .toBe(true);
  await clickNamedObject(page, bag, 'bag-pocket:food');
  await waitForNamedObject(page, bag, `bag-item-tile:${FOOD}`);
  await clickNamedObject(page, bag, `bag-item-tile:${FOOD}`);
  await waitForNamedObject(page, bag, `bag-eat-button:${FOOD}`);
  await clickNamedObject(page, bag, `bag-eat-button:${FOOD}`);
  await expect.poll(async () => (await readSave(page)).inventory.itemQuantities[FOOD]).toBe(1);
  await clickNamedObject(page, bag, 'bag-close-button');
  await waitForNamedObject(page, VENUE, 'world-player-unicorn');
}
interface Sample {
  second: number;
  progress: number;
  stage: string;
  snack: boolean;
  snackText: string | null;
}
async function sampleAt(page: Page, targetSecond: number, timeout = 150_000) {
  // The race clock and existing progress rectangle are actually rendered by the scene.
  // Take both in the same observed frame; do not calculate movement from host wall time.
  const h = await page.waitForFunction(
    ({ race, targetSecond, progressWidth, totalLength }) => {
      type Obj = {
        name: string;
        type: string;
        text: string | null;
        x: number;
        y: number;
        displayWidth: number;
        displayHeight: number;
        scrollFactorX: number;
        visible: boolean;
      };
      const api = (
        window as unknown as {
          __UNICORN_VALLEY_DIAGNOSTICS__?: {
            snapshot(): { width: number; scenes: { key: string; objects: Obj[] }[] };
          };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const snapshot = api?.snapshot();
      const objects = snapshot?.scenes.find((s) => s.key === race)?.objects;
      const clock = objects?.find((o) => o.name === 'grand-final-time')?.text;
      if (!objects || !clock || !snapshot) return false;
      const [minutes, seconds] = clock.split(':').map(Number);
      const second = minutes * 60 + seconds;
      if (second < targetSecond) return false;
      const bar = objects.find(
        (o) =>
          o.type === 'Rectangle' &&
          Math.abs(o.x - (snapshot.width / 2 - progressWidth / 2)) < 1 &&
          Math.abs(o.y - 73) < 1 &&
          Math.abs(o.displayHeight - 8) < 1 &&
          o.scrollFactorX === 0 &&
          o.visible,
      );
      if (!bar) return false;
      return {
        second,
        progress: (bar.displayWidth / progressWidth) * totalLength,
        stage: objects.find((o) => o.name === 'grand-final-discipline')?.text ?? '',
        snack: !!objects.find((o) => o.name === 'race-hud-snack-plate' && o.visible),
        snackText: objects.find((o) => o.name === 'race-hud-snack-boost')?.text ?? null,
      };
    },
    { race: RACE, targetSecond, progressWidth: PROGRESS_WIDTH, totalLength: GRAND_FINAL_LENGTH },
    { timeout, polling: 75 },
  );
  const sample = (await h.jsonValue()) as Sample;
  expect(sample.second).toBe(targetSecond);
  return sample;
}
function assertReference(
  sample: Sample,
  model: (time: number) => number,
  early = 0,
  late = 0.25,
  padding = 20,
) {
  // Whole-second visible clock: allow bounded render/poll overshoot, not host wall-time assumptions.
  expect(sample.progress).toBeGreaterThanOrEqual(model(sample.second - early) - padding);
  expect(sample.progress).toBeLessThanOrEqual(model(sample.second + late) + padding);
}

test('PT34 actual Adventure Grand Final snack speeds gallop and surf then expires; no race record on unfinished reload', async ({
  page,
}, testInfo) => {
  test.setTimeout(300_000);
  const save = qualifiedSave();
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(value));
        localStorage.setItem(`${key}.schema.${value.schemaVersion}`, JSON.stringify(value));
      }
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await enterRealGate(page);
  await page.keyboard.down('KeyD');
  let normal: Sample;
  try {
    normal = await sampleAt(page, 2, 25_000);
  } finally {
    await page.keyboard.up('KeyD');
  }
  expect(normal.stage).toContain('Gallop');
  expect(normal.snack).toBe(false);
  assertReference(normal, reference('normal'));
  console.log('PT34 normal rendered sample', JSON.stringify(normal));
  await leaveRace(page);
  await eatThroughBag(page);
  // Keep normal Date.now advancing across all modal closes and the real
  // gate; the 160ms click-through guard intentionally blocks stale input.
  // Freeze only once the normal Adventure race is fully open.
  await enterRealGate(page);
  const now = new Date(await page.evaluate(() => Date.now()));
  await page.clock.setFixedTime(now);
  await page.keyboard.down('KeyD');
  try {
    const gallop = await sampleAt(page, 2, 25_000);
    expect(gallop.stage).toContain('Gallop');
    expect(gallop.snack).toBe(true);
    expect(gallop.snackText).toMatch(/Boost [1-4]?\d+s/);
    expect(Number(gallop.snackText?.match(/(\d+)s/)?.[1])).toBeGreaterThan(0);
    const active = reference('boosted'),
      unboosted = reference('normal'),
      gallopOnly = reference('gallop-only');
    assertReference(gallop, active);
    expect(gallop.progress).toBeGreaterThan(unboosted(2.25) + 25);
    expect(gallop.progress).toBeGreaterThan(normal.progress + 45);
    console.log('PT34 active gallop rendered sample', JSON.stringify(gallop));
    await page.screenshot({ path: testInfo.outputPath('grand-final-gallop-food.png') });
    // The real gallop is longer than 45 seconds. Hold only Date.now fixed as an
    // explicit controlled clock scenario to exercise an active snack in real
    // Adventure surf; the solver and all input still run on native frames.
    const surf = await sampleAt(page, 72, 210_000);
    expect(surf.stage).toContain('Ocean Crossing');
    expect(surf.snack).toBe(true);
    expect(surf.snackText).toBe(gallop.snackText);
    assertReference(surf, active, 0, 0.35, 50);
    expect(surf.progress).toBeGreaterThan(gallopOnly(72.35) + 60);
    await page.screenshot({ path: testInfo.outputPath('grand-final-surf-food.png') });
    // Advance the existing wall-clock expiry only; no race/state injection.
    await page.clock.setFixedTime(new Date(now.getTime() + 46_000));
    const expired = await sampleAt(page, 76, 20_000);
    expect(expired.stage).toContain('Ocean Crossing');
    expect(expired.snack).toBe(false);
    // Expiry request follows the sampled whole second, so allow up to half a
    // second of native scheduling drift while keeping the continued-boost
    // reference disjoint from the expired result window.
    expect(expired.progress).toBeGreaterThanOrEqual(reference('expiry', 72)(76) - 55);
    expect(expired.progress).toBeLessThanOrEqual(reference('expiry', 72.5)(76.35) + 55);
    expect(expired.progress).toBeLessThan(active(76) - 60);
    await page.screenshot({ path: testInfo.outputPath('grand-final-surf-expired.png') });
    console.log(
      'PT34 observed actual rendered samples',
      JSON.stringify({ normal, gallop, surf, expired }),
    );
  } finally {
    await page.keyboard.up('KeyD');
  }
  // The normal-race run above already exercises explicit Pause/Leave.
  // End the intentionally clock-controlled, unfinished second run through
  // an ordinary browser reload, not another keyboard pause under fixed time.
  const beforeReload = await readSave(page);
  expect(beforeReload.inventory.itemQuantities[FOOD]).toBe(1);
  expect(beforeReload.activities.racesById[GRAND_FINAL_RACE_ID]).toBeUndefined();
  await page.reload();
  await expect.poll(async () => (await readSave(page)).inventory.itemQuantities[FOOD]).toBe(1);
  const after = await readSave(page);
  expect(after.activities.racesById[GRAND_FINAL_RACE_ID]).toBeUndefined();
});
