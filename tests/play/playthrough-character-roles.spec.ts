import { expect, test, type Page } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { applyGrandFinalInvitation } from '../../src/game/racing/GrandFinalProgression';
import { RACE_HUB_CUPS, getRiderTrailKey } from '../../src/game/racing/RaceHubCups';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../../src/content/r65RaceExpansion';
import { SUNBEAM_VILLAGE_LAYOUT } from '../../src/game/world/SunbeamVillageLayout';
import { SUNBEAM_VILLAGE_LOCATION_ID } from '../../src/game/world/SunbeamVillageMap';
import {
  GRAND_FINAL_ROOM_EXHIBIT,
  GRAND_FINAL_ROOM_RESIDENT,
} from '../../src/game/world/GrandFinalRooms';
import { SAGE, CARDAMOM } from '../../src/game/population/R6SupportingResidentContent';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import { tapWorldPoint } from '../support/starlightWorld';
import {
  expectNewCastVoice,
  expectNewCastVoiceStopped,
  traceNewCastVoice,
} from '../support/newCastVoice';

async function seed(page: Page, save: SaveGame) {
  save.profile.name = 'Star';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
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
async function text(page: Page, scene: string, name: string) {
  return (await getDiagnosticSnapshot(page)).scenes
    .find((s) => s.key === scene)
    ?.objects.find((o) => o.visible && o.name === name)?.text;
}
async function expectSageHeadshot(page: Page, scene: string, expectedTexture: string) {
  await waitForNamedObject(page, scene, 'sunbeam-chess:teacher');
  const objects = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === scene)?.objects;
  const portrait = objects?.find((o) => o.name === 'sunbeam-chess:teacher' && o.visible);
  const frame = objects?.find(
    (o) => o.name === 'sunbeam-chess:teacher-portrait-frame' && o.visible,
  );
  expect(portrait?.textureKey).toBe(expectedTexture);
  expect(portrait?.x).toBeCloseTo(frame?.x ?? -1);
  expect(portrait?.y).toBeCloseTo(frame?.y ?? -1);
  expect(portrait?.displayWidth).toBeCloseTo(portrait?.displayHeight ?? -1);
  expect(portrait?.displayWidth).toBeCloseTo((frame?.displayWidth ?? 0) - 10);
}

async function readSave(page: Page) {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}') as SaveGame,
    SAVE_STORAGE_KEY,
  );
}
async function choose(page: Page, world: string, touch: boolean, choice: 1 | 2) {
  if (!touch) {
    await page.keyboard.press(String(choice));
    return;
  }
  const snap = await getDiagnosticSnapshot(page);
  const object = snap.scenes
    .find((scene) => scene.key === world)
    ?.objects.find(
      (o) => o.name === `dialogue-production-choice-${choice}` && o.visible && o.interactive,
    );
  const box = await page.locator('canvas').boundingBox();
  if (!object || !box) throw new Error('Missing choice');
  await page.touchscreen.tap(
    box.x + (object.x * box.width) / snap.width,
    box.y + (object.y * box.height) / snap.height,
  );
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
  test.describe(`character encounters ${touch ? 'touch' : 'keyboard'}`, () => {
    test.use({ hasTouch: touch, viewport: { width: 1280, height: 800 } });
    test('PT-14 Sage is physically beside the board, offers a choice and opens working Chess Academy', async ({
      page,
    }) => {
      await traceNewCastVoice(page);
      const save = createDefaultSave();
      save.profile.currentLocationId = SUNBEAM_VILLAGE_LOCATION_ID;
      await seed(page, save);
      const world = 'SunbeamVillageScene';
      await startScene(page, world);
      const coach = SUNBEAM_VILLAGE_LAYOUT.chessPlaza.coach;
      await waitForNamedObject(page, world, 'sunbeam-chess-coach:resident:sage');
      await setArcadeSpritePosition(
        page,
        world,
        'world-player-unicorn',
        coach.approach.x,
        coach.approach.y,
      );
      await expect.poll(() => text(page, world, 'exploration-tablet-hint')).toBe('Sage');
      const talk = async () => {
        if (touch) await tapWorldPoint(page, world, { x: coach.x, y: coach.y - 28 }, true);
        else await page.keyboard.press('KeyE', { delay: 110 });
        await waitForNamedObject(page, world, 'dialogue-production-choice-2');
      };
      await talk();
      await expect
        .poll(() => text(page, world, 'dialogue-production-speaker-name'))
        .toBe(SAGE.name);
      await expect
        .poll(() => text(page, world, 'dialogue-production-body'))
        .toBe(SAGE.talk.lines[0]);
      await waitForNamedObject(page, world, 'dialogue-production-portrait-resident:sage');
      const worldHead = (await getDiagnosticSnapshot(page)).scenes
        .find((scene) => scene.key === world)
        ?.objects.find((o) => o.name === 'dialogue-production-portrait-resident:sage')?.textureKey;
      expect(worldHead).toMatch(/^dialogue-head:/);
      if (!worldHead) throw new Error('Sage has no world dialogue headshot');
      const sageChoice = await expectNewCastVoice(page, SAGE.id, SAGE.talk.lines[0], 'choice');
      await page.screenshot({ path: test.info().outputPath('sage-world.png') });
      await choose(page, world, touch, 1);
      await expectNewCastVoiceStopped(page, sageChoice);
      await expect
        .poll(async () => (await getDiagnosticSnapshot(page)).activeScenes.includes(world))
        .toBe(true);
      await page.waitForTimeout(220);
      if (touch)
        await setArcadeSpritePosition(
          page,
          world,
          'world-player-unicorn',
          coach.approach.x,
          coach.approach.y,
        );
      await talk();
      await choose(page, world, touch, 2);
      const chess = 'ChessPlazaActivityScene';
      await expectSageHeadshot(page, chess, worldHead);
      await expect
        .poll(() => text(page, chess, 'sunbeam-chess:coach-intro'))
        .toBe(SAGE.talk.lines[1]);
      const sageIntro = await expectNewCastVoice(
        page,
        SAGE.id,
        SAGE.talk.lines[1],
        'legacy-npc-feedback',
      );
      await page.screenshot({ path: test.info().outputPath('sage-academy.png') });
      await clickNamedObject(page, chess, 'sunbeam-chess:mode:lessons');
      await expectNewCastVoiceStopped(page, sageIntro);
      await waitForNamedObject(page, chess, 'sunbeam-chess:lesson-card:rook-rays');
      await expectSageHeadshot(page, chess, worldHead);
      await clickNamedObject(page, chess, 'sunbeam-chess:lesson-card:rook-rays');
      await expectSageHeadshot(page, chess, worldHead);
      await page.screenshot({ path: test.info().outputPath('sage-lesson-headshot.png') });
      await clickNamedObject(page, chess, 'sunbeam-chess:piece:w:r:d4');
      await clickNamedObject(page, chess, 'sunbeam-chess:square:d7');
      await expect
        .poll(() => text(page, chess, 'sunbeam-chess:lesson-status'))
        .toContain('Lesson complete');
      expect((await readSave(page)).inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(12);
    });
    test('PT-51 Cardamom is the unique cafe vendor, decline does not spend and purchase survives save', async ({
      page,
    }) => {
      await traceNewCastVoice(page);
      await seed(page, qualified());
      const room = 'GrandFinalRoomScene';
      await startScene(page, room, { roomId: 'cafe' });
      await waitForNamedObject(page, room, 'village-interior-resident:resident:cardamom');
      const scene = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === room);
      expect(
        scene?.objects.filter((o) => o.name === 'village-interior-resident:resident:cardamom'),
      ).toHaveLength(1);
      expect(
        scene?.objects.some((o) => o.name === 'village-interior-resident:resident:cinnamon'),
      ).toBe(false);
      await setArcadeSpritePosition(
        page,
        room,
        'world-player-unicorn',
        GRAND_FINAL_ROOM_RESIDENT.x,
        GRAND_FINAL_ROOM_RESIDENT.y + 75,
      );
      await expect.poll(() => text(page, room, 'exploration-tablet-hint')).toBe('Cardamom');
      const talk = async () => {
        if (touch)
          await tapWorldPoint(
            page,
            room,
            { x: GRAND_FINAL_ROOM_RESIDENT.x, y: GRAND_FINAL_ROOM_RESIDENT.y - 25 },
            true,
          );
        else await page.keyboard.press('KeyE', { delay: 110 });
        await waitForNamedObject(page, room, 'dialogue-production-choice-2');
      };
      await talk();
      await expect
        .poll(() => text(page, room, 'dialogue-production-speaker-name'))
        .toBe(CARDAMOM.name);
      await expect
        .poll(() => text(page, room, 'dialogue-production-body'))
        .toBe(CARDAMOM.talk.lines[0]);
      await waitForNamedObject(page, room, 'dialogue-production-portrait-resident:cardamom');
      const cardamomChoice = await expectNewCastVoice(
        page,
        CARDAMOM.id,
        CARDAMOM.talk.lines[0],
        'choice',
      );
      await page.screenshot({ path: test.info().outputPath('cardamom.png') });
      await choose(page, room, touch, 1);
      await expectNewCastVoiceStopped(page, cardamomChoice);
      expect((await readSave(page)).inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(12);
      await page.waitForTimeout(220);
      await talk();
      await choose(page, room, touch, 2);
      await waitForNamedObject(page, room, 'championship-shop-title');
      // The exploration HUD's legacy label scan must not hide the shop heading.
      await page.waitForTimeout(1700);
      expect(await text(page, room, 'championship-shop-title')).toBe('Cardamom’s treats');
      await page.screenshot({ path: test.info().outputPath('cardamom-treats.png') });
      await clickNamedObject(page, room, 'championship-shop-close');
      expect((await readSave(page)).inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(12);
      await page.waitForTimeout(220);
      await talk();
      await choose(page, room, touch, 2);
      await waitForNamedObject(page, room, 'championship-shop-title');
      await clickNamedObject(page, room, 'victory-cafe-buy:item:victory-star-biscuit');
      await expect
        .poll(async () => (await readSave(page)).inventory.itemQuantities[SHIMMER_ITEM_ID])
        .toBe(10);
      expect((await readSave(page)).inventory.itemQuantities['item:victory-star-biscuit']).toBe(1);
      await page.reload();
      expect((await readSave(page)).inventory.itemQuantities['item:victory-star-biscuit']).toBe(1);
      expect((await readSave(page)).profile.currentLocationId).toBe(GRAND_FINAL_VENUE_LOCATION_ID);
    });
  });

test('New cast Cardamom actual Café display speaks exact second line and cancels on continue', async ({
  page,
}) => {
  await traceNewCastVoice(page);
  await seed(page, qualified());
  const room = 'GrandFinalRoomScene';
  await startScene(page, room, { roomId: 'cafe' });
  await waitForNamedObject(page, room, 'village-interior-resident:resident:cardamom');
  await setArcadeSpritePosition(
    page,
    room,
    'world-player-unicorn',
    GRAND_FINAL_ROOM_EXHIBIT.x,
    GRAND_FINAL_ROOM_EXHIBIT.y + 40,
  );
  await expect.poll(() => text(page, room, 'exploration-interaction-prompt-label')).toBe('Look');
  await page.keyboard.press('KeyE', { delay: 110 });
  await expect
    .poll(() => text(page, room, 'dialogue-production-body'))
    .toBe(CARDAMOM.talk.lines[1]);
  const path = await expectNewCastVoice(page, CARDAMOM.id, CARDAMOM.talk.lines[1], 'short');
  await page.keyboard.press('KeyE', { delay: 110 });
  await expectNewCastVoiceStopped(page, path);
  expect((await readSave(page)).inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(12);
});

test.describe('Sage headshot on a portrait phone', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('PT-14 Sage portrait opens the Academy with the same voice and headshot', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await traceNewCastVoice(page);
    const save = createDefaultSave();
    save.profile.currentLocationId = SUNBEAM_VILLAGE_LOCATION_ID;
    await seed(page, save);
    const world = 'SunbeamVillageScene';
    await startScene(page, world);
    const coach = SUNBEAM_VILLAGE_LAYOUT.chessPlaza.coach;
    await waitForNamedObject(page, world, 'sunbeam-chess-coach:resident:sage');
    await setArcadeSpritePosition(
      page,
      world,
      'world-player-unicorn',
      coach.approach.x,
      coach.approach.y,
    );
    await tapWorldPoint(page, world, { x: coach.x, y: coach.y - 28 }, true);
    await waitForNamedObject(page, world, 'dialogue-production-portrait-resident:sage');
    const worldHead = (await getDiagnosticSnapshot(page)).scenes
      .find((scene) => scene.key === world)
      ?.objects.find((o) => o.name === 'dialogue-production-portrait-resident:sage')?.textureKey;
    expect(worldHead).toMatch(/^dialogue-head:/);
    if (!worldHead) throw new Error('Sage has no world dialogue headshot');
    const voice = await expectNewCastVoice(page, SAGE.id, SAGE.talk.lines[0], 'choice');
    await choose(page, world, true, 2);
    await expectNewCastVoiceStopped(page, voice);
    const chess = 'ChessPlazaActivityScene';
    await expectSageHeadshot(page, chess, worldHead);
    const intro = await expectNewCastVoice(
      page,
      SAGE.id,
      SAGE.talk.lines[1],
      'legacy-npc-feedback',
    );
    await page.screenshot({ path: test.info().outputPath('sage-portrait-academy.png') });
    await clickNamedObject(page, chess, 'sunbeam-chess:mode:lessons');
    await expectNewCastVoiceStopped(page, intro);
    await expectSageHeadshot(page, chess, worldHead);
  });
});
