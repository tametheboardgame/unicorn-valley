import { expect, test, type Page } from '@playwright/test';
import { BEACH_COAST, BEACH_TRANSPORT } from '../../src/game/world/StarlightBeachMap';
import { getDiagnosticSnapshot, waitForNamedObject } from '../support/browserDiagnostics';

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

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(expectedScene) === true;
  }, sceneKey);
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    diagnostics?.startScene(key);
  }, sceneKey);
  await waitForScene(page, sceneKey);
}

async function movePlayer(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ key, nextX, nextY }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      diagnostics?.setArcadeSpritePosition(key, 'world-player-unicorn', nextX, nextY);
    },
    { key: sceneKey, nextX: x, nextY: y },
  );
}

test('Starlight Beach boots as a playable first-class exploration region', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));

  await page.goto('/?scene=beach&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'StarlightBeachScene');
  await page.waitForTimeout(450);

  const snapshot = await page.evaluate(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot() ?? null;
  });
  const beach = snapshot?.scenes.find(({ key }) => key === 'StarlightBeachScene');
  const player = beach?.objects.find(({ name }) => name === 'world-player-unicorn');

  expect(browserErrors).toEqual([]);
  expect(beach).toBeTruthy();
  expect(player?.visible).toBe(true);
  expect(player?.active).toBe(true);
  expect(
    beach?.objects.some(({ name }) => name === 'gateway:starlight-beach-whispering-woods'),
  ).toBe(true);
});

test('Whispering Woods and Starlight Beach connect through the physical walk-through gateway', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  await startScene(page, 'WhisperingWoodsScene');

  await movePlayer(page, 'WhisperingWoodsScene', 3180, 1690);
  await waitForScene(page, 'StarlightBeachScene');

  await movePlayer(page, 'StarlightBeachScene', 300, 1140);
  const promptName = 'gateway:starlight-beach-whispering-woods:prompt';
  await waitForNamedObject(page, 'StarlightBeachScene', promptName);
  await expect
    .poll(async () => {
      const beach = (await getDiagnosticSnapshot(page)).scenes.find(
        ({ key }) => key === 'StarlightBeachScene',
      );
      const prompt = beach?.objects.find(({ name, visible }) => name === promptName && visible);
      return prompt?.boundsX;
    })
    .toBeGreaterThanOrEqual(12);

  await movePlayer(page, 'StarlightBeachScene', 120, 1140);
  await waitForScene(page, 'WhisperingWoodsScene');

  const activeScenes = await page.evaluate(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes ?? [];
  });
  expect(activeScenes).toContain('WhisperingWoodsScene');
  expect(activeScenes).not.toContain('StarlightBeachScene');
});

test('Starlight Beach has an explorable pier and station with clearly closed travel', async ({
  page,
}) => {
  const beach = 'StarlightBeachScene';
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForNamedObject(page, beach, 'world-player-unicorn');

  const objects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === beach)?.objects ?? [];
  const focus = async (label: string) => {
    await expect
      .poll(
        async () =>
          (await objects()).find(
            ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
          )?.text,
      )
      .toBe(label);
    await page.keyboard.press('KeyE', { delay: 120 });
  };
  const guidance = async () =>
    (await objects()).find(
      ({ name, visible }) => name === 'world-feedback-guidance-text' && visible,
    )?.text;

  const { station, pier, arcade } = BEACH_TRANSPORT;
  await waitForNamedObject(page, beach, `beach-landmark:${station.label}`);
  await movePlayer(page, beach, station.position.x, station.position.y);
  await focus('Station noticeboard');
  await expect
    .poll(guidance)
    .toContain('Trains beyond Starlight Beach will run in a future update.');

  await movePlayer(page, beach, BEACH_COAST.pierX, 1930);
  await page.keyboard.down('ArrowDown');
  try {
    await expect
      .poll(async () => (await objects()).find(({ name }) => name === 'world-player-unicorn')?.y)
      .toBeGreaterThanOrEqual(2240);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  await movePlayer(page, beach, pier.position.x, pier.position.y);
  await focus('Island chart');
  await expect.poll(guidance).toContain('Ferries will sail in a future update.');
  await movePlayer(page, beach, arcade.position.x, arcade.position.y);
  await focus('Starlight Arcade');
  await expect.poll(guidance).toContain('Starlight Arcade is coming soon!');
  expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(beach);
});
