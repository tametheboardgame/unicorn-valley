import { PODIUM_LINES, PODIUM_ANNOUNCER_ID } from '../../src/game/racing/PodiumAnnouncer';
import {
  expectNewCastVoice,
  expectNewCastVoiceStopped,
  traceNewCastVoice,
} from '../support/newCastVoice';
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
    test(`Grand Final place ${place} delivers one accurate visible announcement`, async ({
      page,
    }) => {
      await traceNewCastVoice(page);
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
      await expect.poll(async () => (await captions()).length).toBe(1);
      const caption = (await captions())[0].text;
      const spoken = Object.values(PODIUM_LINES).find((line) => caption?.includes(line));
      if (!spoken) throw Error('Expected an exact authored announcer caption');
      const path = await expectNewCastVoice(
        page,
        PODIUM_ANNOUNCER_ID,
        spoken,
        'legacy-npc-feedback',
      );
      expect(caption).toContain(
        `Your place: ${place}${place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'}`,
      );
      if (place === 1) {
        expect(caption).toContain('Grand Final winner is... you!');
        await clickNamedObject(page, scene, 'grand-final-champion-continue');
        await waitForNamedObject(page, scene, 'grand-final-results');
        await expect.poll(async () => (await captions()).length).toBe(0);
        await expectNewCastVoiceStopped(page, path);
      } else {
        expect(caption).toContain('A huge cheer for our winner!');
        expect(caption).not.toContain('Champion of the Valley!');
        await page.waitForTimeout(500);
        expect(await captions()).toHaveLength(1);
        await clickNamedObject(page, scene, 'grand-final-results:Return');
        await expectNewCastVoiceStopped(page, path);
      }
      // The existing diagnostic scenario deliberately never writes the real save.
      expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBe(before);
    });
  }
});
