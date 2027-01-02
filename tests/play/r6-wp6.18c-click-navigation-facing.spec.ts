import { seedIntroducedPip } from '../support/gladeMovement';
import { expect, test, type Page } from '@playwright/test';
import { LUMA_COMPANION_HATCHED_FLAG } from '../../src/content/r4EggArc';
import { CLICK_NAVIGATION_SCENE_CLASSIFICATION } from '../../src/game/input/ClickNavigationSceneClassification';
import { applyGrandFinalInvitation } from '../../src/game/racing/GrandFinalProgression';
import { getRiderTrailKey, RACE_HUB_CUPS } from '../../src/game/racing/RaceHubCups';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../../src/game/world/GrandFinalLocation';
import { CRYSTAL_BROOK_MAP } from '../../src/game/world/CrystalBrookMap';
import { CRYSTAL_CUP_HUB_MAP } from '../../src/game/world/CrystalCupHubMap';
import { MOONFLOWER_GLADE_MAP } from '../../src/game/world/MoonflowerGladeMap';
import { RAINBOW_MEADOW_MAP } from '../../src/game/world/RainbowMeadowMap';
import { RAINBOW_RUN_HUB_MAP } from '../../src/game/world/RainbowRunHubMap';
import {
  STARLIGHT_BEACH_LOCATION_ID,
  STARLIGHT_BEACH_MAP,
} from '../../src/game/world/StarlightBeachMap';
import { SUNBEAM_VILLAGE_MAP } from '../../src/game/world/SunbeamVillageMap';
import { WHISPERING_WOODS_MAP } from '../../src/game/world/WhisperingWoodsMap';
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
  objects: DiagnosticObject[];
}

interface DiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface SpriteMotion {
  x: number;
  y: number;
  speed: number;
  textureKey: string;
  camera: {
    worldX: number;
    worldY: number;
    worldWidth: number;
    worldHeight: number;
  };
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
  arcadeSpriteMotion(sceneKey: string, objectName: string): SpriteMotion | null;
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

async function clickLeftOfPlayer(page: Page, sceneKey: string): Promise<void> {
  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) throw new Error('Game canvas has no browser bounds.');
  const { x, y, camera } = await readMotion(page, sceneKey);
  // Raw camera scroll omits zoom. Keep the destination on the player's world Y.
  await page.mouse.click(
    bounds.x + ((x - 280 - camera.worldX) / camera.worldWidth) * bounds.width,
    bounds.y + ((y - camera.worldY) / camera.worldHeight) * bounds.height,
  );
}

test('backwards click navigation keeps authoritative facing stable until direction changes', async ({
  page,
}) => {
  await seedIntroducedPip(page);
  await page.goto('/?scene=glade&diagnostics=1');
  await waitForScene(page, 'MoonflowerGladeScene');

  // Use the same unobstructed lane as the Glade gait check. Settle the
  // camera before projecting a horizontal destination onto the canvas.
  const key = 'MoonflowerGladeScene';
  await positionPlayer(page, key, { x: 600, y: 1100 });
  const walkRight = async () => {
    const start = await readMotion(page, key);
    await page.keyboard.down('ArrowRight');
    try {
      await expect
        .poll(async () => (await readMotion(page, key)).x, { intervals: [32] })
        .toBeGreaterThan(start.x + 15);
    } finally {
      await page.keyboard.up('ArrowRight');
    }
    await expect.poll(async () => (await readMotion(page, key)).speed).toBeLessThan(4);
  };
  await walkRight();
  const scene = getScene(await snapshot(page));
  const player = getPlayer(scene);
  expect(player.playerFacing).toBe('right');
  expect(player.authoritativeFacing).toBe('right');
  expect(player.flipX).toBe(false);

  const startingX = player.x;
  await clickLeftOfPlayer(page, key);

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

  // Keep the eight samples inside the browser so transport delays cannot
  // stretch the observation window beyond the walk into the idle pose.
  const samples = await page.evaluate(async () => {
    const api = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const frames: DiagnosticObject[] = [];
    for (let i = 0; i < 8; i++) {
      await new Promise((resolve) => setTimeout(resolve, 55));
      const frame = api
        ?.snapshot()
        .scenes.find((s) => s.key === 'MoonflowerGladeScene')
        ?.objects.find((o) => o.name === 'world-player-unicorn');
      if (!frame) throw new Error('Missing Glade player during reverse walk');
      frames.push(frame);
    }
    return frames;
  });

  expect(samples.at(-1)?.x ?? startingX).toBeLessThan(startingX - 70);
  for (const sample of samples) {
    expect(sample.playerFacing).toBe('left');
    expect(sample.authoritativeFacing).toBe('left');
    expect(sample.flipX).toBe(true);
  }

  await walkRight();
  const reversed = getPlayer(getScene(await snapshot(page)));
  expect(reversed.playerFacing).toBe('right');
  expect(reversed.authoritativeFacing).toBe('right');
  expect(reversed.flipX).toBe(false);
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
  route('Moonflower Glade', 'MoonflowerGladeScene', 320, 1100, 700, 1100, true),
  route('Sunbeam Village', 'SunbeamVillageScene', 420, 1000, 760, 1000, true),
  route('Rainbow Meadow', 'RainbowMeadowScene', 390, 1050, 740, 1050, true),
  route('Crystal Brook', 'CrystalBrookScene', 470, 1160, 820, 1240, true),
  route('Whispering Woods', 'WhisperingWoodsScene', 500, 1090, 850, 1090, true),
  // Stay on the western boardwalk, clear of Coral's moving interaction at Shell Cove.
  route('Starlight Beach', 'StarlightBeachScene', 660, 1140, 360, 1140, true),
  route('Starlight Arcade', 'StarlightArcadeScene', 1515, 1437, 1160, 1437, false),
  // At plaza zoom, y=1110 puts the second click on Luma's Talk button after the walk.
  route('Rainbow Run plaza', 'RainbowRunEntryScene', 1450, 990, 1800, 990, true),
  route('Crystal Cup plaza', 'CrystalCupEntryScene', 900, 840, 550, 840, true),
  route('Woods Cup hub', 'WoodsCupEntryScene', 210, 535, 520, 535, true),
  // Use the clear southern aisle, below the solid Beach records board.
  route('Beach Cup hub', 'BeachCupEntryScene', 210, 590, 520, 590, true),
  route('Rainbow Run clubhouse', 'RainbowRunEntryScene', 300, 470, 620, 470, true, {
    clubhouse: true,
  }),
  route('Crystal Cup clubhouse', 'CrystalCupEntryScene', 300, 470, 620, 470, true, {
    clubhouse: true,
  }),
  route('Moonflower Cottage', 'CottageInteriorScene', 730, 890, 1040, 900),
  ...['bakery', 'accessory-shop', 'rosehip-cottage', 'bluebell-cottage', 'sunpetal-cottage'].map(
    (interiorId) =>
      route(interiorId, 'VillageInteriorScene', 610, 925, 950, 925, false, { interiorId }),
  ),
  route('library', 'VillageInteriorScene', 550, 865, 900, 865, false, {
    interiorId: 'library',
  }),
  route('Hollow Tree Nook', 'HollowTreeNookScene', 610, 540, 950, 540),
  route('Windmill Lookout', 'WindmillLookoutScene', 260, 470, 600, 470),
  route('Crystal Grotto, around the pool', 'CrystalGrottoScene', 450, 600, 1125, 460),
  route('Championship Village', 'GrandFinalVenueScene', 890, 1170, 1050, 975),
  route('Champions Welcome', 'GrandFinalRoomScene', 760, 475, 496, 439, false, {
    roomId: 'welcome',
  }),
  route('Athletes Clubhouse', 'GrandFinalRoomScene', 760, 475, 496, 439, false, {
    roomId: 'clubhouse',
  }),
  route('Victory Café', 'GrandFinalRoomScene', 760, 475, 496, 439, false, {
    roomId: 'cafe',
  }),
  route('Unicart Showroom', 'GrandFinalRoomScene', 760, 475, 496, 439, false, {
    roomId: 'showroom',
  }),
  // The southern aisle crosses the genuine Grove exit; test the clear upper aisle instead.
  route('Firefly Grove', 'FireflyGroveScene', 450, 220, 700, 220),
];

async function readMotion(page: Page, sceneKey: string): Promise<SpriteMotion> {
  const motion = await page.evaluate((key) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.arcadeSpriteMotion(
      key,
      'world-player-unicorn',
    );
  }, sceneKey);
  if (!motion) throw new Error(`Player left ${sceneKey} during the movement contract.`);
  return motion;
}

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
  // Wait for the following camera and the actual rendered idle pose to settle.
  let previousScroll: Point | undefined;
  await expect
    .poll(
      async () => {
        const player = await readMotion(page, sceneKey);
        const scroll = { x: player.camera.worldX, y: player.camera.worldY };
        const stable =
          previousScroll !== undefined &&
          Math.hypot(scroll.x - previousScroll.x, scroll.y - previousScroll.y) < 1;
        previousScroll = scroll;
        return (
          stable &&
          player.speed < 4 &&
          !/--(?:walk|gallop)-[ab]$/.test(player.textureKey) &&
          Math.hypot(player.x - point.x, player.y - point.y) < 8
        );
      },
      { intervals: [150], timeout: 8_000 },
    )
    .toBe(true);
}

// Only scrolling areas use the centred-follow contract. Fixed rooms keep their authored framing.
const FOLLOW_BOUNDS: Readonly<Record<string, { width: number; height: number }>> = {
  MoonflowerGladeScene: MOONFLOWER_GLADE_MAP,
  SunbeamVillageScene: SUNBEAM_VILLAGE_MAP,
  RainbowMeadowScene: RAINBOW_MEADOW_MAP,
  CrystalBrookScene: CRYSTAL_BROOK_MAP,
  WhisperingWoodsScene: WHISPERING_WOODS_MAP,
  StarlightBeachScene: STARLIGHT_BEACH_MAP,
  RainbowRunEntryScene: RAINBOW_RUN_HUB_MAP,
  CrystalCupEntryScene: CRYSTAL_CUP_HUB_MAP,
};

async function verifyClickGait(
  page: Page,
  sceneKey: string,
  target: Point,
  gait: 'walk' | 'gallop',
  followBounds?: { width: number; height: number },
): Promise<void> {
  const initial = await readMotion(page, sceneKey);
  const idleTexture = initial.textureKey;
  const { width, height } = await snapshot(page);
  const camera = initial.camera;
  // The camera world view includes zoom, unlike raw scroll coordinates.
  const x = ((target.x - camera.worldX) / camera.worldWidth) * width;
  const y = ((target.y - camera.worldY) / camera.worldHeight) * height;
  expect(x).toBeGreaterThan(80);
  expect(x).toBeLessThan(width - 80);
  expect(y).toBeGreaterThan(110);
  expect(y).toBeLessThan(height - 55);
  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) throw new Error('Game canvas has no browser bounds.');

  if (gait === 'gallop') await page.keyboard.down('Shift');
  try {
    const observation = await page.evaluateHandle(
      ({ key, start, followBounds, width, height }) => {
        const diagnostics = (
          window as Window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const result = {
          keys: [] as string[],
          fastest: 0,
          distance: 0,
          frame: 0,
          outsideViewport: false,
          maxFollowError: 0,
        };
        const sample = () => {
          const sprite = diagnostics?.arcadeSpriteMotion(key, 'world-player-unicorn');
          if (sprite) {
            const distance = Math.hypot(sprite.x - start.x, sprite.y - start.y);
            result.distance = Math.max(result.distance, distance);
            result.fastest = Math.max(result.fastest, sprite.speed);
            const { worldX, worldY, worldWidth, worldHeight } = sprite.camera;
            const screenX = ((sprite.x - worldX) / worldWidth) * width;
            const screenY = ((sprite.y - worldY) / worldHeight) * height;
            if (screenX < 0 || screenX > width || screenY < 0 || screenY > height) {
              result.outsideViewport = true;
            }
            if (followBounds) {
              const expectedX = Math.max(
                0,
                Math.min(followBounds.width - worldWidth, sprite.x - worldWidth / 2),
              );
              const expectedY = Math.max(
                0,
                Math.min(followBounds.height - worldHeight, sprite.y - worldHeight / 2),
              );
              result.maxFollowError = Math.max(
                result.maxFollowError,
                Math.hypot(
                  ((worldX - expectedX) / worldWidth) * width,
                  ((worldY - expectedY) / worldHeight) * height,
                ),
              );
            }
            if (distance > 4 && !result.keys.includes(sprite.textureKey)) {
              result.keys.push(sprite.textureKey);
            }
          }
          result.frame = requestAnimationFrame(sample);
        };
        result.frame = requestAnimationFrame(sample);
        return result;
      },
      { key: sceneKey, start: initial, followBounds, width, height },
    );
    try {
      await page.mouse.click(
        bounds.x + (x / width) * bounds.width,
        bounds.y + (y / height) * bounds.height,
      );
      await expect
        .poll(
          async () => {
            const { keys, fastest, distance } = await observation.jsonValue();
            return {
              frames: ['a', 'b'].filter((frame) =>
                keys.some((key) => key.endsWith(`--${gait}-${frame}`)),
              ),
              travelled: distance > 90,
              speedCorrect: gait === 'walk' || fastest > 300,
            };
          },
          { intervals: [100], timeout: 8_000 },
        )
        .toEqual({ frames: ['a', 'b'], travelled: true, speedCorrect: true });
      const framing = await observation.jsonValue();
      expect(framing.outsideViewport, 'player remains inside the viewport').toBe(false);
      if (followBounds) {
        // 48 logical pixels of deliberate gallop lead, plus one rendered frame of tolerance.
        expect(
          framing.maxFollowError,
          'camera follows the clamped player centre',
        ).toBeLessThanOrEqual(gait === 'gallop' ? 76 : 28);
      }
    } finally {
      await observation.evaluate(({ frame }) => cancelAnimationFrame(frame));
      await observation.dispose();
    }

    // Arrival still requires the original destination, both frames and genuine travel.
    await expect
      .poll(
        async () => {
          const current = await readMotion(page, sceneKey);
          return {
            idle: current.textureKey === idleTexture && current.speed < 4,
            atTarget: Math.hypot(current.x - target.x, current.y - target.y) < 60,
            travelled: Math.hypot(current.x - initial.x, current.y - initial.y) > 180,
          };
        },
        { intervals: [150], timeout: 10_000 },
      )
      .toEqual({ idle: true, atTarget: true, travelled: true });
  } finally {
    if (gait === 'gallop') await page.keyboard.up('Shift');
  }
}

test('the walking and companion checks cover every walkable scene in the manifest', () => {
  expect([...new Set(LOCATION_ROUTES.map(({ scene }) => scene))].sort()).toEqual(
    [...CLICK_NAVIGATION_SCENE_CLASSIFICATION.supported].sort(),
  );
});

function createWalkableSave(scene: string) {
  let save = createDefaultSave();
  save.profile.name = 'Valley walker';
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  if (scene === 'StarlightArcadeScene')
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
  if (scene === 'GrandFinalVenueScene' || scene === 'GrandFinalRoomScene') {
    save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
    for (const cup of Object.values(RACE_HUB_CUPS)) {
      for (const courseId of cup.courseIds) {
        const trail = getRiderTrailKey(courseId);
        if (trail) save = recordCupTrail(save, trail, 0).save;
        else save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
      }
    }
    save = applyGrandFinalInvitation(save, 'world').save;
  }
  return save;
}

for (const location of LOCATION_ROUTES) {
  test(`click navigation plays the correct gait in ${location.name}`, async ({ page }) => {
    await page.addInitScript(
      ({ key, save }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
      },
      { key: SAVE_STORAGE_KEY, save: createWalkableSave(location.scene) },
    );
    await page.goto('/?diagnostics=1');
    await waitForNamedObject(page, 'TitleScene', 'title-menu-new-game');
    await startScene(page, location.scene, location.data);
    await waitForNamedObject(page, location.scene, 'world-player-unicorn');
    await waitForNamedObject(page, location.scene, 'luma-valley-companion');
    await positionPlayer(page, location.scene, location.from);
    const followBounds = location.name.includes('clubhouse')
      ? undefined
      : FOLLOW_BOUNDS[location.scene];
    await verifyClickGait(page, location.scene, location.to, 'walk', followBounds);

    if (location.gallop) {
      // Reuse the independently checked ground route, not a potentially interactive return point.
      await positionPlayer(page, location.scene, location.from);
      await verifyClickGait(page, location.scene, location.to, 'gallop', followBounds);
    }
  });
}
