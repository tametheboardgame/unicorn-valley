import { getSunbeamChessLesson } from '../../src/game/activities/SunbeamChessLessons';
import { getSunbeamChessPuzzle } from '../../src/game/activities/SunbeamChessPuzzles';
import {
  expectExtendedVoice,
  expectExtendedVoiceStopped,
  traceExtendedVoice,
  extendedVoicePath,
  extendedVoiceCount,
} from '../support/extendedVoice';
import { SUNBEAM_VILLAGE_LAYOUT } from '../../src/game/world/SunbeamVillageLayout';
import { movePlayer, tapWorldPoint } from '../support/starlightWorld';
import { expect, test, type Page } from '@playwright/test';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

async function openChessAcademy(page: Page, voiceDisabled = false): Promise<void> {
  await page.addInitScript((disabled) => {
    window.localStorage.clear();
    if (disabled)
      window.localStorage.setItem(
        'unicorn-valley:audio-settings:v1',
        JSON.stringify({ voiceEnabled: false }),
      );
  }, voiceDisabled);
  await openDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
  await waitForScene(page, 'JustGamesScene');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:sunbeam-chess');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  await waitForScene(page, 'ChessPlazaActivityScene');
  await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:teacher');
}

function objectText(
  snapshot: Awaited<ReturnType<typeof getDiagnosticSnapshot>>,
  name: string,
): string | null {
  return (
    snapshot.scenes
      .find((scene) => scene.key === 'ChessPlazaActivityScene')
      ?.objects.find((object) => object.name === name)?.text ?? null
  );
}

test.describe('MG-WP5 Sunbeam Chess Academy', () => {
  test('opens the Academy Home with Coach Match available', async ({ page }) => {
    await openChessAcademy(page);

    for (const name of [
      'sunbeam-chess:mode:lessons',
      'sunbeam-chess:mode:puzzle-garden',
      'sunbeam-chess:mode:coach-match',
      'sunbeam-chess:mode:friendly-match',
    ]) {
      await waitForNamedObject(page, 'ChessPlazaActivityScene', name);
    }

    const snapshot = await getDiagnosticSnapshot(page);
    const scene = snapshot.scenes.find((entry) => entry.key === 'ChessPlazaActivityScene');
    const puzzleGarden = scene?.objects.find(
      (object) => object.name === 'sunbeam-chess:mode:puzzle-garden',
    );
    const coachMatch = scene?.objects.find(
      (object) => object.name === 'sunbeam-chess:mode:coach-match',
    );

    expect(puzzleGarden?.interactive).toBe(true);
    expect(coachMatch?.interactive).toBe(true);
  });

  test('completes the first rook movement lesson through real board interaction', async ({
    page,
  }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:lessons');
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:lesson-card:rook-rays',
    );
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:lesson-card:rook-rays');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:r:d4');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:r:d4');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:d7');

    const snapshot = await getDiagnosticSnapshot(page);
    expect(objectText(snapshot, 'sunbeam-chess:lesson-status')).toContain('Lesson complete');
    expect(objectText(snapshot, 'sunbeam-chess:teacher-message')).toContain('straight up');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-card');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-next');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-next');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:b:d4');
  });

  test('makes check visually obvious on the checked king', async ({ page }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:lessons');
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:lesson-card:give-check',
    );
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:lesson-card:give-check');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:r:a1');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:r:a1');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:a8');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:check-warning:h8');
  });

  test('cycles directly to the next Puzzle Garden challenge after a solve', async ({ page }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:puzzle-garden');
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:puzzle-card:free-rook',
    );
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:puzzle-card:free-rook');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:r:a1');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:r:a1');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:a8');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-card');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-next');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-next');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:puzzle-status');
    const snapshot = await getDiagnosticSnapshot(page);
    expect(objectText(snapshot, 'sunbeam-chess:puzzle-status')).toContain(
      'rook move that gives check',
    );
  });

  test('solves the mate-in-one Puzzle Garden challenge on the real chess board', async ({
    page,
  }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:puzzle-garden');
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:puzzle-card:mate-in-one',
    );
    await clickNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:puzzle-card:mate-in-one',
    );

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:q:g6');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:q:g6');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:g7');

    const snapshot = await getDiagnosticSnapshot(page);
    expect(objectText(snapshot, 'sunbeam-chess:puzzle-status')).toContain('Puzzle solved');
    expect(objectText(snapshot, 'sunbeam-chess:puzzle-message')).toContain('Checkmate');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-card');
  });

  test('plays a normal coached opening move and undoes the full turn', async ({ page }) => {
    // The real coach note deliberately holds for 2.4 game-clock seconds; on
    // saturated browser shards that can take longer than six wall-clock seconds.
    test.setTimeout(90_000);
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:coach-match');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:coach-undo');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:coach-speech-bubble');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:move-history-up');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:move-history-down');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:move-history-range');

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:e4');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e4');

    const duringHold = await getDiagnosticSnapshot(page);
    const playerFeedback = objectText(duringHold, 'sunbeam-chess:coach-message');
    expect(objectText(duringHold, 'sunbeam-chess:coach-status')).toContain('take a moment');
    expect(playerFeedback).toBeTruthy();
    expect(playerFeedback).not.toContain('Village reply');

    await expect
      .poll(
        async () => {
          const snapshot = await getDiagnosticSnapshot(page);
          return objectText(snapshot, 'sunbeam-chess:coach-status');
        },
        { timeout: 20_000 },
      )
      .toContain('Your move');

    const afterReply = await getDiagnosticSnapshot(page);
    const combinedFeedback = objectText(afterReply, 'sunbeam-chess:coach-message');
    expect(combinedFeedback).toContain(playerFeedback ?? '');
    expect(combinedFeedback).toContain('Village reply');
    expect(objectText(afterReply, 'sunbeam-chess:move-history-range')).toContain('1–1 of 1');

    const warning = afterReply.scenes
      .find((scene) => scene.key === 'ChessPlazaActivityScene')
      ?.objects.some((object) => object.name === 'sunbeam-chess:coach-warning' && object.visible);
    expect(warning).not.toBe(true);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:coach-undo');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');
  });

  test('offers to resume an unfinished Coach Match after leaving Chess Academy', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:coach-match');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');
    // A registered pawn selection updates the coaching message. Do not race
    // the rerendered board with a second input before the first is observable.
    await expect
      .poll(async () => {
        const snapshot = await getDiagnosticSnapshot(page);
        return objectText(snapshot, 'sunbeam-chess:coach-message');
      })
      .toContain('That pawn');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:e4');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e4');

    await expect
      .poll(
        async () => {
          const snapshot = await getDiagnosticSnapshot(page);
          return objectText(snapshot, 'sunbeam-chess:coach-status');
        },
        { timeout: 20_000 },
      )
      .toContain('Your move');

    await page.keyboard.press('Escape');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:teacher');
    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');

    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:sunbeam-chess');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForScene(page, 'ChessPlazaActivityScene');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:teacher');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:coach-match');

    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:coach-resume-carry-on',
    );
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:coach-resume-new-game',
    );

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:coach-resume-carry-on');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e4');

    const restored = await getDiagnosticSnapshot(page);
    expect(objectText(restored, 'sunbeam-chess:move-history-range')).toContain('1–1 of 1');
    expect(objectText(restored, 'sunbeam-chess:coach-message')).toContain('Welcome back');
  });

  test('offers the child-friendly Friendly Match opponent ladder', async ({ page }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:friendly-match');

    for (const level of ['dandelion', 'clover', 'sunbeam']) {
      await waitForNamedObject(page, 'ChessPlazaActivityScene', `sunbeam-chess:opponent:${level}`);
    }

    const snapshot = await getDiagnosticSnapshot(page);
    const scene = snapshot.scenes.find((entry) => entry.key === 'ChessPlazaActivityScene');
    for (const level of ['dandelion', 'clover', 'sunbeam']) {
      expect(
        scene?.objects.find((object) => object.name === `sunbeam-chess:opponent:${level}`)
          ?.interactive,
      ).toBe(true);
    }

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:opponent:dandelion');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:friendly-opponent-title',
    );

    const match = await getDiagnosticSnapshot(page);
    expect(objectText(match, 'sunbeam-chess:friendly-opponent-title')).toContain('Dandelion');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:friendly-opponents');
  });

  test('offers to resume an unfinished Friendly Match and restores its board', async ({ page }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:friendly-match');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:opponent:dandelion');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:e4');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e4');

    await expect
      .poll(async () => {
        const snapshot = await getDiagnosticSnapshot(page);
        return objectText(snapshot, 'sunbeam-chess:move-history-range');
      })
      .toContain('1–1 of 1');

    await page.keyboard.press('Escape');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:teacher');
    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');

    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:sunbeam-chess');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForScene(page, 'ChessPlazaActivityScene');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:teacher');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:friendly-match');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:resume-carry-on');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:resume-new-game');
    const resume = await getDiagnosticSnapshot(page);
    expect(objectText(resume, 'sunbeam-chess:resume-opponent')).toContain('Dandelion');

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:resume-carry-on');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e4');
    const restored = await getDiagnosticSnapshot(page);
    expect(objectText(restored, 'sunbeam-chess:friendly-opponent-title')).toContain('Dandelion');
    expect(objectText(restored, 'sunbeam-chess:move-history-range')).toContain('1–1 of 1');
  });

  test('stores learning progress outside the adventure save and shows it in the Academy', async ({
    page,
  }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:lessons');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:lesson-card:rook-rays');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:r:d4');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:square:d7');

    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-back');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:completion-back');
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:lesson-complete:rook-rays',
    );

    const record = await page.evaluate(() => ({
      learning: window.localStorage.getItem('unicorn-valley.learning.sunbeam-chess.v1'),
      adventure: window.localStorage.getItem('unicorn-valley.save'),
    }));
    expect(record.learning).toContain('rook-rays');
    expect(record.adventure).toBeNull();

    const list = await getDiagnosticSnapshot(page);
    expect(objectText(list, 'sunbeam-chess:lesson-progress-summary')).toContain('1/8 complete');

    await page.keyboard.press('Escape');
    const home = await getDiagnosticSnapshot(page);
    expect(objectText(home, 'sunbeam-chess:learning-summary')).toContain('1/8 lessons');
  });

  test('supports keyboard-only Academy navigation and board play', async ({ page }) => {
    await openChessAcademy(page);

    await page.keyboard.press('1');
    await waitForNamedObject(
      page,
      'ChessPlazaActivityScene',
      'sunbeam-chess:lesson-card:rook-rays',
    );
    await page.keyboard.press('1');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:keyboard-focus:d4');

    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:keyboard-focus:d7');
    await page.keyboard.press('Enter');

    const snapshot = await getDiagnosticSnapshot(page);
    expect(objectText(snapshot, 'sunbeam-chess:lesson-status')).toContain('Lesson complete');
  });

  test('keeps the 16:9 chess canvas contained in a portrait tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openChessAcademy(page);

    const box = await page.locator('canvas').boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width ?? 9999).toBeLessThanOrEqual(768);
    expect(box?.height ?? 9999).toBeLessThanOrEqual(1024);
    expect((box?.width ?? 16) / (box?.height ?? 9)).toBeCloseTo(16 / 9, 1);

    const viewport = await page.evaluate(() => ({
      width: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.width);
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:lessons');
  });

  test('keeps the complete chess game and shared history available in Friendly Match', async ({
    page,
  }) => {
    await openChessAcademy(page);

    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:friendly-match');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:opponent:clover');
    await clickNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:opponent:clover');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:piece:w:p:e2');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:move-history-up');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:move-history-down');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:move-history-range');

    await page.keyboard.press('Escape');
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:teacher');
  });
});

test('WP07B an occupied lesson goal stays visible and both coloured pieces remain playable', async ({
  page,
}) => {
  await openChessAcademy(page);
  const scene = 'ChessPlazaActivityScene';
  const press = async (id: string) => {
    await waitForNamedObject(page, scene, 'sunbeam-chess:' + id);
    await clickNamedObject(page, scene, 'sunbeam-chess:' + id);
  };
  await press('mode:lessons');
  await press('lesson-card:capture-carefully');
  await waitForNamedObject(page, scene, 'sunbeam-chess:goal:f7');
  await press('piece:w:b:c4');
  await waitForNamedObject(page, scene, 'sunbeam-chess:capture:f7');
  const target = (await getDiagnosticSnapshot(page)).scenes
    .find((s) => s.key === scene)
    ?.objects.find((o) => o.name.startsWith('sunbeam-chess:piece:b:') && o.name.endsWith(':f7'));
  expect(target?.interactive).toBe(true);
  if (!target) throw new Error('Missing capture target');
  await clickNamedObject(page, scene, target.name);
  await waitForNamedObject(page, scene, 'sunbeam-chess:completion-next');
  expect(objectText(await getDiagnosticSnapshot(page), 'sunbeam-chess:lesson-status')).toContain(
    'Lesson complete',
  );
});

test.describe('WP07B Chess in the village', () => {
  test.use({ hasTouch: true });
  test('the chess table launches the shared Academy and returns to the village', async ({
    page,
  }) => {
    const world = 'SunbeamVillageScene';
    await openDiagnostics(page, '/?scene=village&diagnostics=1');
    await waitForNamedObject(page, world, 'world-player-unicorn');
    const point = SUNBEAM_VILLAGE_LAYOUT.chessPlaza.table.interaction;
    await movePlayer(page, world, point.x, point.y + 38);
    await tapWorldPoint(page, world, point, true);
    await waitForNamedObject(page, 'ChessPlazaActivityScene', 'sunbeam-chess:mode:lessons');
    await page.keyboard.press('Escape');
    await waitForNamedObject(page, world, 'world-player-unicorn');
    const snapshot = await getDiagnosticSnapshot(page);
    expect(snapshot.activeScenes).toContain(world);
    expect(snapshot.activeScenes).not.toContain('ChessPlazaActivityScene');
  });
});

// Legal, unfinished v1 records. The final move and any reply use the real match controls.
for (const [outcome, pgn, from, to, result] of [
  ['win', '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 *', 'q:h5', 'f7', 'YOU WON!'],
  ['loss', '1. f3 e5 *', 'p:g2', 'g4', 'GOOD GAME!'],
  ['draw', '1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nc6 4. Nd4 Nb8 *', 'n:d4', 'f3', 'GAME DRAWN'],
] as const) {
  test(`WP07B Friendly Match resumes to a ${outcome}, keeps learning and allows rematch`, async ({
    page,
  }) => {
    const key = 'unicorn-valley.learning.sunbeam-chess.v1';
    const scene = 'ChessPlazaActivityScene';
    const play = (id: string) => clickNamedObject(page, scene, 'sunbeam-chess:' + id);
    await page.addInitScript(
      ({ key, pgn }) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(
            key,
            JSON.stringify({
              version: 1,
              completedLessonIds: ['rook-rays'],
              completedPuzzleIds: ['free-rook'],
              puzzleSolveCounts: { 'free-rook': 2 },
              preferredOpponent: 'sunbeam',
              activeCoachMatch: { pgn: '1. d4 d5 *' },
              activeFriendlyMatch: { opponent: 'sunbeam', pgn },
            }),
          );
      },
      { key, pgn },
    );
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:sunbeam-chess');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForScene(page, scene);
    await play('mode:friendly-match');
    await play('resume-carry-on');
    await play('piece:w:' + from);
    await play('square:' + to);
    await waitForNamedObject(page, scene, 'sunbeam-chess:completion-card');
    const view = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === scene);
    expect(view?.objects.some((o) => o.text?.startsWith(result))).toBe(true);
    const state = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), key);
    expect(state).toMatchObject({
      activeFriendlyMatch: null,
      activeCoachMatch: { pgn: '1. d4 d5 *' },
      completedLessonIds: ['rook-rays'],
      puzzleSolveCounts: { 'free-rook': 2 },
    });
    await play('completion-next');
    await waitForNamedObject(page, scene, 'sunbeam-chess:piece:w:p:e2');
    expect(
      objectText(await getDiagnosticSnapshot(page), 'sunbeam-chess:move-history-range'),
    ).toContain('0 moves');
    expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBeNull();
  });
}

const academy = 'ChessPlazaActivityScene';
async function coachCaption(page: Page, object: string, caption: string) {
  await expect
    .poll(async () => objectText(await getDiagnosticSnapshot(page), object))
    .toBe(caption);
  return expectExtendedVoice(page, 'resident:sage', caption, 'legacy-npc-feedback');
}

test('PT14 Sage speaks actual lesson events once, capped Hint is silent, reset reopens hints, success cancels on Next', async ({
  page,
}) => {
  test.setTimeout(90000);
  await traceExtendedVoice(page);
  await openChessAcademy(page);
  const lesson = getSunbeamChessLesson('rook-rays');
  const next = getSunbeamChessLesson('bishop-trails');
  await clickNamedObject(page, academy, 'sunbeam-chess:mode:lessons');
  await clickNamedObject(page, academy, 'sunbeam-chess:lesson-card:rook-rays');
  const intro = await coachCaption(page, 'sunbeam-chess:teacher-message', lesson.intro);
  let previous = intro;
  const stages = [
    lesson.hints.notice,
    lesson.hints.question,
    lesson.hints.nudge,
    lesson.hints.show,
  ];
  for (const caption of stages) {
    await page.keyboard.press('KeyH', { delay: 100 });
    const path = await coachCaption(page, 'sunbeam-chess:teacher-message', caption);
    await expectExtendedVoiceStopped(page, previous);
    previous = path;
  }
  const cappedCount = await extendedVoiceCount(page, previous);
  await page.keyboard.press('KeyH', { delay: 100 });
  await page.keyboard.press('KeyH', { delay: 100 });
  await page.waitForTimeout(250);
  expect(await extendedVoiceCount(page, previous)).toBe(cappedCount);
  const introCount = await extendedVoiceCount(page, intro);
  const firstHint = extendedVoicePath('resident:sage', lesson.hints.notice, 'legacy-npc-feedback');
  const oldHintCount = await extendedVoiceCount(page, firstHint);
  await page.keyboard.press('KeyR', { delay: 100 });
  await expect
    .poll(async () =>
      objectText(await getDiagnosticSnapshot(page), 'sunbeam-chess:teacher-message'),
    )
    .toBe(lesson.intro);
  await expectExtendedVoiceStopped(page, previous);
  expect(await extendedVoiceCount(page, intro)).toBe(introCount);
  await page.keyboard.press('KeyH', { delay: 100 });
  const repeated = await coachCaption(page, 'sunbeam-chess:teacher-message', lesson.hints.notice);
  if (repeated) expect(await extendedVoiceCount(page, repeated)).toBe(oldHintCount + 1);
  await clickNamedObject(page, academy, 'sunbeam-chess:piece:w:r:d4');
  await expectExtendedVoiceStopped(page, repeated);
  await clickNamedObject(page, academy, 'sunbeam-chess:square:d7');
  const success = await coachCaption(page, 'sunbeam-chess:teacher-message', lesson.success);
  await waitForNamedObject(page, academy, 'sunbeam-chess:completion-card');
  if (success) expect(await extendedVoiceCount(page, success)).toBe(1);
  await clickNamedObject(page, academy, 'sunbeam-chess:completion-next');
  await expectExtendedVoiceStopped(page, success);
  const nextPath = await coachCaption(page, 'sunbeam-chess:teacher-message', next.intro);
  await page.keyboard.press('Escape', { delay: 100 });
  await expectExtendedVoiceStopped(page, nextPath);
  expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBeNull();
});

test('PT14 Sage speaks actual Puzzle Garden intro, four exact requested hints and one solved caption', async ({
  page,
}) => {
  test.setTimeout(90000);
  await traceExtendedVoice(page);
  await openChessAcademy(page);
  const puzzle = getSunbeamChessPuzzle('free-rook');
  await clickNamedObject(page, academy, 'sunbeam-chess:mode:puzzle-garden');
  await clickNamedObject(page, academy, 'sunbeam-chess:puzzle-card:free-rook');
  let previous = await coachCaption(page, 'sunbeam-chess:puzzle-message', puzzle.intro);
  for (const caption of [
    puzzle.hints.notice,
    puzzle.hints.question,
    puzzle.hints.nudge,
    puzzle.hints.show,
  ]) {
    await page.keyboard.press('KeyH', { delay: 100 });
    const path = await coachCaption(page, 'sunbeam-chess:puzzle-message', caption);
    await expectExtendedVoiceStopped(page, previous);
    previous = path;
  }
  const count = await extendedVoiceCount(page, previous);
  await page.keyboard.press('KeyH', { delay: 100 });
  await page.waitForTimeout(200);
  expect(await extendedVoiceCount(page, previous)).toBe(count);
  // The final hint selects the actual rook, so click its legal goal directly.
  await clickNamedObject(page, academy, 'sunbeam-chess:square:a8');
  const success = await coachCaption(page, 'sunbeam-chess:puzzle-message', puzzle.success);
  await expectExtendedVoiceStopped(page, previous);
  await waitForNamedObject(page, academy, 'sunbeam-chess:completion-card');
  if (success) expect(await extendedVoiceCount(page, success)).toBe(1);
  await page.keyboard.press('Escape', { delay: 100 });
  await expectExtendedVoiceStopped(page, success);
});

test('PT14 Sage respects disabled speech without disabling actual lesson progress', async ({
  page,
}) => {
  await traceExtendedVoice(page);
  await openChessAcademy(page, true);
  const lesson = getSunbeamChessLesson('rook-rays');
  await clickNamedObject(page, academy, 'sunbeam-chess:mode:lessons');
  await clickNamedObject(page, academy, 'sunbeam-chess:lesson-card:rook-rays');
  await expect
    .poll(async () =>
      objectText(await getDiagnosticSnapshot(page), 'sunbeam-chess:teacher-message'),
    )
    .toBe(lesson.intro);
  await page.waitForTimeout(250);
  expect(
    await extendedVoiceCount(
      page,
      extendedVoicePath('resident:sage', lesson.intro, 'legacy-npc-feedback'),
    ),
  ).toBe(0);
  await clickNamedObject(page, academy, 'sunbeam-chess:piece:w:r:d4');
  await clickNamedObject(page, academy, 'sunbeam-chess:square:d7');
  await expect
    .poll(async () => objectText(await getDiagnosticSnapshot(page), 'sunbeam-chess:lesson-status'))
    .toContain('Lesson complete');
  await page.waitForTimeout(250);
  expect(
    await extendedVoiceCount(
      page,
      extendedVoicePath('resident:sage', lesson.success, 'legacy-npc-feedback'),
    ),
  ).toBe(0);
});
