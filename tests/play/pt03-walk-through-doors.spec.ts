import { expect, type Page, test } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { MOONFLOWER_COTTAGE_WALK_THROUGH } from '../../src/game/world/MoonflowerGladeMap';
import { RAINBOW_MEADOW_LAYOUT } from '../../src/game/world/RainbowMeadowMap';
import { WOODS_CUP_DOOR } from '../../src/game/world/WhisperingWoodsMap';
import { BEACH_CUP_DOOR } from '../../src/game/world/StarlightBeachLocation';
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
  locationId:
    | 'location:moonflower-glade'
    | 'location:sunbeam-village'
    | 'location:rainbow-run-hub'
    | 'location:crystal-cup-hub'
    | 'location:woods-cup-hub'
    | 'location:beach-cup-hub'
    | 'location:rainbow-meadow'
    | 'location:whispering-woods',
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
    {
      'location:moonflower-glade': GLADE,
      'location:sunbeam-village': VILLAGE,
      'location:rainbow-run-hub': 'RainbowRunEntryScene',
      'location:crystal-cup-hub': 'CrystalCupEntryScene',
      'location:woods-cup-hub': 'WoodsCupEntryScene',
      'location:beach-cup-hub': 'BeachCupEntryScene',
      'location:rainbow-meadow': 'RainbowMeadowScene',
      'location:whispering-woods': 'WhisperingWoodsScene',
    }[locationId],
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
        [
          'Go inside',
          'Go outside',
          'Go to village',
          'Enter',
          'Leave',
          'Enter Race Hub',
          'Return to Woods',
          'Return to Beach',
        ].includes(text ?? ''),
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

async function touchWalkDown(page: Page, scene: string, destination: string) {
  const snapshot = await getDiagnosticSnapshot(page);
  const button = snapshot.scenes
    .find(({ key }) => key === scene)
    ?.objects.find(
      ({ name, visible, interactive }) => name === 'touch-movement-down' && visible && interactive,
    );
  const canvas = await page.locator('#game-container canvas').boundingBox();
  if (!button || !canvas) throw new Error('Missing native tablet down control');
  const point = {
    x: canvas.x + (button.x / snapshot.width) * canvas.width,
    y: canvas.y + (button.y / snapshot.height) * canvas.height,
  };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ ...point, id: 1, radiusX: 2, radiusY: 2, force: 1 }],
  });
  try {
    await waitForNamedObject(page, destination, PLAYER);
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  }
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
  // Walk north towards the bakery, then touch the painted doorstep.
  // Maple's nearby route must no longer obstruct this shared path.
  await page.keyboard.press('ArrowUp', { delay: 140 });
  await tapWorldPoint(page, VILLAGE, { x: doorstep.x, y: doorstep.y + 20 }, true);
  await waitForNamedObject(page, INTERIOR, 'village-interior:bakery:room-shell');
  await assertStableScene(page, INTERIOR);
  // Walk downward using an actual held tablet control, not a door button;
  // the doorway's lower edge can be just outside the initial interior camera.
  await touchWalkDown(page, INTERIOR, VILLAGE);
  await assertStableScene(page, VILLAGE);
  const returned = (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === VILLAGE)
    ?.objects.find(({ name }) => name === PLAYER);
  expect(returned?.x).toBeCloseTo(approach.x, 0);
  expect(Math.abs((returned?.y ?? 0) - approach.y)).toBeLessThan(50);
  await walk(page, 'ArrowUp', INTERIOR);
  await assertStableScene(page, INTERIOR);
  // A physical door must not silently change shopping / NPC interaction into automatic activation.
  await walk(page, 'ArrowDown', VILLAGE);
  await assertStableScene(page, VILLAGE);
  // Maple is still physically nearby and able to begin the established quest.
  const resident = 'supporting-resident:resident:maple';
  await waitForNamedObject(page, VILLAGE, resident);
  const maple = (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === VILLAGE)
    ?.objects.find(({ name }) => name === resident);
  if (!maple) throw new Error('Missing nearby Maple');
  await tapWorldPoint(page, VILLAGE, { x: maple.x, y: maple.y }, true);
  await waitForNamedObject(page, VILLAGE, 'dialogue-production-panel');
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === VILLAGE)
          ?.objects.find(({ name }) => name === 'dialogue-production-speaker-name')?.text,
    )
    .toBe('Maple');
});

for (const route of [
  {
    location: 'location:rainbow-run-hub',
    hub: 'RainbowRunEntryScene',
    plaza: 'rainbow-run-hub:clubhouse',
    interior: 'rainbow-run-clubhouse:interior',
    outside: 'RainbowMeadowScene',
    entrance: { x: 1100, y: 960 },
  },
  {
    location: 'location:crystal-cup-hub',
    hub: 'CrystalCupEntryScene',
    plaza: 'crystal-cup-hub:clubhouse',
    interior: 'crystal-cup-clubhouse:interior',
    outside: 'CrystalBrookScene',
    entrance: { x: 900, y: 705 },
  },
] as const) {
  test(
    route.hub + ' physical clubhouse and plaza doors, reentry, Continue and departure',
    async ({ page }) => {
      test.setTimeout(90_000);
      await resume(page, route.location);
      await waitForNamedObject(page, route.hub, route.plaza);
      await page.keyboard.down('ArrowUp');
      try {
        await waitForNamedObject(page, route.hub, route.interior);
      } finally {
        await page.keyboard.up('ArrowUp');
      }
      await assertStableScene(page, route.hub);
      await page.keyboard.down('ArrowDown');
      try {
        await waitForNamedObject(page, route.hub, route.plaza);
      } finally {
        await page.keyboard.up('ArrowDown');
      }
      await waitForNamedObject(page, route.hub, route.plaza);
      await assertStableScene(page, route.hub);
      await tapWorldPoint(page, route.hub, route.entrance, true);
      await waitForNamedObject(page, route.hub, route.interior);
      await assertStableScene(page, route.hub);
      // Save checkpoint belongs to the authoritative hub, not the restart data of its clubhouse.
      await page.reload();
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
      await waitForNamedObject(page, route.hub, route.plaza);
      await walk(page, 'ArrowDown', route.outside);
      await assertStableScene(page, route.outside);
    },
  );
}

for (const route of [
  {
    location: 'location:woods-cup-hub',
    hub: 'WoodsCupEntryScene',
    outside: 'WhisperingWoodsScene',
    entrance: WOODS_CUP_DOOR.position,
    sign: 'woods-cup-door',
  },
  {
    location: 'location:beach-cup-hub',
    hub: 'BeachCupEntryScene',
    outside: 'StarlightBeachScene',
    entrance: BEACH_CUP_DOOR.position,
    sign: 'beach-landmark:Starlight Beach Cup',
  },
] as const) {
  test(
    route.hub + ' physical exterior exit and touchscreen reentry from normal Continue',
    async ({ page }) => {
      test.setTimeout(90_000);
      await resume(page, route.location);
      // From the actual normal hub spawn, walk out. No setup position or scene injection.
      await walk(page, 'ArrowDown', route.outside);
      await assertStableScene(page, route.outside);
      await waitForNamedObject(page, route.outside, route.sign);
      await tapWorldPoint(page, route.outside, route.entrance, true);
      await waitForNamedObject(page, route.hub, PLAYER);
      await assertStableScene(page, route.hub);
      // Continue must resume the hub and not a threshold or outdoor transient route.
      await page.reload();
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
      await waitForNamedObject(page, route.hub, PLAYER);
      await assertStableScene(page, route.hub);
      await walk(page, 'ArrowDown', route.outside);
      await assertStableScene(page, route.outside);
    },
  );
}

test('Meadow west gateway is physical from real painted touch and returns without a redundant prompt', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const meadow = 'RainbowMeadowScene';
  await resume(page, 'location:rainbow-meadow');
  await assertStableScene(page, meadow);
  await tapWorldPoint(page, meadow, RAINBOW_MEADOW_LAYOUT.sunbeamGateway.position, true);
  await waitForNamedObject(page, VILLAGE, PLAYER);
  await assertStableScene(page, VILLAGE);
  await walk(page, 'ArrowRight', meadow);
  await assertStableScene(page, meadow);
});

test('Meadow north gateway from Rainbow hub return only crosses on deliberate actual touch or keys', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const meadow = 'RainbowMeadowScene';
  const hub = 'RainbowRunEntryScene';
  await resume(page, 'location:rainbow-run-hub');
  await walk(page, 'ArrowDown', meadow);
  await assertStableScene(page, meadow);
  await tapWorldPoint(
    page,
    meadow,
    RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance.position,
    true,
  );
  await waitForNamedObject(page, hub, PLAYER);
  await assertStableScene(page, hub);
  await walk(page, 'ArrowDown', meadow);
  await assertStableScene(page, meadow);
  await walk(page, 'ArrowUp', hub);
  await assertStableScene(page, hub);
});

test('PT03 lateral movement passes a clubhouse doorway; only deliberate Up enters and Down exits', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const hub = 'RainbowRunEntryScene';
  await resume(page, 'location:rainbow-run-hub');
  await groundWalk(page, hub, { x: 950, y: 940 });
  const cdp = await page.context().newCDPSession(page);
  const movement = async (key: 'ArrowLeft' | 'ArrowRight', x: number) => {
    const params = { key, code: key, windowsVirtualKeyCode: key === 'ArrowLeft' ? 37 : 39 };
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...params });
    try {
      // Sample real motion each browser frame and use a monotonic crossing,
      // not a narrow equality probe that a fast unicorn can step over.
      const crossed = await cdp.send('Runtime.evaluate', {
        expression: `new Promise(resolve => {
          const deadline = performance.now() + 12000;
          const frame = () => {
            const motion = window.__UNICORN_VALLEY_DIAGNOSTICS__?.arcadeSpriteMotion(
              ${JSON.stringify(hub)}, 'world-player-unicorn');
            if (motion && (${key === 'ArrowRight' ? 'motion.x >= ' : 'motion.x <= '}${x}))
              return resolve(true);
            if (performance.now() >= deadline) return resolve(false);
            requestAnimationFrame(frame);
          };
          frame();
        })`,
        awaitPromise: true,
        returnByValue: true,
      });
      expect(crossed.result.value).toBe(true);
    } finally {
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
    }
  };
  try {
    // Both lateral directions traverse the old radial threshold completely.
    await movement('ArrowRight', 1240);
    await waitForNamedObject(page, hub, 'rainbow-run-hub:clubhouse');
    await movement('ArrowLeft', 950);
    await waitForNamedObject(page, hub, 'rainbow-run-hub:clubhouse');
    // Stop within the physical threshold, rather than teleporting onto it.
    await movement('ArrowRight', 1090);
  } finally {
    await cdp.detach();
  }
  // The key-up crosses a remote-driver round trip; like a player, make a
  // few actual short sideways corrections after observed settled motion.
  // Do not force-set the coordinates or weaken the physical radius.
  const settled = async () => {
    await page.waitForFunction(
      () => {
        const motion = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: MotionProbe }
        ).__UNICORN_VALLEY_DIAGNOSTICS__?.arcadeSpriteMotion(
          'RainbowRunEntryScene',
          'world-player-unicorn',
        );
        return !!motion && motion.speed < 5;
      },
      undefined,
      { timeout: 12000 },
    );
    return page.evaluate(() =>
      (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: MotionProbe }
      ).__UNICORN_VALLEY_DIAGNOSTICS__?.arcadeSpriteMotion(
        'RainbowRunEntryScene',
        'world-player-unicorn',
      ),
    );
  };
  let motion = await settled();
  const distance = () => (motion ? Math.hypot(motion.x - 1100, motion.y - 940) : Infinity);
  for (let attempt = 0; attempt < 6 && motion && distance() > 34; attempt++) {
    await page.keyboard.press(motion.x > 1100 ? 'ArrowLeft' : 'ArrowRight', { delay: 60 });
    motion = await settled();
  }
  expect(distance(), `real occupied threshold: ${JSON.stringify(motion)}`).toBeLessThanOrEqual(34);
  await waitForNamedObject(page, hub, 'rainbow-run-hub:clubhouse');
  await expect(page.locator('.world-door-transition')).toHaveCount(0);
  // Now turn into the entrance while physically standing in the threshold.
  await page.keyboard.down('ArrowUp');
  try {
    await waitForNamedObject(page, hub, 'rainbow-run-clubhouse:interior');
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await assertStableScene(page, hub);
  await page.keyboard.down('ArrowDown');
  try {
    await waitForNamedObject(page, hub, 'rainbow-run-hub:clubhouse');
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  await assertStableScene(page, hub);
});

test('PT03 delayed cold cottage assets have immediate visible loading until the real interior is ready', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await resume(page, 'location:moonflower-glade');
  await groundWalk(page, GLADE, { x: 560, y: 820 });
  let release: () => void = () => undefined;
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requested = false;
  await page.route('**/art/moonflower/interior.webp', async (route) => {
    requested = true;
    await delayed;
    await route.continue();
  });
  try {
    await tapWorldPoint(page, GLADE, MOONFLOWER_COTTAGE_WALK_THROUGH.threshold, true);
    const feedback = page
      .getByRole('status')
      .filter({ hasText: 'Travelling to Moonflower Cottage' });
    await expect(feedback).toBeVisible();
    await expect.poll(() => requested).toBe(true);
    await page.keyboard.press('ArrowRight', { delay: 500 });
    await expect(feedback).toBeVisible();
    expect(
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === COTTAGE)
        ?.objects.some(({ name }) => name === PLAYER),
    ).not.toBe(true);
  } finally {
    release();
  }
  await waitForNamedObject(page, COTTAGE, PLAYER);
  await expect(page.locator('.world-door-transition')).toHaveCount(0);
  await assertStableScene(page, COTTAGE);
  await walk(page, 'ArrowDown', GLADE);
  await assertStableScene(page, GLADE);
});

test('PT03 cold Woods race hub registration freezes the source and reveals loading immediately', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const woods = 'WhisperingWoodsScene';
  const hub = 'WoodsCupEntryScene';
  await resume(page, 'location:whispering-woods');
  // Real ground navigation from the standard west entrance.
  await groundWalk(page, woods, { x: 810, y: 980 });
  await groundWalk(page, woods, { x: 1180, y: 840 });
  await groundWalk(page, woods, { x: 1180, y: 620 });
  let release: () => void = () => undefined;
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requested = false;
  await page.route('**/assets/RegionalRacewayScenes-*.js', async (route) => {
    requested = true;
    await delayed;
    await route.continue();
  });
  try {
    await tapWorldPoint(page, woods, WOODS_CUP_DOOR.position, true);
    const feedback = page
      .getByRole('status')
      .filter({ hasText: 'Travelling to Mooncap Grove Race Hub' });
    await expect(feedback).toBeVisible();
    await expect.poll(() => requested).toBe(true);
    const position = async () =>
      page.evaluate((scene) => {
        return (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: MotionProbe }
        ).__UNICORN_VALLEY_DIAGNOSTICS__?.arcadeSpriteMotion(scene, 'world-player-unicorn');
      }, woods);
    const before = await position();
    expect(before).not.toBeNull();
    await page.keyboard.press('ArrowRight', { delay: 650 });
    const after = await position();
    expect(after).not.toBeNull();
    expect(
      Math.hypot((after?.x ?? 0) - (before?.x ?? 0), (after?.y ?? 0) - (before?.y ?? 0)),
    ).toBeLessThan(3);
    await expect(feedback).toBeVisible();
  } finally {
    release();
  }
  await waitForNamedObject(page, hub, PLAYER);
  await expect(page.locator('.world-door-transition')).toHaveCount(0);
  await assertStableScene(page, hub);
  await walk(page, 'ArrowDown', woods);
  await assertStableScene(page, woods);
});
