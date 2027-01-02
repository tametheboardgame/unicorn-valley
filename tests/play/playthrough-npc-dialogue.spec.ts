import {
  expectExtendedVoice,
  expectExtendedVoiceStopped,
  traceExtendedVoice,
} from '../support/extendedVoice';
import { expect, test, type Page } from '@playwright/test';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { STARLIGHT_ARCADE_VISITORS } from '../../src/game/world/StarlightArcadeMap';
import { STARLIGHT_BEACH_LOCATION_ID } from '../../src/game/world/StarlightBeachMap';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../../src/game/world/GrandFinalLocation';
import { applyGrandFinalInvitation } from '../../src/game/racing/GrandFinalProgression';
import { RACE_HUB_CUPS, getRiderTrailKey } from '../../src/game/racing/RaceHubCups';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { CRYSTAL_GROTTO_GLOWING_FLAG } from '../../src/content/r6CrystalBrookDepthContent';
import { HORNSMITH_DOOR_FLAG } from '../../src/game/story/CrystalSongProgress';
import {
  getDiagnosticSnapshot,
  openDiagnostics,
  startScene,
  setArcadeSpritePosition,
  waitForNamedObject,
} from '../support/browserDiagnostics';
import { tapWorldPoint } from '../support/starlightWorld';

// Authored positions from SalonArt/ServiceRoomArt, kept independent of Phaser runtime imports.
const SALON_HOST = { x: 535, y: 434 };
const WORKSHOP_HOST = { x: 565, y: 482 };

async function seed(page: Page, save: SaveGame) {
  save.profile.name = 'Star';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  save.world.flags['flag:atmosphere-time-manual-morning'] = true;
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 12;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(value));
        localStorage.setItem(`${key}.schema.${value.schemaVersion}`, JSON.stringify(value));
      }
      const clips: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const element = Reflect.construct(target, args) as HTMLAudioElement;
          clips.push(element);
          return element;
        },
      });
      (window as typeof window & { __npcClips?: HTMLAudioElement[] }).__npcClips = clips;
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await openDiagnostics(page);
}

async function objects(page: Page, key: string) {
  return (
    (await getDiagnosticSnapshot(page)).scenes.find((scene) => scene.key === key)?.objects ?? []
  );
}

async function balance(page: Page) {
  return page.evaluate(
    ({ key, item }) =>
      (JSON.parse(localStorage.getItem(key) ?? '{}') as SaveGame).inventory.itemQuantities[item],
    { key: SAVE_STORAGE_KEY, item: SHIMMER_ITEM_ID },
  );
}

async function visibleText(page: Page, scene: string, name: string) {
  return (await objects(page, scene)).find((o) => o.visible && o.name === name)?.text;
}

async function waitDialogue(page: Page, scene: string, speaker: string, caption: string) {
  await waitForNamedObject(page, scene, 'dialogue-production-panel');
  await expect
    .poll(() => visibleText(page, scene, 'dialogue-production-speaker-name'))
    .toBe(speaker);
  await expect.poll(() => visibleText(page, scene, 'dialogue-production-body')).toBe(caption);
}

async function tapUi(page: Page, key: string, name: string) {
  const snap = await getDiagnosticSnapshot(page);
  const object = snap.scenes
    .find((scene) => scene.key === key)
    ?.objects.find((o) => o.name === name && o.visible && o.interactive);
  const box = await page.locator('canvas').boundingBox();
  if (!object || !box) throw new Error(`Missing accessible dialogue control: ${name}`);
  await page.touchscreen.tap(
    box.x + (object.x * box.width) / snap.width,
    box.y + (object.y * box.height) / snap.height,
  );
}

async function closeDialogue(page: Page, key: string) {
  await page.keyboard.press('Escape');
  await expect
    .poll(async () =>
      (await objects(page, key)).some((o) => o.visible && o.name === 'dialogue-production-panel'),
    )
    .toBe(false);
  await page.waitForTimeout(220);
}

const captions = {
  poppy: 'I like watching the pearl go splash when I miss.',
  milo: 'I saw three matching moons on the reels!',
} as const;

for (const touch of [false, true]) {
  test.describe(`arcade visitor ${touch ? 'touch' : 'keyboard'}`, () => {
    test.use({ hasTouch: touch, viewport: { width: 1280, height: 720 } });
    test('PT-39 Poppy and Milo are actually reachable and use ordinary dialogue', async ({
      page,
    }) => {
      test.setTimeout(90_000);
      const save = createDefaultSave();
      save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
      await seed(page, save);
      const scene = 'StarlightArcadeScene';
      await startScene(page, scene);
      await waitForNamedObject(page, scene, 'world-player-unicorn');
      for (const name of ['Poppy', 'Milo'] as const) {
        const id = name.toLowerCase() as keyof typeof captions;
        const visitor = STARLIGHT_ARCADE_VISITORS.find((v) => v.id === `resident:${id}`);
        if (!visitor) throw new Error(`Missing arcade visitor ${id}`);
        await setArcadeSpritePosition(
          page,
          scene,
          'world-player-unicorn',
          visitor.approach.x,
          visitor.approach.y,
        );
        await waitForNamedObject(page, scene, `village-interior-resident:${visitor.id}`);
        await expect.poll(() => visibleText(page, scene, 'exploration-tablet-hint')).toBe(name);
        if (touch) await tapWorldPoint(page, scene, { x: visitor.x, y: visitor.y - 30 }, true);
        else await page.keyboard.press('KeyE', { delay: 110 });
        await waitDialogue(page, scene, name, captions[id]);
        await waitForNamedObject(page, scene, `dialogue-production-portrait-resident:${id}`);
        await page.screenshot({
          path: test.info().outputPath(`arcade-${id}-${touch ? 'touch' : 'keyboard'}.png`),
        });
        await closeDialogue(page, scene);
      }
      expect(await balance(page)).toBe(12);
    });
  });
}

test.describe('service tablet choices', () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 800 } });
  for (const service of ['salon', 'hornsmith'] as const) {
    test(`PT-08 ${service} visible service host requires an affirmative touch choice and cancel spends nothing`, async ({
      page,
    }) => {
      await traceExtendedVoice(page);
      const save = createDefaultSave();
      save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = true;
      save.world.flags[HORNSMITH_DOOR_FLAG] = true;
      await seed(page, save);
      const scene = 'VillageInteriorScene';
      await startScene(page, scene, { service });
      await waitForNamedObject(page, scene, 'service-interior');
      const salon = service === 'salon';
      const host = salon ? SALON_HOST : WORKSHOP_HOST;
      await waitForNamedObject(page, scene, salon ? 'salon-stylist' : 'hornsmith-artisan');
      await tapWorldPoint(page, scene, { x: host.x, y: host.y - 25 }, true);
      await waitForNamedObject(page, scene, 'dialogue-production-choice-2');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await waitForNamedObject(
        page,
        scene,
        salon
          ? 'dialogue-production-portrait-resident:rosie'
          : 'dialogue-production-portrait-hornsmith',
      );
      const caption = salon
        ? 'Rosie here! Shall we try a new mane and tail?'
        : 'Pick a shape, then layer on colour, metal and a jewel. Would you like to try a design?';
      const speaker = salon ? 'resident:rosie' : 'resident:hornsmith';
      await expect.poll(() => visibleText(page, scene, 'dialogue-production-body')).toBe(caption);
      const voice = await expectExtendedVoice(page, speaker, caption, 'choice');
      await tapUi(page, scene, 'dialogue-production-choice-1');
      await expectExtendedVoiceStopped(page, voice);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await balance(page)).toBe(12);
      await page.waitForTimeout(220);
      await tapWorldPoint(page, scene, { x: host.x, y: host.y - 25 }, true);
      await waitForNamedObject(page, scene, 'dialogue-production-choice-2');
      const replay = await expectExtendedVoice(page, speaker, caption, 'choice');
      await page.screenshot({ path: test.info().outputPath(`${service}-standard-choice.png`) });
      await tapUi(page, scene, 'dialogue-production-choice-2');
      await expectExtendedVoiceStopped(page, replay);
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByRole('dialog').getByRole('button', { name: 'Maybe later' }).tap();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await balance(page)).toBe(12);
    });
  }
});

function qualified() {
  let save = createDefaultSave();
  save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
  for (const cup of Object.values(RACE_HUB_CUPS)) {
    for (const id of cup.courseIds) {
      const trail = getRiderTrailKey(id);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[id] = { bestTimeMs: 20000, ribbonIds: [] };
    }
  }
  return applyGrandFinalInvitation(save, 'world').save;
}

test('PT-46 PT-47 Glimmer and Thistle use the standard speech card, and the old northeast passage is walkable to Seaglass', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seed(page, qualified());
  const scene = 'GrandFinalVenueScene';
  await startScene(page, scene);
  await waitForNamedObject(page, scene, 'world-player-unicorn');
  await setArcadeSpritePosition(page, scene, 'world-player-unicorn', 1340, 278);
  await page.keyboard.down('ArrowRight');
  try {
    await expect
      .poll(
        async () =>
          (await objects(page, scene)).find((o) => o.name === 'world-player-unicorn')?.x ?? 0,
      )
      .toBeGreaterThan(1510);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  for (const [id, name, caption] of [
    ['glimmer', 'Glimmer', 'Glimmer: I won the Snowbell Cup. Now I must learn how to surf!'],
    [
      'thistle',
      'Thistle',
      'Thistle: I came from the Emerald Hills Cup. My friends are cheering for every racer.',
    ],
    ['seaglass', 'Seaglass', 'There are so many talented racers here from beyond the Valley.'],
  ] as const) {
    await expect
      .poll(async () => {
        const actor = (await objects(page, scene)).find(
          (o) => o.name === `grand-final-visitor:${id}`,
        );
        if (!actor) return '';
        // Talk from beside the actual moving actor, not from inside their collision ring.
        await setArcadeSpritePosition(
          page,
          scene,
          'world-player-unicorn',
          id === 'glimmer' ? actor.x : actor.x - 96,
          id === 'glimmer' ? actor.y + 96 : actor.y,
        );
        return visibleText(page, scene, 'exploration-tablet-hint');
      })
      .toBe(name);
    await page.keyboard.press('KeyE', { delay: 110 });
    await waitDialogue(page, scene, name, caption);
    await waitForNamedObject(page, scene, `dialogue-production-portrait-resident:${id}`);
    await page.screenshot({ path: test.info().outputPath(`championship-${id}.png`) });
    await closeDialogue(page, scene);
  }
  expect(await balance(page)).toBe(12);
});
