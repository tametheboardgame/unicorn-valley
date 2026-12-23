import { expect, test, type Page } from '@playwright/test';

const SAVE_KEY = 'unicorn-valley.save';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
  interactive: boolean;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight: number;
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

function createStoredSave(name: string): Record<string, unknown> {
  const timestamp = '2026-08-26T20:00:00.000Z';
  return {
    schemaVersion: 2,
    createdAt: timestamp,
    lastSavedAt: timestamp,
    profile: {
      name,
      appearance: { bodyColour: 'mint' },
      currentLocationId: 'location:moonflower-cottage-interior',
      unlockedAbilityIds: ['ability:rainbow-jump'],
    },
    inventory: {
      itemQuantities: { 'currency:shimmer': 18 },
      ownedCosmeticIds: ['item:star-hairclip'],
      ownedDecorationIds: [],
      specialItemIds: [],
    },
    relationships: { byCharacterId: {} },
    quests: { byQuestId: {} },
    world: {
      flags: {},
      discoveredZoneIds: ['moonflower-glade'],
      changedObjectIds: [],
      uniqueDiscoveryIds: [],
    },
    home: { ownedFurnitureIds: [], furnitureBySlot: {}, gardenFlags: {} },
    activities: { racesById: {}, miniGameRecords: {} },
    collections: { discoveryIds: [], memoryIds: [] },
  };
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

function visibleTitleText(snapshot: DiagnosticSnapshot): string[] {
  return (
    snapshot.scenes
      .find((scene) => scene.key === 'TitleScene')
      ?.objects.filter((object) => object.visible && object.text !== null)
      .map((object) => object.text as string) ?? []
  );
}

function expectCompactTitleActions(
  snapshot: DiagnosticSnapshot,
  names: readonly string[],
  maxSpan: number,
): void {
  const title = snapshot.scenes.find((scene) => scene.key === 'TitleScene');
  const actions = names.map((name) => {
    const action = title?.objects.find((object) => object.name === name);
    if (!action) throw new Error(`Missing title action ${name}`);
    expect(action.visible && action.interactive, name).toBe(true);
    return action;
  });
  for (let index = 1; index < actions.length; index += 1) {
    const previous = actions[index - 1];
    const next = actions[index];
    const gap = next.y - previous.y - (previous.displayHeight + next.displayHeight) / 2;
    expect(gap, `Space between ${previous.name} and ${next.name}`).toBeGreaterThanOrEqual(8);
  }
  expect(actions[actions.length - 1].y - actions[0].y).toBeLessThan(maxSpan);
}

test('new players get a compact front door without irrelevant returning-player actions', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');

  const snapshot = await getSnapshot(page);
  const visibleText = visibleTitleText(snapshot);
  expect(visibleText).toContain('Welcome to Everhorn');
  expect(visibleText).toContain('New Game');
  expect(visibleText).toContain('Just Games');
  expect(visibleText).toContain('Settings');
  expect(visibleText).not.toContain('Continue');
  expect(visibleText).not.toContain('My Unicorn');
  expectCompactTitleActions(
    snapshot,
    [
      'title-menu-new-game',
      'title-menu-story-house',
      'title-menu-just-games',
      'title-menu-settings',
    ],
    230,
  );

  await tapTitleText(page, 'New Game');
  await waitForScene(page, 'UnicornCreatorScene');
});

test('returning players get the expanded card, one-tap Continue and protected New Game', async ({
  page,
}) => {
  const save = createStoredSave('Starlight');
  await page.addInitScript(
    ({ saveKey, storedSave }) => window.localStorage.setItem(saveKey, JSON.stringify(storedSave)),
    { saveKey: SAVE_KEY, storedSave: save },
  );

  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');

  const snapshot = await getSnapshot(page);
  const visibleText = visibleTitleText(snapshot);
  expect(visibleText).toContain('Welcome back!');
  expect(visibleText).toContain('Moonflower Glade, Unicorn Valley');
  expect(visibleText).toContain('Continue');
  expect(visibleText).toContain('New Game');
  expect(visibleText).toContain('Just Games');
  expect(visibleText).not.toContain('My Unicorn');
  expect(visibleText).toContain('Story House');
  expect(visibleText).toContain('Settings');
  expectCompactTitleActions(
    snapshot,
    [
      'title-menu-continue',
      'title-menu-new-game',
      'title-menu-story-house',
      'title-menu-just-games',
      'title-menu-settings',
    ],
    300,
  );

  await tapTitleText(page, 'Continue');
  await waitForScene(page, 'CottageInteriorScene');
});

test('front-door Settings launches the same canonical SettingsScene as the game', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');

  const before = await getSnapshot(page);
  expect(
    before.scenes
      .find((scene) => scene.key === 'TitleScene')
      ?.objects.some((object) => object.name === 'title-settings-panel'),
  ).toBe(false);

  await tapTitleText(page, 'Settings');
  await waitForScene(page, 'SettingsScene');

  const opened = await getSnapshot(page);
  expect(opened.activeScenes).toContain('SettingsScene');
  expect(opened.activeScenes).not.toContain('TitleScene');
  expect(
    opened.scenes
      .find((scene) => scene.key === 'SettingsScene')
      ?.objects.some((object) => object.name === 'settings-panel'),
  ).toBe(true);

  await page.keyboard.press('Escape');
  await waitForScene(page, 'TitleScene');
  expect((await getSnapshot(page)).activeScenes).not.toContain('SettingsScene');
});

test.describe('phone portrait title controls', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('portrait is a full scenic composition with touch-sized actions and canonical Settings', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto('/?diagnostics=1');
    await waitForScene(page, 'TitleScene');

    const portraitControls = page.locator('[data-title-portrait-controls="true"]');
    await expect(portraitControls).toBeVisible();
    const logo = page.locator('[data-title-portrait-brand="true"]');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('src', /everhorn-logo\.webp$/);

    const newGame = page.locator('[data-title-action="title-menu-new-game"]');
    const storyHouse = page.locator('[data-title-action="title-menu-story-house"]');
    const justGames = page.locator('[data-title-action="title-menu-just-games"]');
    const settings = page.locator('[data-title-action="title-menu-settings"]');
    for (const target of [newGame, storyHouse, justGames, settings]) {
      await expect(target).toBeVisible();
    }
    const [primary, story, games, preferences] = await Promise.all([
      newGame.boundingBox(),
      storyHouse.boundingBox(),
      justGames.boundingBox(),
      settings.boundingBox(),
    ]);
    if (!primary || !story || !games || !preferences) throw new Error('Missing portrait action');
    for (const { height } of [primary, story, games, preferences]) {
      expect(height).toBeGreaterThanOrEqual(58);
    }
    expect(primary.width).toBeGreaterThanOrEqual(240);
    expect(preferences.width).toBeCloseTo(primary.width, 0);
    expect(story.y).toBeCloseTo(games.y, 0);
    expect(story.width).toBeCloseTo(games.width, 0);
    expect(games.x - (story.x + story.width)).toBeGreaterThanOrEqual(8);
    expect(games.x + games.width - story.x).toBeCloseTo(primary.width, 0);

    const controls = await portraitControls.boundingBox();
    expect(controls).not.toBeNull();
    expect(controls?.y ?? 999).toBeLessThanOrEqual(1);
    expect(controls?.height ?? 0).toBeGreaterThanOrEqual(840);
    await expect(page.locator('canvas')).toHaveCSS('pointer-events', 'none');

    await settings.click();
    await waitForScene(page, 'SettingsScene');
    await expect(portraitControls).toBeHidden();
    await expect(page.locator('canvas')).not.toHaveCSS('pointer-events', 'none');

    await page.keyboard.press('Escape');
    await waitForScene(page, 'TitleScene');
    await expect(portraitControls).toBeVisible();

    await newGame.click();
    await waitForScene(page, 'UnicornCreatorScene');
    await expect(portraitControls).toBeHidden();
  });
});
