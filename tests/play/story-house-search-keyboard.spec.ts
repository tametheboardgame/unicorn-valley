import { expect, type Page, test } from '@playwright/test';
import { clickNamedObject } from '../support/browserDiagnostics';

const SAVE_KEY = 'unicorn-valley.save';

interface Diagnostics {
  snapshot(): {
    activeScenes: string[];
    scenes: Array<{ key: string; objects: Array<{ name: string; x: number }> }>;
  };
  startScene(key: string, data?: object): void;
  setArcadeSpritePosition(key: string, name: string, x: number, y: number): void;
}

async function openTitle(page: Page): Promise<void> {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() =>
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes('TitleScene'),
  );
}

async function openPhysicalShelf(page: Page): Promise<void> {
  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.startScene('VillageInteriorScene', { interiorId: 'library' });
  });
  await page.waitForFunction(() =>
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes('VillageInteriorScene'),
  );
  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      960,
      805,
    );
  });
  await page.keyboard.press('Enter');
}

async function searchWithKeyboard(page: Page, dark: boolean): Promise<void> {
  const overlay = page.locator('.story-reader-overlay');
  await expect(page.getByRole('heading', { name: 'Story House Library' })).toBeVisible();
  const saveBefore = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  if (dark) {
    await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
    await expect(overlay).toHaveAttribute('data-reader-theme', 'dark');
  }
  await page
    .locator('.story-library-control-toggles')
    .getByRole('button', { name: 'Search' })
    .click();
  const input = page.getByRole('searchbox', { name: 'Search Story House books' });
  await expect(input).toBeFocused();
  await page.keyboard.type('Black');
  await page.keyboard.press('Space');
  await expect(input).toHaveValue('Black ');
  await page.keyboard.type('Beautx');
  await page.keyboard.press('Backspace');
  await page.keyboard.type('y');
  await expect(input).toHaveValue('Black Beauty');
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+ArrowRight');
  await expect
    .poll(() =>
      input.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd]),
    )
    .toEqual([0, 1]);
  await page.keyboard.press('End');
  await expect(page.locator('.story-library-book[data-story-id="black-beauty"]')).toBeVisible();
  await expect(
    page.locator('.story-library-book[data-story-id="the-phoenix-and-the-carpet"]'),
  ).toHaveCount(0);
  // Input Enter must not activate a game action or close the modal.
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('Black Beauty');
  await expect(overlay).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(saveBefore);
  // Retain the existing modal Escape shortcut.
  await page.keyboard.press('Escape');
  await expect(overlay).toHaveCount(0);
}

for (const theme of ['light', 'dark'] as const) {
  const dark = theme === 'dark';
  test(`Story House title ${theme} search accepts real space and editing keys`, async ({
    page,
  }) => {
    await openTitle(page);
    await clickNamedObject(page, 'TitleScene', 'title-menu-story-house');
    await searchWithKeyboard(page, dark);
    await page.waitForFunction(() =>
      (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
      ).__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .activeScenes.includes('TitleScene'),
    );
  });

  test(`physical Story House ${theme} search accepts space and restores walking after Escape`, async ({
    page,
  }) => {
    await openTitle(page);
    await openPhysicalShelf(page);
    await searchWithKeyboard(page, dark);
    const playerX = () =>
      page.evaluate(
        () =>
          (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
          ).__UNICORN_VALLEY_DIAGNOSTICS__
            ?.snapshot()
            .scenes.find(({ key }) => key === 'VillageInteriorScene')
            ?.objects.find(({ name }) => name === 'world-player-unicorn')?.x,
      );
    const before = await playerX();
    if (before === undefined) throw new Error('Missing physical Story House player');
    await page.keyboard.down('ArrowLeft');
    try {
      await expect.poll(playerX).toBeLessThan(before);
    } finally {
      await page.keyboard.up('ArrowLeft');
    }
  });
}
