import { expect, test } from '@playwright/test';
import { startScene, waitForNamedObject } from '../support/browserDiagnostics';

interface BrowserDiagnosticsApi {
  snapshot(): {
    activeScenes: string[];
    health: {
      heartbeatAgeMs: number;
      lastError: { detail: string } | null;
      rendererContextLost: boolean;
    };
  };
}

test('WP18G browser hardening keeps the game surface contained and healthy', async ({ page }) => {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
  await expect(page.locator('canvas')).toBeVisible();

  const state = await page.evaluate(() => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (!canvas) {
      throw new Error('Game canvas is unavailable.');
    }
    const viewportMeta =
      document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '';
    const snapshot = diagnostics.snapshot();
    return {
      viewportMeta,
      touchAction: getComputedStyle(canvas).touchAction,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      width: window.innerWidth,
      height: window.innerHeight,
      heartbeatAgeMs: snapshot.health.heartbeatAgeMs,
      lastError: snapshot.health.lastError?.detail ?? null,
      rendererContextLost: snapshot.health.rendererContextLost,
      activeScenes: snapshot.activeScenes,
    };
  });

  expect(state.viewportMeta).toContain('viewport-fit=cover');
  expect(state.touchAction).toBe('none');
  expect(state.scrollWidth).toBeLessThanOrEqual(state.width);
  expect(state.scrollHeight).toBeLessThanOrEqual(state.height);
  expect(state.heartbeatAgeMs).toBeLessThan(2_000);
  expect(state.lastError).toBeNull();
  expect(state.rendererContextLost).toBe(false);
  expect(state.activeScenes.length).toBeGreaterThan(0);
});

test('global fullscreen and mute stay independent across scenes', async ({ page, browserName }) => {
  await page.goto('/?scene=woods&diagnostics=1');
  await waitForNamedObject(page, 'WhisperingWoodsScene', 'world-player-unicorn');
  const mute = page.locator('.global-mute-button');
  const fullscreen = page.getByRole('button', { name: 'Fullscreen', exact: true });
  await expect(mute).toBeVisible();

  const supported = await page.evaluate(
    () =>
      document.fullscreenEnabled &&
      typeof document.documentElement.requestFullscreen === 'function' &&
      typeof document.exitFullscreen === 'function',
  );
  if (!supported) {
    await expect(page.locator('.global-fullscreen-button')).toBeHidden();
    return;
  }

  await expect(fullscreen).toBeVisible();
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  const fullscreenBounds = await fullscreen.boundingBox();
  const muteBounds = await mute.boundingBox();
  if (!fullscreenBounds || !muteBounds) throw new Error('Missing global control bounds.');
  expect(fullscreenBounds.width).toBeGreaterThanOrEqual(48);
  expect(fullscreenBounds.height).toBeGreaterThanOrEqual(48);
  expect(fullscreenBounds.x + fullscreenBounds.width).toBeLessThan(muteBounds.x);
  expect(fullscreenBounds.y).toBeCloseTo(muteBounds.y, 0);

  // Chromium supports native fullscreen in the hosted headless test environment.
  // The other compatibility profiles verify visibility and safe control placement.
  if (browserName !== 'chromium') return;

  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await fullscreen.click();
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'true');
  await expect(fullscreen).toHaveAttribute('title', 'Exit fullscreen');
  await expect(fullscreen).not.toBeFocused();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement))
    .toBe(true);
  await startScene(page, 'RainbowMeadowScene');
  await waitForNamedObject(page, 'RainbowMeadowScene', 'world-player-unicorn');
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'true');
  await expect(mute).toHaveAttribute('aria-pressed', 'true');

  await page.evaluate(() => document.exitFullscreen());
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  await fullscreen.press('Enter');
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'true');
  await fullscreen.press('Space');
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
});

test('fullscreen unavailable leaves the existing mute control usable', async ({
  page,
  hasTouch,
  browserName,
}) => {
  // Headless WebKit can block inside native pause() with the menu soundtrack loaded.
  // This fallback contract exercises real button input and persisted mute, not media decoding.
  if (browserName === 'webkit') await page.route('**/audio/**', (route) => route.abort());
  await page.addInitScript(() => {
    if (document.fullscreenEnabled) {
      Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: false });
    }
  });
  // The controls are global. Use the normal title screen to isolate them from Woods rendering.
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-new-game');
  const mute = page.locator('.global-mute-button');
  await expect(mute).toBeVisible();
  await expect(page.locator('.global-fullscreen-button')).toBeHidden();
  const activate = () => (hasTouch ? mute.tap() : mute.click());
  await activate();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  const savedMute = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem('unicorn-valley:audio-settings:v1') ?? '{}').muted,
    );
  await expect.poll(savedMute).toBe(true);
  await activate();
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(savedMute).toBe(false);
});
