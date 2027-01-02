import { expect, type Page, test } from '@playwright/test';
import { CRYSTAL_BROOK_GROTTO_THRESHOLD } from '../../src/game/world/CrystalBrookMap';
import {
  CRYSTAL_GROTTO_MAP,
  GROTTO_ECHO,
  GROTTO_ECHO_FOOTPRINT,
  GROTTO_WORKSHOP,
} from '../../src/game/world/MicroLocationTraversalMaps';
import {
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
  waitForReadySceneSnapshot,
} from '../support/browserDiagnostics';
import {
  type BrowserDiagnosticsApi,
  pointerWorldPoint,
  tapWorldPoint,
} from '../support/starlightWorld';

const SAVE_KEY = 'unicorn-valley.save';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
  interactive: boolean;
  x: number;
  y: number;
}

interface DiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: Array<{
    key: string;
    objects: DiagnosticObject[];
  }>;
}

async function getSnapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
    };
    const diagnostics = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
    };
    return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes(expectedScene);
  }, sceneKey);
}

async function tapObject(page: Page, sceneKey: string, objectName: string): Promise<void> {
  const snapshot = await getSnapshot(page);
  const scene = snapshot.scenes.find((candidate) => candidate.key === sceneKey);
  const target = scene?.objects.find(
    (object) => object.name === objectName && object.visible && object.interactive,
  );
  if (!target) {
    throw new Error(`Missing interactive ${sceneKey} object: ${objectName}`);
  }

  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (target.x / snapshot.width) * bounds.width,
    bounds.y + (target.y / snapshot.height) * bounds.height,
  );
}

async function tapTitleText(page: Page, text: string): Promise<void> {
  const snapshot = await getSnapshot(page);
  const title = snapshot.scenes.find((scene) => scene.key === 'TitleScene');
  const target = title?.objects.find(
    (object) => object.visible && object.interactive && object.text === text,
  );
  if (!target) {
    throw new Error(`Missing interactive TitleScene text: ${text}`);
  }

  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (target.x / snapshot.width) * bounds.width,
    bounds.y + (target.y / snapshot.height) * bounds.height,
  );
}

async function seedSave(page: Page, glowing = false): Promise<void> {
  const timestamp = '2026-08-27T14:00:00.000Z';
  const save = {
    schemaVersion: 2,
    createdAt: timestamp,
    lastSavedAt: timestamp,
    profile: {
      name: 'Starlight',
      appearance: {
        bodyColour: 'mint',
        eyeColour: 'green',
        maneStyle: 'fluffy',
        maneColour: 'aqua',
        tailStyle: 'curl',
        tailColour: 'plum',
        hornStyle: 'spiral',
        marking: 'heart',
        accessory: 'bow',
      },
      currentLocationId: 'location:moonflower-cottage-interior',
      unlockedAbilityIds: ['ability:rainbow-jump'],
    },
    inventory: {
      itemQuantities: { 'currency:shimmer': 42, 'item:rainbow-run-sparkle': 12 },
      ownedCosmeticIds: [],
      ownedDecorationIds: [],
      specialItemIds: [],
    },
    relationships: { byCharacterId: {} },
    quests: { byQuestId: {} },
    world: {
      flags: glowing ? { 'flag:r6-crystal-grotto-glowing': true } : {},
      discoveredZoneIds: [],
      changedObjectIds: [],
      uniqueDiscoveryIds: [],
    },
    home: { ownedFurnitureIds: [], furnitureBySlot: {}, gardenFlags: {} },
    activities: { racesById: {}, miniGameRecords: {} },
    collections: { discoveryIds: [], memoryIds: [] },
  };
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: SAVE_KEY, value: save },
  );
}

function creatorText(snapshot: DiagnosticSnapshot): string[] {
  return (
    snapshot.scenes
      .find((scene) => scene.key === 'UnicornCreatorScene')
      ?.objects.filter((object) => object.visible && object.text)
      .map((object) => object.text as string) ?? []
  );
}

test('Creator Plus exposes richer categories and accepts gameplay-key letters in names', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await tapTitleText(page, 'New Game');
  await waitForScene(page, 'UnicornCreatorScene');

  const text = creatorText(await getSnapshot(page)).join(' ');
  expect(text).toContain('Colours');
  expect(text).toContain('Mane');
  expect(text).toContain('Tail');
  expect(text).toContain('Horn');
  expect(text).toContain('Markings');
  expect(text).toContain('Accessories');

  await tapObject(page, 'UnicornCreatorScene', 'creator-category-colours');
  await page.locator('[data-creator-custom-colour="bodyColour"]').fill('#ffc099');
  const renameButton = page.locator('.creator-landscape-rename-button');
  await renameButton.focus();
  await page.keyboard.press('Enter');
  const nameInput = page.locator('.unicorn-name-input');
  await expect(nameInput).toBeFocused();
  await nameInput.fill('Essie Star');
  await expect(nameInput).toHaveValue('Essie Star');

  page.once('dialog', (dialog) => dialog.accept());
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-confirm-new');
  await waitForScene(page, 'MoonflowerGladeScene');
  const stored = await page.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key) ?? '{}'),
    SAVE_KEY,
  );
  expect(stored.profile.name).toBe('Essie Star');
  expect(stored.profile.appearance.bodyColour).toBe('#ffc099');
});

test('only initial creation offers all styles and a permanent marking confirmation', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await tapTitleText(page, 'New Game');
  await waitForScene(page, 'UnicornCreatorScene');
  await page.locator('[data-creator-custom-colour="bodyColour"]').fill('#ffdc60');
  await tapObject(page, 'UnicornCreatorScene', 'creator-category-mane');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-maneStyle-braid');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-maneStyle-braid');
  await tapObject(page, 'UnicornCreatorScene', 'creator-category-tail');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-tailStyle-braid');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-tailStyle-braid');
  await tapObject(page, 'UnicornCreatorScene', 'creator-category-horn');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-hornStyle-crystal');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-hornStyle-crystal');
  await tapObject(page, 'UnicornCreatorScene', 'creator-category-markings');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-marking-sparkles');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-marking-sparkles');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-marking-sparkles');
  await tapObject(page, 'UnicornCreatorScene', 'creator-category-accessories');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-accessory-crown');
  await tapObject(page, 'UnicornCreatorScene', 'creator-card-accessory-crown');
  page.once('dialog', (dialog) => dialog.dismiss());
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-confirm-new');
  await waitForScene(page, 'UnicornCreatorScene');
  const profile = () =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').profile, SAVE_KEY);
  expect((await profile()).name).toBeNull();
  page.once('dialog', (dialog) => dialog.accept());
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-confirm-new');
  await waitForScene(page, 'MoonflowerGladeScene');
  expect((await profile()).appearance).toMatchObject({
    bodyColour: '#ffdc60',
    maneStyle: 'braid',
    tailStyle: 'braid',
    hornStyle: 'crystal',
    marking: 'sparkles',
    accessory: 'crown',
  });
});

test('new WP19C styles survive save, reload and Continue', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await tapTitleText(page, 'New Game');
  await waitForScene(page, 'UnicornCreatorScene');

  await page.locator('[data-creator-custom-colour="bodyColour"]').fill('#000000');
  for (const [category, choice] of [
    ['mane', 'creator-card-maneStyle-cascade'],
    ['tail', 'creator-card-tailStyle-plume'],
    ['horn', 'creator-card-hornStyle-moon'],
    ['accessories', 'creator-card-accessory-glasses'],
  ] as const) {
    await tapObject(page, 'UnicornCreatorScene', `creator-category-${category}`);
    await tapObject(page, 'UnicornCreatorScene', choice);
  }

  await tapObject(page, 'UnicornCreatorScene', 'creator-category-mane');
  await page.locator('[data-creator-custom-colour="maneColour"]').fill('#123456');
  await tapObject(page, 'UnicornCreatorScene', 'creator-category-tail');
  await page.locator('[data-creator-custom-colour="tailColour"]').fill('#000000');
  page.once('dialog', (dialog) => dialog.accept());
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-confirm-new');
  await waitForScene(page, 'MoonflowerGladeScene');
  await page.reload();
  await waitForScene(page, 'TitleScene');
  await tapTitleText(page, 'Continue');
  await waitForScene(page, 'MoonflowerGladeScene');

  const stored = await page.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key) ?? '{}'),
    SAVE_KEY,
  );
  expect(stored.profile.appearance).toMatchObject({
    bodyColour: '#000000',
    maneStyle: 'cascade',
    maneColour: '#123456',
    tailColour: '#000000',
    tailStyle: 'plume',
    hornStyle: 'moon',
    accessory: 'glasses',
  });
});

test('salon mirrors follow the unicorn across the wall and shrink with distance', async ({
  page,
}) => {
  const room = 'VillageInteriorScene';
  const reflection = 'salon-reflection';
  await seedSave(page);
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await startScene(page, room, { service: 'salon' });
  await waitForNamedObject(page, room, reflection);
  async function widthAt(x: number, y: number) {
    await setArcadeSpritePosition(page, room, 'world-player-unicorn', x, y);
    const read = async () => {
      const scene = await waitForReadySceneSnapshot(page, room, reflection);
      return scene.objects.find((o) => o.name === reflection);
    };
    await expect.poll(async () => (await read())?.x).toBeCloseTo(x, 0);
    const width = (await read())?.displayWidth;
    if (!width) throw new Error('Missing reflected player width');
    return width;
  }
  const near = await widthAt(950, 410);
  const far = await widthAt(330, 600);
  expect(near).toBeGreaterThan(far * 1.5);
  expect(await widthAt(640, 410)).toBeCloseTo(near, 0);
});

test('salon Reset, Surprise and Back never change an existing identity or spend Shimmers', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await seedSave(page);
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await startScene(page, 'UnicornCreatorScene', { service: 'salon' });
  await waitForNamedObject(page, 'UnicornCreatorScene', 'creator-action-default');
  await expect(page.locator('.unicorn-name-input')).toHaveCount(0);
  const readProfile = () =>
    page.evaluate((key) => {
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
      return {
        name: saved.profile.name,
        appearance: saved.profile.appearance,
        inventory: saved.inventory,
      };
    }, SAVE_KEY);
  const before = await readProfile();
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-surprise');
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-default');
  await tapObject(page, 'UnicornCreatorScene', 'creator-category-mane');
  expect(creatorText(await getSnapshot(page))).toContain('✓ Soft Waves');
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-restore-saved');
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-save-changes');
  await waitForScene(page, 'UnicornCreatorScene');
  expect(await readProfile()).toEqual(before);
  await tapObject(page, 'UnicornCreatorScene', 'creator-action-cancel');
  await waitForScene(page, 'VillageInteriorScene');
  expect(await readProfile()).toEqual(before);
});

test('Echo stays clear of the player on all sides and can still be tapped', async ({ page }) => {
  const scene = 'CrystalGrottoScene';
  const player = 'world-player-unicorn';
  await seedSave(page, true);
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await startScene(page, scene);
  await waitForNamedObject(page, scene, 'supporting-resident:resident:echo');
  const { x } = GROTTO_ECHO.position;
  const centreY = GROTTO_ECHO_FOOTPRINT.y;
  for (const [key, dx, dy] of [
    ['ArrowRight', -1, 0],
    ['ArrowLeft', 1, 0],
    ['ArrowDown', 0, -1],
    ['ArrowUp', 0, 1],
  ] as const) {
    await setArcadeSpritePosition(page, scene, player, x + dx * 140, centreY + dy * 140);
    await page.keyboard.press(key, { delay: 750 });
    const room = await waitForReadySceneSnapshot(page, scene, player);
    const rider = room.objects.find((o) => o.name === player);
    if (!rider) throw new Error('Missing player after walking towards Echo.');
    const separation = (rider.x - x) * dx + (rider.y - centreY) * dy;
    // Hoof contact is solid; neither transparent frame nor nameplate can stop
    // a player before they've approached the visibly grounded character.
    const halfExtent = dx ? GROTTO_ECHO_FOOTPRINT.width / 2 : GROTTO_ECHO_FOOTPRINT.height / 2;
    expect(separation, key).toBeGreaterThan(halfExtent);
    expect(separation, key).toBeLessThan(halfExtent + (dx ? 45 : 32));
  }

  const spawn = CRYSTAL_GROTTO_MAP.playerSpawn;
  await setArcadeSpritePosition(page, scene, player, spawn.x, spawn.y);
  await tapObject(page, scene, 'interaction-direct-zone:interaction:grotto-echo');
  await waitForNamedObject(page, scene, 'dialogue-production-portrait-resident:echo');
});

test.describe('PT27 Echo close-floor touch route', () => {
  test.use({ hasTouch: true, viewport: { width: 1180, height: 760 } });
  test('walks around Echo on her real near bank and talks after the previously invisible wall', async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    const scene = 'CrystalGrottoScene';
    await seedSave(page, true);
    await page.goto('/?diagnostics=1');
    await waitForScene(page, 'TitleScene');
    await startScene(page, scene);
    await waitForNamedObject(page, scene, 'supporting-resident:resident:echo');
    // Only normal world taps after this room is opened. The unobstructed floor
    // should be traversable directly at y420, not via a long detour around a tag.
    const ground = async (point: { x: number; y: number }) => {
      await tapWorldPoint(page, scene, point, true);
      await page.waitForFunction(
        ({ scene, point }) => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          const motion = api?.arcadeSpriteMotion(scene, 'world-player-unicorn');
          return (
            !!motion && Math.hypot(motion.x - point.x, motion.y - point.y) < 28 && motion.speed < 5
          );
        },
        { scene, point },
        { timeout: 12_000, polling: 100 },
      );
    };
    await ground({ x: 410, y: 570 });
    // The lower-left floor is covered by the native tablet movement pad.
    // Approach from above it, then cross behind Echo on visible ground.
    await ground({ x: 130, y: 365 });
    await ground({ x: 130, y: 420 });
    await tapWorldPoint(page, scene, { x: 395, y: 420 }, true);
    await page.waitForFunction(
      (scene) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const motion = api?.arcadeSpriteMotion(scene, 'world-player-unicorn');
        return !!motion && motion.x > 220 && motion.x < 310 && Math.abs(motion.y - 420) < 25;
      },
      scene,
      { timeout: 12_000, polling: 50 },
    );
    await page.screenshot({ path: testInfo.outputPath('echo-close-behind.png') });
    await page.waitForFunction(
      (scene) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const motion = api?.arcadeSpriteMotion(scene, 'world-player-unicorn');
        return !!motion && Math.hypot(motion.x - 395, motion.y - 420) < 28 && motion.speed < 5;
      },
      scene,
      { timeout: 12_000, polling: 100 },
    );
    await tapWorldPoint(page, scene, GROTTO_ECHO.position, true);
    await waitForNamedObject(page, scene, 'dialogue-production-portrait-resident:echo');
    expect((await getSnapshot(page)).activeScenes).toContain(scene);
  });
});

for (const shop of ['salon', 'hornsmith'] as const) {
  test(`the ${shop} only saves its own styles and returns to the world`, async ({ page }) => {
    test.setTimeout(90_000);
    const salon = shop === 'salon';
    const scene = salon ? 'RainbowMeadowScene' : 'CrystalGrottoScene';
    await seedSave(page, !salon);
    await page.goto('/?diagnostics=1');
    await waitForScene(page, 'TitleScene');
    await startScene(page, scene);
    await waitForNamedObject(page, scene, 'world-player-unicorn');
    const target = salon ? 'mane-attraction' : 'hornsmith';
    await waitForNamedObject(page, scene, `interaction-direct-zone:interaction:${target}`);
    await setArcadeSpritePosition(
      page,
      scene,
      'world-player-unicorn',
      salon ? 425 : 155,
      salon ? 745 : 334,
    );
    await page.keyboard.press(salon ? 'ArrowUp' : 'e', { delay: 350 });
    if (!salon) {
      const portrait = 'dialogue-production-portrait-hornsmith';
      const speech = await waitForReadySceneSnapshot(page, scene, portrait);
      expect(speech.objects.find((o) => o.name === portrait)?.textureKey).toBe(
        'dialogue-head:painted-hornsmith',
      );
      expect(speech.objects.some((o) => o.name === 'hornsmith-door-open')).toBe(false);
      await page.keyboard.press('Enter', { delay: 350 });
      await waitForNamedObject(page, scene, 'hornsmith-door-open');
      // Restart places the player on the eastern return approach. Moving left
      // merely passes the new north-facing threshold; deliberately tap the
      // painted open workshop and let native navigation walk into it.
      await waitForNamedObject(page, scene, 'interaction-direct-zone:interaction:hornsmith');
      await pointerWorldPoint(page, scene, {
        x: GROTTO_WORKSHOP.position.x,
        y: GROTTO_WORKSHOP.position.y - 60,
      });
    }
    const room = await waitForReadySceneSnapshot(page, 'VillageInteriorScene', 'service-interior');
    const player = room.objects.find((o) => o.name === 'world-player-unicorn');
    expect(room.objects.some((o) => o.visible && o.text === 'Outside')).toBe(false);
    expect(player).toMatchObject({ flipX: true });
    const resident = salon ? 'salon-stylist' : 'hornsmith-artisan';
    const host = room.objects.find((o) => o.name === resident);
    expect(host?.x).toBeLessThan(player?.x ?? 0);
    if (salon) {
      expect(host?.displayHeight).toBeGreaterThan(150);
      const difference = (host?.displayHeight ?? 0) - (player?.displayHeight ?? 0);
      expect(Math.abs(difference)).toBeLessThan(8);
    } else {
      expect(host?.textureKey).toBe('painted-hornsmith');
      expect(host?.displayHeight).toBeLessThan(player?.displayHeight ?? 0);
    }
    await page.keyboard.press('e', { delay: 350 });
    const dialog = page.getByRole('dialog');
    const roomKey = 'VillageInteriorScene';
    const insidePortrait = salon
      ? 'dialogue-production-portrait-resident:rosie'
      : 'dialogue-production-portrait-hornsmith';
    await waitForNamedObject(page, roomKey, 'dialogue-production-panel');
    await waitForNamedObject(page, roomKey, insidePortrait);
    await expect(dialog).toHaveCount(0);
    // Enter defaults to the explicit decline; neither service nor a spend opens.
    await page.keyboard.press('Enter', { delay: 120 });
    await expect(dialog).toHaveCount(0);
    const balance = () =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? '{}').inventory.itemQuantities[
            'item:rainbow-run-sparkle'
          ],
        SAVE_KEY,
      );
    expect(await balance()).toBe(12);
    // The game suppresses interaction for 160 ms after dismissing a modal.
    const afterDismissal = async () => {
      const start = await page.evaluate(() => Date.now());
      await page.waitForFunction((since) => Date.now() - since > 160, start);
    };
    await afterDismissal();
    await page.keyboard.press('e', { delay: 350 });
    await waitForNamedObject(page, roomKey, 'dialogue-production-choice-2');
    await tapObject(page, roomKey, 'dialogue-production-choice-2');
    await expect(dialog).toBeVisible();
    await dialog.getByText('Maybe later').click();
    expect(await balance()).toBe(12);
    await afterDismissal();
    await page.keyboard.press('e', { delay: 350 });
    await waitForNamedObject(page, roomKey, 'dialogue-production-choice-2');
    await page.keyboard.press('2');
    await expect(dialog).toBeVisible();
    if (salon) {
      await dialog.getByText('Try hairstyles').click();
      await waitForScene(page, 'UnicornCreatorScene');
      const creator = (await getSnapshot(page)).scenes.find((s) => s.key === 'UnicornCreatorScene');
      const tabs = creator?.objects
        .filter((o) => o.interactive && o.visible && o.name.startsWith('creator-category-'))
        .map((o) => o.name.slice('creator-category-'.length))
        .sort();
      expect(tabs).toEqual(['mane', 'tail']);
      await page.locator('[data-creator-custom-colour="maneColour"]').fill('#102030');
      await tapObject(page, 'UnicornCreatorScene', 'creator-action-save-changes');
      await waitForScene(page, 'VillageInteriorScene');
    } else {
      const mirror = dialog.getByRole('img', { name: /close-up/ });
      // Compare the magnifier in the browser, without sending pixel buffers through the trace.
      const detail = () =>
        mirror.evaluateHandle((canvas: HTMLCanvasElement) => {
          const c = canvas.getContext('2d');
          if (!c) throw new Error('Missing mirror context');
          return c.getImageData(50, 32, 104, 138).data;
        });
      let last = await detail();
      for (const name of ['Next Enamel', 'Next Bands', 'Next Jewel']) {
        const option = dialog.getByRole('button', { name });
        const box = await option.boundingBox();
        expect(box?.width).toBeGreaterThanOrEqual(44);
        expect(box?.height).toBeGreaterThanOrEqual(44);
        await option.click();
        const next = await detail();
        expect(
          await next.evaluate((pixels, before) => pixels.some((v, i) => v !== before[i]), last),
        ).toBe(true);
        await last.dispose();
        last = next;
      }
      await last.dispose();
      await dialog.getByText('Forge for 5 Shimmers').click();
      await expect(dialog).toHaveCount(0);
      await afterDismissal();
    }
    expect(await balance()).toBe(salon ? 10 : 7);
    const profile = await page.evaluate(
      (key) => JSON.parse(window.localStorage.getItem(key) ?? '{}').profile,
      SAVE_KEY,
    );
    expect(profile.name).toBe('Starlight');
    expect(profile.appearance).toMatchObject({
      bodyColour: 'mint',
      maneColour: salon ? '#102030' : 'aqua',
      hornStyle: 'spiral',
      marking: 'heart',
      accessory: 'bow',
    });
    if (!salon) expect(profile.appearance.hornWork).toBe('111');
    await page.keyboard.press('Escape', { delay: 350 });
    await waitForScene(page, scene);
    if (salon) {
      // The diagnostic helper awaits the requested scene. A named player is redirected
      // immediately, so observe the destination instead of waiting on a transient editor.
      await page.evaluate(() => {
        const game = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__: { startScene(scene: string): void };
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        game.startScene('UnicornCreatorScene');
      });
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      expect((await getSnapshot(page)).activeScenes).not.toContain('UnicornCreatorScene');
      expect(await balance()).toBe(10);
      expect(
        await page.evaluate(
          (key) => JSON.parse(localStorage.getItem(key) ?? '{}').profile.appearance,
          SAVE_KEY,
        ),
      ).toEqual(profile.appearance);
    } else {
      const outside = await waitForReadySceneSnapshot(page, scene, 'hornsmith-door-open');
      expect(outside.objects.find((o) => o.name === 'world-player-unicorn')).toMatchObject(
        GROTTO_WORKSHOP.returnPosition,
      );

      // Re-enter through the real Brook arch without reloading or resetting Phaser's scene data.
      const exit = 'interaction-direct-zone:interaction:grotto-exit';
      await waitForNamedObject(page, scene, exit);
      await tapObject(page, scene, exit);
      const brook = 'CrystalBrookScene';
      await waitForNamedObject(page, brook, 'brook-depth:crystal-grotto-entrance');
      const { x, y } = CRYSTAL_BROOK_GROTTO_THRESHOLD.position;
      await setArcadeSpritePosition(page, brook, 'world-player-unicorn', x, y - 150);
      await page.keyboard.press('ArrowDown', { delay: 450 });
      await waitForReadySceneSnapshot(page, scene, 'hornsmith-door-open');
      // The release may follow the transition by a frame. The player must stay in the
      // Grotto even after residual motion settles, and never reuse the workshop arrival.
      await page.waitForTimeout(700);
      const back = await waitForReadySceneSnapshot(page, scene, 'hornsmith-door-open');
      const rider = back.objects.find((o) => o.name === 'world-player-unicorn');
      expect(rider?.x).toBeCloseTo(CRYSTAL_GROTTO_MAP.playerSpawn.x, 0);
      expect(rider?.y).toBeGreaterThanOrEqual(CRYSTAL_GROTTO_MAP.playerSpawn.y - 5);
    }
  });
}

test('PT03 Hornsmith opens on the first inward push at either side of the real doorway', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const scene = 'CrystalGrottoScene';
  const room = 'VillageInteriorScene';
  await seedSave(page, true);
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await startScene(page, scene);
  await waitForNamedObject(page, scene, 'interaction-direct-zone:interaction:hornsmith');
  await pointerWorldPoint(page, scene, GROTTO_WORKSHOP.position);
  await waitForNamedObject(page, scene, 'dialogue-production-portrait-hornsmith');
  await page.keyboard.press('Enter');
  await waitForNamedObject(page, scene, 'hornsmith-door-open');
  const motion = async (x: number, y: number) => {
    await page.waitForFunction(
      ({ key, x, y }) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const rider = api?.arcadeSpriteMotion(key, 'world-player-unicorn');
        return !!rider && Math.hypot(rider.x - x, rider.y - y) < 27 && rider.speed < 5;
      },
      { key: scene, x, y },
      { timeout: 12000 },
    );
  };
  for (const x of [120, 190]) {
    await pointerWorldPoint(page, scene, { x, y: 350 });
    await motion(x, 350);
    // No backing up, second press, or diagnostic reposition. Walk straight
    // against the painted wall from each side of the former offset circle.
    await page.keyboard.down('ArrowUp');
    try {
      await waitForNamedObject(page, room, 'service-interior');
    } finally {
      await page.keyboard.up('ArrowUp');
    }
    await expect(page.locator('.world-door-transition')).toHaveCount(0);
    await waitForNamedObject(page, room, 'interaction-direct-zone:interaction:service-exit');
    await tapObject(page, room, 'interaction-direct-zone:interaction:service-exit');
    await waitForNamedObject(page, scene, 'hornsmith-door-open');
    await expect(page.locator('.world-door-transition')).toHaveCount(0);
    expect((await getSnapshot(page)).activeScenes).toContain(scene);
  }
});

test.describe('PT03 actual Hornsmith touchscreen contact', () => {
  test.use({ hasTouch: true });
  test('taps the painted opening from both sides without backing away', async ({ page }) => {
    test.setTimeout(90_000);
    const scene = 'CrystalGrottoScene';
    const room = 'VillageInteriorScene';
    await seedSave(page, true);
    await page.goto('/?diagnostics=1');
    await waitForScene(page, 'TitleScene');
    await startScene(page, scene);
    await waitForNamedObject(page, scene, 'interaction-direct-zone:interaction:hornsmith');
    await pointerWorldPoint(page, scene, GROTTO_WORKSHOP.position);
    await waitForNamedObject(page, scene, 'dialogue-production-portrait-hornsmith');
    await page.keyboard.press('Enter');
    await waitForNamedObject(page, scene, 'hornsmith-door-open');
    for (const x of [120, 230]) {
      await pointerWorldPoint(page, scene, { x, y: 350 });
      await page.waitForFunction(
        ({ key, x }) => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          const rider = api?.arcadeSpriteMotion(key, 'world-player-unicorn');
          return !!rider && Math.hypot(rider.x - x, rider.y - 350) < 27 && rider.speed < 5;
        },
        { key: scene, x },
        { timeout: 12000 },
      );
      await pointerWorldPoint(page, scene, { x: GROTTO_WORKSHOP.position.x, y: 198 });
      await waitForNamedObject(page, room, 'service-interior');
      await expect(page.locator('.world-door-transition')).toHaveCount(0);
      await waitForNamedObject(page, room, 'interaction-direct-zone:interaction:service-exit');
      await pointerWorldPoint(page, room, { x: 640, y: 610 });
      await waitForNamedObject(page, scene, 'hornsmith-door-open');
      await expect(page.locator('.world-door-transition')).toHaveCount(0);
    }
  });
});
