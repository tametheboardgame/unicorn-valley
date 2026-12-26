import { expect, test, type Page } from '@playwright/test';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForNamedObject as waitForControl,
  waitForScene,
} from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  visible: boolean;
  active: boolean;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

async function waitForNamedObject(page: Page, objectName: string): Promise<void> {
  await page.waitForFunction((expectedName) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics
      ?.snapshot()
      .scenes.find(({ key }) => key === 'FireflyLanternScene')
      ?.objects.some(({ name, active, visible }) => name === expectedName && active && visible);
  }, objectName);
}

async function waitForNamedObjectToDisappear(page: Page, objectName: string): Promise<void> {
  await page.waitForFunction((expectedName) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return (
      diagnostics
        ?.snapshot()
        .scenes.find(({ key }) => key === 'FireflyLanternScene')
        ?.objects.some(({ name, active }) => name === expectedName && active) === false
    );
  }, objectName);
}

test('Firefly Lantern boots as a touch-friendly optional activity without browser errors', async ({
  page,
}) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));

  await page.goto('/?scene=firefly-lantern&diagnostics=1');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): { activeScenes: string[] } };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes('FireflyLanternScene') === true;
  });
  await page.waitForTimeout(700);

  const scene = (await snapshot(page)).scenes.find(({ key }) => key === 'FireflyLanternScene');
  const ui = scene?.objects.find(({ name }) => name === 'firefly-lantern-ui');

  expect(browserErrors).toEqual([]);
  expect(scene).toBeTruthy();
  expect(ui?.visible).toBe(true);
  expect(ui?.active).toBe(true);
});

test('perfect first Normal completion unlocks replay modes and Normal difficulty selection', async ({
  page,
}) => {
  await page.goto('/?scene=firefly-lantern&diagnostics=1');

  for (let light = 0; light < 8; light += 1) {
    await waitForNamedObject(page, 'firefly-lantern-target');
    await page.keyboard.down('Enter');
    await waitForNamedObjectToDisappear(page, 'firefly-lantern-target');
    await page.keyboard.up('Enter');
  }

  await waitForNamedObject(page, 'firefly-result-panel');
  await page.keyboard.down('m');
  await waitForNamedObject(page, 'firefly-mode-selector');
  await page.keyboard.up('m');
  await page.keyboard.down('1');
  await waitForNamedObject(page, 'firefly-difficulty-selector');
  await page.keyboard.up('1');

  const scene = (await snapshot(page)).scenes.find(({ key }) => key === 'FireflyLanternScene');
  expect(scene?.objects.some(({ name }) => name === 'firefly-difficulty-selector')).toBe(true);
});

test('WP07B Choose game leaves the catalogue variant, offers Swift and keeps practice isolated', async ({
  page,
}) => {
  const lamp = 'FireflyLanternScene';
  await openDiagnostics(page);
  const read = () => page.evaluate(() => localStorage.getItem('unicorn-valley.save'));
  const before = await read();
  for (const [scene, name] of [
    ['TitleScene', 'title-menu-just-games'],
    ['JustGamesScene', 'just-games-card:firefly-lantern'],
    ['JustGamesScene', 'just-games-variant:endless'],
    ['JustGamesScene', 'just-games-play'],
  ]) {
    await waitForControl(page, scene, name);
    await clickNamedObject(page, scene, name);
  }
  await waitForNamedObject(page, 'firefly-lantern-target');
  await waitForNamedObject(page, 'firefly-result-panel');
  const click = async (name: string) => {
    await waitForNamedObject(page, name);
    await clickNamedObject(page, lamp, name);
  };
  await click('lantern-choose');
  await waitForNamedObject(page, 'firefly-mode-selector');
  await click('r5-final-firefly-selector-button:1');
  await waitForNamedObject(page, 'firefly-difficulty-selector');
  await click('r5-final-firefly-selector-button:3');
  await waitForNamedObject(page, 'firefly-lantern-target');
  const line = async (name: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === lamp)
      ?.objects.find((o) => o.name === name)?.text;
  expect(await line('firefly-instructions')).toContain('swift');
  await click('lantern-pause');
  await waitForNamedObject(page, 'lantern-paused');
  await page.waitForTimeout(1770);
  expect(await line('firefly-status')).toContain('1 of 8');
  await click('lantern-resume');
  await click('lantern-catch');
  await expect.poll(() => line('firefly-score')).toContain('1 / 8');
  await click('lantern-back');
  await waitForScene(page, 'JustGamesScene');
  expect(await read()).toBe(before);
});
