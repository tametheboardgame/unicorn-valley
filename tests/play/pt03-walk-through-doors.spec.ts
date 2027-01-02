import { expect, type Page, test } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { MOONFLOWER_COTTAGE_WALK_THROUGH } from '../../src/game/world/MoonflowerGladeMap';
import { SUNBEAM_VILLAGE_LAYOUT } from '../../src/game/world/SunbeamVillageLayout';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import { tapWorldPoint } from '../support/starlightWorld';

const PLAYER = 'world-player-unicorn';
const GLADE = 'MoonflowerGladeScene';
const COTTAGE = 'CottageInteriorScene';
const VILLAGE = 'SunbeamVillageScene';
const INTERIOR = 'VillageInteriorScene';
test.use({ hasTouch: true, viewport: { width: 1180, height: 760 } });

async function resume(
  page: Page,
  locationId: 'location:moonflower-glade' | 'location:sunbeam-village',
) {
  const save = createDefaultSave();
  save.profile.name = 'Door explorer';
  save.profile.currentLocationId = locationId;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(
    page,
    locationId === 'location:moonflower-glade' ? GLADE : VILLAGE,
    PLAYER,
  );
}

async function assertNoDoorPrompt(page: Page, scene: string) {
  const objects =
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene)?.objects ?? [];
  expect(
    objects.some(
      ({ name, visible, text }) =>
        name === 'exploration-interaction-prompt-label' &&
        visible &&
        ['Go inside', 'Go outside', 'Enter', 'Leave'].includes(text ?? ''),
    ),
  ).toBe(false);
}

async function assertStableScene(page: Page, scene: string) {
  await page.waitForTimeout(700);
  expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(scene);
  await assertNoDoorPrompt(page, scene);
}
async function walk(page: Page, direction: string, destination: string) {
  await page.keyboard.down(direction);
  try {
    await waitForNamedObject(page, destination, PLAYER);
  } finally {
    await page.keyboard.up(direction);
  }
}

test('Moonflower Cottage tap is real walking, south threshold leaves, and reentry/Continue never bounces', async ({
  page,
}) => {
  test.setTimeout(65_000);
  await resume(page, 'location:moonflower-glade');
  await assertNoDoorPrompt(page, GLADE);
  const before = (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === GLADE)
    ?.objects.find(({ name }) => name === PLAYER);
  expect(before?.x).toBeGreaterThan(MOONFLOWER_COTTAGE_WALK_THROUGH.threshold.x);
  await tapWorldPoint(page, GLADE, { x: 560, y: 605 }, true);
  // The tap targets painted door art from the normal outdoor spawn, not a scene shortcut.
  expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(GLADE);
  await waitForNamedObject(page, COTTAGE, PLAYER);
  await assertStableScene(page, COTTAGE);
  await walk(page, 'ArrowDown', GLADE);
  await assertStableScene(page, GLADE);
  await page.keyboard.press('KeyE');
  expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(GLADE);
  await walk(page, 'ArrowUp', COTTAGE);
  await assertStableScene(page, COTTAGE);
  await page.reload();
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, COTTAGE, PLAYER);
  await assertStableScene(page, COTTAGE);
  await walk(page, 'ArrowDown', GLADE);
  await assertStableScene(page, GLADE);
});

test('Sunbeam bakery works from the normal village spawn using touchscreen door and exit, then walking reentry', async ({
  page,
}) => {
  test.setTimeout(70_000);
  await resume(page, 'location:sunbeam-village');
  const { doorstep, approach } = SUNBEAM_VILLAGE_LAYOUT.buildings.bakery;
  await tapWorldPoint(page, VILLAGE, { x: doorstep.x, y: doorstep.y - 80 }, true);
  await waitForNamedObject(page, INTERIOR, 'village-interior:bakery:room-shell');
  await assertStableScene(page, INTERIOR);
  await tapWorldPoint(page, INTERIOR, { x: 750, y: 970 }, true);
  await waitForNamedObject(page, VILLAGE, PLAYER);
  await assertStableScene(page, VILLAGE);
  const returned = (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === VILLAGE)
    ?.objects.find(({ name }) => name === PLAYER);
  expect(returned?.x).toBeCloseTo(approach.x, 0);
  expect(returned?.y).toBeCloseTo(approach.y, 0);
  await walk(page, 'ArrowUp', INTERIOR);
  await assertStableScene(page, INTERIOR);
  // A physical door must not silently change shopping / NPC interaction into automatic activation.
  await walk(page, 'ArrowDown', VILLAGE);
  await assertStableScene(page, VILLAGE);
});
