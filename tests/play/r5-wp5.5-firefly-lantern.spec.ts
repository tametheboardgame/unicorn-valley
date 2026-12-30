import {
  catchEightClockedFireflies,
  freezeFireflyClock,
  waitForClockedFireflyObject,
} from '../support/fireflyClock';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import {
  FIREFLY_LANTERN_FIRST_COMPLETION_MEMORY,
  FIREFLY_LANTERN_ENDLESS_ACTIVITY_ID,
} from '../../src/game/activities/FireflyLanternActivity';
import { movePlayer, tapWorldPoint } from '../support/starlightWorld';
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
  await page.clock.install();
  await freezeFireflyClock(page);
  await page.goto('/?scene=firefly-lantern&diagnostics=1');
  await catchEightClockedFireflies(page);
  await page.keyboard.press('m');
  await waitForClockedFireflyObject(page, 'firefly-mode-selector');
  await page.keyboard.press('1');
  await waitForClockedFireflyObject(page, 'firefly-difficulty-selector');

  const scene = (await snapshot(page)).scenes.find(({ key }) => key === 'FireflyLanternScene');
  expect(scene?.objects.some(({ name }) => name === 'firefly-difficulty-selector')).toBe(true);
});

test('WP07B Choose game leaves the catalogue variant, offers Swift and keeps practice isolated', async ({
  page,
}) => {
  const lamp = 'FireflyLanternScene';
  const start = Date.now();
  await page.clock.install({ time: start });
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
    if (name === 'just-games-variant:endless') {
      // Selecting the card replaces the detail layer synchronously. Its new
      // hit areas enter Phaser's input list on the following pre-update.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
    }
    await clickNamedObject(page, scene, name);
  }
  await waitForNamedObject(page, 'firefly-lantern-target');
  await waitForNamedObject(page, 'firefly-result-panel');
  const line = async (name: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === lamp)
      ?.objects.find((o) => o.name === name)?.text;
  expect(await line('firefly-instructions')).toContain('One miss ends the streak');
  const click = async (name: string) => {
    await waitForNamedObject(page, name);
    await clickNamedObject(page, lamp, name);
  };
  await click('lantern-choose');
  await waitForNamedObject(page, 'firefly-mode-selector');
  await click('r5-final-firefly-selector-button:1');
  await waitForNamedObject(page, 'firefly-difficulty-selector');
  // Stop at the untimed selector, before Swift starts. The virtual instant
  // must still be in the future if a slow renderer delays the clock command.
  await page.clock.pauseAt(start + 60_000);
  await clickNamedObject(page, lamp, 'r5-final-firefly-selector-button:3');
  // Run the first ten 64 ms steps together, before the first light at 650 ms.
  // All Phaser frames still run, without ten diagnostic round trips on Ready.
  await page.clock.runFor(640);
  await waitForClockedFireflyObject(page, 'firefly-lantern-target');
  expect(await line('firefly-instructions')).toContain('swift');
  expect(await line('firefly-status')).toContain('1 of 8');
  const clockedClick = async (name: string) => {
    await clickNamedObject(page, lamp, name);
    await page.clock.runFor(64);
  };
  await clockedClick('lantern-pause');
  await waitForClockedFireflyObject(page, 'lantern-paused');
  await page.clock.runFor(1770);
  expect(await line('firefly-status')).toContain('1 of 8');
  await clockedClick('lantern-resume');
  await clockedClick('lantern-catch');
  expect(await line('firefly-score')).toContain('1 / 8');
  await clockedClick('lantern-back');
  await page.clock.resume();
  await waitForScene(page, 'JustGamesScene');
  expect(await read()).toBe(before);
});

test.describe('WP07B Adventure return', () => {
  test.use({ hasTouch: true });
  test('WP07B the Woods lantern recognises a pre-upgrade best and returns to the same clearing', async ({
    page,
  }) => {
    const scene = 'WhisperingWoodsScene';
    const save = createDefaultSave('2026-11-01T09:00:00Z');
    save.schemaVersion = 12;
    save.profile.name = 'Farah';
    save.collections.memoryIds.push(FIREFLY_LANTERN_FIRST_COMPLETION_MEMORY);
    save.activities.miniGameRecords[FIREFLY_LANTERN_ENDLESS_ACTIVITY_ID] = 27;
    await page.addInitScript((old) => {
      if (!localStorage.getItem('unicorn-valley.save'))
        localStorage.setItem('unicorn-valley.save', JSON.stringify(old));
    }, save);
    await openDiagnostics(page, '/?scene=woods&diagnostics=1');
    const here = { x: 2480, y: 760 };
    await waitForControl(page, scene, 'firefly-lantern-world-status');
    await movePlayer(page, scene, here.x, here.y + 42);
    await tapWorldPoint(page, scene, here, true);
    await waitForControl(page, 'FireflyLanternScene', 'firefly-mode-selector');
    await page.keyboard.press('3');
    await waitForControl(page, 'FireflyLanternScene', 'firefly-lantern-target');
    await page.keyboard.press('Escape');
    await waitForControl(page, scene, 'world-player-unicorn');
    const player = (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === scene)
      ?.objects.find((o) => o.name === 'world-player-unicorn');
    expect(Math.abs((player?.x ?? 0) - here.x)).toBeLessThan(170);
    expect(Math.abs((player?.y ?? 0) - here.y)).toBeLessThan(170);
    await page.reload();
    await waitForControl(page, scene, 'firefly-lantern-world-status');
    const after = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}'),
    );
    expect(after.profile.name).toBe('Farah');
    expect(
      after.collections.memoryIds.filter(
        (id: string) => id === FIREFLY_LANTERN_FIRST_COMPLETION_MEMORY,
      ),
    ).toHaveLength(1);
    expect(after.activities.miniGameRecords[FIREFLY_LANTERN_ENDLESS_ACTIVITY_ID]).toBe(27);
  });
});
