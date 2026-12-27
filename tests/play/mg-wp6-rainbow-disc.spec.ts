import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { movePlayer } from '../support/starlightWorld';
import { expect, test, type Page } from '@playwright/test';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  primeRainbowDiscTiming,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

async function openRainbowDiscFromJustGames(
  page: Page,
  variant: 'match' | 'practice',
): Promise<void> {
  await page.addInitScript(() => window.localStorage.clear());
  await openDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
  await waitForScene(page, 'JustGamesScene');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-disc');
  await clickNamedObject(page, 'JustGamesScene', `just-games-variant:${variant}`);
  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  await waitForScene(page, 'RainbowDiscActivityScene');
}

function rainbowDiscObject(
  snapshot: Awaited<ReturnType<typeof getDiagnosticSnapshot>>,
  name: string,
) {
  return snapshot.scenes
    .find((scene) => scene.key === 'RainbowDiscActivityScene')
    ?.objects.find((object) => object.name === name);
}

test.describe('MG-WP6 Rainbow Disc integration', () => {
  test('Just Games Match opens assistance setup and returns to the catalogue', async ({ page }) => {
    await openRainbowDiscFromJustGames(page, 'match');

    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:match-assistance-standard',
    );
    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:match-assistance-standard',
    );
    await waitForNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:thrower');

    const snapshot = await getDiagnosticSnapshot(page);
    expect(rainbowDiscObject(snapshot, 'rainbow-disc-activity:scoreline')?.text).toContain(
      'First to 2',
    );

    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');
  });

  test('Just Games Practice opens the drill hub and returns to the catalogue', async ({ page }) => {
    await openRainbowDiscFromJustGames(page, 'practice');

    for (const name of [
      'rainbow-disc-activity:practice-target-range',
      'rainbow-disc-activity:practice-passing-drill',
      'rainbow-disc-activity:practice-rainbow-streak',
    ]) {
      await waitForNamedObject(page, 'RainbowDiscActivityScene', name);
    }

    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');
  });

  test('Practice assistance changes the active throw window without animating on the hub', async ({
    page,
  }) => {
    await openRainbowDiscFromJustGames(page, 'practice');

    let snapshot = await getDiagnosticSnapshot(page);
    expect(
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-marker')?.effectiveVisible,
    ).toBe(false);
    expect(
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-success-zone')?.effectiveVisible,
    ).toBe(false);

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-assistance-gentle',
    );
    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-target-range',
    );

    snapshot = await getDiagnosticSnapshot(page);
    expect(rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-difficulty')?.text).toContain(
      'Gentle',
    );
    const gentleWidth =
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-success-zone')?.displayWidth ?? 0;

    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-disc');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:practice');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForScene(page, 'RainbowDiscActivityScene');

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-assistance-challenge',
    );
    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-target-range',
    );

    snapshot = await getDiagnosticSnapshot(page);
    expect(rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-difficulty')?.text).toContain(
      'Challenge',
    );
    const challengeWidth =
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-success-zone')?.displayWidth ?? 999;

    expect(challengeWidth).toBeLessThan(gentleWidth);
  });

  test('timing waits for play and shifts position and width between throws', async ({ page }) => {
    // The throw and possession hand-off are driven by Phaser scene time.
    test.setTimeout(90_000);
    await openRainbowDiscFromJustGames(page, 'match');

    let snapshot = await getDiagnosticSnapshot(page);
    expect(
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-marker')?.effectiveVisible,
    ).toBe(false);
    expect(
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-success-zone')?.effectiveVisible,
    ).toBe(false);

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:match-assistance-gentle',
    );
    await waitForNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:thrower');

    snapshot = await getDiagnosticSnapshot(page);
    const firstZone = rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-success-zone');
    expect(firstZone?.effectiveVisible).toBe(true);
    if (!firstZone) throw new Error('First timing window is unavailable.');

    await primeRainbowDiscTiming(page);
    await page.keyboard.press('Space');

    await expect
      .poll(
        async () => {
          const next = await getDiagnosticSnapshot(page);
          const zone = rainbowDiscObject(next, 'rainbow-disc-activity:timing-success-zone');
          if (!zone?.effectiveVisible) return false;
          return (
            Math.abs(zone.x - firstZone.x) > 1 ||
            Math.abs(zone.displayWidth - firstZone.displayWidth) > 1
          );
        },
        { timeout: 20_000 },
      )
      .toBe(true);
  });

  test('Modes returns to the current branch before switching Match and Practice', async ({
    page,
  }) => {
    // This contract traverses both branches and several real Phaser scene renders.
    test.setTimeout(90_000);
    await openRainbowDiscFromJustGames(page, 'match');

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:match-assistance-standard',
    );
    await waitForNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:thrower');

    await clickNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:modes');
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:match-setup-title',
    );

    let snapshot = await getDiagnosticSnapshot(page);
    expect(
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:mode-menu-title')?.visible ?? false,
    ).toBe(false);

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:switch-mode-branch',
    );
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:mode-menu-title',
    );

    await clickNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:mode-practice');
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-menu-title',
    );

    snapshot = await getDiagnosticSnapshot(page);
    expect(rainbowDiscObject(snapshot, 'rainbow-disc-activity:header-title')?.text).toBe(
      'Rainbow Disc Practice',
    );

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-target-range',
    );
    await waitForNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:disc');

    await clickNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:modes');
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-menu-title',
    );

    snapshot = await getDiagnosticSnapshot(page);
    expect(
      rainbowDiscObject(snapshot, 'rainbow-disc-activity:mode-menu-title')?.visible ?? false,
    ).toBe(false);

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:switch-mode-branch',
    );
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:mode-menu-title',
    );

    await clickNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:mode-match');
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:match-setup-title',
    );

    snapshot = await getDiagnosticSnapshot(page);
    expect(rainbowDiscObject(snapshot, 'rainbow-disc-activity:header-title')?.text).toBe(
      'Rainbow Disc',
    );
    expect(snapshot.activeScenes).toContain('RainbowDiscActivityScene');
    expect(snapshot.activeScenes).not.toContain('JustGamesScene');
  });

  test('Rainbow Streak ends immediately on a wrong target with an explicit reason', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await openRainbowDiscFromJustGames(page, 'practice');

    await clickNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-rainbow-streak',
    );
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-targets',
    );

    // First called target is the middle ring. Deliberately select the left ring.
    // Observe the real selected lane before the edge-triggered throw input.
    await page.keyboard.press('ArrowLeft');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const diagnostics = (
            window as typeof window & {
              __UNICORN_VALLEY_DIAGNOSTICS__?: {
                rainbowDiscMatchState(): { selectedReceiver: number };
              };
            }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          return diagnostics?.rainbowDiscMatchState().selectedReceiver;
        }),
      )
      .toBe(0);
    await page.keyboard.press('Space');

    await expect
      .poll(
        async () => {
          const snapshot = await getDiagnosticSnapshot(page);
          return rainbowDiscObject(snapshot, 'rainbow-disc-activity:result')?.text;
        },
        { timeout: 20_000 },
      )
      .toBe('STREAK OVER');

    const snapshot = await getDiagnosticSnapshot(page);
    const activity = snapshot.scenes.find(({ key }) => key === 'RainbowDiscActivityScene');
    expect(
      activity?.objects.some(
        ({ text, effectiveVisible }) =>
          effectiveVisible && text?.startsWith('Wrong target. You reached a streak of') === true,
      ),
    ).toBe(true);
    expect(
      activity?.objects.some(
        ({ name, effectiveVisible }) => name === 'rainbow-disc-activity:disc' && effectiveVisible,
      ),
    ).toBe(false);
  });

  test('Match setup and Practice hub are keyboard navigable', async ({ page }) => {
    await openRainbowDiscFromJustGames(page, 'match');

    await page.keyboard.press('2');
    await waitForNamedObject(page, 'RainbowDiscActivityScene', 'rainbow-disc-activity:thrower');

    let snapshot = await getDiagnosticSnapshot(page);
    expect(rainbowDiscObject(snapshot, 'rainbow-disc-activity:timing-difficulty')?.text).toContain(
      'Standard',
    );

    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');

    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-disc');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:practice');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForScene(page, 'RainbowDiscActivityScene');

    await page.keyboard.press('3');
    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-targets',
    );

    snapshot = await getDiagnosticSnapshot(page);
    const scene = snapshot.scenes.find(({ key }) => key === 'RainbowDiscActivityScene');
    expect(
      scene?.objects.some(
        ({ text, effectiveVisible }) => effectiveVisible && text?.startsWith('★ ') === true,
      ),
    ).toBe(true);
  });

  test('keeps the 16:9 activity canvas contained in a portrait tablet viewport', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openRainbowDiscFromJustGames(page, 'practice');

    await waitForNamedObject(
      page,
      'RainbowDiscActivityScene',
      'rainbow-disc-activity:practice-menu-title',
    );

    const box = await page.locator('canvas').boundingBox();
    expect(box).not.toBeNull();
    if (!box) throw new Error('Game canvas is unavailable.');

    expect(box.width).toBeLessThanOrEqual(768);
    expect(box.height).toBeLessThanOrEqual(1024);
    expect(box.width / box.height).toBeCloseTo(16 / 9, 1);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

test('WP07B a lane label and Throw can complete successive passes without dragging', async ({
  page,
}) => {
  await openRainbowDiscFromJustGames(page, 'match');
  const scene = 'RainbowDiscActivityScene';
  const press = (name: string) => clickNamedObject(page, scene, 'rainbow-disc-activity:' + name);
  await press('match-assistance-gentle');
  for (const [open, next] of [
    [1, 2],
    [2, 0],
  ] as const) {
    const lane = 'rainbow-disc-activity:lane-';
    await expect
      .poll(async () => rainbowDiscObject(await getDiagnosticSnapshot(page), lane + open)?.text)
      .toBe('Open');
    await press('lane-' + open);
    await primeRainbowDiscTiming(page);
    await press('throw');
    await expect
      .poll(async () => rainbowDiscObject(await getDiagnosticSnapshot(page), lane + next)?.text)
      .toBe('Open');
  }
  await press('modes');
  await waitForNamedObject(page, scene, 'rainbow-disc-activity:match-assistance-gentle');
  await page.keyboard.press('Space');
  await press('match-assistance-gentle');
  await waitForNamedObject(page, scene, 'rainbow-disc-activity:throw');
  await press('back');
  await waitForScene(page, 'JustGamesScene');
  expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBeNull();
});

test('WP07B both Meadow entries preserve a prior save across return and reload', async ({
  page,
}) => {
  const prior = createDefaultSave('2026-11-02T09:00:00Z');
  prior.schemaVersion = 12;
  prior.profile.name = 'Fern';
  prior.inventory.itemQuantities['item:rainbow-run-sparkle'] = 7;
  prior.activities.miniGameRecords['minigame:coral-picture-hunt'] = 3;
  await page.addInitScript((old) => {
    if (!localStorage.getItem('unicorn-valley.save'))
      localStorage.setItem('unicorn-valley.save', JSON.stringify(old));
  }, prior);
  const meadow = 'RainbowMeadowScene',
    room = 'RainbowDiscActivityScene';
  await openDiagnostics(page, '/?scene=meadow&diagnostics=1');
  await waitForNamedObject(page, meadow, 'world-player-unicorn');
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}'));
  for (const [x, y, entry] of [
    [505, 1475, 'match-assistance-standard'],
    [1080, 1400, 'practice-passing-drill'],
  ] as const) {
    await movePlayer(page, meadow, x, y);
    await waitForNamedObject(page, meadow, 'exploration-interaction-prompt');
    await page.keyboard.press('e');
    await waitForNamedObject(page, room, 'rainbow-disc-activity:' + entry);
    await clickNamedObject(page, room, 'rainbow-disc-activity:' + entry);
    await page.keyboard.press('Escape');
    await waitForNamedObject(page, meadow, 'world-player-unicorn');
    const returned = await read();
    expect(returned.inventory.itemQuantities['item:rainbow-run-sparkle']).toBe(7);
    expect(returned.activities.miniGameRecords['minigame:coral-picture-hunt']).toBe(3);
  }
  await page.reload();
  await waitForNamedObject(page, meadow, 'world-player-unicorn');
  const restored = await read();
  expect(restored.profile.name).toBe('Fern');
  expect(restored.inventory.itemQuantities['item:rainbow-run-sparkle']).toBe(7);
  expect(restored.activities.miniGameRecords['minigame:coral-picture-hunt']).toBe(3);
});
