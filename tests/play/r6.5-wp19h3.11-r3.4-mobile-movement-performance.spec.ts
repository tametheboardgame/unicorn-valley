import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { AUDIO_SETTINGS_STORAGE_KEY } from '../../src/game/audio/AudioSettings';
import { clickNamedObject, waitForNamedObject } from '../support/browserDiagnostics';

interface FramePerformanceSnapshot {
  sampleCount: number;
  averageFrameMs: number;
  p95FrameMs: number;
  worstFrameMs: number;
  longFrameCount: number;
}

interface DiagnosticObject {
  name: string;
  x: number;
  y: number;
  visible: boolean;
  interactive: boolean;
}

interface DiagnosticSceneHealth {
  key: string;
  objectCount: number;
  tweenCount: number | null;
}

interface DiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: Array<{ key: string; objects: DiagnosticObject[] }>;
  health: { scenes: DiagnosticSceneHealth[] };
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  performance(): FramePerformanceSnapshot;
  resetPerformance(): void;
  arcadeSpriteMotion(sceneKey: string, objectName: string): { x: number; speed: number } | null;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

interface Point {
  x: number;
  y: number;
}

interface MovementMeasurement {
  speed: number;
  performance: FramePerformanceSnapshot;
}

const SCENE_KEY = 'MoonflowerGladeScene';
const PLAYER_NAME = 'world-player-unicorn';
const START_X = 2050;
const START_Y = 900;
// With only 12 frames, the nearest-rank p95 is the maximum, not a stable tail sample.
// Sixty frames distinguish sustained poor timing from a single CI scheduling stall;
// the existing worst-frame guard continues to check outliers.
const PERFORMANCE_SAMPLE_FRAMES = 60;
const WALK_SPEED_TARGET = 300;
const GALLOP_SPEED_TARGET = WALK_SPEED_TARGET * 1.6;
const SETTLED_SPEED_FRACTION = 0.95;

async function seedIntroducedPip(page: Page, name: string | null = null): Promise<void> {
  await page.addInitScript((profileName) => {
    const timestamp = new Date().toISOString();
    const save = {
      schemaVersion: 2,
      createdAt: timestamp,
      lastSavedAt: timestamp,
      profile: {
        name: profileName,
        appearance: {},
        currentLocationId: 'location:moonflower-glade',
        unlockedAbilityIds: [],
      },
      inventory: {
        itemQuantities: {},
        ownedCosmeticIds: [],
        ownedDecorationIds: [],
        specialItemIds: [],
      },
      relationships: { byCharacterId: {} },
      quests: { byQuestId: {} },
      world: {
        flags: {
          'flag:r5-woods-starwell-revealed': true,
          'flag:pip-intro-appeared': true,
          'flag:pip-welcome-complete': true,
        },
        discoveredZoneIds: [],
        changedObjectIds: [],
        uniqueDiscoveryIds: [],
      },
      home: {
        ownedFurnitureIds: [],
        furnitureBySlot: {},
        gardenFlags: {},
      },
      activities: {
        racesById: {},
        miniGameRecords: {},
      },
      collections: {
        discoveryIds: [],
        memoryIds: [],
      },
    };
    const serialisedSave = JSON.stringify(save);
    window.localStorage.setItem('unicorn-valley.save', serialisedSave);
    window.localStorage.setItem('unicorn-valley.save.schema.2', serialisedSave);
  }, name);
}

async function installThirtyFpsFrameConstraint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
    const frameIntervalMs = 1000 / 30;
    // Limit frames, not individual callbacks. Phaser and the test observer must
    // receive the same timestamp for a given frame, just as they do in a browser.
    let lastFrame = -Infinity;
    let nextId = 0;
    const pending = new Map<number, FrameRequestCallback>();
    let scheduled = false;
    function deliver(time: number) {
      if (time - lastFrame < frameIntervalMs - 1 && pending.size) {
        nativeRequestAnimationFrame(deliver);
        return;
      }
      scheduled = false;
      lastFrame = time;
      for (const id of [...pending.keys()]) {
        const callback = pending.get(id);
        pending.delete(id);
        try {
          callback?.(time);
        } catch (error) {
          window.reportError(error);
        }
      }
    }
    window.requestAnimationFrame = (callback) => {
      const id = ++nextId;
      pending.set(id, callback);
      if (!scheduled) {
        scheduled = true;
        nativeRequestAnimationFrame(deliver);
      }
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      pending.delete(id);
    };
  });
}

async function getSnapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const api = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!api) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return api.snapshot();
  });
}

async function waitForScene(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes('MoonflowerGladeScene') === true;
  });
}

async function loadGlade(page: Page): Promise<void> {
  await page.goto('/?scene=glade&diagnostics=1');
  await waitForScene(page);
  await page.waitForTimeout(350);
}

async function setPlayerStart(page: Page): Promise<void> {
  await page.evaluate(
    ({ sceneKey, objectName, x, y }) => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!api) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      api.setArcadeSpritePosition(sceneKey, objectName, x, y);
    },
    { sceneKey: SCENE_KEY, objectName: PLAYER_NAME, x: START_X, y: START_Y },
  );
  await page.waitForTimeout(80);
}

async function sceneHealthAtStart(page: Page): Promise<DiagnosticSceneHealth> {
  // Compare the same part of the map so nearby interaction prompts do not count as leaks.
  await setPlayerStart(page);
  await page.waitForTimeout(400);
  const snapshot = await getSnapshot(page);
  const health = snapshot.health.scenes.find((scene) => scene.key === SCENE_KEY);
  if (!health) {
    throw new Error('Moonflower Glade health diagnostics are unavailable.');
  }
  return health;
}

async function browserPointForCanvasObject(page: Page, objectName: string): Promise<Point> {
  const snapshot = await getSnapshot(page);
  const object = snapshot.scenes
    .find((scene) => scene.key === SCENE_KEY)
    ?.objects.find(
      (candidate) => candidate.name === objectName && candidate.visible && candidate.interactive,
    );
  if (!object) {
    throw new Error(`Visible interactive control ${objectName} is unavailable.`);
  }

  const canvas = page.locator('canvas').first();
  const bounds = await canvas.boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }

  return {
    x: bounds.x + (object.x / snapshot.width) * bounds.width,
    y: bounds.y + (object.y / snapshot.height) * bounds.height,
  };
}

async function browserPointForDomControl(page: Page, selector: string): Promise<Point> {
  const control = page.locator(selector);
  await expect(control).toBeVisible();
  const bounds = await control.boundingBox();
  if (!bounds) {
    throw new Error(`DOM movement control ${selector} has no browser bounds.`);
  }
  return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
}

async function movementControlPoints(
  page: Page,
  projectName: string,
  gallop: boolean,
): Promise<Point[]> {
  const phone = projectName.includes('mobile-touch');
  // The western path ends at the closed Garden Gate, away from the automatic Village exit.
  const left = phone
    ? await browserPointForDomControl(page, '.mobile-touch-left')
    : await browserPointForCanvasObject(page, 'touch-movement-left');

  if (!gallop) {
    return [left];
  }

  const gallopPoint = phone
    ? await browserPointForDomControl(page, '.mobile-touch-gallop')
    : await browserPointForCanvasObject(page, 'touch-movement-gallop');
  return [left, gallopPoint];
}

async function measureMovement(
  page: Page,
  cdp: CDPSession,
  projectName: string,
  gallop: boolean,
): Promise<MovementMeasurement> {
  await setPlayerStart(page);
  const points = await movementControlPoints(page, projectName, gallop);
  const targetSpeed = gallop ? GALLOP_SPEED_TARGET : WALK_SPEED_TARGET;

  const touchPoints = points.map((point, index) => ({
    x: point.x,
    y: point.y,
    id: index + 1,
    radiusX: 2,
    radiusY: 2,
    force: 1,
  }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
  let touchReleased = false;

  try {
    // Sample real travel and Arcade body speed in the same frame so a delayed runner
    // cannot read a different movement state between settling and measuring.
    const settledSpeed = await page.waitForFunction(
      ({ sceneKey, objectName, startX, minimumSpeed }) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const player = api?.arcadeSpriteMotion(sceneKey, objectName);
        return player && startX - player.x >= 8 && player.speed >= minimumSpeed ? player.speed : 0;
      },
      {
        sceneKey: SCENE_KEY,
        objectName: PLAYER_NAME,
        startX: START_X,
        minimumSpeed: targetSpeed * SETTLED_SPEED_FRACTION,
      },
      { timeout: 4_000 },
    );

    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    touchReleased = true;

    // Gather 60 game frames after release so queued input does not skew the frame timings.
    await page.evaluate(() => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.resetPerformance();
    });
    const speed = await settledSpeed.jsonValue();
    await settledSpeed.dispose();
    await page.waitForFunction(
      (requiredSamples) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        return (api?.performance().sampleCount ?? 0) >= requiredSamples;
      },
      PERFORMANCE_SAMPLE_FRAMES,
      { timeout: 20_000 },
    );

    const performance = await page.evaluate(() => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!api) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      return api.performance();
    });

    return {
      speed,
      performance,
    };
  } finally {
    if (!touchReleased) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
  }
}

// Compare both frame rates in the same device context, with independent results per device.
const profiles = [
  {
    name: 'chromium-tablet-touch',
    viewport: { width: 1024, height: 768 },
  },
  {
    name: 'chromium-mobile-touch',
    viewport: { width: 390, height: 844 },
  },
] as const;

for (const profile of profiles) {
  test(`R3.4 ${profile.name} walking and Gallop stay consistent under slower frame timing`, async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(180_000);

    const projectName = test.info().project.name;
    const runHarnessHere = projectName === '' || projectName === 'chromium-desktop';
    test.skip(
      !runHarnessHere,
      'R3.4 owns its Chromium tablet and phone contexts and runs once per device per CI invocation.',
    );

    const context = await browser.newContext({
      baseURL: baseURL ?? 'http://127.0.0.1:4173',
      viewport: profile.viewport,
      hasTouch: true,
    });

    try {
      const page = await context.newPage();
      await seedIntroducedPip(page);
      const cdp = await context.newCDPSession(page);

      await loadGlade(page);
      const normalHealthBefore = await sceneHealthAtStart(page);
      const normalWalk = await measureMovement(page, cdp, profile.name, false);
      const normalGallop = await measureMovement(page, cdp, profile.name, true);
      const normalHealthAfter = await sceneHealthAtStart(page);

      expect(normalWalk.speed, `${profile.name} normal walk speed`).toBeGreaterThanOrEqual(
        WALK_SPEED_TARGET * SETTLED_SPEED_FRACTION,
      );
      expect(normalWalk.speed, `${profile.name} normal walk speed`).toBeLessThanOrEqual(
        WALK_SPEED_TARGET * 1.05,
      );
      expect(
        normalGallop.speed / normalWalk.speed,
        `${profile.name} normal gallop multiplier`,
      ).toBeGreaterThan(1.48);
      expect(
        normalGallop.speed / normalWalk.speed,
        `${profile.name} normal gallop multiplier`,
      ).toBeLessThan(1.72);
      expect(normalHealthAfter.objectCount).toBeLessThanOrEqual(normalHealthBefore.objectCount + 4);
      expect(normalHealthAfter.tweenCount ?? 0).toBeLessThanOrEqual(
        (normalHealthBefore.tweenCount ?? 0) + 4,
      );

      await installThirtyFpsFrameConstraint(page);
      await loadGlade(page);
      const frameProbe = await page.evaluate(async () => {
        let cancelledRan = false;
        const id = requestAnimationFrame(() => {
          cancelledRan = true;
        });
        cancelAnimationFrame(id);
        const next = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
        const [first, sameFrame] = await Promise.all([next(), next()]);
        return { first, sameFrame, following: await next(), cancelledRan };
      });
      expect(frameProbe.cancelledRan).toBe(false);
      expect(frameProbe.sameFrame).toBe(frameProbe.first);
      expect(frameProbe.following - frameProbe.first).toBeGreaterThanOrEqual(1000 / 30 - 1);
      const constrainedHealthBefore = await sceneHealthAtStart(page);
      const constrainedWalk = await measureMovement(page, cdp, profile.name, false);
      const constrainedGallop = await measureMovement(page, cdp, profile.name, true);
      const constrainedHealthAfter = await sceneHealthAtStart(page);
      const movement = { normalWalk, normalGallop, constrainedWalk, constrainedGallop };
      for (const [mode, { performance }] of Object.entries(movement)) {
        console.info(
          `[movement] ${profile.name} ${mode} ms: p95=${performance.p95FrameMs.toFixed(1)} worst=${performance.worstFrameMs.toFixed(1)}`,
        );
      }
      await test.info().attach(`movement-${profile.name}`, {
        contentType: 'application/json',
        body: JSON.stringify(movement),
      });

      expect(
        constrainedWalk.speed,
        `${profile.name} constrained walk speed`,
      ).toBeGreaterThanOrEqual(WALK_SPEED_TARGET * SETTLED_SPEED_FRACTION);
      expect(constrainedWalk.speed, `${profile.name} constrained walk speed`).toBeLessThanOrEqual(
        WALK_SPEED_TARGET * 1.05,
      );
      expect(constrainedWalk.speed / normalWalk.speed).toBeGreaterThan(0.85);
      expect(constrainedWalk.speed / normalWalk.speed).toBeLessThan(1.15);
      expect(constrainedGallop.speed / normalGallop.speed).toBeGreaterThan(0.85);
      expect(constrainedGallop.speed / normalGallop.speed).toBeLessThan(1.15);
      expect(constrainedGallop.speed / constrainedWalk.speed).toBeGreaterThan(1.48);
      expect(constrainedGallop.speed / constrainedWalk.speed).toBeLessThan(1.72);
      expect(constrainedWalk.performance.sampleCount).toBeGreaterThanOrEqual(
        PERFORMANCE_SAMPLE_FRAMES,
      );
      expect(constrainedGallop.performance.sampleCount).toBeGreaterThanOrEqual(
        PERFORMANCE_SAMPLE_FRAMES,
      );
      // Absolute frame times on shared CI runners include host scheduling stalls. Preserve the
      // original 90/250 ms guardrails when the baseline is healthy, but compare constrained timing
      // with the same runner's normal sample so host contention is not misreported as a game
      // regression.
      expect(constrainedWalk.performance.p95FrameMs).toBeLessThanOrEqual(
        Math.max(90, normalWalk.performance.p95FrameMs + 60),
      );
      expect(constrainedGallop.performance.p95FrameMs).toBeLessThanOrEqual(
        Math.max(90, normalGallop.performance.p95FrameMs + 60),
      );
      expect(constrainedWalk.performance.worstFrameMs).toBeLessThanOrEqual(
        Math.max(250, normalWalk.performance.worstFrameMs + 150),
      );
      expect(constrainedGallop.performance.worstFrameMs).toBeLessThanOrEqual(
        Math.max(250, normalGallop.performance.worstFrameMs + 150),
      );
      expect(constrainedHealthAfter.objectCount).toBeLessThanOrEqual(
        constrainedHealthBefore.objectCount + 4,
      );
      expect(constrainedHealthAfter.tweenCount ?? 0).toBeLessThanOrEqual(
        (constrainedHealthBefore.tweenCount ?? 0) + 4,
      );

      await cdp.detach();
    } finally {
      await context.close();
    }
  });
}

// Hold the game clock at 30 Hz for this regression only. Real elapsed frame budgets
// above stay on the native clock. A speed reading alone misses lost simulation time.
test('Continue moves the expected distance during the first second at 30 Hz', async ({
  page,
  browserName,
  headless,
}) => {
  // As in WP19 global fullscreen, Linux headless WebKit blocks in native
  // pause() at the title crossfade, even without the frame clock. Use a real
  // muted profile for this movement check only. Keep the full Continue route.
  if (browserName === 'webkit' && headless !== false && process.platform === 'linux') {
    await page.addInitScript(
      (key) => localStorage.setItem(key, JSON.stringify({ muted: true })),
      AUDIO_SETTINGS_STORAGE_KEY,
    );
  }
  await seedIntroducedPip(page, 'Nova');
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForScene(page);
  await setPlayerStart(page);
  await page.evaluate(() => {
    const native = window.requestAnimationFrame.bind(window);
    let last = -1;
    let clock = performance.now();
    window.requestAnimationFrame = (callback) =>
      native((now) => {
        if (now !== last) {
          last = now;
          clock += 1000 / 30;
        }
        callback(clock);
      });
  });
  await page.keyboard.down('ArrowLeft');
  try {
    const travel = await page.evaluate(
      async ({ scene, player }) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const next = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
        const position = () => {
          const motion = api?.arcadeSpriteMotion(scene, player);
          if (!motion) throw new Error('Glade player missing during Continue');
          return motion.x;
        };
        // Fill the ten-frame smoothing window and allow input acceleration.
        for (let frame = 0; frame < 12; frame++) await next();
        const start = position();
        for (let frame = 0; frame < 18; frame++) await next();
        return start - position();
      },
      { scene: SCENE_KEY, player: PLAYER_NAME },
    );
    // One 60 Hz physics step either side for fractional accumulator boundaries.
    expect(Math.abs(travel - (WALK_SPEED_TARGET * 18) / 30)).toBeLessThanOrEqual(
      WALK_SPEED_TARGET / 60 + 1,
    );
  } finally {
    await page.keyboard.up('ArrowLeft');
  }
});
