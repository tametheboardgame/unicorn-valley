import { expect, type Page, test } from '@playwright/test';
import { CRYSTAL_CASCADE_RACE_ID } from '../../src/content/r5RaceIds';
import { MEADOW_RAINBOW_REFLECTION_DISCOVERY_ID } from '../../src/content/r6MeadowRunContent';
import { PETAL_PARADE_RACE_ID } from '../../src/content/r65RaceExpansion';
import { pondLayout } from '../../src/game/activities/PondLeapLayout';
import {
  getPondLeapCourse,
  getPondLeapTimingChallenge,
} from '../../src/game/activities/PondLeapRules';
import { REGULAR_RACE_COURSE_IDS } from '../../src/game/racing/RaceCourse';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_SCHEMA_CHECKPOINT_STORAGE_KEY_PREFIX } from '../../src/game/save/SaveRepository';
import { RAINBOW_MEADOW_LAYOUT } from '../../src/game/world/RainbowMeadowMap';
import { arcadeCanvas } from '../support/arcadeCanvas';
import type { BrowserDiagnosticSnapshot } from '../support/browserDiagnostics';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForNamedObject,
  waitForReadySceneSnapshot,
  waitForScene,
} from '../support/browserDiagnostics';
import { movePlayer, tapWorldPoint } from '../support/starlightWorld';

const SAVE_KEY = 'unicorn-valley.save';

interface JustGamesLaunchReturnCase {
  gameId: string;
  sceneKey: string;
  variantId?: string;
  raceCup?: string;
  readyObjectName?: string;
  secondCataloguePage?: boolean;
}

const JUST_GAMES_LAUNCH_RETURN_CASES: readonly JustGamesLaunchReturnCase[] = [
  {
    gameId: 'rainbow-run-racing',
    raceCup: 'crystal',
    variantId: 'race-course:crystal-brook-crystal-cascade',
    sceneKey: 'RaceScene',
    readyObjectName: 'race-assistance-control',
  },
  { gameId: 'rainbow-disc', variantId: 'practice', sceneKey: 'RainbowDiscActivityScene' },
  {
    gameId: 'sunbeam-chess',
    sceneKey: 'ChessPlazaActivityScene',
    readyObjectName: 'sunbeam-chess:teacher',
  },
  {
    gameId: 'wobbly-cake',
    sceneKey: 'MapleBakingActivityScene',
    readyObjectName: 'h3-r2-baking-stage:recipe',
  },
  {
    gameId: 'firefly-lantern',
    variantId: 'multicolour',
    sceneKey: 'FireflyLanternScene',
    readyObjectName: 'firefly-lantern-ui',
  },
  {
    gameId: 'pond-leap',
    sceneKey: 'PondLeapActivityScene',
    readyObjectName: 'pond-leap:frog',
  },
  {
    gameId: 'pearl-pitch',
    sceneKey: 'PearlPitchScene',
    readyObjectName: 'pearl-pitch-ring',
    secondCataloguePage: true,
  },
  { gameId: 'coral-beachcombing', sceneKey: 'CoralBeachcombingActivityScene' },
  {
    gameId: 'cloud-claw',
    sceneKey: 'CloudClawScene',
    readyObjectName: 'cloud-claw-gantry',
    secondCataloguePage: true,
  },
  {
    gameId: 'starlight-reels',
    sceneKey: 'StarlightReelsScene',
    readyObjectName: 'starlight-reels-action',
    secondCataloguePage: true,
  },
  {
    gameId: 'pier-puck',
    sceneKey: 'PierPuckScene',
    readyObjectName: 'pier-puck-table',
    secondCataloguePage: true,
  },
  {
    gameId: 'tidepool-billiards',
    sceneKey: 'TidepoolBilliardsScene',
    readyObjectName: 'tidepool-billiards-board',
    secondCataloguePage: true,
  },
  {
    gameId: 'pier-pulse',
    sceneKey: 'PierPulseScene',
    readyObjectName: 'pier-pulse-board',
    secondCataloguePage: true,
  },
  {
    gameId: 'lantern-darts',
    sceneKey: 'LanternDartsScene',
    readyObjectName: 'lantern-darts-board',
    secondCataloguePage: true,
  },
  {
    gameId: 'moonlight-maze',
    sceneKey: 'MoonlightMazeScene',
    readyObjectName: 'moonlight-maze-board',
    secondCataloguePage: true,
  },
  {
    gameId: 'crystalarium',
    variantId: 'resonance-patterns',
    sceneKey: 'CrystalariumActivityScene',
    readyObjectName: 'crystalarium-full-cell:0',
  },
];

async function openJustGames(page: Page, previewRaces = false): Promise<void> {
  await page.addInitScript(() => window.localStorage.clear());
  await openDiagnostics(page, previewRaces ? '/?diagnostics=1&allRaces=1' : undefined);
  await waitForScene(page, 'TitleScene');
  await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
  await waitForScene(page, 'JustGamesScene');
}

async function assertJustGamesLaunchReturnContract(
  page: Page,
  entry: JustGamesLaunchReturnCase,
  exercise?: (page: Page, sceneKey: string) => Promise<void>,
): Promise<void> {
  if (entry.secondCataloguePage) {
    await clickNamedObject(page, 'JustGamesScene', 'just-games-catalogue-next');
  }
  await clickNamedObject(page, 'JustGamesScene', `just-games-card:${entry.gameId}`);

  if (entry.raceCup) {
    await clickNamedObject(page, 'JustGamesScene', `just-games-cup:${entry.raceCup}`);
  }
  if (entry.variantId) {
    await waitForNamedObject(page, 'JustGamesScene', `just-games-variant:${entry.variantId}`);
    await clickNamedObject(page, 'JustGamesScene', `just-games-variant:${entry.variantId}`);
  }

  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  if (entry.readyObjectName) {
    const readyScene = await waitForReadySceneSnapshot(page, entry.sceneKey, entry.readyObjectName);
    // Keep a positive assertion on the player-visible entry marker.
    expect(
      readyScene.objects.some((object) => object.name === entry.readyObjectName && object.visible),
    ).toBe(true);
  } else {
    await waitForScene(page, entry.sceneKey);
  }

  await exercise?.(page, entry.sceneKey);
  expect(await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)).toBeNull();

  await page.keyboard.press('Escape');
  await waitForScene(page, 'JustGamesScene');

  const snapshot = await getDiagnosticSnapshot(page);
  expect(snapshot.activeScenes).not.toContain(entry.sceneKey);

  if (entry.gameId === 'sunbeam-chess') {
    // A single ESC leaves the Academy at Just Games; a *fresh* second ESC
    // legitimately returns to Title. The same event must never do both.
    await page.keyboard.press('Escape');
    await waitForScene(page, 'TitleScene');
  }
}

test.describe('MG-WP4 reusable Just Games launch/return contract', () => {
  for (const entry of JUST_GAMES_LAUNCH_RETURN_CASES) {
    test(`${entry.gameId} launches sandboxed and returns through the shared contract`, async ({
      page,
    }) => {
      await openJustGames(page, Boolean(entry.raceCup));
      await assertJustGamesLaunchReturnContract(page, entry);
    });
  }
});

test.describe('Pier Puck on a rotating tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 720 } });
  test('steers from below the rink and pauses on rotation without a save', async ({ page }) => {
    await openJustGames(page);
    const game = JUST_GAMES_LAUNCH_RETURN_CASES.find(({ gameId }) => gameId === 'pier-puck');
    if (!game) throw new Error('Missing practice game');
    const canvas = page.locator('#game-container canvas');
    const piece = async (name: string) =>
      (await getDiagnosticSnapshot(page)).scenes
        .find((s) => s.key === 'PierPuckScene')
        ?.objects.find((o) => o.name === `pier-puck-${name}` && o.visible);
    await assertJustGamesLaunchReturnContract(page, game, async () => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect.poll(async () => (await piece('pad'))?.interactive).toBe(true);
      const pixels = await canvas.evaluate((el: HTMLCanvasElement) => ({
        width: el.width,
        height: el.height,
      }));
      expect(pixels.width / pixels.height).toBeCloseTo(3 / 4, 2);
      expect(pixels.width * pixels.height).toBeLessThanOrEqual(1280 * 720);
      const drag = await piece('pad');
      const action = await piece('action');
      const bounds = await canvas.boundingBox();
      if (!drag || !action || !bounds) throw new Error('Missing tablet controls');
      expect(bounds.height).toBeCloseTo(1024, 0);
      expect(drag.boundsY + drag.boundsHeight).toBeLessThan(action.boundsY);
      const tap = (x: number, y: number) =>
        page.touchscreen.tap(
          bounds.x + (x * bounds.width) / pixels.width,
          bounds.y + (y * bounds.height) / pixels.height,
        );
      await tap(action.x, action.y);
      await expect.poll(async () => (await piece('action-label'))?.text).toBe('Pause');
      await tap(drag.x + drag.boundsWidth * 0.32, drag.y);
      await expect
        .poll(async () => (await piece('player'))?.x)
        .toBeGreaterThan(pixels.width * 0.73);
      await page.setViewportSize({ width: 1024, height: 768 });
      await expect.poll(async () => (await piece('serve'))?.text).toBe('Paused');
      expect(await piece('pad')).toBeUndefined();
      await page.keyboard.press('Space');
      await expect.poll(async () => (await piece('action-label'))?.text).toBe('Pause');
    });
    await expect(canvas).toHaveAttribute('width', '1280');
    await expect(canvas).toHaveAttribute('height', '720');
  });
});

async function checkShellControls(page: Page, neighbours: string[]) {
  const group = page.locator('.global-game-controls');
  await expect(group).toHaveCount(1);
  const mute = group.locator('.global-mute-button');
  const fullscreen = group.locator('.global-fullscreen-button');
  await expect(mute).toHaveCount(1);
  await expect(fullscreen).toHaveCount(1);
  await mute.click({ trial: true });
  const supported = await page.evaluate(
    () =>
      document.fullscreenEnabled &&
      typeof document.documentElement.requestFullscreen === 'function' &&
      typeof document.exitFullscreen === 'function',
  );
  if (supported) await fullscreen.click({ trial: true });
  else await expect(fullscreen).toBeHidden();

  const controls = await group.boundingBox();
  if (!controls) throw new Error('Missing live controls');
  for (const selector of neighbours) {
    const box = await page.locator(selector).boundingBox();
    if (!box) throw new Error('Missing ' + selector);
    expect(
      box.x + box.width <= controls.x ||
        box.y + box.height <= controls.y ||
        box.x >= controls.x + controls.width ||
        box.y >= controls.y + controls.height,
      selector + ' overlaps shell controls at ' + JSON.stringify(page.viewportSize()),
    ).toBe(true);
  }
}

test('Moonbeam Mini Golf offers free practice without touching Adventure', async ({ page }) => {
  await openJustGames(page);
  for (let i = 0; i < 2; i++)
    await clickNamedObject(page, 'JustGamesScene', 'just-games-catalogue-next');
  const group = page.locator('.global-game-controls');
  const original = await group.elementHandle();
  const home = await group.boundingBox();
  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:moonbeam-golf');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  await expect(page.getByText(/Free practice · Six holes/)).toBeVisible();
  await page.getByRole('button', { name: 'Solo', exact: true }).click();
  await page.getByRole('button', { name: 'Skip tutorial' }).click();
  await expect(group).toHaveCount(1);
  expect(await group.boundingBox()).toEqual(home);
  const mute = group.locator('.global-mute-button');
  const initial = await mute.getAttribute('aria-pressed');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', String(initial !== 'true'));
  await mute.press('Enter');
  await expect(page.locator('dialog span').filter({ hasText: /Strokes 0/ })).toBeVisible();
  await expect(mute).toHaveAttribute('aria-pressed', String(initial));
  for (const [width, height] of [
    [768, 1024],
    [1024, 768],
    [390, 844],
    [844, 390],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await checkShellControls(page, [
      'dialog #exit',
      'dialog header strong',
      'dialog #lesson',
      'dialog #next',
    ]);
  }
  // Lose native capture while aiming, then release outside the course. The
  // aborted drag must neither strike the ball nor swallow the next key press.
  const course = page.locator('dialog canvas');
  const box = await course.boundingBox();
  if (!box) throw new Error('Missing golf course');
  await course.evaluate((node) => {
    node.addEventListener(
      'gotpointercapture',
      (event) => node.releasePointerCapture((event as PointerEvent).pointerId),
      { once: true },
    );
    node.addEventListener(
      'lostpointercapture',
      () => node.setAttribute('data-capture-lost', 'true'),
      { once: true },
    );
  });
  await page.mouse.move(box.x + 60, box.y + 60);
  await page.mouse.down();
  try {
    await page.mouse.move(box.x + 64, box.y + 64);
    await page.mouse.move(3, 3);
  } finally {
    await page.mouse.up();
  }
  await expect(course).toHaveAttribute('data-capture-lost', 'true');
  const score = page.locator('dialog section span');
  await expect(score).toContainText('Strokes 0');
  await page.keyboard.press('Space');
  await expect(score).toContainText('Strokes 1');
  await page.getByRole('button', { name: 'Exit', exact: true }).click();
  await waitForScene(page, 'JustGamesScene');
  await expect(page.locator('#game-shell > .global-game-controls')).toHaveCount(1);
  expect(await group.evaluate((node, before) => node === before, original)).toBe(true);
  await original?.dispose();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
});

test('Moonbeam Mini Golf releases controls on Escape, re-entry and forced shutdown', async ({
  page,
}) => {
  await openJustGames(page);
  for (let i = 0; i < 2; i++)
    await clickNamedObject(page, 'JustGamesScene', 'just-games-catalogue-next');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:moonbeam-golf');
  const group = page.locator('.global-game-controls');
  const original = await group.elementHandle();
  const play = () => clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  const lobby = page.getByText(/Free practice · Six holes/);
  const checkHome = async () => {
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(group).toHaveCount(1);
    expect(
      await group.evaluate(
        (node, before) => node === before && node.parentElement?.id === 'game-shell',
        original,
      ),
    ).toBe(true);
  };
  // Fail one native open, then exercise the same launch again.
  await page.evaluate(() => {
    const originalShow = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = () => {
      HTMLDialogElement.prototype.showModal = originalShow;
      document.body.dataset.golfOpenFailed = 'true';
      throw new DOMException('Cannot open dialog', 'InvalidStateError');
    };
  });
  await play();
  await expect(page.locator('body')).toHaveAttribute('data-golf-open-failed', 'true');
  await waitForScene(page, 'JustGamesScene');
  await checkHome();

  await play();
  await expect(lobby).toBeVisible();
  await expect(page.locator('dialog #panel')).toBeFocused();
  await checkShellControls(page, ['dialog #back', 'dialog #ready']);
  const fullscreen = group.locator('.global-fullscreen-button');
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page.evaluate(() => {
      document.documentElement.requestFullscreen = async () => {
        document.body.dataset.fullscreenDenied = 'true';
        throw new DOMException('Fullscreen denied', 'NotAllowedError');
      };
    });
    await fullscreen.click();
    await expect(page.locator('body')).toHaveAttribute('data-fullscreen-denied', 'true');
    await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
    await expect(lobby).toBeVisible();
  } else {
    await expect(fullscreen).toBeHidden();
  }
  await page.keyboard.press('Escape');
  await waitForScene(page, 'JustGamesScene');
  await checkHome();

  await play();
  await expect(lobby).toBeVisible();
  await page.getByRole('button', { name: 'Solo', exact: true }).click();
  await page.getByRole('button', { name: 'Skip tutorial' }).click();
  // Inspect in the same task as scene disposal, before queued native close.
  const released = await page.evaluate(async () => {
    const diagnostics = (
      window as Window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { startScene(key: string): Promise<void> };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) throw new Error('No diagnostics');
    await diagnostics.startScene('TitleScene');
    return {
      restored: !!document.querySelector('#game-shell > .global-game-controls'),
      removed: !document.querySelector('dialog'),
      arrowFree: window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }),
      ),
    };
  });
  expect(released).toEqual({ restored: true, removed: true, arrowFree: true });
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
  await checkHome();
  await original?.dispose();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
});

test.describe('Arcade keyboard and touch controls', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  const read = async (page: Page, scene: string, name: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === scene)
      ?.objects.find((object) => object.name === name);

  async function touchPoint(page: Page, x: number, y: number) {
    return (await arcadeCanvas(page)).point(x, y);
  }

  async function tap(page: Page, scene: string, name: string) {
    await waitForNamedObject(page, scene, name);
    const button = await read(page, scene, name);
    if (!button?.interactive) throw new Error(`The ${name} control is unavailable.`);
    const point = await touchPoint(page, button.x, button.y);
    await page.touchscreen.tap(point.x, point.y);
  }

  async function drag(page: Page, from: [number, number], to: [number, number]) {
    const touch = await page.context().newCDPSession(page);
    try {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [await touchPoint(page, ...from)],
      });
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [await touchPoint(page, ...to)],
      });
    } finally {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touch.detach();
    }
  }

  const scenarios: Record<string, (page: Page, scene: string) => Promise<void>> = {
    'tidepool-billiards': async (page, scene) => {
      const field = await read(page, scene, 'tidepool-billiards-aim');
      const slider = await read(page, scene, 'tidepool-billiards-power');
      if (!field?.displayWidth || !slider?.displayWidth) throw new Error('Missing table controls');
      const label = async (name: string) =>
        (await read(page, scene, `tidepool-billiards-${name}`))?.text;
      await tap(page, scene, 'tidepool-billiards-action');
      await page.keyboard.down('ArrowUp');
      try {
        await expect.poll(() => label('power-value')).not.toBe('Power 57%');
      } finally {
        await page.keyboard.up('ArrowUp');
      }
      await drag(
        page,
        [slider.x, slider.y],
        [slider.x + (slider.displayWidth - 34) * 0.3, slider.y],
      );
      await expect.poll(() => label('power-value')).toBe('Power 80%');
      await drag(page, [field.x, field.y], [field.x + field.displayWidth * 0.25, field.y + 40]);
      await tap(page, scene, 'tidepool-billiards-action');
      await expect.poll(() => label('tally')).toContain('7 shots left');
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect.poll(() => label('action-label')).toBe('Resume');
      const turned = await read(page, scene, 'tidepool-billiards-aim');
      expect(turned?.displayHeight).toBeGreaterThan(turned?.displayWidth ?? Infinity);
      expect(await label('power-value')).toBe('Power 80%');
      await tap(page, scene, 'tidepool-billiards-action');
      await expect.poll(() => label('action-label'), { timeout: 14000 }).toBe('Shoot');
      expect(await label('tally')).toContain('7 shots left');
    },
    'pearl-pitch': async (page, scene) => {
      const field = await read(page, scene, 'pearl-pitch-aim');
      if (!field?.displayWidth) throw new Error('Missing pitch controls');
      const step = field.displayWidth / 9.6;
      await page.keyboard.press('d');
      await expect
        .poll(async () => (await read(page, scene, 'pearl-pitch-pearl'))?.x)
        .toBeGreaterThan(field.x);
      await page.keyboard.press('ArrowLeft');
      await expect
        .poll(async () => (await read(page, scene, 'pearl-pitch-pearl'))?.x)
        .toBeCloseTo(field.x);
      await drag(page, [field.x - step, field.y], [field.x + step, field.y]);
      await expect
        .poll(async () => (await read(page, scene, 'pearl-pitch-pearl'))?.x)
        .toBeGreaterThan(field.x + step * 0.75);
      await page.keyboard.press('w');
      await expect
        .poll(async () => (await read(page, scene, 'pearl-pitch-tally'))?.text)
        .toContain('4 pearls left');
      await tap(page, scene, 'pearl-pitch-throw');
      await expect
        .poll(async () => (await read(page, scene, 'pearl-pitch-tally'))?.text)
        .toContain('3 pearls left');
    },
    'cloud-claw': async (page, scene) => {
      await tap(page, scene, 'cloud-claw-action');
      const gantryX = async () => (await read(page, scene, 'cloud-claw-gantry'))?.x ?? 0;
      const centre = await gantryX();
      const lever = await read(page, scene, 'cloud-claw-lever');
      if (!lever?.displayWidth) throw new Error('Missing claw lever');
      await page.keyboard.down('d');
      try {
        await expect.poll(gantryX).toBeGreaterThan(centre + 20);
      } finally {
        await page.keyboard.up('d');
      }
      await page.keyboard.down('ArrowLeft');
      try {
        await expect.poll(gantryX).toBeLessThan(centre);
      } finally {
        await page.keyboard.up('ArrowLeft');
      }
      const beforeDrag = await gantryX();
      const touch = await page.context().newCDPSession(page);
      try {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [await touchPoint(page, lever.x, lever.y)],
        });
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [await touchPoint(page, lever.x + lever.displayWidth * 0.2, lever.y)],
        });
        await expect.poll(gantryX).toBeGreaterThan(beforeDrag + 20);
      } finally {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await touch.detach();
      }
      await page.keyboard.press('s');
      await expect
        .poll(async () => (await read(page, scene, 'cloud-claw-action-label'))?.text)
        .toBe('Grabbing…');
    },
    'starlight-reels': async (page, scene) => {
      const action = async () => (await read(page, scene, 'starlight-reels-action-label'))?.text;
      await tap(page, scene, 'starlight-reels-action');
      await expect.poll(action).toBe('Stop reel 1');
      await page.keyboard.press('s');
      await expect.poll(action).toBe('Stop reel 2');
      await page.keyboard.press('ArrowDown');
      await expect.poll(action).toBe('Stop reel 3');
      await tap(page, scene, 'starlight-reels-action');
      await expect.poll(action).toBe('Play again');
    },
  };
  for (const entry of JUST_GAMES_LAUNCH_RETURN_CASES) {
    const exercise = scenarios[entry.gameId];
    if (!exercise) continue;
    test(`${entry.gameId} responds to keyboard aliases and touchscreen controls`, async ({
      page,
    }) => {
      await openJustGames(page);
      await assertJustGamesLaunchReturnContract(page, entry, exercise);
    });
  }
});

test('H6.9C Crystalarium full-game pattern persists in Just Games without adventure writes', async ({
  page,
}) => {
  await openJustGames(page);
  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:crystalarium');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:resonance-patterns');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  await waitForNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-cell:0');

  // This is the fresh Just Games session: complete the real controller-enforced
  // first-play lesson instead of invoking the pre-tutorial shortcut.
  await clickNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-grow');
  await clickNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-cell:2');
  await clickNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-cell:0');
  // The accepted first lesson now offers directly after the merge.
  await clickNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-offer');

  const progress = (await page.evaluate(() =>
    JSON.parse(localStorage.getItem('unicorn-valley:just-games:crystalarium:v1') ?? '{}'),
  )) as { completed?: number };
  expect(progress.completed).toBe(1);
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();

  await clickNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-exit');
  await waitForScene(page, 'JustGamesScene');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:crystalarium');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:resonance-patterns');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  await waitForNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-cell:0');

  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('unicorn-valley:just-games:crystalarium:v1') ?? '{}')
          .completed,
    ),
  ).toBe(1);
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
});

for (const { raceId, withAdventureSave } of [
  { raceId: CRYSTAL_CASCADE_RACE_ID, withAdventureSave: true },
  { raceId: PETAL_PARADE_RACE_ID, withAdventureSave: true },
  { raceId: PETAL_PARADE_RACE_ID, withAdventureSave: false },
]) {
  const saveState = withAdventureSave ? 'with Adventure progress' : 'with empty storage';
  test(`Just Games finish for ${raceId} ${saveState}`, async ({ page }) => {
    test.setTimeout(75_000);
    if (withAdventureSave) {
      const save = createDefaultSave();
      save.profile.name = 'Returning Adventure racer';
      for (const finishedId of REGULAR_RACE_COURSE_IDS.filter((id) => id !== raceId)) {
        save.activities.racesById[finishedId] = { bestTimeMs: 99_000, ribbonIds: [] };
      }
      await page.addInitScript(
        ({ key, value }) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
        },
        { key: SAVE_KEY, value: save },
      );
    }
    await openDiagnostics(page, withAdventureSave ? undefined : '/?diagnostics=1&allRaces=1');
    await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
    const adventureStorage = () =>
      page.evaluate((key) => {
        return Object.fromEntries(
          Object.keys(localStorage)
            .filter((candidate) => candidate === key || candidate.startsWith(`${key}.`))
            .map((candidate) => [candidate, localStorage.getItem(candidate)]),
        );
      }, SAVE_KEY);
    const before = await adventureStorage();
    expect(Boolean(before[SAVE_KEY])).toBe(withAdventureSave);

    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-run-racing');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-run-racing');
    await clickNamedObject(
      page,
      'JustGamesScene',
      raceId === CRYSTAL_CASCADE_RACE_ID ? 'just-games-cup:crystal' : 'just-games-cup:meadow',
    );
    await waitForNamedObject(page, 'JustGamesScene', `just-games-variant:${raceId}`);
    await clickNamedObject(page, 'JustGamesScene', `just-games-variant:${raceId}`);
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
    await page.keyboard.down('ArrowRight');
    try {
      await waitForNamedObject(page, 'RaceScene', 'race-finish-exit-zone', { polling: 250 });
    } finally {
      await page.keyboard.up('ArrowRight');
    }
    const race = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === 'RaceScene');
    expect(race?.objects.find(({ name }) => name === 'race-finish-rewards')?.text).toContain(
      'Practice only',
    );
    expect(race?.objects.some(({ text }) => /result saved|Pennant earned/i.test(text ?? ''))).toBe(
      false,
    );
    await clickNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
    await waitForScene(page, 'JustGamesScene');
    expect(await adventureStorage()).toEqual(before);

    await page.keyboard.press('Escape', { delay: 120 });
    await waitForNamedObject(page, 'JustGamesScene', 'just-games-cup:meadow');
    await page.keyboard.press('Escape', { delay: 120 });
    await waitForNamedObject(
      page,
      'TitleScene',
      withAdventureSave ? 'title-menu-continue' : 'title-menu-just-games',
    );
    expect(await adventureStorage()).toEqual(before);
  });
}

test('Just Games race results accept a quick key tap and keep the retry in practice', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openJustGames(page, true);
  // An Adventure checkpoint can arrive from another tab while Just Games is open.
  const checkpoint = createDefaultSave();
  checkpoint.profile.name = 'Returning Adventure racer';
  const checkpointKey = `${SAVE_SCHEMA_CHECKPOINT_STORAGE_KEY_PREFIX}${checkpoint.schemaVersion}`;
  const checkpointValue = JSON.stringify(checkpoint);
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [checkpointKey, checkpointValue],
  );

  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-run-racing');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-cup:meadow');
  await clickNamedObject(page, 'JustGamesScene', `just-games-variant:${PETAL_PARADE_RACE_ID}`);
  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  await waitForNamedObject(page, 'RaceScene', 'race-run-touch-zone');
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();

  const raceSnapshot = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === 'RaceScene');
  const tapBetweenFrames = (key: string, code: string, keyCode: number) =>
    page.evaluate(
      (init) => {
        for (const type of ['keydown', 'keyup']) {
          const event = new KeyboardEvent(type, { ...init, bubbles: true, cancelable: true });
          Object.defineProperty(event, 'keyCode', { value: init.keyCode });
          globalThis.dispatchEvent(event);
        }
      },
      { key, code, keyCode },
    );

  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Enter');
  try {
    await waitForNamedObject(page, 'RaceScene', 'race-finish-restart-zone', { polling: 250 });
    await page.keyboard.down('Enter');
    expect((await raceSnapshot())?.state.raceFinished).toBe(true);
    expect(
      (await raceSnapshot())?.objects.find(({ name }) => name === 'race-finish-rewards')?.text,
    ).toContain('Practice only');
  } finally {
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('Enter');
  }

  await tapBetweenFrames('Enter', 'Enter', 13);
  await expect.poll(async () => (await raceSnapshot())?.state.raceStarted).toBe(false);
  await waitForNamedObject(page, 'RaceScene', `r6.5-wp12-race-theme:${PETAL_PARADE_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-run-touch-zone');
  await page.keyboard.down('ArrowRight');
  try {
    await waitForNamedObject(page, 'RaceScene', 'race-finish-exit-zone', { polling: 250 });
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  expect(
    (await raceSnapshot())?.objects.find(({ name }) => name === 'race-finish-rewards')?.text,
  ).toContain('Practice only');
  await tapBetweenFrames('m', 'KeyM', 77);
  await waitForScene(page, 'JustGamesScene');
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  expect(await page.evaluate((key) => localStorage.getItem(key), checkpointKey)).toBe(
    checkpointValue,
  );
});

test.describe('WP07B Pond launch, restart and return', () => {
  const pond = 'PondLeapActivityScene';
  const item = async (page: Page, name: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === pond)
      ?.objects.find((o) => o.visible && o.name === 'pond-leap:' + name);
  async function tap(page: Page, name: string) {
    // Read the hit target and bounds together, particularly across rotation.
    const point = await page.evaluate(
      ({ scene, control }) =>
        new Promise<{ x: number; y: number }>((resolve) => {
          function locate() {
            const diagnostics = (
              window as Window & {
                __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
              }
            ).__UNICORN_VALLEY_DIAGNOSTICS__;
            const info = diagnostics?.snapshot();
            const o = info?.scenes
              .find((s) => s.key === scene)
              ?.objects.find((o) => o.visible && o.interactive && o.name === control);
            const canvas = document.querySelector<HTMLCanvasElement>('#game-container canvas');
            const rect = canvas?.getBoundingClientRect();
            if (
              !info?.activeScenes.includes(scene) ||
              !o ||
              !canvas ||
              !rect?.width ||
              !rect.height
            ) {
              requestAnimationFrame(locate);
              return;
            }
            resolve({
              x: rect.x + (o.x * rect.width) / canvas.width,
              y: rect.y + (o.y * rect.height) / canvas.height,
            });
          }
          locate();
        }),
      { scene: pond, control: 'pond-leap:' + name },
    );
    await page.touchscreen.tap(point.x, point.y);
  }
  async function choosePond(page: Page, launchWithKeyboard = false) {
    await openDiagnostics(page);
    for (const [scene, name] of [
      ['TitleScene', 'title-menu-just-games'],
      ['JustGamesScene', 'just-games-card:pond-leap'],
      ['JustGamesScene', 'just-games-play'],
    ]) {
      await waitForNamedObject(page, scene, name);
      if (name === 'just-games-play') {
        // Selecting a card rebuilds the detail layer and its input targets.
        // Wait for the selected game and two frames so the new Play target
        // has been registered by Phaser before driving another pointer event.
        await page.waitForFunction(() => {
          const diagnostics = (
            window as Window & {
              __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
            }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          return diagnostics
            ?.snapshot()
            .scenes.find((candidate) => candidate.key === 'JustGamesScene')
            ?.objects.some(
              (object) =>
                object.name === 'just-games-selected-title' &&
                object.visible &&
                object.text === 'Lily Pad Leap',
            );
        });
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        );
      }
      if (name === 'just-games-play' && launchWithKeyboard) {
        await page.keyboard.press('Enter');
      } else {
        await clickNamedObject(page, scene, name);
      }
    }
    await waitForNamedObject(page, pond, 'pond-leap:leap');
  }
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('Pond options pause play, survive rotation and leave the catalogue save alone', async ({
    page,
  }) => {
    await choosePond(page);
    const read = async (name: string) => (await item(page, name))?.text;
    await expect.poll(() => read('progress')).toContain('Classic Crossing');
    await tap(page, 'options');
    await tap(page, 'mode');
    await expect.poll(() => read('help-label')).toContain('Relaxed');
    await tap(page, 'course');
    await expect.poll(() => read('course-label')).toContain('Reed Weave');
    await tap(page, 'resume');
    await tap(page, 'leap');
    await expect.poll(() => read('progress')).toContain('1 / 10 tries');
    await page.setViewportSize({ width: 768, height: 1024 });
    await tap(page, 'help');
    await expect.poll(() => read('help-label')).toContain('Standard');
    await tap(page, 'resume');
    await expect.poll(() => read('progress')).toContain('1 / 10 tries');
    await tap(page, 'restart');
    await expect.poll(() => read('progress')).toContain('0 / 10 tries');
    await tap(page, 'options');
    await tap(page, 'mode');
    await expect.poll(() => read('mode-label')).toContain('Ripple Rush');
    await expect.poll(() => read('help-label')).toContain('Quick');
    await tap(page, 'leave');
    await waitForScene(page, 'JustGamesScene');
    await expect(page.locator('#game-container canvas')).toHaveAttribute('width', '1280');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });
  test('Rainbow Pond in the Meadow opens Classic and returns to its own caller', async ({
    page,
  }) => {
    const scene = 'RainbowMeadowScene';
    await openDiagnostics(page, '/?scene=meadow&diagnostics=1');
    await waitForNamedObject(page, scene, 'world-player-unicorn');
    const p = RAINBOW_MEADOW_LAYOUT.natureFeatures.pond.interactionPosition;
    await movePlayer(page, scene, p.x, p.y + 42);
    await tapWorldPoint(page, scene, p, true);
    await waitForNamedObject(page, pond, 'pond-leap:leap');
    expect((await item(page, 'progress'))?.text).toContain('Classic Crossing');
    const read = () => page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
    const original = await read();
    await tap(page, 'leap');
    await tap(page, 'restart');
    await tap(page, 'back');
    await waitForScene(page, scene);
    expect(await read()).toEqual(original);
    expect((await getDiagnosticSnapshot(page)).activeScenes).not.toContain(pond);
  });

  test('A prior-schema sunset visit retains the pond discovery and returns without a second award', async ({
    page,
  }) => {
    const save = createDefaultSave('2026-11-02T09:00:00Z');
    save.profile.name = 'Fern';
    save.schemaVersion = 12;
    save.world.flags['flag:atmosphere-time-manual-sunset'] = true;
    save.collections.discoveryIds.push(MEADOW_RAINBOW_REFLECTION_DISCOVERY_ID);
    await page.addInitScript(
      ({ key, old }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(old));
      },
      { key: SAVE_KEY, old: save },
    );
    const meadow = 'RainbowMeadowScene';
    await openDiagnostics(page, '/?scene=meadow&diagnostics=1');
    await waitForNamedObject(page, meadow, 'world-player-unicorn');
    const p = RAINBOW_MEADOW_LAYOUT.natureFeatures.pond.interactionPosition;
    await movePlayer(page, meadow, p.x, p.y + 42);
    const read = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_KEY);
    const before = await read();
    await tapWorldPoint(page, meadow, p, true);
    await waitForNamedObject(page, pond, 'pond-leap:rainbow-reflection');
    await tap(page, 'back');
    await waitForNamedObject(page, meadow, 'world-player-unicorn');
    await page.reload();
    await waitForNamedObject(page, meadow, 'world-player-unicorn');
    const after = await read();
    expect(after.profile.name).toBe('Fern');
    expect(after.inventory.itemQuantities).toEqual(before.inventory.itemQuantities);
    expect(
      after.collections.discoveryIds.filter(
        (id: string) => id === MEADOW_RAINBOW_REFLECTION_DISCOVERY_ID,
      ),
    ).toHaveLength(1);
  });
  test('Restart discards a successful leap before it lands', async ({ page }) => {
    await page.clock.install();
    // This is the keyboard restart contract. The options/rotation case above
    // continues to launch with the ordinary Play pointer target.
    await choosePond(page, true);
    // A long artificial clock jump can stall Phaser's smoothed frame delta.
    // Pause near the live time, then keep the same visible-marker sampling,
    // hit window, restart and flight assertions.
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 250)));
    // Phaser smooths frame deltas differently after a slow start. Choose the
    // actual visible first-pad window instead of assuming it arrives at 850 ms.
    const layout = pondLayout(1024, 768, getPondLeapCourse('sunny-steps'));
    const { centre, tolerance } = getPondLeapTimingChallenge('sunny-steps', 0, 'standard');
    const waitForWindow = async () => {
      for (let i = 0; i < 36; i++) {
        await page.clock.runFor(64);
        const marker = await item(page, 'marker');
        if (!marker) throw new Error('First-hop marker is not visible');
        const fraction = 0.5 + (marker.x - layout.cx) / layout.meterWidth;
        if (Math.abs(fraction - centre) < tolerance * 0.8) return;
      }
      throw new Error('First-hop marker did not reach the landing zone');
    };
    await page.keyboard.press('r');
    await waitForWindow();
    await page.keyboard.press('Space');
    await page.clock.runFor(80);
    expect((await item(page, 'status'))?.text).toBe('Boing!');
    await page.keyboard.press('r');
    await page.clock.runFor(680);
    await waitForWindow();
    expect((await item(page, 'progress'))?.text).toContain('0 / 5');
    expect((await item(page, 'status'))?.text).toContain('Tap Leap');
    await page.keyboard.press('Space');
    await page.clock.runFor(80);
    expect((await item(page, 'status'))?.text).toBe('Boing!');
    await page.clock.runFor(670);
    expect((await item(page, 'progress'))?.text).toContain('1 / 5');
  });
});
