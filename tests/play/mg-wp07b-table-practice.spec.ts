import { expect, test } from '@playwright/test';
import { arcadeCanvas } from '../support/arcadeCanvas';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForScene,
  waitForReadySceneSnapshot,
} from '../support/browserDiagnostics';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';

test.describe('WP07B table practice', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  for (const [id, scene, selector, easy, challenge] of [
    ['tidepool-billiards', 'TidepoolBilliardsScene', 'rack', 'Harbour', 'Reef'],
    ['lantern-darts', 'LanternDartsScene', 'round', 'Guided', 'Stars'],
    ['pier-puck', 'PierPuckScene', 'keeper', 'Gentle', 'Striker'],
  ] as const) {
    test(
      id + ' exposes both ends of free practice and locks the choice on start',
      async ({ page }) => {
        await openDiagnostics(page);
        await waitForScene(page, 'TitleScene');
        await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
        const hub = 'JustGamesScene';
        await waitForScene(page, hub);
        for (const next of ['catalogue-next', 'card:' + id, 'play'])
          await clickNamedObject(page, hub, 'just-games-' + next);
        const name = (key: string) => id + '-' + key;
        const first = name(selector + '-0');
        const last = name(selector + '-2');
        const initial = await waitForReadySceneSnapshot(page, scene, first);
        expect(initial.objects.find((o) => o.name === first + '-label')?.text).toBe(easy);
        expect(initial.objects.find((o) => o.name === last + '-label')?.text).toBe(challenge);
        const objects = async () =>
          (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === scene)?.objects ?? [];
        const tap = async (key: string) => {
          const frame = await waitForReadySceneSnapshot(page, scene, key);
          const hit = frame.objects.find((o) => o.name === key && o.visible && o.interactive);
          if (!hit) throw Error('Missing control ' + key);
          const canvas = await arcadeCanvas(page);
          await canvas.tap(hit.x, hit.y);
        };
        await tap(first);
        const hint = async () =>
          (await objects()).find((o) => o.name === name(id === 'pier-puck' ? 'message' : 'tally'))
            ?.text;
        await expect
          .poll(hint)
          .toContain(
            id === 'pier-puck' ? 'wide' : id === 'lantern-darts' ? 'wide circle' : 'nearest pocket',
          );
        await page.keyboard.press('ArrowLeft');
        await expect
          .poll(hint)
          .toContain(
            id === 'pier-puck' ? 'wall' : id === 'lantern-darts' ? 'five stars' : 'angled shots',
          );
        await tap(name('action'));
        await expect
          .poll(async () => (await objects()).find((o) => o.name === name('tally'))?.text)
          .toContain(challenge);
        expect((await objects()).some((o) => o.name === last && o.interactive)).toBe(false);
        await page.keyboard.press('Escape');
        await waitForScene(page, hub);
        expect(
          await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY),
        ).toBeNull();
      },
    );
  }
});
