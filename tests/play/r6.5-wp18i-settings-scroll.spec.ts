import { expect, test } from '@playwright/test';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForScene,
} from '../support/browserDiagnostics';

test('Settings sections keep their controls and Done inside the panel without scrolling', async ({
  page,
}) => {
  await openDiagnostics(page, '/?scene=glade&diagnostics=1');
  await waitForScene(page, 'MoonflowerGladeScene');
  const overlay = 'ExplorationHudOverlayScene';
  await expect
    .poll(async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === overlay)
        ?.objects.some(
          ({ name, visible, interactive }) =>
            name === 'exploration-hud-overlay-settings-nav-button' && visible && interactive,
        ),
    )
    .toBe(true);
  await clickNamedObject(page, overlay, 'exploration-hud-overlay-settings-nav-button');
  await waitForScene(page, 'SettingsScene');
  const read = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === 'SettingsScene')
      ?.objects ?? [];
  // The Settings panel stays at the same canvas size throughout this test.
  // Reuse the latest observed tab targets instead of fetching a second snapshot
  // and bounding box through clickNamedObject for every tab on a slow runner.
  const initial = await getDiagnosticSnapshot(page);
  const canvas = await page.locator('#game-container canvas').boundingBox();
  if (!canvas || initial.width <= 0 || initial.height <= 0)
    throw new Error('Settings canvas bounds unavailable');
  let objects = initial.scenes.find(({ key }) => key === 'SettingsScene')?.objects ?? [];
  const done = objects.find(({ name }) => name === 'settings-done');
  const pages = [
    ['sound', ['muted', 'master-volume', 'voice', 'voice-volume']],
    ['music', ['music', 'music-volume']],
    ['effects', ['ambience', 'ambience-volume', 'sfx', 'sfx-volume']],
    ['accessibility', ['reduced-motion', 'high-visibility', 'bag-animation']],
    ['world', ['fullscreen', 'time-of-day', 'weather', 'transfer']],
  ] as const;

  for (const [id, names] of pages) {
    const tab = objects.find(
      ({ name, visible, interactive }) => name === `settings-tab-${id}` && visible && interactive,
    );
    if (!tab) throw new Error(`Interactive settings tab ${id} is not visible.`);
    await page.mouse.click(
      canvas.x + (tab.x / initial.width) * canvas.width,
      canvas.y + (tab.y / initial.height) * canvas.height,
    );
    objects = await read();
    const visibleRows = objects.filter(
      ({ name, visible }) => visible && /^settings-row-(?!surface-).+(?<!-label)$/.test(name),
    );
    expect(visibleRows.map(({ name }) => name)).toEqual(
      names.map((name) => `settings-row-${name}`),
    );
    for (const row of visibleRows) {
      expect(row.y - row.displayHeight / 2).toBeGreaterThan(170);
      expect(row.y + row.displayHeight / 2).toBeLessThan(580);
    }
    expect(objects.find(({ name }) => name === 'settings-done')?.y).toBe(done?.y);
    expect(objects.some(({ name }) => name.startsWith('settings-scrollbar'))).toBe(false);
  }

  await page.keyboard.press('ArrowRight');
  expect((await read()).find(({ name }) => name === 'settings-row-muted')?.visible).toBe(true);
  await page.keyboard.press('Escape');
  await waitForScene(page, 'MoonflowerGladeScene');
});
