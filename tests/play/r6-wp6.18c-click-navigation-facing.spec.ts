import { expect, test, type Page } from '@playwright/test';
import { startScene, waitForNamedObject } from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  textureKey: string | null;
  x: number;
  y: number;
  flipX: boolean;
  playerFacing: string | null;
  authoritativeFacing: string | null;
}

interface DiagnosticScene {
  key: string;
  camera: {
    scrollX: number;
    scrollY: number;
  };
  objects: DiagnosticObject[];
}

interface DiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
  arcadeSpriteVelocity(sceneKey: string, objectName: string): { x: number; y: number };
}

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    const value = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot();
    if (!value) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return value;
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes(expectedScene);
  }, sceneKey);
}

function getScene(value: DiagnosticSnapshot, sceneKey = 'MoonflowerGladeScene'): DiagnosticScene {
  const scene = value.scenes.find((candidate) => candidate.key === sceneKey);
  if (!scene) {
    throw new Error(`${sceneKey} diagnostics are missing.`);
  }
  return scene;
}

function getPlayer(scene: DiagnosticScene): DiagnosticObject {
  const player = scene.objects.find((object) => object.name === 'world-player-unicorn');
  if (!player) {
    throw new Error('Player unicorn diagnostics are missing.');
  }
  return player;
}

async function logicalClick(page: Page, logicalX: number, logicalY: number): Promise<void> {
  const value = await snapshot(page);
  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (logicalX / value.width) * bounds.width,
    bounds.y + (logicalY / value.height) * bounds.height,
  );
}

test('backwards click navigation keeps authoritative facing stable until direction changes', async ({
  page,
}) => {
  await page.goto('/?scene=glade&diagnostics=1');
  await waitForScene(page, 'MoonflowerGladeScene');

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(260);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(100);

  let value = await snapshot(page);
  let scene = getScene(value);
  let player = getPlayer(scene);
  expect(player.playerFacing).toBe('right');
  expect(player.authoritativeFacing).toBe('right');
  expect(player.flipX).toBe(false);

  const startingX = player.x;
  const screenX = player.x - scene.camera.scrollX;
  const screenY = player.y - scene.camera.scrollY;
  await logicalClick(page, Math.max(120, screenX - 280), screenY);

  await page.waitForFunction(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    const glade = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .scenes.find((candidate) => candidate.key === 'MoonflowerGladeScene');
    const currentPlayer = glade?.objects.find((object) => object.name === 'world-player-unicorn');
    return currentPlayer?.playerFacing === 'left' && currentPlayer.authoritativeFacing === 'left';
  });

  const samples: DiagnosticObject[] = [];
  for (let index = 0; index < 8; index += 1) {
    await page.waitForTimeout(55);
    value = await snapshot(page);
    scene = getScene(value);
    samples.push(getPlayer(scene));
  }

  expect(samples.at(-1)?.x ?? startingX).toBeLessThan(startingX - 70);
  for (const sample of samples) {
    expect(sample.playerFacing).toBe('left');
    expect(sample.authoritativeFacing).toBe('left');
    expect(sample.flipX).toBe(true);
  }

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(220);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(80);

  value = await snapshot(page);
  player = getPlayer(getScene(value));
  expect(player.playerFacing).toBe('right');
  expect(player.authoritativeFacing).toBe('right');
  expect(player.flipX).toBe(false);
});

type Point = { x: number; y: number };

interface LocationRoute {
  name: string;
  scene: string;
  data?: object;
  from: Point;
  to: Point;
  gallop?: boolean;
}

const route = (
  name: string,
  scene: string,
  x: number,
  y: number,
  toX: number,
  toY: number,
  gallop = false,
  data?: object,
): LocationRoute => ({
  name,
  scene,
  data,
  from: { x, y },
  to: { x: toX, y: toY },
  gallop,
});

// Clear floor/path segments away from gates, residents and activity entrances.
// Each layout is a separate browser test so a missing route cannot be silently skipped.
const LOCATION_ROUTES: readonly LocationRoute[] = [
  route('Moonflower Glade', 'MoonflowerGladeScene', 710, 1100, 1050, 1100, true),
  route('Sunbeam Village', 'SunbeamVillageScene', 420, 1000, 760, 1000, true),
  route('Rainbow Meadow', 'RainbowMeadowScene', 390, 1050, 740, 1050, true),
  route('Crystal Brook', 'CrystalBrookScene', 470, 1160, 820, 1240, true),
  route('Whispering Woods', 'WhisperingWoodsScene', 500, 1090, 850, 1090, true),
  route('Starlight Beach', 'StarlightBeachScene', 500, 1140, 850, 1140, true),
  route('Rainbow Run plaza', 'RainbowRunEntryScene', 1100, 1048, 1440, 1048, true),
  route('Crystal Cup plaza', 'CrystalCupEntryScene', 900, 885, 1240, 885, true),
  route('Woods Cup hub', 'WoodsCupEntryScene', 640, 585, 980, 585, true),
  route('Rainbow Run clubhouse', 'RainbowRunEntryScene', 630, 520, 970, 520, true, {
    clubhouse: true,
  }),
  route('Crystal Cup clubhouse', 'CrystalCupEntryScene', 630, 520, 970, 520, true, {
    clubhouse: true,
  }),
  route('Moonflower Cottage', 'CottageInteriorScene', 730, 890, 1040, 900),
  ...[
    'bakery',
    'accessory-shop',
    'library',
    'rosehip-cottage',
    'bluebell-cottage',
    'sunpetal-cottage',
  ].map((interiorId) =>
    route(interiorId, 'VillageInteriorScene', 610, 925, 950, 925, false, { interiorId }),
  ),
  route('Hollow Tree Nook', 'HollowTreeNookScene', 610, 540, 950, 540),
  route('Windmill Lookout', 'WindmillLookoutScene', 620, 520, 960, 520),
  route('Crystal Grotto', 'CrystalGrottoScene', 450, 600, 800, 600),
  route('Firefly Grove', 'FireflyGroveScene', 450, 600, 800, 600),
];

async function positionPlayer(page: Page, sceneKey: string, point: Point): Promise<void> {
  await page.evaluate(
    ({ key, position }) => {
      const diagnostics = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) throw new Error('Browser diagnostics are unavailable.');
      diagnostics.setArcadeSpritePosition(key, 'world-player-unicorn', position.x, position.y);
    },
    { key: sceneKey, position: point },
  );
  // Wait for the real following camera to settle before converting a world target into a click.
  let previousScroll: Point | undefined;
  await expect
    .poll(
      async () => {
        const scene = getScene(await snapshot(page), sceneKey);
        const player = getPlayer(scene);
        const scroll = { x: scene.camera.scrollX, y: scene.camera.scrollY };
        const stable =
          previousScroll !== undefined &&
          Math.hypot(scroll.x - previousScroll.x, scroll.y - previousScroll.y) < 3;
        previousScroll = scroll;
        return stable && Math.hypot(player.x - point.x, player.y - point.y) < 8;
      },
      { intervals: [150], timeout: 8_000 },
    )
    .toBe(true);
}

async function verifyClickGait(
  page: Page,
  sceneKey: string,
  target: Point,
  gait: 'walk' | 'gallop',
): Promise<void> {
  const value = await snapshot(page);
  const scene = getScene(value, sceneKey);
  const initial = getPlayer(scene);
  const idleTexture = initial.textureKey;
  if (!idleTexture) throw new Error('Player texture is unavailable.');
  const x = target.x - scene.camera.scrollX;
  const y = target.y - scene.camera.scrollY;
  expect(x).toBeGreaterThan(80);
  expect(x).toBeLessThan(value.width - 80);
  expect(y).toBeGreaterThan(110);
  expect(y).toBeLessThan(value.height - 55);

  if (gait === 'gallop') await page.keyboard.down('Shift');
  try {
    await logicalClick(page, x, y);
    const seen = new Set<string>();
    let fastest = 0;
    await expect
      .poll(
        async () => {
          const current = getPlayer(getScene(await snapshot(page), sceneKey));
          const distance = Math.hypot(current.x - initial.x, current.y - initial.y);
          for (const frame of ['a', 'b']) {
            if (distance > 4 && current.textureKey?.endsWith(`--${gait}-${frame}`)) {
              seen.add(frame);
            }
          }
          if (gait === 'gallop') {
            const speed = await page.evaluate((key) => {
              const diagnostics = (
                window as typeof window & {
                  __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
                }
              ).__UNICORN_VALLEY_DIAGNOSTICS__;
              const velocity = diagnostics?.arcadeSpriteVelocity(key, 'world-player-unicorn');
              return velocity ? Math.hypot(velocity.x, velocity.y) : 0;
            }, sceneKey);
            fastest = Math.max(fastest, speed);
          }
          return seen.size === 2 && distance > 90 && (gait === 'walk' || fastest > 300);
        },
        { intervals: [65, 90], timeout: 8_000 },
      )
      .toBe(true);

    // Real movement must finish at the clicked destination, not just change animation in place.
    await expect
      .poll(
        async () => {
          const current = getPlayer(getScene(await snapshot(page), sceneKey));
          return (
            current.textureKey === idleTexture &&
            Math.hypot(current.x - target.x, current.y - target.y) < 60 &&
            Math.hypot(current.x - initial.x, current.y - initial.y) > 180
          );
        },
        { intervals: [150], timeout: 10_000 },
      )
      .toBe(true);
  } finally {
    if (gait === 'gallop') await page.keyboard.up('Shift');
  }
}

for (const location of LOCATION_ROUTES) {
  test(`click navigation plays the correct gait in ${location.name}`, async ({ page }) => {
    await page.goto('/?diagnostics=1');
    await waitForNamedObject(page, 'TitleScene', 'title-menu-new-game');
    await startScene(page, location.scene, location.data);
    await waitForNamedObject(page, location.scene, 'world-player-unicorn');
    await positionPlayer(page, location.scene, location.from);
    await verifyClickGait(page, location.scene, location.to, 'walk');

    if (location.gallop) {
      await verifyClickGait(page, location.scene, location.from, 'gallop');
    }
  });
}
