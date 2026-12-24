import { expect, test, type Page } from '@playwright/test';
import { clickNamedObject, waitForNamedObject } from '../support/browserDiagnostics';

const SCENE_WAIT_TIMEOUT_MS = 12_000;
const STANDARD_RACE_SCENE = 'RaceScene';
const TUTORIAL_RACE_SCENE = 'NovaTutorialRaceScene';

interface DiagnosticObject {
  name: string;
  visible: boolean;
  interactive: boolean;
  textureKey: string | null;
}

interface DiagnosticSceneState {
  raceStarted: boolean | null;
  raceGrounded: boolean | null;
  forwardControlMultiplier: number | null;
}

interface BrowserDiagnosticsApi {
  snapshot(): {
    activeScenes: string[];
    scenes: Array<{
      key: string;
      objects: DiagnosticObject[];
    }>;
  };
  sceneState(sceneKey: string): DiagnosticSceneState | null;
  startScene(sceneKey: string, data?: object): void;
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction(
    (expectedScene) => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      };
      return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .activeScenes.includes(expectedScene);
    },
    sceneKey,
    { timeout: SCENE_WAIT_TIMEOUT_MS },
  );
}

async function startRace(page: Page, sceneKey = STANDARD_RACE_SCENE): Promise<void> {
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await page.evaluate((raceSceneKey) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.startScene(raceSceneKey);
  }, sceneKey);
  await waitForScene(page, sceneKey);
  const controls = page.locator('[data-race-mobile-controls="true"]');
  await expect(controls).toHaveJSProperty('hidden', false);
  await expect(controls).toBeVisible();
  // The race input manager sets the idle multiplier after initialising its Run target.
  await waitForRunState(page, sceneKey, false);
}

async function expectControlsBelowCanvas(page: Page): Promise<void> {
  await expect(page.locator('#game-shell')).toHaveClass(/\brace-mobile-controls-active\b/);
  const layout = await page.locator('#game-container').evaluate((playArea) => {
    const controls = document.querySelector('[data-race-mobile-controls="true"]');
    if (!controls) throw new Error('Race controls are missing from the game shell.');

    // Read both bounds in one browser task, after the deck has activated its layout.
    const playAreaBox = playArea.getBoundingClientRect();
    const controlsBox = controls.getBoundingClientRect();
    return {
      playAreaHeight: playAreaBox.height,
      controlsHeight: controlsBox.height,
      controlsTop: controlsBox.top,
      playAreaBottom: playAreaBox.bottom,
      overflow: getComputedStyle(playArea).overflow,
    };
  });

  expect(layout.playAreaHeight).toBeGreaterThan(0);
  expect(layout.controlsHeight).toBeGreaterThan(0);
  expect(layout.overflow).toBe('hidden');
  expect(layout.controlsTop).toBeGreaterThanOrEqual(layout.playAreaBottom - 2);
}

async function expectLandscapeControlsAroundClearTrack(page: Page): Promise<void> {
  const canvasBox = await page.locator('#game-container canvas').boundingBox();
  const controlsBox = await page.locator('[data-race-mobile-controls="true"]').boundingBox();
  const runBox = await page.locator('[data-race-action="run"]').boundingBox();
  const jumpBox = await page.locator('[data-race-action="jump"]').boundingBox();

  expect(canvasBox).not.toBeNull();
  expect(controlsBox).not.toBeNull();
  expect(runBox).not.toBeNull();
  expect(jumpBox).not.toBeNull();
  if (!canvasBox || !controlsBox || !runBox || !jumpBox) {
    return;
  }

  // The accepted landscape composition is an overlay aligned to the canvas, not the
  // portrait/phone control deck below it. Only the real corner targets may cover it.
  expect(Math.abs(controlsBox.x - canvasBox.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(controlsBox.y - canvasBox.y)).toBeLessThanOrEqual(2);
  expect(Math.abs(controlsBox.width - canvasBox.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(controlsBox.height - canvasBox.height)).toBeLessThanOrEqual(2);
  expect(runBox.x + runBox.width).toBeLessThan(canvasBox.x + canvasBox.width * 0.36);
  expect(jumpBox.x).toBeGreaterThan(canvasBox.x + canvasBox.width * 0.64);
}

async function expectCanvasControlsDisabled(page: Page, sceneKey: string): Promise<void> {
  // A scene can be active during preload, with the HTML deck visible while its
  // canvas objects are still empty. Capture the snapshot that proves both the
  // scene-created assistance control and the frame-created manual input exist.
  const ready = await page.waitForFunction(
    (activeSceneKey) => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      };
      const snapshot = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot();
      if (!snapshot?.activeScenes.includes(activeSceneKey)) return false;
      const objects = snapshot.scenes.find((scene) => scene.key === activeSceneKey)?.objects;
      if (
        !objects?.some((object) => object.name === 'race-assistance-toggle') ||
        !objects.some((object) => object.name === 'race-run-touch-zone')
      ) {
        return false;
      }
      return objects;
    },
    sceneKey,
    { timeout: SCENE_WAIT_TIMEOUT_MS },
  );
  const sceneObjects = (await ready.jsonValue()) as DiagnosticObject[];
  await ready.dispose();
  const objectByName = (name: string): DiagnosticObject | null =>
    sceneObjects.find((object) => object.name === name) ?? null;

  // The touch deck owns Leave race; its retired canvas Exit counterpart must stay absent.
  expect(objectByName('r6-wp6.18h:canvas-exit')).toBeNull();

  for (const name of [
    'r6-wp6.18h:canvas-jump-target',
    'r6-wp6.18h:canvas-jump-shadow',
    'r6-wp6.18h:canvas-jump-label',
    'r6-wp6.18h:canvas-jump-hint',
    'race-run-button',
    'race-run-label',
    'race-run-hint',
    'race-assistance-control',
  ]) {
    const object = objectByName(name);
    expect(object, `Expected ${name} in ${sceneKey}`).not.toBeNull();
    expect(object?.visible).toBe(false);
  }

  for (const name of [
    'r6-wp6.18h:canvas-jump-target',
    'race-run-touch-zone',
    'race-assistance-toggle',
  ]) {
    const object = objectByName(name);
    expect(object, `Expected ${name} input in ${sceneKey}`).not.toBeNull();
    expect(object?.interactive).toBe(false);
  }
}

async function waitForRunState(page: Page, sceneKey: string, running: boolean): Promise<void> {
  await page.waitForFunction(
    ({ activeSceneKey, expectedRunning }) => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      };
      const multiplier =
        diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.sceneState(
          activeSceneKey,
        )?.forwardControlMultiplier;
      return expectedRunning ? Number(multiplier) > 0.5 : multiplier === 0;
    },
    { activeSceneKey: sceneKey, expectedRunning: running },
    { timeout: SCENE_WAIT_TIMEOUT_MS },
  );
}

async function setRunHeld(page: Page, sceneKey: string, held: boolean): Promise<void> {
  const run = page.locator('[data-race-action="run"]');
  await run.dispatchEvent(held ? 'pointerdown' : 'pointerup', {
    pointerId: 7,
    pointerType: 'touch',
    isPrimary: true,
    buttons: held ? 1 : 0,
  });
  await waitForRunState(page, sceneKey, held);
}

async function waitForPlayerRaceFrame(
  page: Page,
  sceneKey: string,
  textureKey: string,
): Promise<void> {
  await page.waitForFunction(
    ({ sceneKey, textureKey }) => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      };
      const scene = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .scenes.find(({ key }) => key === sceneKey);
      return (
        scene?.objects.find(({ name }) => name === 'race-player-unicorn')?.textureKey === textureKey
      );
    },
    { sceneKey, textureKey },
    { timeout: 8_000 },
  );
}

async function performRealJump(page: Page, sceneKey: string): Promise<void> {
  const jump = page.locator('[data-race-action="jump"]');
  await page.waitForFunction((activeSceneKey) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    const state = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.sceneState(activeSceneKey);
    return state?.raceStarted === true && state.raceGrounded === true;
  }, sceneKey);

  await jump.dispatchEvent('pointerdown', {
    pointerId: 8,
    pointerType: 'touch',
    isPrimary: false,
    buttons: 1,
  });
  try {
    await page.waitForFunction((activeSceneKey) => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      };
      return (
        diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.sceneState(activeSceneKey)
          ?.raceGrounded === false
      );
    }, sceneKey);
  } finally {
    await jump.dispatchEvent('pointerup', {
      pointerId: 8,
      pointerType: 'touch',
      isPrimary: false,
      buttons: 0,
    });
  }
}

test.describe('portrait mobile race controls', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('keeps large standard race controls outside the play area and drives the real inputs', async ({
    page,
  }) => {
    await startRace(page);
    await expectControlsBelowCanvas(page);

    const run = page.locator('[data-race-action="run"]');
    const jump = page.locator('[data-race-action="jump"]');
    const help = page.locator('[data-race-action="help"]');
    const leave = page.locator('[data-race-action="leave"]');

    const runBox = await run.boundingBox();
    const jumpBox = await jump.boundingBox();
    const helpBox = await help.boundingBox();
    const leaveBox = await leave.boundingBox();
    expect(runBox?.height ?? 0).toBeGreaterThanOrEqual(140);
    expect(jumpBox?.height ?? 0).toBeGreaterThanOrEqual(140);
    expect(helpBox?.height ?? 0).toBeGreaterThanOrEqual(64);
    expect(leaveBox?.height ?? 0).toBeGreaterThanOrEqual(64);

    await expectCanvasControlsDisabled(page, STANDARD_RACE_SCENE);

    await expect(help).toContainText('Race help:');
    const helpBefore = await help.textContent();
    await help.tap();
    await expect.poll(() => help.textContent()).not.toBe(helpBefore);

    await setRunHeld(page, STANDARD_RACE_SCENE, true);
    await waitForPlayerRaceFrame(page, STANDARD_RACE_SCENE, 'player-unicorn-race--gallop-a');
    await waitForPlayerRaceFrame(page, STANDARD_RACE_SCENE, 'player-unicorn-race--gallop-b');
    await performRealJump(page, STANDARD_RACE_SCENE);
    await waitForRunState(page, STANDARD_RACE_SCENE, true);
    await setRunHeld(page, STANDARD_RACE_SCENE, false);

    await leave.tap();
    await waitForScene(page, 'RainbowRunEntryScene');
    await expect(page.locator('[data-race-mobile-controls="true"]')).toBeHidden();
  });

  test('uses the same large control deck for Nova first-run tutorial', async ({ page }) => {
    await startRace(page, TUTORIAL_RACE_SCENE);
    await expectControlsBelowCanvas(page);
    await expectCanvasControlsDisabled(page, TUTORIAL_RACE_SCENE);

    const run = page.locator('[data-race-action="run"]');
    const jump = page.locator('[data-race-action="jump"]');
    const runBox = await run.boundingBox();
    const jumpBox = await jump.boundingBox();
    expect(runBox?.height ?? 0).toBeGreaterThanOrEqual(140);
    expect(jumpBox?.height ?? 0).toBeGreaterThanOrEqual(140);

    const playerTexture = 'player-unicorn-nova-first-run';
    await waitForPlayerRaceFrame(page, TUTORIAL_RACE_SCENE, playerTexture);
    await setRunHeld(page, TUTORIAL_RACE_SCENE, true);
    await waitForPlayerRaceFrame(page, TUTORIAL_RACE_SCENE, `${playerTexture}--gallop-a`);
    await waitForPlayerRaceFrame(page, TUTORIAL_RACE_SCENE, `${playerTexture}--gallop-b`);
    await performRealJump(page, TUTORIAL_RACE_SCENE);
    await waitForPlayerRaceFrame(page, TUTORIAL_RACE_SCENE, `${playerTexture}--celebrate`);
    await waitForRunState(page, TUTORIAL_RACE_SCENE, true);
    await setRunHeld(page, TUTORIAL_RACE_SCENE, false);
    await waitForPlayerRaceFrame(page, TUTORIAL_RACE_SCENE, playerTexture);

    await page.locator('[data-race-action="leave"]').tap();
    await waitForScene(page, 'RainbowRunEntryScene');
    await expect(page.locator('[data-race-mobile-controls="true"]')).toBeHidden();
  });

  test('Race again releases held touch controls before the next countdown', async ({ page }) => {
    test.setTimeout(75_000);
    await startRace(page);
    const run = page.locator('[data-race-action="run"]');
    const jump = page.locator('[data-race-action="jump"]');

    await setRunHeld(page, STANDARD_RACE_SCENE, true);
    await waitForNamedObject(page, STANDARD_RACE_SCENE, 'race-finish-restart-zone');
    await expect(run).toHaveClass(/is-active/);
    await jump.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 8, buttons: 1 });
    await expect(jump).toHaveClass(/is-active/);

    await clickNamedObject(page, STANDARD_RACE_SCENE, 'race-finish-restart-zone');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          return api?.sceneState('RaceScene')?.raceStarted;
        }),
      )
      .toBe(false);
    await expect(run).not.toHaveClass(/is-active/);
    await expect(jump).not.toHaveClass(/is-active/);
    await waitForRunState(page, STANDARD_RACE_SCENE, false);

    await setRunHeld(page, STANDARD_RACE_SCENE, true);
    await performRealJump(page, STANDARD_RACE_SCENE);
    await setRunHeld(page, STANDARD_RACE_SCENE, false);
  });
});

test.describe('landscape mobile race controls', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

  test('keeps large corner controls around a clear landscape track centre', async ({ page }) => {
    // The retained real countdown, RUN hold and JUMP edge complete in ~80 seconds on
    // the repository's software renderer; this remains bounded below the CI shard budget.
    test.setTimeout(90_000);
    await startRace(page);
    await expectLandscapeControlsAroundClearTrack(page);
    await expectCanvasControlsDisabled(page, STANDARD_RACE_SCENE);

    for (const action of ['run', 'jump']) {
      const box = await page.locator(`[data-race-action="${action}"]`).boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(122);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(122);
    }

    await setRunHeld(page, STANDARD_RACE_SCENE, true);
    await performRealJump(page, STANDARD_RACE_SCENE);
    await waitForRunState(page, STANDARD_RACE_SCENE, true);
    await setRunHeld(page, STANDARD_RACE_SCENE, false);
  });

  test('can resume the same paused race after rotating to portrait', async ({ page }) => {
    await startRace(page);
    const root = page.locator('[data-race-mobile-controls="true"]');
    const run = page.locator('[data-race-action="run"]');
    const jump = page.locator('[data-race-action="jump"]');
    const pause = page.locator('[data-race-action="pause"]');
    const resume = page.locator('[data-race-action="resume"]');

    await setRunHeld(page, STANDARD_RACE_SCENE, true);
    await pause.tap();
    await expect(root).toHaveClass(/is-paused/);
    await expect(resume).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(root).not.toHaveClass(/is-landscape-tablet/);
    await expect(resume).toBeVisible();
    await expect(run).toBeHidden();
    await expect(jump).toBeHidden();

    await resume.tap();
    await expect(root).not.toHaveClass(/is-paused/);
    await expect(run).toBeVisible();
    await expect(jump).toBeVisible();
    await waitForRunState(page, STANDARD_RACE_SCENE, false);
    await setRunHeld(page, STANDARD_RACE_SCENE, true);
    await setRunHeld(page, STANDARD_RACE_SCENE, false);
  });
});

test.describe('hybrid touch race controls', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: false });

  test('loads the touch deck when touch is available but the primary pointer is fine', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window.navigator, 'maxTouchPoints', {
        configurable: true,
        get: () => 5,
      });
      const nativeMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query: string): MediaQueryList => {
        if (query.includes('(pointer: coarse)') || query.includes('(any-pointer: coarse)')) {
          return {
            matches: false,
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => false,
          };
        }
        return nativeMatchMedia(query);
      };
    });

    await page.goto('/?scene=race&diagnostics=1');
    await waitForScene(page, STANDARD_RACE_SCENE);
    await expect(page.locator('[data-race-mobile-controls="true"]')).toBeVisible();
    await expectControlsBelowCanvas(page);
    await expectCanvasControlsDisabled(page, STANDARD_RACE_SCENE);
    await expect(page.locator('[data-race-action="run"]')).toBeVisible();
    await expect(page.locator('[data-race-action="jump"]')).toBeVisible();
  });
});
