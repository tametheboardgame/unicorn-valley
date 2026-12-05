import { expect, test, type Page } from '@playwright/test';

interface DiagnosticObject {
  name: string;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight: number;
  bodyX: number;
  bodyY: number;
  bodyWidth: number;
  bodyHeight: number;
  visible: boolean;
  active: boolean;
  textureKey: string | null;
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: Array<{ key: string; objects: DiagnosticObject[] }>;
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expected) => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(expected) === true;
  }, sceneKey);
}

async function playerSnapshot(page: Page): Promise<DiagnosticObject> {
  return page.evaluate(() => {
    const diagnostics = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const player = diagnostics
      ?.snapshot()
      .scenes.find(({ key }) => key === 'MoonflowerGladeScene')
      ?.objects.find(({ name }) => name === 'world-player-unicorn');
    if (!player) {
      throw new Error('Production player unicorn was not found.');
    }
    return player;
  });
}

async function waitForPlayerTravel(page: Page, startX: number, distance: number): Promise<void> {
  await page.waitForFunction(
    ({ originX, requiredDistance }) => {
      const diagnostics = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): DiagnosticSnapshot };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const player = diagnostics
        ?.snapshot()
        .scenes.find(({ key }) => key === 'MoonflowerGladeScene')
        ?.objects.find(({ name }) => name === 'world-player-unicorn');
      return Boolean(player && player.x - originX > requiredDistance);
    },
    { originX: startX, requiredDistance: distance },
    { timeout: 4000 },
  );
}

test.describe('R6-WP6.1 player production art', () => {
  test('upgraded player remains readable and moves at world scale', async ({ page }) => {
    await page.goto('/?scene=glade&diagnostics=1');
    await waitForScene(page, 'MoonflowerGladeScene');
    await page.waitForTimeout(500);

    const before = await playerSnapshot(page);
    expect(before.visible).toBe(true);
    expect(before.active).toBe(true);
    expect(before.displayHeight).toBeCloseTo(109, 0);
    expect(before.bodyWidth).toBeCloseTo((68 * 112) / 244, 1);
    expect(before.bodyHeight).toBeCloseTo((44 * 92) / 202, 1);
    expect(before.bodyX + before.bodyWidth / 2).toBeCloseTo(before.x, 1);
    expect(before.bodyY + before.bodyHeight / 2).toBeCloseTo(before.y, 1);

    await page.keyboard.down('d');
    try {
      await waitForPlayerTravel(page, before.x, 60);
    } finally {
      await page.keyboard.up('d');
    }
    const after = await playerSnapshot(page);
    expect(after.x - before.x).toBeGreaterThan(60);
    expect(after.displayHeight).toBeCloseTo(before.displayHeight);
  });

  test('the player gallops only while holding Shift and returns to walking on release', async ({
    page,
  }) => {
    await page.goto('/?scene=glade&diagnostics=1');
    await waitForScene(page, 'MoonflowerGladeScene');
    await page.waitForTimeout(450);

    const before = await playerSnapshot(page);
    await page.keyboard.down('d');
    try {
      await waitForPlayerTravel(page, before.x, 60);
      expect((await playerSnapshot(page)).textureKey).toMatch(/--walk-[ab]$/);

      await page.keyboard.down('Shift');
      await expect
        .poll(async () => (await playerSnapshot(page)).textureKey)
        .toMatch(/--gallop-[ab]$/);
      const during = await playerSnapshot(page);
      expect(during.displayWidth).toBeGreaterThan(90);
      expect(during.displayWidth).toBeLessThan(150);
      expect(during.displayHeight).toBeGreaterThan(70);
      expect(during.displayHeight).toBeLessThan(125);

      await page.keyboard.up('Shift');
      await expect
        .poll(async () => (await playerSnapshot(page)).textureKey)
        .toMatch(/--walk-[ab]$/);
    } finally {
      await page.keyboard.up('d');
      await page.keyboard.up('Shift');
    }
  });
});
