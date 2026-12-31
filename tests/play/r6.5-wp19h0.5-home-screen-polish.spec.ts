import { expect, type Page, test } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { READER_THEME_STORAGE_KEY } from '../../src/game/storyLibrary/StoryReaderTheme';
import { clickNamedObject } from '../support/browserDiagnostics';

const SAVE_KEY = 'unicorn-valley.save';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
  effectiveVisible: boolean;
  interactive: boolean;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight: number;
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: Array<{
    key: string;
    objects: DiagnosticObject[];
  }>;
}

function createStoredSave(): Record<string, unknown> {
  const timestamp = '2026-09-13T18:00:00.000Z';
  return {
    schemaVersion: 2,
    createdAt: timestamp,
    lastSavedAt: timestamp,
    profile: {
      name: 'Starlight',
      appearance: { bodyColour: 'mint' },
      currentLocationId: 'location:moonflower-glade',
      unlockedAbilityIds: [],
    },
    inventory: {
      itemQuantities: {},
      ownedCosmeticIds: [],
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

async function openTitle(page: Page): Promise<void> {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes('TitleScene') === true;
  });
}

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const api = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!api) throw new Error('Browser diagnostics are unavailable.');
    return api.snapshot();
  });
}

function titleObject(current: DiagnosticSnapshot, name: string): DiagnosticObject | undefined {
  return current.scenes
    .find((scene) => scene.key === 'TitleScene')
    ?.objects.find((object) => object.name === name);
}

function expectNonOverlappingActionStack(
  current: DiagnosticSnapshot,
  names: readonly string[],
): void {
  const actions = names.map((name) => {
    const object = titleObject(current, name);
    expect(object, `${name} exists`).toBeDefined();
    return object as DiagnosticObject;
  });

  for (let index = 1; index < actions.length; index += 1) {
    const previous = actions[index - 1];
    const next = actions[index];
    const minimumCentreGap = (previous.displayHeight + next.displayHeight) / 2;
    expect(
      next.y - previous.y,
      `${previous.name} and ${next.name} do not overlap`,
    ).toBeGreaterThanOrEqual(minimumCentreGap);
  }
}

async function seedReturningSave(page: Page): Promise<void> {
  const save = createStoredSave();
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: SAVE_KEY, value: save },
  );
}

test.describe('R6.5-WP19H0.5 home screen polish', () => {
  test('desktop fresh-player card is compact, generated-only and layered with ambient sparkles', async ({
    page,
  }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.setViewportSize({ width: 1440, height: 900 });
    await openTitle(page);
    await page.waitForFunction(() => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const title = api?.snapshot().scenes.find((scene) => scene.key === 'TitleScene');
      return (
        title?.objects.some((object) => object.name === 'title-generated-logo') === true &&
        title.objects.some((object) => object.name === 'title-generated-sparkles')
      );
    });

    const current = await snapshot(page);
    expect(titleObject(current, 'title-menu-panel')).toBeDefined();
    expect(titleObject(current, 'title-menu-new-game')?.interactive).toBe(true);
    expect(titleObject(current, 'title-menu-story-house')?.interactive).toBe(true);
    expect(titleObject(current, 'title-menu-settings')?.interactive).toBe(true);
    expectNonOverlappingActionStack(current, [
      'title-menu-new-game',
      'title-menu-story-house',
      'title-menu-just-games',
      'title-menu-settings',
    ]);
    expect(titleObject(current, 'title-menu-continue')).toBeUndefined();
    expect(titleObject(current, 'title-menu-my-unicorn')).toBeUndefined();
    expect(titleObject(current, 'title-settings-panel')).toBeUndefined();
    expect(
      current.scenes
        .find((scene) => scene.key === 'TitleScene')
        ?.objects.some((object) => object.name.startsWith('title-art:')),
    ).toBe(false);

    await page.screenshot({
      path: test.info().outputPath('wp19h0.5-home-desktop-fresh.png'),
      fullPage: true,
    });
  });

  test('desktop returning-player card expands only as much as its five actions require', async ({
    page,
  }) => {
    await seedReturningSave(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openTitle(page);

    const current = await snapshot(page);
    expect(titleObject(current, 'title-menu-panel')).toBeDefined();
    expect(titleObject(current, 'title-menu-my-unicorn')).toBeUndefined();
    const actionNames = [
      'title-menu-continue',
      'title-menu-new-game',
      'title-menu-story-house',
      'title-menu-just-games',
      'title-menu-settings',
    ] as const;
    expectNonOverlappingActionStack(current, actionNames);
    for (const name of actionNames) {
      expect(titleObject(current, name)?.interactive, `${name} interactive`).toBe(true);
    }

    const status = titleObject(current, 'title-menu-status');
    const lastAction = titleObject(current, 'title-menu-settings');
    expect((status?.y ?? 0) - (lastAction?.y ?? 0)).toBeGreaterThan(50);

    await page.screenshot({
      path: test.info().outputPath('wp19h0.5-home-desktop-returning.png'),
      fullPage: true,
    });
  });

  test('fresh player can open Story House directly and close back to the title menu', async ({
    page,
  }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await page.setViewportSize({ width: 1440, height: 900 });
    await openTitle(page);

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    const reader = page.locator('.story-reader-overlay');
    await expect(reader).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Story House Library' })).toBeVisible();

    const current = await snapshot(page);
    expect(current.activeScenes).toContain('TitleScene');
    expect(current.activeScenes).not.toContain('MoonflowerGladeScene');
    expect(current.activeScenes).not.toContain('SunbeamVillageScene');
    expect(current.activeScenes).not.toContain('VillageInteriorScene');

    await page.getByRole('button', { name: 'Close Story House Library' }).click();
    await expect(reader).toHaveCount(0);

    const restored = await snapshot(page);
    expect(titleObject(restored, 'title-menu-story-house')?.interactive).toBe(true);
    expect(restored.activeScenes).toContain('TitleScene');
  });

  test.describe('touch portrait', () => {
    test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true });

    test('the shared mute and tablet settings stay in sync across Continue and reload', async ({
      page,
    }) => {
      await seedReturningSave(page);
      await openTitle(page);
      const mute = page.getByRole('button', { name: 'Mute game audio' });
      await expect(mute).toHaveAttribute('aria-pressed', 'false');
      await mute.tap();
      await expect(mute).toHaveAttribute('aria-pressed', 'true');

      await page.locator('[data-title-action="title-menu-settings"]').tap();
      const settings = page.getByRole('dialog', { name: 'Settings' });
      const sound = settings.getByRole('button', { name: 'All sound: Off' });
      await expect(sound).toBeVisible();
      await expect(settings.getByRole('slider', { name: 'All sound level' })).toBeVisible();
      await sound.tap();
      await expect(mute).toHaveAttribute('aria-pressed', 'false');
      await settings.getByRole('button', { name: 'Accessibility', exact: true }).tap();
      await expect(sound).toBeHidden();
      await settings.getByRole('button', { name: 'Reduced motion: Off' }).tap();
      await settings.getByRole('button', { name: 'Done' }).tap();
      await expect(page.locator('.title-portrait-controls')).toHaveAttribute(
        'data-reduced-motion',
        '',
      );

      await page.locator('[data-title-action="title-menu-continue"]').tap();
      await expect
        .poll(async () =>
          (await snapshot(page)).scenes
            .find(({ key }) => key === 'MoonflowerGladeScene')
            ?.objects.some(
              ({ name, text, effectiveVisible }) =>
                name === 'unicorn-name-tag-label' && text === 'Starlight' && effectiveVisible,
            ),
        )
        .toBe(true);
      await mute.tap();
      await page.reload();
      await expect(mute).toHaveAttribute('aria-pressed', 'true');
    });

    test('tablet portrait keeps the scenic art, real logo and intrinsic action card inside safe bounds', async ({
      page,
    }) => {
      await page.addInitScript(() => window.localStorage.clear());
      await openTitle(page);

      const controls = page.locator('[data-title-portrait-controls="true"]');
      const logo = page.locator('[data-title-portrait-brand="true"]');
      const card = controls.locator('.title-portrait-card');
      await expect(controls).toBeVisible();
      await expect(logo).toBeVisible();
      await expect(card).toBeVisible();

      const controlsBounds = await controls.boundingBox();
      const cardBounds = await card.boundingBox();
      expect(controlsBounds).not.toBeNull();
      expect(cardBounds).not.toBeNull();
      expect(controlsBounds?.height ?? 0).toBeGreaterThanOrEqual(1020);
      expect(cardBounds?.width ?? 999).toBeLessThanOrEqual(490);
      expect((cardBounds?.y ?? 0) + (cardBounds?.height ?? 0)).toBeLessThanOrEqual(1024);

      for (const action of [
        'title-menu-new-game',
        'title-menu-story-house',
        'title-menu-settings',
      ]) {
        const button = page.locator(`[data-title-action="${action}"]`);
        const bounds = await button.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(58);
      }

      await page.screenshot({
        path: test.info().outputPath('wp19h0.5-home-tablet-portrait.png'),
        fullPage: true,
      });
    });
  });

  test.describe('touch landscape', () => {
    test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

    test('phone landscape uses the same polished touch composition with 48px actions', async ({
      page,
    }) => {
      await seedReturningSave(page);
      await openTitle(page);

      const controls = page.locator('[data-title-portrait-controls="true"]');
      await expect(controls).toBeVisible();
      const backgroundImage = await controls.evaluate(
        (element) => getComputedStyle(element).backgroundImage,
      );
      expect(backgroundImage).toContain('/assets/title/moonflower-twilight-landscape.webp');

      const card = controls.locator('.title-portrait-card');
      const cardBounds = await card.boundingBox();
      const controlsBounds = await controls.boundingBox();
      expect(cardBounds).not.toBeNull();
      expect(controlsBounds).not.toBeNull();
      const scrollMetrics = await controls.evaluate((element) => ({
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
      }));
      await expect(controls.locator('[data-title-action="title-menu-my-unicorn"]')).toHaveCount(0);
      const cardBottom =
        (cardBounds?.y ?? 0) - (controlsBounds?.y ?? 0) + (cardBounds?.height ?? 0);
      expect(cardBottom).toBeLessThanOrEqual(scrollMetrics.scrollHeight + 1);
      expect(scrollMetrics.scrollHeight).toBeGreaterThanOrEqual(scrollMetrics.clientHeight);

      for (const action of [
        'title-menu-continue',
        'title-menu-new-game',
        'title-menu-story-house',
        'title-menu-just-games',
        'title-menu-settings',
      ]) {
        const button = page.locator(`[data-title-action="${action}"]`);
        await button.scrollIntoViewIfNeeded();
        await expect(button).toBeVisible();
        const bounds = await button.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(48);
      }

      await page.screenshot({
        path: test.info().outputPath('wp19h0.5-home-phone-landscape.png'),
        fullPage: true,
      });
    });
  });

  test.describe('reduced motion', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('touch title removes logo and sparkle animation when reduced motion is requested', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openTitle(page);

      const logo = page.locator('[data-title-portrait-brand="true"]');
      const sparkle = page.locator('.title-portrait-sparkle').first();
      await expect(logo).toBeVisible();
      await expect(sparkle).toBeVisible();
      await expect(logo).toHaveCSS('animation-name', 'none');
      await expect(sparkle).toHaveCSS('animation-name', 'none');
    });
  });
});

test.describe('VALLEY-WP07C Story House reading contracts', () => {
  test.use({ viewport: { width: 800, height: 1280 }, hasTouch: true, reducedMotion: 'reduce' });

  test('dark Classic long-page scrolling uses an isolated document surface', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1204, height: 623 });
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    const overlay = page.locator('.story-reader-overlay');
    const theme = page.getByRole('button', { name: 'Dark mode', exact: true });
    await theme.click();
    await page
      .locator('.story-library-book[data-story-id="the-phoenix-and-the-carpet"]')
      .first()
      .click();
    await page
      .locator('.story-reader-text-switch')
      .getByRole('button', { name: 'Classic', exact: true })
      .click();
    const paper = page.locator('.story-reader-paper');
    await expect(paper).toHaveAttribute('data-story-edition-id', 'full-classic');
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(paper).toHaveAttribute('data-chapter-id', 'chapter-01-page-01');
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(paper).toHaveAttribute('data-chapter-id', 'chapter-01-page-02');
    const scroller = page.locator('.story-reader-scroller');
    const blockCount = await paper.locator('.story-reader-block').count();
    expect(blockCount).toBeGreaterThan(3);

    for (const viewport of [
      { width: 1204, height: 623 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(overlay).toHaveCSS('position', 'relative');
      await expect(page.locator('#game-shell')).toHaveCSS('visibility', 'hidden');
      await expect(scroller).toHaveCSS('contain', 'none');
      await expect(scroller).toHaveCSS('will-change', 'auto');
      await expect(paper).toHaveCSS('background-color', 'rgb(41, 39, 45)');
      await scroller.evaluate((element) => {
        element.scrollTo({ top: 0, behavior: 'instant' });
      });
      const bounds = await scroller.boundingBox();
      if (!bounds) throw new Error('Missing reader scrollport');
      await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      await page.mouse.wheel(0, 400);
      await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await expect(paper).toHaveAttribute('data-chapter-id', 'chapter-01-page-02');
      await expect(paper.locator('.story-reader-block')).toHaveCount(blockCount);
      // Text and paper remain synchronously installed; scrolling doesn't request a new chapter.
      await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
    }
    await theme.click();
    await expect(overlay).toHaveAttribute('data-reader-theme', 'light');
    await expect(overlay).toHaveCSS('position', 'fixed');
    await expect(page.locator('#game-shell')).toHaveCSS('visibility', 'visible');
    await expect(scroller).toHaveCSS('contain', 'none');
    await expect(scroller).toHaveCSS('will-change', 'auto');
    await expect(paper.locator('.story-reader-block')).toHaveCount(blockCount);
    await theme.click();
    await expect(page.locator('#game-shell')).toHaveCSS('visibility', 'hidden');
    await page.getByRole('button', { name: /Close/ }).click();
    await expect(overlay).toHaveCount(0);
    await expect(page.locator('#game-shell')).toHaveCSS('visibility', 'visible');
    await expect.poll(async () => (await snapshot(page)).activeScenes).toContain('TitleScene');

    // The persisted night theme must isolate loading and error states too.
    let releaseFailure = () => {};
    const heldResponse = new Promise<void>((resolve) => {
      releaseFailure = resolve;
    });
    await page.route('**/stories/catalogue.json', async (route) => {
      await heldResponse;
      await route.fulfill({ status: 503, body: 'Unavailable for this test' });
    });
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    try {
      await expect(overlay.getByRole('status')).toBeVisible();
      await expect(page.locator('#game-shell')).toHaveCSS('visibility', 'hidden');
    } finally {
      releaseFailure();
    }
    await expect(overlay.getByRole('alert')).toBeVisible();
    await expect(page.locator('#game-shell')).toHaveCSS('visibility', 'hidden');
    await page.keyboard.press('Escape');
    await expect(overlay).toHaveCount(0);
    await expect(page.locator('#game-shell')).toHaveCSS('visibility', 'visible');
  });

  test('bedtime reader theme persists independently and keeps portrait controls and pages usable', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    const overlay = page.locator('.story-reader-overlay');
    const toggle = page.getByRole('button', { name: 'Dark mode', exact: true });
    const settings = page.getByRole('button', { name: 'Reading settings', exact: true });
    const sizeControl = page.getByRole('button', { name: 'Make text larger' });
    const scroller = page.locator('.story-reader-scroller');
    const shelf = page.getByRole('heading', { name: 'Story House Library', exact: true });
    const card = page.locator('.story-library-book[data-story-id="rapunzel"]');
    const paper = page.locator('.story-reader-paper');
    await expect(shelf).toBeVisible();
    await expect(overlay).toHaveAttribute('data-reader-theme', 'light');
    const initialSave = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
    await toggle.tap();
    await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(initialSave);
    expect(await page.evaluate((key) => localStorage.getItem(key), READER_THEME_STORAGE_KEY)).toBe(
      'dark',
    );
    await card.tap();
    await expect(paper).toHaveAttribute('data-story-edition-id', 'story-house');
    await expect(paper).toHaveAttribute('data-chapter-id', 'garden-bargain');
    await expect(paper).toHaveCSS('background-color', 'rgb(41, 39, 45)');
    await expect(paper.locator('img').first()).toBeVisible();
    await expect
      .poll(() =>
        paper
          .locator('img')
          .first()
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);

    for (const viewport of [
      { width: 320, height: 640 },
      { width: 360, height: 780 },
      { width: 390, height: 844 },
      { width: 412, height: 915 },
      { width: 480, height: 920 },
      { width: 481, height: 920 },
      { width: 800, height: 1280 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      const geometry = () =>
        overlay.evaluate(
          (element, mobile) => {
            const toolbar = element.querySelector('.story-reader-toolbar');
            const scroller = element.querySelector('.story-reader-scroller');
            const article = element.querySelector('.story-reader-paper');
            if (!toolbar || !scroller || !article) return ['Missing reader geometry'];
            const bounds = toolbar.getBoundingClientRect();
            const issues: string[] = [];
            for (const button of toolbar.querySelectorAll('button')) {
              if (!button.getClientRects().length) continue;
              const rect = button.getBoundingClientRect();
              if (
                rect.left < bounds.left - 1 ||
                rect.right > bounds.right + 1 ||
                rect.top < bounds.top - 1 ||
                rect.bottom > bounds.bottom + 1 ||
                (mobile && (rect.width < 43.9 || rect.height < 43.9))
              ) {
                issues.push(button.textContent ?? '');
              }
            }
            for (const node of [element, toolbar, scroller, article]) {
              if (node.scrollWidth > node.clientWidth + 2) issues.push(node.className);
            }
            const paperBounds = article.getBoundingClientRect();
            for (const image of article.querySelectorAll('img')) {
              const rect = image.getBoundingClientRect();
              if (rect.left < paperBounds.left - 1 || rect.right > paperBounds.right + 1) {
                issues.push(image.alt);
              }
            }
            return issues;
          },
          viewport.width <= 700 || (viewport.width <= 1000 && viewport.height > viewport.width),
        );
      await expect.poll(geometry).toEqual([]);
      if (viewport.width <= 480 && viewport.height > viewport.width) {
        await expect(settings).toBeVisible();
        await expect(toggle).toBeVisible();
        await expect(settings).toHaveAttribute('aria-expanded', 'false');
        await expect(sizeControl).toBeHidden();
        const collapsedHeight = await scroller.evaluate((el) => el.clientHeight);
        await settings.tap();
        await expect(settings).toHaveAttribute('aria-expanded', 'true');
        await expect(sizeControl).toBeVisible();
        await expect.poll(geometry).toEqual([]);
        expect(await scroller.evaluate((el) => el.clientHeight)).toBeLessThan(collapsedHeight - 35);
        // Space must activate the focused disclosure natively, not hit the game below.
        await settings.focus();
        await page.keyboard.press('Space');
        await expect(settings).toHaveAttribute('aria-expanded', 'false');
        await expect(sizeControl).toBeHidden();
        await expect(paper).toHaveAttribute('data-chapter-id', 'garden-bargain');
        await expect.poll(() => scroller.evaluate((el) => el.clientHeight)).toBe(collapsedHeight);
      } else {
        await expect(settings).toBeHidden();
        await expect(sizeControl).toBeVisible();
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(settings).toBeVisible();
    await expect(settings).toHaveAttribute('aria-expanded', 'false');
    const toolbarHeight = () =>
      page.locator('.story-reader-toolbar').evaluate((el) => el.clientHeight);
    const compactToolbarHeight = await toolbarHeight();

    // Deliberately hold a real page request to ensure the loading surface stays dark.
    let release!: () => void;
    const ready = new Promise<void>((resolve) => {
      release = resolve;
    });
    const routePattern = '**/stories/rapunzel/chapters/02.md';
    await page.route(routePattern, async (route) => {
      await ready;
      await route.continue();
    });
    try {
      await page.getByRole('button', { name: 'Next page' }).tap();
      await expect(page.locator('.story-reader-status-card')).toBeVisible();
      await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
      await expect(page.locator('.story-reader-status-card')).toHaveCSS(
        'background-color',
        'rgb(34, 35, 44)',
      );
    } finally {
      release();
    }
    await expect(paper).toHaveAttribute('data-chapter-id', 'tower-songs');
    await page.unroute(routePattern);
    await expect(settings).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(toolbarHeight).toBe(compactToolbarHeight);
    // Expanding on a partly scrolled picture-book page preserves that page and
    // the same content-relative scroll location.
    const oldScroll = await scroller.evaluate((el) => {
      el.scrollTo({ top: Math.min(120, el.scrollHeight - el.clientHeight), behavior: 'instant' });
      return el.scrollTop;
    });
    await settings.tap();
    await expect(settings).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBe(oldScroll);
    await sizeControl.tap();
    await page.getByRole('button', { name: 'Increase line spacing' }).tap();
    await expect(paper).toHaveAttribute('data-chapter-id', 'tower-songs');
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(overlay).toHaveAttribute('data-reader-theme', 'light');
    await page.keyboard.press('Enter');
    await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
    await page
      .locator('.story-reader-illustration-switch')
      .getByRole('button', { name: 'Historic + Modern', exact: true })
      .tap();
    await expect(paper).toHaveAttribute('data-story-illustration-set-id', 'historic-companion');
    await expect(settings).toHaveAttribute('aria-expanded', 'true');
    await expect(paper).toHaveAttribute('data-chapter-id', 'tower-songs');
    await page
      .locator('.story-reader-text-switch')
      .getByRole('button', { name: 'Classic', exact: true })
      .tap();
    await expect(paper).toHaveAttribute('data-story-edition-id', 'full-classic');
    await expect(settings).toHaveAttribute('aria-expanded', 'true');
    await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
    const expandedToolbarHeight = await toolbarHeight();
    await page.getByRole('button', { name: 'Next page' }).tap();
    await expect(paper).toHaveAttribute('data-chapter-id', 'page-02');
    await expect(settings).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(toolbarHeight).toBe(expandedToolbarHeight);

    await page.getByRole('button', { name: 'Library' }).tap();
    await expect(shelf).toBeVisible();
    await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
    await card.tap();
    await expect(paper).toHaveAttribute('data-chapter-id', 'page-02');
    await expect(paper).toHaveAttribute('data-story-edition-id', 'full-classic');
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    await expect(shelf).toBeVisible();
    await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Close Story House Library' }).tap();
    await expect(overlay).toHaveCount(0);
    expect((await snapshot(page)).activeScenes).toContain('TitleScene');
  });

  test('all Story House shelf cards keep wrapped descriptions clear of reading progress', async ({
    page,
  }) => {
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    await expect(
      page.getByRole('heading', { name: 'Story House Library', exact: true }),
    ).toBeVisible();
    const cards = page.locator('.story-library-book');
    expect(await cards.count()).toBeGreaterThan(0);
    for (const viewport of [
      { width: 320, height: 640 },
      { width: 390, height: 844 },
      { width: 700, height: 900 },
      { width: 800, height: 1280 },
    ]) {
      await page.setViewportSize(viewport);
      const violations = () =>
        cards.evaluateAll((items) =>
          items.flatMap((card) => {
            const description = card.querySelector('.story-library-description');
            const meta = card.querySelector('.story-library-meta');
            if (!description || !meta) return [card.getAttribute('data-story-id')];
            const d = description.getBoundingClientRect();
            const m = meta.getBoundingClientRect();
            const c = card.getBoundingClientRect();
            return d.bottom > m.top + 1 || m.bottom > c.bottom + 1
              ? [card.getAttribute('data-story-id')]
              : [];
          }),
        );
      await expect.poll(violations).toEqual([]);
    }
  });

  test('classic prose uses page numbers without repeated continuation headings', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const story = 'the-emperors-new-clothes';
    const paper = page.locator('.story-reader-paper');
    const openBook = async (id: string) => {
      await openTitle(page);
      await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
      await page.locator(`.story-library-book[data-story-id="${id}"]`).first().tap();
      await expect(paper).toBeVisible();
      if ((await paper.getAttribute('data-story-edition-id')) !== 'full-classic') {
        await page
          .locator('.story-reader-text-switch')
          .getByRole('button', { name: 'Classic', exact: true })
          .tap();
      }
      await expect(paper).toHaveAttribute('data-story-edition-id', 'full-classic');
    };
    await openBook(story);
    await expect(paper.locator('.story-reader-chapter-heading h1')).toHaveCount(1);
    await page.getByRole('button', { name: 'Next page' }).tap();
    await expect(paper).toHaveAttribute('data-chapter-id', 'page-02');
    await expect(paper.locator('.story-reader-chapter-heading')).toHaveCount(0);
    await expect(paper.locator('[data-story-block-id="p02-b01"]')).toBeVisible();
    await expect(page.locator('.story-reader-title-wrap')).toContainText('Page 2 of 8');
    await openBook(story);
    await expect(paper).toHaveAttribute('data-chapter-id', 'page-02');
    await expect(paper.locator('.story-reader-chapter-heading')).toHaveCount(0);
    await page.getByRole('button', { name: '← Library' }).tap();
    await page
      .locator('.story-library-book[data-story-id="alices-adventures-in-wonderland"]')
      .first()
      .tap();
    await page
      .locator('.story-reader-text-switch')
      .getByRole('button', { name: 'Classic', exact: true })
      .tap();
    await expect(paper).toHaveAttribute('data-chapter-id', 'chapter-01-page-01');
    await expect(paper.locator('.story-reader-chapter-heading h1')).toHaveCount(1);
    await page.getByRole('button', { name: 'Next page' }).tap();
    await expect(paper).toHaveAttribute('data-chapter-id', 'chapter-01-page-02');
    await expect(paper.locator('.story-reader-chapter-heading')).toHaveCount(0);
    await expect(paper.locator('[data-story-block-id]').first()).toBeVisible();
  });

  test('historic companion art switches without changing a picture-book page or prose', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    await page
      .locator('.story-library-book[data-story-id="goldilocks-and-the-three-bears"]')
      .first()
      .tap();
    const paper = page.locator('.story-reader-paper');
    await expect(paper).toHaveAttribute('data-story-illustration-set-id', 'modern');
    for (let i = 0; i < 4; i++) {
      await page.getByRole('button', { name: 'Next page' }).tap();
      await expect(page.locator('.story-reader-title-wrap')).toContainText(`Page ${i + 2} of 5`);
    }
    await expect(paper).toHaveAttribute('data-chapter-id', 'making-it-right');
    const pageCopy = paper.locator('.story-reader-picture-copy');
    const before = await pageCopy.textContent();
    await page.getByRole('button', { name: 'Historic + Modern', exact: true }).tap();
    await expect(paper).toHaveAttribute('data-story-illustration-set-id', 'historic-companion');
    await expect(paper).toHaveAttribute('data-chapter-id', 'making-it-right');
    await expect(pageCopy).toHaveText(before ?? '');
    await expect(paper.locator('img')).toHaveCount(1);
    const oldArt = paper.locator('img[src$="/pyle-frontispiece.webp"]');
    await expect(oldArt).toBeVisible();
    await expect
      .poll(() => oldArt.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
    await page.getByRole('button', { name: '← Previous page' }).tap();
    await expect(paper).toHaveAttribute('data-chapter-id', 'three-beds');
    await expect(paper.locator('img')).toHaveCount(1);
    await expect(paper.locator('img[src*="/generated/"]')).toBeVisible();
  });

  // Each bookmark scenario owns a fresh browser context. Shared helpers only
  // drive the actual reader UI, measure its reading line, and read persisted progress.
  const createAliceReaderHarness = (page: Page) => {
    const story = 'alices-adventures-in-wonderland';
    const classicKey = `${story}::edition::full-classic`;
    const paper = page.locator('.story-reader-paper');
    const shelf = page.getByRole('heading', { name: 'Story House Library', exact: true });
    const enter = async () => {
      await openTitle(page);
      await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
      await expect(shelf).toBeVisible();
      await page.locator(`.story-library-book[data-story-id="${story}"]`).first().tap();
      await expect(paper).toBeVisible();
    };
    const anchor = () =>
      page.locator('.story-reader-scroller').evaluate((scroller) => {
        const blocks = Array.from(scroller.querySelectorAll<HTMLElement>('.story-reader-block'));
        const line =
          scroller.getBoundingClientRect().top + Math.min(scroller.clientHeight * 0.36, 240);
        let selected = blocks[0];
        for (const block of blocks) {
          if (block.getBoundingClientRect().top > line) break;
          selected = block;
        }
        return selected?.dataset.storyBlockId;
      });
    const scrollToBlock = async (id: string) => {
      await page.locator('.story-reader-scroller').evaluate(async (scroller, blockId) => {
        // The newly selected edition can still be laying out its fonts and the reader's
        // restore frames. Measure the actual stable reading line before moving to a block.
        await document.fonts.ready;
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
        );
        const target = scroller.querySelector<HTMLElement>(`[data-story-block-id="${blockId}"]`);
        if (!target) throw new Error(`Missing story block ${blockId}`);
        const rect = target.getBoundingClientRect();
        const top =
          scroller.scrollTop +
          rect.top -
          scroller.getBoundingClientRect().top +
          rect.height * 0.4 -
          Math.min(scroller.clientHeight * 0.36, 240);
        scroller.scrollTo({ top, behavior: 'instant' });
      }, id);
      await expect.poll(anchor).toBe(id);
    };
    const savedBlock = (key: string) =>
      page.evaluate(
        ({ storage, edition }) => {
          const raw = localStorage.getItem(storage);
          return raw ? JSON.parse(raw).storyReading?.byStoryId?.[edition]?.blockId : null;
        },
        { storage: SAVE_KEY, edition: key },
      );
    return { story, classicKey, paper, shelf, enter, anchor, scrollToBlock, savedBlock };
  };

  test('Modern edition bookmark survives backgrounding, text resizing, orientation and visible controls', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const { story, paper, enter, anchor, scrollToBlock, savedBlock } =
      createAliceReaderHarness(page);
    await enter();
    await expect(paper).toHaveAttribute('data-story-edition-id', 'story-house');
    // Do not change the authored block ID or show the chapter title twice.
    await expect(
      paper.getByRole('heading', { name: 'Down the Rabbit-Hole', exact: true }),
    ).toHaveCount(1);
    await expect(paper.locator('[data-story-block-id="the-long-fall"]')).toBeVisible();
    await scrollToBlock('the-long-fall');
    await expect.poll(() => savedBlock(story)).toBe('the-long-fall');
    // A backgrounded Android tab may later be discarded without pagehide. Test
    // the hidden lifecycle event before the normal 300 ms scroll timer can run.
    await page.locator('.story-reader-scroller').evaluate((scroller) => {
      const block = scroller.querySelector<HTMLElement>(
        '[data-story-block-id="a-rabbit-with-a-watch"]',
      )!;
      const rect = block.getBoundingClientRect();
      const top =
        scroller.scrollTop +
        rect.top -
        scroller.getBoundingClientRect().top +
        rect.height * 0.4 -
        Math.min(scroller.clientHeight * 0.36, 240);
      scroller.scrollTo({ top, behavior: 'instant' });
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(await savedBlock(story)).toBe('a-rabbit-with-a-watch');
    await page.evaluate(() => {
      Reflect.deleteProperty(document, 'visibilityState');
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await scrollToBlock('the-long-fall');
    await expect.poll(() => savedBlock(story)).toBe('the-long-fall');
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Make text larger' }).tap();
    await expect.poll(anchor).toBe('the-long-fall');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(anchor).toBe('the-long-fall');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(anchor).toBe('the-long-fall');
    const readingSettings = page.getByRole('button', { name: 'Reading settings', exact: true });
    await expect(readingSettings).toHaveAttribute('aria-expanded', 'false');
    await readingSettings.tap();
    await expect(readingSettings).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(anchor).toBe('the-long-fall');
    await readingSettings.tap();
    await expect(readingSettings).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(anchor).toBe('the-long-fall');
    const clipped = await page.locator('.story-reader-toolbar').evaluate((toolbar) => {
      const bounds = toolbar.getBoundingClientRect();
      return Array.from(toolbar.querySelectorAll('button'))
        .filter((button) => {
          if (!button.getClientRects().length) return false;
          const rect = button.getBoundingClientRect();
          return (
            rect.left < bounds.left ||
            rect.right > bounds.right ||
            rect.top < bounds.top ||
            rect.bottom > bounds.bottom
          );
        })
        .map((button) => button.getAttribute('aria-label') ?? button.textContent);
    });
    expect(clipped).toEqual([]);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(anchor).toBe('the-long-fall');
  });

  test('Classic edition bookmark survives delayed art reload and remains isolated from Modern progress', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const { story, classicKey, paper, shelf, enter, anchor, scrollToBlock, savedBlock } =
      createAliceReaderHarness(page);
    // Independently recreate the real Modern reading position and text-size setting
    // used by the orientation scenario; no injected/fabricated progress and no
    // dependency on another test's context, browser storage, or execution order.
    await enter();
    await expect(paper).toHaveAttribute('data-story-edition-id', 'story-house');
    await scrollToBlock('the-long-fall');
    await expect.poll(() => savedBlock(story)).toBe('the-long-fall');
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Make text larger' }).tap();
    await expect.poll(anchor).toBe('the-long-fall');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(anchor).toBe('the-long-fall');
    await page
      .locator('.story-reader-text-switch')
      .getByRole('button', { name: 'Classic', exact: true })
      .tap();
    await expect(paper).toHaveAttribute('data-story-edition-id', 'full-classic');
    await scrollToBlock('ch01-p01-b04');
    await expect.poll(() => savedBlock(classicKey)).toBe('ch01-p01-b04');
    await page.getByRole('button', { name: 'Make text smaller' }).tap();
    await page.getByRole('button', { name: 'Reduce line spacing' }).tap();
    await expect.poll(anchor).toBe('ch01-p01-b04');
    // Hold the illustration above the saved reading line during a real reload.
    // Its eventual decode must not push the visible text to an earlier block.
    const whiteRabbitRoute = '**/alices-adventures-in-wonderland/illustrations/white-rabbit.webp';
    let releaseIllustration!: () => void;
    const illustrationReady = new Promise<void>((resolve) => {
      releaseIllustration = resolve;
    });
    await page.route(whiteRabbitRoute, async (route) => {
      await illustrationReady;
      await route.continue();
    });
    const whiteRabbit = paper.locator('img[src$="/illustrations/white-rabbit.webp"]');
    try {
      await enter(); // real reload, no fabricated progress
      await expect(paper).toHaveAttribute('data-story-edition-id', 'full-classic');
      await expect.poll(anchor).toBe('ch01-p01-b04');
      expect(await whiteRabbit.evaluate((image: HTMLImageElement) => image.complete)).toBe(false);
    } finally {
      releaseIllustration();
    }
    await expect
      .poll(() => whiteRabbit.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
    await expect.poll(anchor).toBe('ch01-p01-b04');
    expect(await savedBlock(classicKey)).toBe('ch01-p01-b04');
    await page.unroute(whiteRabbitRoute);
    await page
      .locator('.story-reader-text-switch')
      .getByRole('button', { name: 'Modern', exact: true })
      .tap();
    await expect(paper).toHaveAttribute('data-story-edition-id', 'story-house');
    await expect.poll(anchor).toBe('the-long-fall');
    expect(await savedBlock(classicKey)).toBe('ch01-p01-b04');
    await page
      .locator('.story-reader-text-switch')
      .getByRole('button', { name: 'Classic', exact: true })
      .tap();
    await expect(paper).toHaveAttribute('data-story-edition-id', 'full-classic');
    for (const chapter of ['chapter-01-page-02', 'chapter-01-page-03', 'chapter-01-page-04']) {
      await page.getByRole('button', { name: /Next page/ }).tap();
      await expect(paper).toHaveAttribute('data-chapter-id', chapter);
    }
    // The original typographic star breaks are real dividers, not empty text.
    await expect(paper.locator('.story-reader-block hr')).toHaveCount(3);
    await page.getByRole('button', { name: 'Library' }).tap();
    await expect(shelf).toBeVisible();
    await page.getByRole('button', { name: 'Close Story House Library' }).tap();
    await expect(page.locator('.story-reader-overlay')).toHaveCount(0);
    expect((await snapshot(page)).activeScenes).toContain('TitleScene');
  });

  test('picture-book page progress survives immediate reload and remains separate from Adventure', async ({
    page,
  }) => {
    await openTitle(page);
    const disposable = createDefaultSave();
    disposable.profile.name = 'Story House test reader';
    await page.evaluate(
      ({ storage, save }) => localStorage.setItem(storage, JSON.stringify(save)),
      { storage: SAVE_KEY, save: disposable },
    );
    await openTitle(page);
    const adventure = () =>
      page.evaluate((key) => {
        const raw = localStorage.getItem(key);
        if (!raw) throw new Error('Missing disposable Adventure save');
        const parsed = JSON.parse(raw);
        delete parsed.storyReading;
        delete parsed.lastSavedAt;
        return parsed;
      }, SAVE_KEY);
    const before = await adventure();
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    await page.locator('.story-library-book[data-story-id="the-duck-bread-baker"]').first().tap();
    const label = page.locator('.story-reader-title-wrap span');
    await expect(label).toHaveText('Page 1 of 41');
    await page.getByRole('button', { name: /Next page/ }).tap();
    await expect(label).toHaveText('Page 2 of 41');
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    await page.locator('.story-library-book[data-story-id="the-duck-bread-baker"]').first().tap();
    await expect(label).toHaveText('Page 2 of 41');
    await page.getByRole('button', { name: /Previous page/ }).tap();
    await expect(label).toHaveText('Page 1 of 41');
    await page.getByRole('button', { name: 'Library' }).tap();
    await expect(
      page.getByRole('heading', { name: 'Story House Library', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close Story House Library' }).tap();
    await expect(page.locator('.story-reader-overlay')).toHaveCount(0);
    expect((await snapshot(page)).activeScenes).toContain('TitleScene');
    expect(await adventure()).toEqual(before);
  });
});
