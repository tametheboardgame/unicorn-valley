import {
  expectWinnerVoice,
  expectNoWinnerVoice,
  expectWinnerVoiceStopped,
  traceWinnerVoice,
} from '../support/winnerVoice';
import { expect, test } from '@playwright/test';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';

// The existing GrandFinalPreview creates a page-local repository and finished
// simulation input. This is deliberately limited to the developer/Pages
// preview route; the ordinary production build does not expose it.
test.describe('PT45 Grand Final actual ceremony result entry', () => {
  test.skip(
    process.env.PODIUM_DEV_PREVIEW !== '1',
    'Requires the existing dev-only Grand Final preview fixture.',
  );
  const scene = 'GrandFinalRaceScene';
  for (const place of [1, 2, 3, 4]) {
    test(`Grand Final place ${place} only announces an actual first place`, async ({ page }) => {
      await traceWinnerVoice(page);
      await openDiagnostics(page);
      await page.locator('canvas').click({ position: { x: 5, y: 5 } });
      const before = await page.evaluate(() => localStorage.getItem('unicorn-valley.save'));
      await startScene(page, scene, { previewPlace: place });
      const name = place === 1 ? 'grand-final-championship' : 'grand-final-results';
      await waitForNamedObject(page, scene, name);
      const captions = async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === scene)
          ?.objects.filter(({ name, visible }) => name === 'race-announcer-caption' && visible) ??
        [];
      if (place === 1) {
        await expect.poll(async () => (await captions()).length).toBe(1);
        expect((await captions())[0].text).toMatch(
          /Announcer: WINNER!.*Winner: You.*Your place: 1st/s,
        );
        const path = await expectWinnerVoice(page);
        await clickNamedObject(page, scene, 'grand-final-champion-continue');
        await waitForNamedObject(page, scene, 'grand-final-results');
        await expect.poll(async () => (await captions()).length).toBe(0);
        await expectWinnerVoiceStopped(page, path);
        // The next results panel is a continuation, not another ceremony.
        await expectNoWinnerVoice(page, path ? 1 : 0);
      } else {
        await expect.poll(async () => (await captions()).length).toBe(0);
        const result = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene);
        expect(
          result?.objects.some(({ text }) =>
            text?.includes(`${place}${place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'} place`),
          ),
        ).toBe(true);
        await expectNoWinnerVoice(page);
        await clickNamedObject(page, scene, 'grand-final-results:Return');
      }
      // The existing diagnostic scenario deliberately never writes the real save.
      expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBe(before);
    });
  }
});
