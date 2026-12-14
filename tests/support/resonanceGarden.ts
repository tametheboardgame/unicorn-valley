import type { Page } from '@playwright/test';
import type { CrystalariumFullState } from '../../src/game/minigames/crystalarium/CrystalariumFullRules';
import {
  clickNamedObject,
  openDiagnostics,
  waitForNamedObject,
  waitForScene,
} from './browserDiagnostics';

export const SCENE = 'CrystalariumActivityScene';
export const SANDBOX_KEY = 'unicorn-valley:just-games:crystalarium:v1';

export async function enterResonanceGarden(
  page: Page,
  teach = false,
  illustrated = false,
  seededState?: CrystalariumFullState,
): Promise<void> {
  await page.addInitScript(() => window.localStorage.clear());
  await openDiagnostics(
    page,
    illustrated ? '/?diagnostics=1&crystalariumLiveArt=1' : '/?diagnostics=1',
  );
  await waitForScene(page, 'TitleScene');
  await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
  await waitForScene(page, 'JustGamesScene');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-card:crystalarium');
  await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:resonance-patterns');
  if (seededState) {
    await page.evaluate(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), {
      key: SANDBOX_KEY,
      state: seededState,
    });
  }
  // Existing free-play regressions intentionally skip the new first-time lesson.
  // The dedicated C11B scenario below tests it from a completely fresh save.
  if (!teach) {
    await page.evaluate(() =>
      localStorage.setItem('unicorn-valley:crystalarium:guide:just-games:v1', 'seen'),
    );
  }
  await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
  await waitForNamedObject(page, SCENE, 'crystalarium-full-cell:0');
}
