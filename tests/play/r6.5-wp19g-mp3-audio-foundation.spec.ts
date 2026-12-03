import { expect, test, type Page } from '@playwright/test';
import { clickNamedObject } from '../support/browserDiagnostics';

interface DiagnosticObjectSnapshot {
  name: string;
  text: string | null;
  x: number;
  y: number;
  displayHeight: number;
  visible: boolean;
  interactive: boolean;
}

interface DiagnosticSceneSnapshot {
  key: string;
  objects: DiagnosticObjectSnapshot[];
}

interface BrowserDiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticSceneSnapshot[];
}

interface BrowserDiagnosticsApi {
  snapshot(): BrowserDiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
}

const AUDIO_STORAGE_KEY = 'unicorn-valley:audio-settings:v1';

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
}

async function sceneSnapshot(page: Page, sceneKey: string): Promise<DiagnosticSceneSnapshot> {
  return page.evaluate((key) => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = api?.snapshot().scenes.find(({ key: candidate }) => candidate === key);
    if (!scene) {
      throw new Error(`Missing ${key}.`);
    }
    return scene;
  }, sceneKey);
}

async function openSettings(page: Page): Promise<void> {
  await page.evaluate(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    api?.startScene('MoonflowerGladeScene');
  });
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes('MoonflowerGladeScene') === true;
  });
  await clickNamedObject(page, 'MoonflowerGladeScene', 'exploration-shell-settings-nav-button');
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes('SettingsScene') === true;
  });
}

function findObject(scene: DiagnosticSceneSnapshot, name: string): DiagnosticObjectSnapshot {
  const object = scene.objects.find((candidate) => candidate.name === name);
  if (!object) throw new Error(`Missing ${name}.`);
  return object;
}

test.describe('R6.5-WP19G MP3 audio foundation', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('serves authored MP3s and exposes persistent music mode and slider controls', async ({
    page,
    request,
  }) => {
    test.setTimeout(75_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const mp3 = await request.get('/audio/sfx/ui-soft-chime.mp3');
    expect(mp3.ok()).toBe(true);
    expect((await mp3.body()).byteLength).toBeGreaterThan(1000);

    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await openSettings(page);

    let settings = await sceneSnapshot(page, 'SettingsScene');
    expect(findObject(settings, 'settings-section-sound').text).toBe('Sound');
    expect(findObject(settings, 'settings-section-music').text).toBe('Music');
    expect(findObject(settings, 'settings-section-ambience-and-effects').text).toBe(
      'Ambience and effects',
    );
    expect(findObject(settings, 'settings-row-music-label').text).toContain('Scene music');
    expect(findObject(settings, 'settings-row-master-volume').displayHeight).toBeGreaterThan(
      findObject(settings, 'settings-row-muted').displayHeight,
    );
    expect(findObject(settings, 'settings-row-music-track').visible).toBe(false);

    const trackPicker = page.locator('select[aria-label="Chosen music track"]');
    await expect(trackPicker).toBeHidden();

    const master = page.locator('input[aria-label="All sound"]');
    await expect(master).toBeVisible();
    expect((await master.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await master.evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '0.7';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect
      .poll(() =>
        page.evaluate((key) => {
          const raw = localStorage.getItem(key);
          return raw ? (JSON.parse(raw) as { masterVolume?: number }).masterVolume : null;
        }, AUDIO_STORAGE_KEY),
      )
      .toBe(0.7);

    settings = await sceneSnapshot(page, 'SettingsScene');
    const mode = findObject(settings, 'settings-row-music');
    await clickNamedObject(page, 'SettingsScene', 'settings-row-music');
    await expect
      .poll(() =>
        page.evaluate((key) => {
          const raw = localStorage.getItem(key);
          return raw ? (JSON.parse(raw) as { musicEnabled?: boolean }).musicEnabled : null;
        }, AUDIO_STORAGE_KEY),
      )
      .toBe(false);

    settings = await sceneSnapshot(page, 'SettingsScene');
    const trackRow = findObject(settings, 'settings-row-music-track');
    expect(trackRow.visible).toBe(true);
    expect(trackRow.displayHeight).toBeGreaterThan(mode.displayHeight);
    expect(findObject(settings, 'settings-row-music-track-label').text).toBe('Chosen track');

    // The native picker is deliberately hidden while its canvas row is clipped.
    // Scroll until the expanded row is fully usable instead of assuming one
    // fixed post-toggle viewport position.
    await page.mouse.move(640, 360);
    for (let attempt = 0; attempt < 6 && !(await trackPicker.isVisible()); attempt += 1) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(80);
    }
    await expect(trackPicker).toBeVisible();
    expect((await trackPicker.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);

    await page.mouse.wheel(0, 550);
    await page.waitForTimeout(150);
    await expect(page.locator('input[aria-label="Music volume"]')).toBeVisible();
    await expect(page.locator('input[aria-label="Ambience volume"]')).toBeVisible();

    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(150);
    await expect(page.locator('input[aria-label="Effects volume"]')).toBeVisible();
    expect(errors).toEqual([]);
  });
});
