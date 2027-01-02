import { expect, type Page, test } from '@playwright/test';
import { pointerWorldPoint } from '../support/starlightWorld';

const PLAYER_NAME = 'world-player-unicorn';

interface DiagnosticObject {
  name: string;
  x: number;
  y: number;
  visible: boolean;
  textureKey: string | null;
  type: string;
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: Array<{ key: string; objects: DiagnosticObject[] }>;
}

interface DiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!api) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return api.snapshot();
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await expect
    .poll(async () => (await snapshot(page)).activeScenes.includes(sceneKey), { timeout: 8_000 })
    .toBe(true);
}

async function setPlayerPosition(
  page: Page,
  sceneKey: string,
  x: number,
  y: number,
): Promise<void> {
  await page.evaluate(
    ({ key, playerName, targetX, targetY }) => {
      const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!api) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      api.setArcadeSpritePosition(key, playerName, targetX, targetY);
    },
    { key: sceneKey, playerName: PLAYER_NAME, targetX: x, targetY: y },
  );
}

async function playerPosition(page: Page, sceneKey: string): Promise<{ x: number; y: number }> {
  const scene = (await snapshot(page)).scenes.find((candidate) => candidate.key === sceneKey);
  const player = scene?.objects.find((object) => object.name === PLAYER_NAME && object.visible);
  if (!player) {
    throw new Error(`Missing visible player in ${sceneKey}.`);
  }
  return { x: player.x, y: player.y };
}

test('Rainbow Meadow and Crystal Brook share one gorge transition without arrival bounce-back', async ({
  page,
}, testInfo) => {
  // Enter through Boot/Preload; diagnostics must not restart an active
  // world scene and bypass its shared gateway/interaction owners.
  await page.goto('/?scene=meadow&diagnostics=1');
  await waitForScene(page, 'RainbowMeadowScene');

  const meadow = (await snapshot(page)).scenes.find((scene) => scene.key === 'RainbowMeadowScene');
  expect(
    meadow?.objects.some(
      (object) => object.name === 'r6-region-gateway-art:meadow-crystal-brook:pool',
    ),
  ).toBe(true);
  expect(
    meadow?.objects.some(
      (object) => object.name === 'r6-region-gateway-art:meadow-crystal-brook:waterfall',
    ),
  ).toBe(true);

  // Start on the actual approach and walk east through the painted waterfall.
  // A diagnostic teleport directly into an idle threshold must not enter.
  await setPlayerPosition(page, 'RainbowMeadowScene', 3150, 1100);
  await pointerWorldPoint(page, 'RainbowMeadowScene', { x: 3300, y: 1035 });
  await waitForScene(page, 'CrystalBrookScene');
  await expect(page.locator('.world-door-transition')).toHaveCount(0);

  let position = await playerPosition(page, 'CrystalBrookScene');
  expect(position.x).toBeCloseTo(340, 0);
  expect(position.y).toBeCloseTo(1090, 0);

  let brook = (await snapshot(page)).scenes.find((scene) => scene.key === 'CrystalBrookScene');
  expect(brook?.objects.some((object) => object.name === 'crystal-brook:meadow-gorge:recess')).toBe(
    true,
  );
  expect(brook?.objects.some((object) => object.name === 'crystal-brook:meadow-gorge:rocks')).toBe(
    true,
  );
  expect(
    brook?.objects.some((object) => object.name === 'crystal-brook:meadow-gorge:path-floor'),
  ).toBe(false);
  expect(brook?.objects.some((object) => object.name === 'crystal-brook:main-path')).toBe(true);
  expect(
    brook?.objects.some((object) => object.name === 'crystal-brook:meadow-gorge:path-overhang'),
  ).toBe(true);
  expect(
    brook?.objects.some((object) => object.name === 'crystal-brook:meadow-gorge:water-throat'),
  ).toBe(true);
  expect(
    brook?.objects.some(
      (object) => object.name === 'crystal-brook:meadow-gorge:rainbow-meadow-sign',
    ),
  ).toBe(true);
  expect(
    brook?.objects.some(
      (object) => object.name === 'r6-region-gateway-art:brook-meadow:cave-mouth',
    ),
  ).toBe(false);

  // PT28: verify the owner-reported old lilac triangle coordinate in the real
  // Brook scene. The authored garden is already upstream; no runtime repair.
  await setPlayerPosition(page, 'CrystalBrookScene', 470, 1230);
  await expect
    .poll(async () => {
      return (await snapshot(page)).scenes
        .find((scene) => scene.key === 'CrystalBrookScene')
        ?.objects.find((object) => object.name === 'crystal-brook:meadow-gorge:jewels:1')
        ?.textureKey;
    })
    .toContain('garden-opal');
  brook = (await snapshot(page)).scenes.find((scene) => scene.key === 'CrystalBrookScene');
  const jewel = brook?.objects.find(
    (object) => object.name === 'crystal-brook:meadow-gorge:jewels:1',
  );
  expect(jewel).toMatchObject({ x: 214, y: 1266, visible: true });
  expect(
    brook?.objects.some(
      (object) =>
        Math.abs(object.x - 214) < 1 && Math.abs(object.y - 1266) < 1 && object.type === 'Triangle',
    ),
  ).toBe(false);
  await page.waitForTimeout(450);
  await page.screenshot({ path: testInfo.outputPath('pt28-west-sign-jewel-garden.png') });
  expect((await snapshot(page)).activeScenes).toContain('CrystalBrookScene');

  // Walk west from the matching real Brook approach, not from the threshold.
  await setPlayerPosition(page, 'CrystalBrookScene', 340, 1090);
  await pointerWorldPoint(page, 'CrystalBrookScene', { x: 120, y: 1090 });
  await waitForScene(page, 'RainbowMeadowScene');
  await expect(page.locator('.world-door-transition')).toHaveCount(0);

  position = await playerPosition(page, 'RainbowMeadowScene');
  expect(position.x).toBeCloseTo(3150, 0);
  expect(position.y).toBeCloseTo(1100, 0);

  await page.waitForTimeout(450);
  expect((await snapshot(page)).activeScenes).toContain('RainbowMeadowScene');
});
