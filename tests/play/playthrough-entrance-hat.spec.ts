import { expect, test, type Page } from '@playwright/test';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { applyGrandFinalInvitation } from '../../src/game/racing/GrandFinalProgression';
import { RACE_HUB_CUPS, getRiderTrailKey } from '../../src/game/racing/RaceHubCups';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../../src/content/r65RaceExpansion';
import { GRAND_FINAL_VENUE_LAYOUT } from '../../src/game/world/GrandFinalLocation';
import { getVillageInteriorAnchor } from '../../src/game/world/VillageInteriorMap';
import {
  getDiagnosticSnapshot,
  openDiagnostics,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import { tapWorldPoint } from '../support/starlightWorld';

async function seed(page: Page, save: SaveGame) {
  save.profile.name = 'Star';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  save.world.flags['flag:atmosphere-time-manual-morning'] = true;
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 12;
  await page.addInitScript(
    ({ key, save }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(save));
        localStorage.setItem(`${key}.schema.${save.schemaVersion}`, JSON.stringify(save));
      }
    },
    { key: SAVE_STORAGE_KEY, save },
  );
  await openDiagnostics(page);
}
function qualified() {
  let save = createDefaultSave();
  save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
  for (const cup of Object.values(RACE_HUB_CUPS))
    for (const id of cup.courseIds) {
      const trail = getRiderTrailKey(id);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[id] = { bestTimeMs: 20000, ribbonIds: [] };
    }
  return applyGrandFinalInvitation(save, 'world').save;
}
for (const touch of [false, true])
  test.describe(`entrance ${touch ? 'touch' : 'keyboard'}`, () => {
    test.use({ hasTouch: touch, viewport: { width: 1280, height: 800 } });
    test('PT48 race entrance signage is visually anchored, gate remains deliberate, start still works', async ({
      page,
    }) => {
      await seed(page, qualified());
      const venue = 'GrandFinalVenueScene';
      await startScene(page, venue);
      const gate = GRAND_FINAL_VENUE_LAYOUT.startGate;
      await waitForNamedObject(page, venue, 'grand-final-race-approach');
      await waitForNamedObject(page, venue, 'grand-final-start-gate');
      await setArcadeSpritePosition(page, venue, 'world-player-unicorn', gate.x, gate.y + 65);
      const snapshot = () => getDiagnosticSnapshot(page);
      await expect
        .poll(
          async () =>
            (await snapshot()).scenes
              .find((s) => s.key === venue)
              ?.objects.find((o) => o.name === 'exploration-tablet-hint' && o.visible)?.text,
        )
        .toBe('Valley Grand Final');
      const objects = (await snapshot()).scenes.find((s) => s.key === venue)?.objects;
      expect(objects?.find((o) => o.name === 'grand-final-start-gate')?.text).toBe('RACE ENTRANCE');
      expect(objects?.find((o) => o.name === 'grand-final-race-approach')).toMatchObject({
        x: gate.x,
        y: gate.y,
        visible: true,
      });
      await page.waitForTimeout(250);
      expect((await snapshot()).activeScenes).toContain(venue);
      await page.screenshot({ path: test.info().outputPath('stadium-entrance.png') });
      if (touch) await tapWorldPoint(page, venue, gate, true);
      else await page.keyboard.press('KeyE', { delay: 120 });
      await waitForNamedObject(page, 'GrandFinalRaceScene', 'grand-final-name-tag:player');
    });
  });

test('PT01 Cinnamon world baker and standard dialogue portrait show current canonical hat', async ({
  page,
}) => {
  const save = createDefaultSave();
  await seed(page, save);
  const room = 'VillageInteriorScene';
  await startScene(page, room, { interiorId: 'bakery' });
  const worker = getVillageInteriorAnchor('bakery', 'npc-work');
  await waitForNamedObject(page, room, 'village-interior-resident:resident:cinnamon');
  await setArcadeSpritePosition(
    page,
    room,
    'world-player-unicorn',
    worker.approach.x,
    worker.approach.y,
  );
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find((s) => s.key === room)
          ?.objects.find((o) => o.name === 'exploration-tablet-hint' && o.visible)?.text,
    )
    .toBe('Cinnamon');
  await page.waitForTimeout(250);
  await page.screenshot({ path: test.info().outputPath('cinnamon-world.png') });
  await page.keyboard.press('KeyE', { delay: 110 });
  await waitForNamedObject(page, room, 'dialogue-production-portrait-resident:cinnamon');
  await page.screenshot({ path: test.info().outputPath('cinnamon-portrait.png') });
});
