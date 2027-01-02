import { expect, type Page, test } from '@playwright/test';
import { LUMA_COMPANION_HATCHED_FLAG } from '../../src/content/r4EggArc';
import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_EXPRESS_TICKET_ITEM_ID,
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_TROPHY_ITEM_ID,
  GRAND_FINAL_UNICART_ITEM_ID,
} from '../../src/content/r65RaceExpansion';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { MINI_GAME_IDS } from '../../src/game/minigames/MiniGameCatalogue';
import { createMiniGameSession, miniGameSceneData } from '../../src/game/minigames/MiniGameSession';
import { applyGrandFinalInvitation } from '../../src/game/racing/GrandFinalProgression';
import { getRiderTrailKey, RACE_HUB_CUPS } from '../../src/game/racing/RaceHubCups';
import { recordCupTrail } from '../../src/game/racing/RainbowCupPoints';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { LUMA_STAYS_HOME_FLAG } from '../../src/game/story/LumaCompanionState';
import {
  GRAND_FINAL_BUILDING_FOOTPRINTS,
  GRAND_FINAL_PLATFORM_BOARD_POINT,
  GRAND_FINAL_VENUE_LAYOUT,
  GRAND_FINAL_VENUE_LOCATION_ID,
} from '../../src/game/world/GrandFinalLocation';
import {
  GRAND_FINAL_ROOM_EXHIBIT,
  GRAND_FINAL_ROOM_EXIT,
  GRAND_FINAL_ROOM_RESIDENT,
  GRAND_FINAL_ROOMS,
} from '../../src/game/world/GrandFinalRooms';
import { STARLIGHT_BEACH_LOCATION_ID } from '../../src/game/world/StarlightBeachMap';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  startScene as startDiagnosticScene,
  waitForNamedObject,
  waitForReadySceneSnapshot,
} from '../support/browserDiagnostics';

import { movePlayer, tapWorldPoint } from '../support/starlightWorld';

function createQualifiedGrandFinalSave(location: string, name: string) {
  let save = createDefaultSave();
  save.profile.name = name;
  save.profile.currentLocationId = location;
  for (const cup of Object.values(RACE_HUB_CUPS)) {
    for (const courseId of cup.courseIds) {
      const trail = getRiderTrailKey(courseId);
      if (trail) {
        save = recordCupTrail(save, trail, 0).save;
      } else {
        save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
      }
    }
  }
  return applyGrandFinalInvitation(save, 'world').save;
}

test('Grand Final Express grants a return ticket and preserves both travel checkpoints', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const beach = 'StarlightBeachScene';
  const express = 'GrandFinalExpressScene';
  const venue = 'GrandFinalVenueScene';
  const save = createQualifiedGrandFinalSave(STARLIGHT_BEACH_LOCATION_ID, 'Grand Final traveller');
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.addInitScript(() => {
    const clips: HTMLAudioElement[] = [];
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const e = Reflect.construct(target, args) as HTMLAudioElement;
        clips.push(e);
        return e;
      },
    });
    (window as typeof window & { __expressAudio?: HTMLAudioElement[] }).__expressAudio = clips;
  });
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  const objects = async (scene: string) =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene)?.objects ?? [];
  const interactAt = async (scene: string, point: { x: number; y: number }, label: string) => {
    await movePlayer(page, scene, point.x, point.y);
    await expect
      .poll(
        async () =>
          (await objects(scene)).find(
            ({ name, visible }) => name === 'exploration-tablet-hint' && visible,
          )?.text,
        { timeout: 12_000 },
      )
      .toBe(label);
    await page.keyboard.press('KeyE', { delay: 120 });
  };
  const readTravel = () =>
    page.evaluate(
      ({ key, ticket }) => {
        const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
        return {
          location: stored.profile?.currentLocationId,
          tickets: stored.inventory?.itemQuantities?.[ticket] ?? 0,
          activities: stored.activities,
        };
      },
      { key: SAVE_STORAGE_KEY, ticket: GRAND_FINAL_EXPRESS_TICKET_ITEM_ID },
    );

  await waitForNamedObject(page, beach, 'grand-final-express-train');
  expect(
    (await objects(beach)).find(({ name }) => name === 'beach-departures-service')?.text,
  ).toContain('GRAND FINAL EXPRESS');
  const departure = await readTravel();
  expect(departure).toMatchObject({ location: STARLIGHT_BEACH_LOCATION_ID, tickets: 1 });
  await interactAt(beach, GRAND_FINAL_PLATFORM_BOARD_POINT, 'Grand Final Express');
  await waitForNamedObject(page, express, 'grand-final-train-luma');
  await page.waitForFunction(() =>
    ((window as typeof window & { __expressAudio?: HTMLAudioElement[] }).__expressAudio ?? []).some(
      (e) => e.src.endsWith('/audio/sfx/activities/train-departure.mp3') && e.currentTime > 0,
    ),
  );
  expect(
    await page.evaluate(
      () =>
        (
          (window as typeof window & { __expressAudio?: HTMLAudioElement[] }).__expressAudio ?? []
        ).filter((e) => e.src.endsWith('/audio/sfx/activities/train-departure.mp3')).length,
    ),
  ).toBe(1);
  expect(await readTravel()).toEqual(departure);
  await waitForNamedObject(page, venue, 'world-player-unicorn');
  expect(await readTravel()).toEqual({
    ...departure,
    location: GRAND_FINAL_VENUE_LOCATION_ID,
  });
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, venue, 'luma-valley-companion');
  await interactAt(venue, GRAND_FINAL_VENUE_LAYOUT.returnTrain, 'Return Express');
  await waitForNamedObject(page, express, 'grand-final-train-skip');
  await waitForNamedObject(page, express, 'grand-final-train-luma');
  await clickNamedObject(page, express, 'grand-final-train-skip');
  await waitForNamedObject(page, beach, 'world-player-unicorn');
  expect(await readTravel()).toEqual(departure);
});

test('Grand Final Express leaves the seat empty when Luma is home', async ({ page }) => {
  const express = 'GrandFinalExpressScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Returning finalist');
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  save.world.flags[LUMA_STAYS_HOME_FLAG] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await startDiagnosticScene(page, express, { direction: 'return' });
  await waitForNamedObject(page, express, 'grand-final-train-status');
  const carriage = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === express);
  expect(carriage?.objects.some(({ name }) => name === 'grand-final-train-luma')).toBe(false);
});

test('Maple cannot push the player through the Victory Café wall', async ({ page }) => {
  const venue = 'GrandFinalVenueScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Café visitor');
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await startDiagnosticScene(page, venue);
  await waitForNamedObject(page, venue, 'grand-final-visitor:maple');
  const objects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === venue)?.objects ?? [];
  const maple = (await objects()).find(({ name }) => name === 'grand-final-visitor:maple');
  if (!maple) throw new Error('Maple is missing outside Victory Café.');
  const facade = GRAND_FINAL_BUILDING_FOOTPRINTS.cafe;
  const front = facade.y + facade.height / 2;

  // This used to reset the player north of Maple inside the collision rectangle.
  await movePlayer(page, venue, maple.x, maple.y - 24);
  await expect
    .poll(async () => {
      // Maple patrols the café frontage. Compare both positions from the same frame.
      const frame = await objects();
      const player = frame.find(({ name }) => name === 'world-player-unicorn');
      const visitor = frame.find(({ name }) => name === 'grand-final-visitor:maple');
      if (!player || !visitor) return null;
      return {
        separated: Math.hypot(player.x - visitor.x, player.y - visitor.y) > 63,
        outside: player.y > front,
      };
    })
    .toEqual({ separated: true, outside: true });

  await movePlayer(page, venue, facade.x + 130, front + 38);
  await page.keyboard.down('ArrowUp');
  try {
    await page.waitForTimeout(750);
    const player = (await objects()).find(({ name }) => name === 'world-player-unicorn');
    expect(player?.y).toBeGreaterThanOrEqual(front);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
});

test.describe('Championship Village first rooms', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  for (const outcome of ['finalist', 'finisher', 'champion'] as const) {
    test(`opens the walk-in rooms for a ${outcome} and keeps Continue safe`, async ({ page }) => {
      test.setTimeout(65_000);
      const venue = 'GrandFinalVenueScene';
      const room = 'GrandFinalRoomScene';
      const overlay = 'ExplorationHudOverlayScene';
      let save = createDefaultSave();
      save.profile.name = 'Village visitor';
      save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
      for (const cup of Object.values(RACE_HUB_CUPS)) {
        for (const courseId of cup.courseIds) {
          const trail = getRiderTrailKey(courseId);
          if (trail) save = recordCupTrail(save, trail, 0).save;
          else save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
        }
      }
      save = applyGrandFinalInvitation(save, 'world').save;
      if (outcome !== 'finalist') {
        save.world.flags[GRAND_FINAL_COMPLETED_FLAG] = true;
        save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 100_000, ribbonIds: [] };
      }
      if (outcome === 'champion') save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] = 1;
      await page.addInitScript(
        ({ key, value }) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
        },
        { key: SAVE_STORAGE_KEY, value: save },
      );

      const resume = async () => {
        await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
        await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
        await waitForNamedObject(page, venue, 'world-player-unicorn');
      };
      const player = async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === venue)
          ?.objects.find(({ name }) => name === 'world-player-unicorn');
      const dialogue = async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === room)
          ?.objects.find(({ name }) => name === 'dialogue-production-body')?.text ?? '';
      const readSave = () =>
        page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);

      await page.goto('/?diagnostics=1');
      await resume();
      const arrival = await readSave();
      const welcome = GRAND_FINAL_ROOMS.welcome;
      await movePlayer(page, venue, welcome.entrance.x, welcome.entrance.y + 105);
      await page.keyboard.down('ArrowUp');
      try {
        await waitForNamedObject(page, room, 'grand-final-room:welcome');
      } finally {
        await page.keyboard.up('ArrowUp');
      }
      if (outcome === 'finalist') {
        await expect
          .poll(async () => {
            const scenes = (await getDiagnosticSnapshot(page)).scenes;
            return {
              fixedTitle: scenes
                .find(({ key }) => key === overlay)
                ?.objects.find(
                  ({ name, visible }) =>
                    name === 'exploration-hud-overlay-location-label' && visible,
                )?.text,
              sourceHidden:
                (scenes
                  .find(({ key }) => key === room)
                  ?.objects.find(({ name }) => name === 'exploration-shell-nav-group')?.alpha ??
                  1) <= 0.01,
            };
          })
          .toEqual({ fixedTitle: 'Champions Welcome', sourceHidden: true });
      }
      await tapWorldPoint(page, room, { x: GRAND_FINAL_ROOM_EXHIBIT.x, y: 252 });
      await expect.poll(dialogue, { timeout: 12_000 }).toContain('The stadium is north');
      await page.keyboard.press('Escape');
      await expect.poll(dialogue).toBe('');
      await tapWorldPoint(page, room, GRAND_FINAL_ROOM_EXIT);
      await waitForNamedObject(page, venue, 'world-player-unicorn');
      await expect.poll(async () => (await player())?.x).toBeCloseTo(welcome.outside.x);

      // Use the normal exterior spawn to stage the touch entry at the opposite door.
      // A long diagnostic warp across the village would also move the camera.
      const club = GRAND_FINAL_ROOMS.clubhouse;
      await startDiagnosticScene(page, venue, { fromRoom: 'clubhouse' });
      await expect.poll(async () => (await player())?.x).toBeCloseTo(club.outside.x);
      await expect.poll(async () => (await player())?.y).toBeCloseTo(club.outside.y);
      await tapWorldPoint(page, venue, club.entrance);
      await waitForNamedObject(page, room, 'grand-final-room:clubhouse');
      if (outcome === 'finalist') {
        for (const cup of ['meadow', 'crystal', 'woods', 'beach']) {
          await waitForNamedObject(page, room, `grand-final-exhibit-trophy:${cup}`);
        }
        const title = (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === room)
          ?.objects.find(({ name }) => name === 'exploration-location-title');
        expect(title?.text).toBe('Athletes Clubhouse');
      }
      await tapWorldPoint(page, room, GRAND_FINAL_ROOM_RESIDENT);
      const expected = {
        finalist: 'Hello, finalist!',
        finisher: 'You finished the Grand Final!',
        champion: 'Welcome back, Champion of the Valley!',
      }[outcome];
      await expect.poll(dialogue, { timeout: 12_000 }).toContain(expected);
      expect(await readSave()).toEqual(arrival);

      await page.reload();
      await resume();
      await expect
        .poll(async () => (await player())?.x)
        .toBeCloseTo(GRAND_FINAL_VENUE_LAYOUT.spawn.x);
      await expect
        .poll(async () => (await player())?.y)
        .toBeCloseTo(GRAND_FINAL_VENUE_LAYOUT.spawn.y);
      expect(await readSave()).toEqual(arrival);
    });
  }
});

test.describe('Championship Village Café and Showroom', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  test('buys café treats and fits owned Unicart styles without paying twice', async ({ page }) => {
    test.setTimeout(75_000);
    const venue = 'GrandFinalVenueScene';
    const room = 'GrandFinalRoomScene';
    const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Champion shopper');
    save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] = 1;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 16;
    await page.addInitScript(
      ({ key, value }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      },
      { key: SAVE_STORAGE_KEY, value: save },
    );
    const resume = async () => {
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
      await waitForNamedObject(page, venue, 'world-player-unicorn');
    };
    const enterShop = async (id: 'cafe' | 'showroom') => {
      await startDiagnosticScene(page, venue, { fromRoom: id });
      await tapWorldPoint(page, venue, GRAND_FINAL_ROOMS[id].entrance);
      await waitForNamedObject(page, room, `grand-final-room:${id}`);
      await tapWorldPoint(page, room, GRAND_FINAL_ROOM_RESIDENT);
      if (id === 'cafe') {
        await waitForNamedObject(page, room, 'dialogue-production-choice-2');
        await clickNamedObject(page, room, 'dialogue-production-choice-2');
      }
      await waitForNamedObject(page, room, 'championship-shop-title');
    };
    const textFor = async (name: string) =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === room)
        ?.objects.find((object) => object.name === name)?.text;
    const readSave = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);

    await page.goto('/?diagnostics=1');
    await resume();
    await enterShop('cafe');
    await clickNamedObject(page, room, 'victory-cafe-buy:item:victory-star-biscuit');
    await expect.poll(() => textFor('championship-shop-balance')).toBe('14 Shimmers');
    expect((await readSave()).inventory.itemQuantities['item:victory-star-biscuit']).toBe(1);
    await clickNamedObject(page, room, 'championship-shop-close');
    await tapWorldPoint(page, room, GRAND_FINAL_ROOM_EXIT);
    await waitForNamedObject(page, venue, 'world-player-unicorn');

    await enterShop('showroom');
    await clickNamedObject(page, room, 'unicart-paint:crystal-blue');
    await expect.poll(() => textFor('championship-shop-balance')).toBe('6 Shimmers');
    await clickNamedObject(page, room, 'unicart-accessory:star');
    await expect.poll(() => textFor('championship-shop-balance')).toBe('1 Shimmer');
    await clickNamedObject(page, room, 'unicart-paint:sunset-coral');
    await expect.poll(() => textFor('championship-shop-feedback')).toContain('7 more Shimmers');
    await clickNamedObject(page, room, 'unicart-paint:royal-purple');
    await expect.poll(() => textFor('unicart-paint:crystal-blue-label')).toBe('Fit for free');
    await clickNamedObject(page, room, 'unicart-paint:crystal-blue');
    await expect.poll(() => textFor('unicart-paint:crystal-blue-label')).toBe('Fitted');

    await page.reload();
    await resume();
    const after = await readSave();
    expect(after.profile.currentLocationId).toBe(GRAND_FINAL_VENUE_LOCATION_ID);
    expect(after.profile.unicart).toEqual({ paint: 'crystal-blue', accessory: 'star' });
    expect(after.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(1);
    expect(after.inventory.itemQuantities['item:unicart-crystal-blue']).toBe(1);
    await enterShop('showroom');
    expect(await textFor('unicart-paint:crystal-blue-label')).toBe('Fitted');
    expect(await textFor('unicart-accessory:star-label')).toBe('Fitted');
  });

  for (const outcome of ['finalist', 'champion'] as const) {
    test(`opens both new doors and reads the ${outcome} save without changing it`, async ({
      page,
    }) => {
      test.setTimeout(70_000);
      const venue = 'GrandFinalVenueScene';
      const room = 'GrandFinalRoomScene';
      const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Festival visitor');
      const champion = outcome === 'champion';
      save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
      if (champion) {
        save.world.flags[GRAND_FINAL_COMPLETED_FLAG] = true;
        save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] = 1;
        save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] = 1;
        save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 100_000, ribbonIds: [] };
      }
      await page.addInitScript(
        ({ key, value }) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
        },
        { key: SAVE_STORAGE_KEY, value: save },
      );
      const resume = async () => {
        await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
        await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
        await waitForNamedObject(page, venue, 'world-player-unicorn');
      };
      const readSave = () => page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
      const objects = async (key: string) =>
        (await getDiagnosticSnapshot(page)).scenes.find((entry) => entry.key === key)?.objects ??
        [];
      const dialogue = async () =>
        (await objects(room)).find(({ name }) => name === 'dialogue-production-body')?.text ?? '';
      const assertAtVenue = async ({ x, y }: { x: number; y: number }) => {
        await waitForNamedObject(page, venue, 'world-player-unicorn');
        await expect
          .poll(async () => {
            const player = (await objects(venue)).find(
              ({ name }) => name === 'world-player-unicorn',
            );
            return player ? Math.hypot(player.x - x, player.y - y) : Infinity;
          })
          .toBeLessThan(4);
      };

      await page.goto('/?diagnostics=1');
      await resume();
      const original = await readSave();
      for (const id of ['cafe', 'showroom'] as const) {
        const definition = GRAND_FINAL_ROOMS[id];
        await startDiagnosticScene(page, venue, { fromRoom: id });
        await assertAtVenue(definition.outside);
        if (id === 'cafe') {
          await tapWorldPoint(page, venue, definition.entrance);
          await waitForNamedObject(page, room, 'grand-final-cafe-treats');
        } else {
          await page.keyboard.down('ArrowUp');
          try {
            await waitForNamedObject(page, room, 'grand-final-room:showroom');
          } finally {
            await page.keyboard.up('ArrowUp');
          }
          await waitForNamedObject(
            page,
            room,
            champion ? 'grand-final-owned-unicart' : 'grand-final-unicart-vacant-bay',
          );
        }
        await waitForNamedObject(page, room, 'luma-valley-companion');
        await tapWorldPoint(page, room, { x: GRAND_FINAL_ROOM_EXHIBIT.x, y: 252 });
        const expected =
          id === 'cafe'
            ? 'Berry buns'
            : champion
              ? 'already in your Bag'
              : 'Win the Valley Grand Final';
        await expect.poll(dialogue, { timeout: 12_000 }).toContain(expected);
        await page.keyboard.press('Escape');
        await expect.poll(dialogue).toBe('');
        expect(await readSave()).toBe(original);
        if (id === 'showroom' && champion) {
          await page.reload();
          await resume();
          await assertAtVenue(GRAND_FINAL_VENUE_LAYOUT.spawn);
        } else {
          await tapWorldPoint(page, room, GRAND_FINAL_ROOM_EXIT);
          await assertAtVenue(definition.outside);
        }
      }
      expect(await readSave()).toBe(original);
    });
  }
});

async function exerciseGrandFinalPause(page: Page, requireTouch: boolean): Promise<void> {
  const venue = 'GrandFinalVenueScene';
  const race = 'GrandFinalRaceScene';
  let save = createDefaultSave();
  save.profile.name = 'Finalist';
  save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
  for (const cup of Object.values(RACE_HUB_CUPS)) {
    for (const courseId of cup.courseIds) {
      const trail = getRiderTrailKey(courseId);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
    }
  }
  save = applyGrandFinalInvitation(save, 'world').save;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, venue, 'world-player-unicorn');
  const gate = GRAND_FINAL_VENUE_LAYOUT.startGate;
  await movePlayer(page, venue, gate.x, gate.y);
  await expect
    .poll(async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === venue)
        ?.objects.some(
          ({ name, visible, text }) =>
            visible &&
            (name === 'exploration-tablet-hint' ||
              name === 'exploration-interaction-prompt-label') &&
            text === 'Valley Grand Final',
        ),
    )
    .toBe(true);
  await page.keyboard.press('KeyE', { delay: 120 });
  // Read the touch cue during the countdown. Separate canvas snapshots
  // previously consumed the same three seconds on a busy renderer.
  if (requireTouch) await expect(page.locator('.race-mobile-copy p')).toContainText('Ready');
  const { objects } = await waitForReadySceneSnapshot(page, race, 'grand-final-name-tag:player');
  const raceText = async (objectName: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === race)
      ?.objects.find(({ name }) => name === objectName)?.text;
  expect(objects.find(({ name }) => name === 'grand-final-discipline')?.text).toContain(
    'Valley Gallop',
  );
  expect(objects.some(({ name }) => name === 'grand-final-changeover')).toBe(false);
  expect(objects.some(({ name, visible }) => name === 'grand-final-grandstand' && visible)).toBe(
    true,
  );
  expect(objects.some(({ name, visible }) => name === 'grand-final-view-0' && visible)).toBe(true);
  expect(objects.some(({ name, visible }) => name === 'grand-final-start-line' && visible)).toBe(
    true,
  );

  expect(objects.some((o) => o.visible && o.name === 'grand-final-ground')).toBe(true);
  expect(objects.some((o) => o.visible && o.name === 'grand-final-prop')).toBe(true);
  const names = objects.filter((o) => o.visible && o.name.startsWith('grand-final-name-tag:'));
  expect(names.some((o) => o.name === 'grand-final-name-tag:player')).toBe(true);
  for (const [i, a] of names.entries())
    for (const b of names.slice(i + 1)) {
      expect(
        Math.abs(a.x - b.x) >= (a.displayWidth + b.displayWidth) / 2 ||
          Math.abs(a.y - b.y) >= (a.displayHeight + b.displayHeight) / 2,
      ).toBe(true);
    }
  const mobilePause = page.locator('[data-race-action="pause"]');
  const mobileResume = page.locator('[data-race-action="resume"]');
  const mobileRestart = page.locator('[data-race-action="restart"]');
  const mobileLeave = page.locator('[data-race-action="leave"]');
  if (requireTouch) {
    await expect(mobilePause).toBeVisible();
    expect(objects.find(({ name }) => name === 'grand-final-instruction')?.visible).toBe(false);
    const snapshot = await getDiagnosticSnapshot(page);
    const timer = snapshot.scenes
      .find(({ key }) => key === race)
      ?.objects.find(({ name }) => name === 'grand-final-timer-plate');
    const canvas = await page.locator('#game-container canvas').boundingBox();
    const pause = await mobilePause.boundingBox();
    if (
      !timer ||
      !canvas ||
      !pause ||
      timer.boundsX === undefined ||
      timer.boundsWidth === undefined
    ) {
      throw new Error('Missing HUD geometry');
    }
    const timerRight =
      canvas.x + ((timer.boundsX + timer.boundsWidth) * canvas.width) / snapshot.width;
    expect(pause.x).toBeGreaterThan(timerRight + 3);
  }

  await expect.poll(() => raceText('grand-final-time'), { timeout: 15_000 }).not.toBe('0:00');
  if (!requireTouch) {
    // Stay on the starting grid so terrain changes cannot masquerade as a jump.
    const rider = async () => {
      const sprite = (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === race)
        ?.objects.find((o) => o.visible && o.name === 'grand-final-racer:player');
      if (!sprite) throw new Error('Missing Grand Final rider');
      return sprite;
    };
    const standing = await rider();
    for (const key of ['s', 'ArrowDown']) {
      await page.keyboard.down(key);
      await expect
        .poll(async () => (await rider()).displayHeight)
        .toBeLessThan(standing.displayHeight);
      await page.keyboard.up(key);
      await expect.poll(async () => (await rider()).displayHeight).toBe(standing.displayHeight);
    }
    for (const key of ['w', 'ArrowUp', 'Space']) {
      await page.keyboard.press(key);
      await expect
        .poll(async () => (await rider()).y, { intervals: [50, 75] })
        .toBeLessThan(standing.y - 10);
      await expect.poll(async () => (await rider()).y).toBe(standing.y);
    }
  }
  await page.keyboard.down('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowRight');
  if (await mobilePause.isVisible()) await mobilePause.click();
  else await page.keyboard.press('Escape');
  await expect.poll(() => raceText('grand-final-instruction')).toBe('Paused');
  if (requireTouch) {
    await expect(mobileResume).toBeVisible();
    await expect(mobileRestart).toBeVisible();
    await expect(mobileLeave).toBeVisible();
    await expect(page.locator('[data-race-action="help"]')).toBeHidden();
    const boxes = await Promise.all(
      [mobileResume, mobileRestart, mobileLeave].map((button) => button.boundingBox()),
    );
    const [resume, restart, leave] = boxes;
    if (!resume || !restart || !leave) throw new Error('Missing pause menu geometry');
    expect(restart.y).toBeGreaterThan(resume.y + resume.height);
    expect(leave.y).toBeGreaterThan(restart.y + restart.height);
    expect(Math.abs(resume.x + resume.width / 2 - (restart.x + restart.width / 2))).toBeLessThan(2);
    expect(Math.abs(resume.x + resume.width / 2 - (leave.x + leave.width / 2))).toBeLessThan(2);
  }
  if (await mobileRestart.isVisible()) await mobileRestart.click();
  else await clickNamedObject(page, race, 'grand-final-restart');
  await expect.poll(() => raceText('grand-final-time')).toBe('0:00');
  await waitForNamedObject(page, race, 'grand-final-start-line');
  await expect.poll(() => raceText('grand-final-instruction')).toContain('Ready');
  await expect(mobileRestart).toBeHidden();
  if (await mobilePause.isVisible()) await mobilePause.click();
  else await page.keyboard.press('Escape');
  await expect.poll(() => raceText('grand-final-instruction')).toBe('Paused');
  if (await mobileLeave.isVisible()) await mobileLeave.click();
  else await clickNamedObject(page, race, 'grand-final-leave');
  await waitForNamedObject(page, venue, 'world-player-unicorn');
  const record = await page.evaluate(
    ({ key, raceId }) =>
      JSON.parse(localStorage.getItem(key) ?? '{}').activities?.racesById?.[raceId] ?? null,
    { key: SAVE_STORAGE_KEY, raceId: GRAND_FINAL_RACE_ID },
  );
  expect(record).toBeNull();
}

test('qualified Grand Final gate starts the real race, accepts movement, restarts and safely aborts', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await exerciseGrandFinalPause(page, false);
});

test.describe('Grand Final tablet pause layout', () => {
  test.use({ viewport: { width: 1024, height: 600 }, hasTouch: true });

  test('reserves the timer and stacks Resume, Restart and Leave without overlap', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await exerciseGrandFinalPause(page, true);
  });
});

test('SOUND-08 Grand Final accepts a real player jump and plays one jump cue', async ({ page }) => {
  test.setTimeout(90_000);
  const venue = 'GrandFinalVenueScene',
    race = 'GrandFinalRaceScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Audio finalist');
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
      const clips: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const e = Reflect.construct(target, args) as HTMLAudioElement;
          clips.push(e);
          return e;
        },
      });
      (window as typeof window & { __raceSoundClips?: HTMLAudioElement[] }).__raceSoundClips =
        clips;
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, venue, 'world-player-unicorn');
  const gate = GRAND_FINAL_VENUE_LAYOUT.startGate;
  await movePlayer(page, venue, gate.x, gate.y);
  await expect
    .poll(async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === venue)
        ?.objects.some(
          ({ name, visible, text }) =>
            visible &&
            (name === 'exploration-tablet-hint' ||
              name === 'exploration-interaction-prompt-label') &&
            text === 'Valley Grand Final',
        ),
    )
    .toBe(true);
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForReadySceneSnapshot(page, race, 'grand-final-name-tag:player');
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === race)
          ?.objects.find(({ name }) => name === 'grand-final-time')?.text,
      { timeout: 15_000 },
    )
    .not.toBe('0:00');
  const jumpCount = () =>
    page.evaluate(
      () =>
        (
          (window as typeof window & { __raceSoundClips?: HTMLAudioElement[] }).__raceSoundClips ??
          []
        ).filter((e) => e.src.endsWith('/audio/sfx/world/race-jump.mp3')).length,
    );
  expect(await jumpCount()).toBe(0);
  await page.keyboard.press('w');
  await page.waitForFunction(() =>
    (
      (window as typeof window & { __raceSoundClips?: HTMLAudioElement[] }).__raceSoundClips ?? []
    ).some((e) => e.src.endsWith('/audio/sfx/world/race-jump.mp3') && e.currentTime > 0),
  );
  expect(await jumpCount()).toBe(1);
  await page.keyboard.press('Escape');
});

test('SOUND-04 Grand Final visiting champion actual standard conversation speaks once with its portrait', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const venue = 'GrandFinalVenueScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Visitor audio');
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify(value));
      const clips: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const e = Reflect.construct(target, args) as HTMLAudioElement;
          clips.push(e);
          return e;
        },
      });
      (window as typeof window & { __visitorAudio?: HTMLAudioElement[] }).__visitorAudio = clips;
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await startDiagnosticScene(page, venue);
  await waitForNamedObject(page, venue, 'grand-final-visitor:aurora');
  // Physical resident patrol: use the current actual sprite location in one frame.
  await expect
    .poll(
      async () => {
        const frame = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === venue);
        const actor = frame?.objects.find((o) => o.name === 'grand-final-visitor:aurora');
        if (!actor) return false;
        await movePlayer(page, venue, actor.x + 40, actor.y + 30);
        return (
          (await getDiagnosticSnapshot(page)).scenes
            .find((s) => s.key === venue)
            ?.objects.some(
              (o) => o.visible && o.name === 'exploration-tablet-hint' && o.text === 'Aurora',
            ) ?? false
        );
      },
      { timeout: 12000 },
    )
    .toBe(true);
  await page.keyboard.press('KeyE', { delay: 120 });
  const path = '/audio/voice/aurora/aurora-visitor-05cbd747d2f8.mp3';
  await page.waitForFunction(
    (path) =>
      (
        (window as typeof window & { __visitorAudio?: HTMLAudioElement[] }).__visitorAudio ?? []
      ).some((e) => e.src.endsWith(path) && e.currentTime > 0),
    path,
  );
  const frame = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === venue);
  expect(
    frame?.objects.some(
      (o) =>
        o.visible &&
        o.text ===
          'Aurora: I travelled from the Blossom Highlands after winning my mountain Cup. The Valley is beautiful!',
    ),
  ).toBe(true);
  expect(frame?.objects.some((o) => o.visible && o.name === 'dialogue-production-panel')).toBe(
    true,
  );
  await waitForNamedObject(page, venue, 'dialogue-production-portrait-resident:aurora');
  await startDiagnosticScene(page, 'TitleScene');
  await expect
    .poll(() =>
      page.evaluate(
        (path) =>
          ((window as typeof window & { __visitorAudio?: HTMLAudioElement[] }).__visitorAudio ?? [])
            .filter((e) => e.src.endsWith(path))
            .every((e) => e.paused),
        path,
      ),
    )
    .toBe(true);
});

test('PT-20 Grand Final kart practice steers with A/D and arrow keys without jump', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const race = 'GrandFinalRaceScene';
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
  await startDiagnosticScene(
    page,
    race,
    miniGameSceneData(
      createMiniGameSession({
        gameId: MINI_GAME_IDS.rainbowRunRacing,
        variantId: GRAND_FINAL_RACE_ID,
        source: 'just-games',
        returnTarget: { sceneKey: 'TitleScene', mode: 'start' },
      }),
      { kartOnly: true },
    ),
  );
  const getObjects = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === race)?.objects ?? [];
  const instruction = async () =>
    (await getObjects()).find(({ name }) => name === 'grand-final-instruction')?.text;
  await waitForNamedObject(page, race, 'grand-final-kart:player');
  await expect
    .poll(async () => (await getObjects()).find(({ name }) => name === 'grand-final-time')?.text)
    .not.toBe('0:00');
  // The kart auto-accelerates; only lateral steering is meaningful here.
  for (const [out, back] of [
    ['KeyA', 'KeyD'],
    ['ArrowRight', 'ArrowLeft'],
  ]) {
    await page.keyboard.down(out);
    try {
      await expect
        .poll(instruction, { timeout: 12000, intervals: [50, 100] })
        .toContain('Steer back onto the road');
    } finally {
      await page.keyboard.up(out);
    }
    await page.keyboard.down(back);
    try {
      await expect
        .poll(instruction, { timeout: 12000, intervals: [50, 100] })
        .not.toContain('Steer back onto the road');
    } finally {
      await page.keyboard.up(back);
    }
  }
  for (const key of ['KeyW', 'ArrowUp', 'Space', 'KeyS', 'ArrowDown'])
    await page.keyboard.press(key);
  expect(
    (await getObjects()).some(({ name, visible }) => name === 'grand-final-kart:player' && visible),
  ).toBe(true);
  expect(
    (await getObjects()).some(
      ({ name, visible }) => name === 'grand-final-racer:player' && visible,
    ),
  ).toBe(false);
  await page.keyboard.press('Escape');
  await expect.poll(instruction).toBe('Paused');
});

async function startFinalRenderingFixture(page: Page, fixture: string, kartOnly = false) {
  await startDiagnosticScene(
    page,
    'GrandFinalRaceScene',
    miniGameSceneData(
      createMiniGameSession({
        gameId: MINI_GAME_IDS.rainbowRunRacing,
        variantId: GRAND_FINAL_RACE_ID,
        source: 'just-games',
        returnTarget: { sceneKey: 'TitleScene', mode: 'start' },
      }),
      { kartOnly, diagnosticFixture: fixture },
    ),
  );
}

test('PT-49 native changeover uses the same board contact for every Final surfer', async ({
  page,
}, testInfo) => {
  test.setTimeout(100_000);
  const race = 'GrandFinalRaceScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Board reviewer');
  await page.addInitScript(
    ({ key, seed }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
    },
    { key: SAVE_STORAGE_KEY, seed: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
  const before = await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  await startFinalRenderingFixture(page, 'near-surf-changeover');
  const read = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === race)?.objects ?? [];
  const instruction = async () =>
    (await read()).find((o) => o.name === 'grand-final-instruction')?.text ?? '';
  await waitForNamedObject(page, race, 'grand-final-racer:player');
  expect(
    (await read()).filter((o) => o.name.startsWith('grand-final-surf-board:') && o.visible),
  ).toHaveLength(0);
  await page.keyboard.down('KeyD');
  try {
    await expect
      .poll(async () => (await read()).find((o) => o.name === 'grand-final-discipline')?.text, {
        timeout: 25_000,
      })
      .toContain('Ocean Crossing');
    await expect
      .poll(
        async () =>
          (await read()).filter((o) => o.name.startsWith('grand-final-surf-board:') && o.visible)
            .length,
        { timeout: 10_000 },
      )
      .toBe(4);
    const verifyContact = async () => {
      const objects = await read();
      for (const board of objects.filter((o) => o.name.startsWith('grand-final-surf-board:'))) {
        const id = board.name.slice('grand-final-surf-board:'.length);
        const rider = objects.find((o) => o.name === `grand-final-racer:${id}`)!;
        expect(board.visible, id).toBe(rider.visible);
        if (!board.visible) continue;
        expect(Math.hypot(board.x - rider.x, board.y - rider.y), id).toBeCloseTo(7, 4);
        expect(
          (rider as typeof rider & { depth: number }).depth -
            (board as typeof board & { depth: number }).depth,
          id,
        ).toBeCloseTo(0.1, 4);
      }
    };
    await verifyContact();
    await page.screenshot({ path: testInfo.outputPath('grand-final-shared-surf-boards.png') });
    // Native W from a real wave-crest window uses the actual surfing solver. If a
    // software-rendered frame misses the exact timing, observe the next crest.
    let jumped = false;
    for (let attempt = 0; attempt < 3 && !jumped; attempt++) {
      await expect
        .poll(instruction, { timeout: 20_000, intervals: [50, 75, 100] })
        .toContain('Wave crest');
      await page.keyboard.press('KeyW', { delay: 35 });
      try {
        await expect
          .poll(instruction, { timeout: 2500, intervals: [25, 50] })
          .toMatch(/Land smoothly|airborne trick|Smooth crest landing/);
        jumped = true;
      } catch {
        /* wait for the next genuine crest */
      }
    }
    expect(jumped).toBe(true);
    await verifyContact();
    await page.screenshot({ path: testInfo.outputPath('grand-final-native-surf-jump.png') });
  } finally {
    await page.keyboard.up('KeyD');
  }
  await page.keyboard.press('Escape');
  await expect.poll(instruction).toBe('Paused');
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBe(before);
});

test('PT-50 real Grand Prix pad follows the lane, boosts on hit and not on miss', async ({
  page,
}, testInfo) => {
  test.setTimeout(100_000);
  const race = 'GrandFinalRaceScene';
  const save = createQualifiedGrandFinalSave(GRAND_FINAL_VENUE_LOCATION_ID, 'Pad reviewer');
  await page.addInitScript(
    ({ key, seed }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
    },
    { key: SAVE_STORAGE_KEY, seed: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
  const before = await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  const read = async () =>
    (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === race)?.objects ?? [];
  const instruction = async () =>
    (await read()).find((o) => o.name === 'grand-final-instruction')?.text ?? '';
  await startFinalRenderingFixture(page, 'near-kart-pad', true);
  await waitForNamedObject(page, race, 'grand-final-kart:player');
  expect(
    (await read()).filter((o) => o.name.startsWith('grand-final-surf-board:') && o.visible),
  ).toHaveLength(0);
  await page.screenshot({ path: testInfo.outputPath('grand-final-curved-boost-pad.png') });
  // Kart auto-accelerates onto the existing strip, with no injected boost flag.
  await expect.poll(instruction, { timeout: 20_000, intervals: [50, 100] }).toBe('BOOST!');
  await page.screenshot({ path: testInfo.outputPath('grand-final-real-boost-hit.png') });
  await expect.poll(instruction, { timeout: 12_000 }).not.toBe('BOOST!');
  await startDiagnosticScene(page, 'TitleScene');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-just-games');
  await startFinalRenderingFixture(page, 'near-kart-pad-miss', true);
  await waitForNamedObject(page, race, 'grand-final-kart:player');
  await expect
    .poll(
      async () => {
        const objects = await read();
        expect(objects.find((o) => o.name === 'grand-final-instruction')?.text).not.toBe('BOOST!');
        const time = objects.find((o) => o.name === 'grand-final-time')?.text ?? '0:00';
        const [minutes, seconds] = time.split(':').map(Number);
        return minutes * 60 + seconds;
      },
      { timeout: 20_000, intervals: [50, 100] },
    )
    .toBeGreaterThanOrEqual(3);
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBe(before);
});
