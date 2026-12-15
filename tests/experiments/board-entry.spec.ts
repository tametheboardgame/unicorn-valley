import { test, expect, type Page } from '@playwright/test';
import { createMiniGameSession, miniGameSceneData } from '../../src/game/minigames/MiniGameSession';
import {
  openDiagnostics,
  clickNamedObject,
  getDiagnosticSnapshot,
  dragNamedObjectTo,
  startScene,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';
import { SCENE, SANDBOX_KEY } from '../support/resonanceGarden';

async function board(page: Page) {
  const scene = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === SCENE);
  if (!scene) throw new Error('Missing board');
  const cells = scene.objects.filter(
    (o) => o.name.startsWith('crystalarium-full-cell:') && o.visible,
  );
  expect(cells).toHaveLength(42);
  return {
    cells,
    storage: await page.evaluate(
      (key) => ({
        board: JSON.parse(localStorage.getItem(key) ?? 'null'),
        adventure: localStorage.getItem('unicorn-valley.save'),
        guide: localStorage.getItem('unicorn-valley:crystalarium:guide:just-games:v1'),
      }),
      SANDBOX_KEY,
    ),
  };
}

// Use both orders so a warm browser process cannot systematically favour
// one route. Saves, pages and storage are still fresh for every observation.
for (const isolatedFirst of [false, true]) {
  test(`isolated board matches fresh free play before and after a real merge (${isolatedFirst ? 'isolated' : 'menu'} first)`, async ({
    browser,
    baseURL,
  }) => {
    async function measure(isolated: boolean) {
      const timings: Record<string, number> = {};
      let last = performance.now();
      const mark = (name: string) => {
        const now = performance.now();
        timings[name] = Math.round(now - last);
        last = now;
      };
      const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
      try {
        const page = await context.newPage();
        await openDiagnostics(page);
        await waitForScene(page, 'TitleScene');
        mark('coldToTitle');
        if (!isolated) {
          await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
          await waitForScene(page, 'JustGamesScene');
          await clickNamedObject(page, 'JustGamesScene', 'just-games-card:crystalarium');
          await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:resonance-patterns');
        }
        mark('menu');
        await page.evaluate(() =>
          localStorage.setItem('unicorn-valley:crystalarium:guide:just-games:v1', 'seen'),
        );
        const data = miniGameSceneData(
          createMiniGameSession({
            gameId: 'crystalarium',
            variantId: 'resonance-patterns',
            source: 'just-games',
            returnTarget: { sceneKey: 'JustGamesScene', mode: 'resume' },
          }),
        );
        mark('fixture');
        if (isolated) await startScene(page, SCENE, data);
        else await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
        await waitForNamedObject(page, SCENE, 'crystalarium-full-cell:0');
        mark('openBoard');
        const before = await board(page);
        expect(before.storage.adventure).toBeNull();
        expect(before.storage.guide).toBe('seen');
        mark('inspect');
        await dragNamedObjectTo(page, SCENE, 'crystalarium-full-cell:0', 264, 209);
        mark('drag');
        const after = await board(page);
        expect(after.storage.board.merges).toBe(1);
        expect(after.storage.board.cells[1].tier).toBe(1);
        expect(after.storage.adventure).toBeNull();
        mark('inspectMerged');
        return { before, after };
      } finally {
        await context.close();
        mark('teardown');
        const readyMs = timings.coldToTitle + timings.menu + timings.fixture + timings.openBoard;
        console.log(JSON.stringify({ isolatedFirst, isolated, readyMs, timings }));
      }
    }
    const first = await measure(isolatedFirst);
    const second = await measure(!isolatedFirst);
    expect(second).toEqual(first);
  });
}
