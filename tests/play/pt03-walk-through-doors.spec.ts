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

interface MotionProbe {
  arcadeSpriteMotion(scene: string, name: string): { x: number; y: number; speed: number } | null;
}
async function groundWalk(page: Page, scene: string, point: { x: number; y: number }) {
  await tapWorldPoint(page, scene, point, true);
  // Observe the same native player movement used for real touch navigation.
  // Never call a destination/position diagnostic, and don't hold keys while
  // asking the browser to traverse an entire scene snapshot.
  await page.waitForFunction(
    ({ key, position }) => {
      const motion = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: MotionProbe }
      ).__UNICORN_VALLEY_DIAGNOSTICS__?.arcadeSpriteMotion(key, 'world-player-unicorn');
      return (
        !!motion &&
        Math.hypot(motion.x - position.x, motion.y - position.y) <= 35 &&
        motion.speed < 5
      );
    },
    { key: scene, position: point },
    { timeout: 12_000, polling: 100 },
  );
}

test('Moonflower Cottage tap is real walking, south threshold leaves, and reentry/Continue never bounces', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await resume(page, 'location:moonflower-glade');
  await assertNoDoorPrompt(page, GLADE);
  // The top of the cottage is behind the fixed HUD from the initial camera.
  // Approach the foreground path first and tap visible door art, just as the player would.
  await groundWalk(page, GLADE, { x: 560, y: 820 });
  const before = (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === GLADE)
    ?.objects.find(({ name }) => name === PLAYER);
  expect(before?.y).toBeGreaterThan(MOONFLOWER_COTTAGE_WALK_THROUGH.threshold.y + 80);
  await tapWorldPoint(page, GLADE, MOONFLOWER_COTTAGE_WALK_THROUGH.threshold, true);
  // The tap targets the painted doorway from the real path, not a scene shortcut.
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
  test.setTimeout(90_000);
  await resume(page, 'location:sunbeam-village');
  const { doorstep, approach } = SUNBEAM_VILLAGE_LAYOUT.buildings.bakery;
  // The bakery is partly above the first view, so walk along the high street to
  // its approach, then tap the visible painted doorstep itself.
  await groundWalk(page, VILLAGE, { x: doorstep.x, y: 890 });
  await groundWalk(page, VILLAGE, { x: doorstep.x, y: approach.y + 60 });
  await tapWorldPoint(page, VILLAGE, { x: doorstep.x, y: doorstep.y + 20 }, true);
  await waitForNamedObject(page, INTERIOR, 'village-interior:bakery:room-shell');
  await assertStableScene(page, INTERIOR);
  // Tap the visible upper part of the doorway; the invisible hit surface routes
  // through the actual lower crossing, even when its bottom is below the camera.
  await tapWorldPoint(page, INTERIOR, { x: 750, y: 940 }, true);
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
