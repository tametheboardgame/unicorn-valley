import { expect, test, type Page } from '@playwright/test';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
  effectiveVisible: boolean;
  interactive: boolean;
  x: number;
  y: number;
  boundsY: number;
  boundsWidth: number;
  boundsHeight: number;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface BrowserDiagnosticsApi {
  snapshot(): {
    activeScenes: string[];
    scenes: DiagnosticScene[];
  };
  startScene(sceneKey: string, data?: object): void;
}

async function diagnostics(page: Page): Promise<void> {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
}

async function startScene(page: Page, sceneKey: string, data?: object): Promise<void> {
  await page.evaluate(
    ({ key, sceneData }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!api) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      api.startScene(key, sceneData);
    },
    { key: sceneKey, sceneData: data },
  );
  await page.waitForFunction((key) => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes(key) === true;
  }, sceneKey);
}

async function snapshot(page: Page): Promise<ReturnType<BrowserDiagnosticsApi['snapshot']>> {
  return page.evaluate(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!api) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return api.snapshot();
  });
}

function sceneFrom(
  current: ReturnType<BrowserDiagnosticsApi['snapshot']>,
  key: string,
): DiagnosticScene {
  const scene = current.scenes.find((candidate) => candidate.key === key);
  if (!scene) {
    throw new Error(`Missing diagnostic scene ${key}.`);
  }
  return scene;
}

test.describe('R6.5-WP19F UI consistency', () => {
  test('Bag category and close controls retain at least 40 CSS-pixel touch bounds at 1024x768', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await diagnostics(page);
    await startScene(page, 'InventoryScene', { returnScene: 'TitleScene', initialTab: 'items' });

    const current = await snapshot(page);
    const bag = sceneFrom(current, 'InventoryScene');
    const canvas = await page.locator('canvas').boundingBox();
    expect(canvas).not.toBeNull();
    if (!canvas) return;

    const scaleX = canvas.width / 1280;
    const scaleY = canvas.height / 720;
    const controls = [
      bag.objects.find((object) => object.name === 'bag-close-button'),
      ...bag.objects.filter((object) => object.name.startsWith('bag-pocket:')),
    ];
    expect(controls.every(Boolean)).toBe(true);
    expect(controls.length).toBeGreaterThanOrEqual(5);

    for (const control of controls) {
      if (!control) continue;
      expect(control.interactive, `${control.name} interactive`).toBe(true);
      expect(control.boundsWidth * scaleX, `${control.name} CSS width`).toBeGreaterThanOrEqual(40);
      expect(control.boundsHeight * scaleY, `${control.name} CSS height`).toBeGreaterThanOrEqual(
        40,
      );
    }

    await page.screenshot({
      path: test.info().outputPath('wp19f-bag-touch-targets-1024x768.png'),
      fullPage: true,
    });
  });

  test('Hollow Tree Nook is named once in the shared location HUD', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await diagnostics(page);
    await startScene(page, 'HollowTreeNookScene');

    const hudLabels = new Set([
      'exploration-hud-overlay-location-label',
      'exploration-location-title',
    ]);
    await expect
      .poll(async () => {
        const current = await snapshot(page);
        return current.scenes
          .filter(({ key }) => current.activeScenes.includes(key))
          .flatMap(({ objects }) => objects)
          .filter(({ text, effectiveVisible }) => effectiveVisible && text === 'Hollow Tree Nook')
          .map(({ name, boundsY, boundsHeight }) => ({
            sharedHud: hudLabels.has(name),
            inTopBar: boundsY >= 0 && boundsY + boundsHeight < 110,
          }));
      })
      .toEqual([{ sharedHud: true, inTopBar: true }]);

    await page.screenshot({
      path: test.info().outputPath('wp19f-hollow-tree-nook-title-hud.png'),
      fullPage: true,
    });
  });

  test('Whispering Woods does not stack retired discovery banners over contextual feedback', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.addInitScript(() => window.localStorage.clear());
    await diagnostics(page);
    await startScene(page, 'WhisperingWoodsScene');
    await page.waitForTimeout(350);

    const woods = sceneFrom(await snapshot(page), 'WhisperingWoodsScene');
    const visibleFeedback = woods.objects.filter(
      (object) =>
        object.effectiveVisible &&
        (object.name.startsWith('world-feedback-') || object.name === 'whispering-woods-feedback'),
    );
    const retiredDiscovery = woods.objects.filter(
      (object) =>
        object.effectiveVisible &&
        Boolean(object.text?.match(/New place discovered|New discovery|Discovered:|Collected:/i)),
    );

    expect(retiredDiscovery).toHaveLength(0);
    expect(visibleFeedback.length).toBeLessThanOrEqual(1);

    await page.screenshot({
      path: test.info().outputPath('wp19f-whispering-woods-feedback.png'),
      fullPage: true,
    });
  });

  test('landscape title has no retired procedural fallback and keeps the live menu usable on image failure', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.route('**/assets/title/moonflower-twilight-*.webp', async (route) => route.abort());
    await diagnostics(page);
    await page.waitForFunction(() =>
      document.querySelector(
        'link[rel="preload"][href$="/assets/title/moonflower-twilight-landscape.webp"]',
      ),
    );

    await expect(
      page.locator('link[rel="preload"][href$="/assets/title/moonflower-twilight-landscape.webp"]'),
    ).toHaveCount(1);
    await expect(
      page.locator('link[rel="preload"][href$="/assets/title/moonflower-twilight-portrait.webp"]'),
    ).toHaveCount(0);

    const title = sceneFrom(await snapshot(page), 'TitleScene');
    expect(title.objects.some((object) => object.name.startsWith('title-art:'))).toBe(false);
    expect(
      title.objects.some((object) => object.name === 'title-menu-new-game' && object.interactive),
    ).toBe(true);
    expect(
      title.objects.some((object) => object.name === 'title-menu-settings' && object.interactive),
    ).toBe(true);
  });

  test.describe('phone portrait title artwork selection', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('portrait presentation selects only the portrait derivative and keeps live controls above it', async ({
      page,
    }) => {
      await page.route('**/assets/title/moonflower-twilight-*.webp', async (route) =>
        route.abort(),
      );
      await diagnostics(page);
      await page.waitForFunction(() =>
        document.querySelector(
          'link[rel="preload"][href$="/assets/title/moonflower-twilight-portrait.webp"]',
        ),
      );

      await expect(
        page.locator(
          'link[rel="preload"][href$="/assets/title/moonflower-twilight-portrait.webp"]',
        ),
      ).toHaveCount(1);
      await expect(
        page.locator(
          'link[rel="preload"][href$="/assets/title/moonflower-twilight-landscape.webp"]',
        ),
      ).toHaveCount(0);

      const controls = page.locator('[data-title-portrait-controls="true"]');
      await expect(controls).toBeVisible();
      const backgroundImage = await controls.evaluate(
        (element) => getComputedStyle(element).backgroundImage,
      );
      expect(backgroundImage).toContain('/assets/title/moonflower-twilight-portrait.webp');
      await expect(page.locator('[data-title-action="title-menu-new-game"]')).toBeVisible();
      await expect(page.locator('[data-title-action="title-menu-settings"]')).toBeVisible();
    });
  });
});
