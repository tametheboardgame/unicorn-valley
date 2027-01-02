import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { LUMA_COMPANION_HATCHED_FLAG } from '../../src/content/r4EggArc';
import { getDailyArcadePrizes } from '../../src/content/starlightArcadePrizes';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { greens } from '../../src/game/minigames/MoonbeamCourse';
import { MOONBEAM_GOLF_RESIDENTS } from '../../src/game/population/MoonbeamGolfResidents';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import {
  arcadeBayEntrance,
  arcadeVendingApproach,
  CLOUD_CLAW_CABINET,
  PEARL_PITCH_CABINET,
  PIER_PUCK_CABINET,
  STARLIGHT_ARCADE_BAYS,
  STARLIGHT_ARCADE_CABINETS,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_STAIRS,
  STARLIGHT_ARCADE_UPPER_FLOOR_FLAG,
  STARLIGHT_ARCADE_VENDING,
  STARLIGHT_GOLF_HOLES,
  STARLIGHT_GOLF_VISITORS,
  STARLIGHT_PRIZE_COUNTER,
  STARLIGHT_REELS_CABINET,
  STARLIGHT_REELS_CABINETS,
} from '../../src/game/world/StarlightArcadeMap';
import {
  BEACH_ARCADE_DOOR,
  STARLIGHT_BEACH_LOCATION_ID,
  STARLIGHT_BEACH_MAP,
} from '../../src/game/world/StarlightBeachMap';
import { arcadeCanvas } from '../support/arcadeCanvas';
import {
  clickNamedObject,
  type DiagnosticSceneSnapshot,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForNamedObject,
  waitForReadySceneSnapshot,
  waitForScene,
} from '../support/browserDiagnostics';
import {
  expectExtendedVoiceStopped,
  extendedVoiceCount,
  traceExtendedVoice,
} from '../support/extendedVoice';

import { type BrowserDiagnosticsApi, movePlayer, tapWorldPoint } from '../support/starlightWorld';

test.describe('Starlight Arcade touch play', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  async function visibleObject(page: Page, scene: string, name: string) {
    // The puck keeps moving between browser calls. Read a live frame by value
    // instead of creating, serialising and disposing a handle for every key.
    const read = (frame: DiagnosticSceneSnapshot) =>
      frame.objects.find((object) => object.name === name && object.visible);
    const frame = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === scene);
    const current = frame && read(frame);
    return current ?? read(await waitForReadySceneSnapshot(page, scene, name));
  }

  async function enterArcadeFromBeach(
    page: Page,
    portrait = false,
    floor: 'ground' | 'upper' = 'ground',
  ): Promise<void> {
    const beach = 'StarlightBeachScene';
    if (portrait) {
      await page.getByRole('button', { name: /^Continue\b/ }).tap();
    } else {
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
    }
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await movePlayer(page, beach, BEACH_ARCADE_DOOR.outside.x, BEACH_ARCADE_DOOR.outside.y);
    await page.keyboard.down('ArrowUp');
    try {
      await waitForNamedObject(
        page,
        'StarlightArcadeScene',
        floor === 'upper' ? 'starlight-arcade-upper' : 'starlight-arcade-interior',
      );
    } finally {
      await page.keyboard.up('ArrowUp');
    }
  }

  async function tapArcadePoint(page: Page, point: { x: number; y: number }): Promise<void> {
    await tapWorldPoint(page, 'StarlightArcadeScene', point, true);
  }

  async function touchArcadeControl(page: Page, scene: string, name: string): Promise<void> {
    const object = await visibleObject(page, scene, name);
    if (!object) throw new Error(`Missing ${name}`);
    await (await arcadeCanvas(page)).tap(object.x, object.y);
  }

  test('an Arcade return cannot override the next Woods arrival', async ({ page }) => {
    const beach = 'StarlightBeachScene';
    const woods = 'WhisperingWoodsScene';
    const arcade = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Beach arrivals';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    await movePlayer(page, arcade, STARLIGHT_ARCADE_EXIT.x, STARLIGHT_ARCADE_EXIT.y - 134);
    await tapArcadePoint(page, STARLIGHT_ARCADE_EXIT);
    const player = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find((s) => s.key === beach)
        ?.objects.find((o) => o.name === 'world-player-unicorn');
    await expect.poll(player).toMatchObject(BEACH_ARCADE_DOOR.outside);
    for (let visit = 0; visit < 2; visit++) {
      await movePlayer(page, beach, 300, 1140);
      await page.keyboard.down('ArrowLeft');
      try {
        await waitForNamedObject(page, woods, 'woods-beach-passage-boardwalk');
      } finally {
        await page.keyboard.up('ArrowLeft');
      }
      await movePlayer(page, woods, 2940, 1690);
      // Observe the first active Beach frame in the browser, before the
      // held ArrowRight can carry the unicorn further along the path.
      const firstArrival = page.waitForFunction((key) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        if (!api?.snapshot().activeScenes.includes(key)) return null;
        return api.arcadeSpriteMotion(key, 'world-player-unicorn');
      }, beach);
      await page.keyboard.down('ArrowRight');
      try {
        const handle = await firstArrival;
        const arrival = await handle.jsonValue();
        await handle.dispose();
        expect(arrival?.y).toBeCloseTo(STARLIGHT_BEACH_MAP.playerSpawn.y, 0);
        expect(Math.abs((arrival?.x ?? 0) - STARLIGHT_BEACH_MAP.playerSpawn.x)).toBeLessThan(100);
      } finally {
        await page.keyboard.up('ArrowRight');
      }
    }
  });

  test('uses both vending keypads and recovers from a jam without charging', async ({ page }) => {
    test.setTimeout(85_000);
    const scene = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Vending playtest';
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 12;
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.activities.starlightArcade = { tickets: 7 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    const stored = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
    const feedback = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === scene)
        ?.objects.find(({ name }) => name === 'starlight-vending-feedback')?.text;
    const random = await page.evaluateHandle(() => Math.random);
    const forceJam = (jam: boolean) =>
      page.evaluate(
        ({ random, jam }) => {
          Math.random = () => (jam ? random() * 0.095 : 0.12 + random() * 0.88);
        },
        { random, jam },
      );
    // Key positions are fixed within a layout. Re-read them after rotation.
    // Keep the jammed-key check inside the actual repair interval.
    const keypad = async () => {
      const canvas = await arcadeCanvas(page);
      const frame = await waitForReadySceneSnapshot(page, scene, 'starlight-vending-key-ok');
      return (key: string) => {
        const target = frame.objects.find(
          (o) => o.name === `starlight-vending-key-${key}` && o.visible && o.interactive,
        );
        if (!target) throw new Error(`Missing vending key ${key}`);
        return canvas.tap(target.x, target.y);
      };
    };
    const open = async (machine: (typeof STARLIGHT_ARCADE_VENDING)[number]) => {
      const approach = arcadeVendingApproach(machine);
      await movePlayer(page, scene, approach.x, approach.y);
      await tapArcadePoint(page, machine);
      expect((await visibleObject(page, scene, 'starlight-vending-title'))?.text).toBe(
        machine.title,
      );
    };

    await open(STARLIGHT_ARCADE_VENDING[0]);
    let press = await keypad();
    await press('9');
    await press('9');
    await press('ok');
    await expect.poll(feedback).toContain('Choose one of the numbers');
    // Keep Phaser's randomly generated texture keys distinct while forcing each outcome.
    await forceJam(true);
    await press('1');
    await press('1');
    await press('ok');
    await expect.poll(feedback).toContain('Dispensing');
    await expect.poll(feedback).toContain('No tickets spent');
    expect((await visibleObject(page, scene, 'starlight-vending-display'))?.text).toBe(
      'OUT OF SERVICE',
    );
    await forceJam(false);
    await press('1');
    await press('2');
    await press('ok');
    const jammed = await stored();
    expect(jammed.activities.starlightArcade.tickets).toBe(7);
    expect(jammed.inventory.itemQuantities['item:pier-fizz']).toBeUndefined();
    await expect.poll(feedback, { timeout: 20_000 }).toContain('Back in service');

    await press('1');
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect.poll(async () => (await arcadeCanvas(page)).width).toBe(831);
    press = await keypad();
    await press('3');
    await press('ok');
    expect((await stored()).activities.starlightArcade.tickets).toBe(7);
    await expect.poll(feedback).toBe('Apple Pop added to your Bag. Spent 3 tickets.');
    const drinks = await stored();
    expect(drinks.inventory.itemQuantities['item:arcade-apple-pop']).toBe(1);
    expect(drinks.activities.starlightArcade.tickets).toBe(4);
    await touchArcadeControl(page, scene, 'starlight-vending-close');
    await expect.poll(async () => (await arcadeCanvas(page)).width).toBe(1280);
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect
      .poll(async () => (await page.locator('#game-container canvas').boundingBox())?.width)
      .toBe(1024);
    await open(STARLIGHT_ARCADE_VENDING[1]);
    const slots = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === scene)?.objects;
    const code = slots?.find((o) => o.name === 'vending-code-26');
    const label = slots?.find((o) => o.name === 'vending-name-26');
    expect(label?.text).toBe('Rainbow Glaze Doughnut');
    expect(label?.displayWidth).toBeLessThanOrEqual(237);
    expect(code?.text).toBe('26');
    expect((code?.boundsY ?? 0) + (code?.boundsHeight ?? 0)).toBeLessThan(label?.boundsY ?? 0);
    await page.keyboard.press('2');
    await page.keyboard.press('2');
    await expect
      .poll(async () => (await visibleObject(page, scene, 'starlight-vending-display'))?.text)
      .toBe('22');
    await page.keyboard.press('Enter');
    await expect.poll(feedback).toBe('Berry Bun added to your Bag. Spent 4 tickets.');
    const snacks = await stored();
    expect(snacks.inventory.itemQuantities['item:berry-bun']).toBe(1);
    expect(snacks.activities.starlightArcade.tickets).toBe(0);
    expect(snacks.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(12);
    expect((await visibleObject(page, scene, 'starlight-vending-balance'))?.text).toBe(
      '0 arcade tickets',
    );
    await page.keyboard.press('2');
    await page.keyboard.press('1');
    await expect
      .poll(async () => (await visibleObject(page, scene, 'starlight-vending-display'))?.text)
      .toBe('21');
    await page.keyboard.press('Enter');
    await expect.poll(feedback).toContain('You need more arcade tickets');
    expect(await stored()).toEqual(snacks);
    await touchArcadeControl(page, scene, 'starlight-vending-close');
  });

  test('opens all four new downstairs games by touch and pays only once per cabinet', async ({
    page,
  }) => {
    test.setTimeout(210_000);
    const arcade = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Downstairs cabinet tour';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 4;
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    const wallet = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    let sparkles = 4;
    for (const [id, scene, firstAction] of [
      ['tidepool-billiards', 'TidepoolBilliardsScene', 'Shoot'],
      ['pier-pulse', 'PierPulseScene', 'Pause'],
      ['moonlight-maze', 'MoonlightMazeScene', 'Pause'],
      ['lantern-darts', 'LanternDartsScene', 'Set angle'],
    ] as const) {
      const cabinet = STARLIGHT_ARCADE_CABINETS.find((candidate) => candidate.id === id);
      if (!cabinet) throw new Error(`Missing ${id} cabinet`);
      await movePlayer(page, arcade, cabinet.approach.x, cabinet.approach.y);
      await tapArcadePoint(page, cabinet.display);
      const action = async () => (await visibleObject(page, scene, `${id}-action-label`))?.text;
      expect(await action()).toBe('Start · 1 Shimmer');
      if (id === 'pier-pulse') {
        const activePads = async () =>
          (await getDiagnosticSnapshot(page)).scenes
            .find(({ key }) => key === scene)
            ?.objects.filter(({ name, visible }) => visible && name.startsWith('pier-pulse-pad:'))
            .map(({ name }) => name.split(':')[1]);
        expect(await activePads()).toEqual(['A', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-buttons-3');
        expect(await activePads()).toEqual(['A', 'S', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-buttons-4');
        expect(await activePads()).toEqual(['A', 'S', 'W', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-speed-fast');
        expect(await activePads()).toEqual(['A', 'S', 'W', 'D']);
        await touchArcadeControl(page, scene, 'pier-pulse-speed-slow');
      }
      expect((await wallet()).inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(sparkles);
      await touchArcadeControl(page, scene, `${id}-action`);
      await expect.poll(action).toBe(firstAction);
      sparkles--;
      const paid = await wallet();
      expect(paid.inventory.itemQuantities[SHIMMER_ITEM_ID] ?? 0).toBe(sparkles);
      expect(paid.activities.starlightArcade.rounds[id]).toEqual({ id: 1, settled: false });
      await touchArcadeControl(page, scene, `${id}-back`);
      await waitForNamedObject(page, arcade, 'world-player-unicorn');
      await tapArcadePoint(page, cabinet.display);
      expect(await action()).toBe('Resume round');
      await touchArcadeControl(page, scene, `${id}-action`);
      await expect.poll(action).toBe(firstAction);
      expect(await wallet()).toEqual(paid);
      if (id === 'lantern-darts') {
        for (let toss = 0; toss < 5; toss++) {
          await expect.poll(action).toBe('Set angle');
          await touchArcadeControl(page, scene, `${id}-action`);
          await expect.poll(action).toBe('Throw');
          await touchArcadeControl(page, scene, `${id}-action`);
        }
        const result = await visibleObject(page, scene, `${id}-result-score`);
        const earned = Number(result?.text?.match(/^\d+/)?.[0]);
        const settled = await wallet();
        expect(earned).toBeGreaterThanOrEqual(0);
        expect(settled.activities.starlightArcade.tickets).toBe(earned);
        expect(settled.activities.starlightArcade.rounds[id]).toEqual({ id: 1, settled: true });
        await touchArcadeControl(page, scene, `${id}-result-back`);
      } else {
        await touchArcadeControl(page, scene, `${id}-back`);
      }
      await waitForNamedObject(page, arcade, 'world-player-unicorn');
    }
  });

  test('arcade stair flanks cannot be walked behind from either side', async ({ page }) => {
    test.setTimeout(90_000);
    const arcade = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Arcade stairs flank review';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    const ground = STARLIGHT_ARCADE_STAIRS.ground;
    const motion = () =>
      page.evaluate((scene) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        return api?.arcadeSpriteMotion(scene, 'world-player-unicorn');
      }, arcade);
    // Stand on clear lobby floor beside each painted rail. Hold the real
    // movement key along that rail, not just through the centre of the back wall.
    const flankY: number[] = [];
    for (const sign of [-1, 1]) {
      await movePlayer(page, arcade, ground.x + sign * 115, ground.y + 75);
      await page.keyboard.press('ArrowUp', { delay: 1000 });
      const stopped = await motion();
      expect(stopped?.y).toBeLessThan(ground.y + 70);
      flankY.push(stopped?.y ?? 0);
      await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    }
    // The whole painted flank, not merely the old 198px centre wall, is solid.
    expect(flankY[0], 'left flank').toBeGreaterThan(ground.y - 8);
    expect(flankY[1], 'right flank').toBeGreaterThan(ground.y - 8);
    const front = { x: ground.x, y: ground.y + 100 };
    await tapArcadePoint(page, front);
    await expect
      .poll(async () => {
        const player = await motion();
        return player ? Math.hypot(player.x - front.x, player.y - front.y) : Infinity;
      })
      .toBeLessThan(35);
    await tapArcadePoint(page, ground);
    await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
  });

  test('arcade remembers upstairs through Back, beach reentry and reload until deliberate descent', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const arcade = 'StarlightArcadeScene';
    const beach = 'StarlightBeachScene';
    const save = createDefaultSave();
    save.profile.name = 'Arcade floor rehearsal';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 12;
    save.activities.starlightArcade = { tickets: 25 };
    await page.addInitScript(
      ({ key, seed }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
      },
      { key: SAVE_STORAGE_KEY, seed: save },
    );
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    const read = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
    const initial = await read();
    expect(initial.world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBeUndefined();
    const ground = STARLIGHT_ARCADE_STAIRS.ground;
    await movePlayer(page, arcade, ground.x, ground.y + 100);
    await tapArcadePoint(page, ground);
    await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
    expect((await read()).world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBe(true);
    await waitForNamedObject(page, arcade, 'luma-valley-companion');

    // These are regular adult golfers: shared canonical adult sprite size,
    // grounded in their existing resident container, not child-sized visitors.
    for (const visitor of STARLIGHT_GOLF_VISITORS) {
      await movePlayer(page, arcade, visitor.approach.x, visitor.approach.y);
      const name = `supporting-resident-sprite:${visitor.id}`;
      await waitForNamedObject(page, arcade, name);
      const sprite = await visibleObject(page, arcade, name);
      expect(sprite?.displayWidth).toBeGreaterThanOrEqual(150);
      expect(sprite?.displayHeight).toBe(109);
      const container = await visibleObject(
        page,
        arcade,
        `village-interior-resident:${visitor.id}`,
      );
      expect(container).toMatchObject({ x: visitor.x, y: visitor.y });
      await page.screenshot({
        path: test.info().outputPath(`adult-golf-${visitor.id.slice(9)}.png`),
      });
    }

    const leaveFromUpper = async () => {
      await page.keyboard.press('Escape', { delay: 120 });
      await waitForNamedObject(page, beach, 'world-player-unicorn');
      const player = await visibleObject(page, beach, 'world-player-unicorn');
      expect(player).toMatchObject(BEACH_ARCADE_DOOR.outside);
      expect((await read()).world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBe(true);
    };
    const reenter = async (floor: 'ground' | 'upper') => {
      await page.keyboard.down('ArrowUp');
      try {
        await waitForNamedObject(
          page,
          arcade,
          floor === 'upper' ? 'starlight-arcade-upper' : 'starlight-arcade-interior',
        );
      } finally {
        await page.keyboard.up('ArrowUp');
      }
      await waitForNamedObject(page, arcade, 'luma-valley-companion');
    };

    await leaveFromUpper();
    await reenter('upper');
    // Native reload uses the usual Beach Continue checkpoint, then the physical
    // arcade door restores its remembered floor. Never seed the flag on reload.
    await page.reload();
    await enterArcadeFromBeach(page, false, 'upper');
    expect((await read()).world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBe(true);
    await waitForNamedObject(page, arcade, 'luma-valley-companion');
    const upper = STARLIGHT_ARCADE_STAIRS.upper;
    await movePlayer(page, arcade, upper.x, upper.y - 85);
    await page.keyboard.down('ArrowDown');
    try {
      await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    } finally {
      await page.keyboard.up('ArrowDown');
    }
    expect((await read()).world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBeUndefined();
    await movePlayer(page, arcade, STARLIGHT_ARCADE_EXIT.x, STARLIGHT_ARCADE_EXIT.y - 134);
    await tapArcadePoint(page, STARLIGHT_ARCADE_EXIT);
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await reenter('ground');
    const final = await read();
    expect(final.profile.currentLocationId).toBe(STARLIGHT_BEACH_LOCATION_ID);
    expect(final.world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBeUndefined();
    expect(final.inventory).toEqual(initial.inventory);
    expect(final.activities).toEqual(initial.activities);
    expect(final.quests).toEqual(initial.quests);
  });

  test('opens mini golf by touch, charges the group once and returns downstairs with Luma', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const arcade = 'StarlightArcadeScene';
    const overlay = 'ExplorationHudOverlayScene';
    const save = createDefaultSave();
    save.profile.name = 'Arcade staircase review';
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 3;
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    save.activities.starlightArcade = { tickets: 25 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    await waitForNamedObject(page, arcade, 'luma-valley-companion');
    const before = await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);

    const balance = await visibleObject(page, overlay, 'exploration-hud-overlay-tickets-label');
    expect(balance?.text).toBe('25 arcade tickets');
    const shimmer = await visibleObject(page, overlay, 'exploration-hud-overlay-shimmer-label');
    expect(balance?.y).toBeGreaterThan(shimmer?.y ?? Infinity);
    const ground = STARLIGHT_ARCADE_STAIRS.ground;
    // The previous diagnostic start at y=214 was on the painted bay partition,
    // now genuinely sealed. Start on reachable lobby floor and approach the
    // former left-side gap with real input (the separate flank test checks both).
    await movePlayer(page, arcade, ground.x - 115, ground.y + 75);
    await page.keyboard.press('ArrowUp', { delay: 1000 });
    const stopped = await page.evaluate((scene) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.arcadeSpriteMotion(scene, 'world-player-unicorn');
    }, arcade);
    expect(stopped?.y).toBeLessThan(ground.y + 70);
    expect(stopped?.y).toBeGreaterThan(ground.y - 8);
    await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    // Walk around the blocked stairwell to its actual front with the native
    // touchscreen, not a diagnostic reposition after the collision.
    const front = { x: ground.x, y: ground.y + 100 };
    await tapArcadePoint(page, front);
    await page.waitForFunction(
      ({ scene, front }) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const motion = api?.arcadeSpriteMotion(scene, 'world-player-unicorn');
        return (
          !!motion && Math.hypot(motion.x - front.x, motion.y - front.y) < 35 && motion.speed < 5
        );
      },
      { scene: arcade, front },
      { timeout: 12000, polling: 100 },
    );
    await tapArcadePoint(page, { x: ground.x, y: ground.y - 5 });
    await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
    await waitForNamedObject(page, arcade, 'moonbeam-start-guide');
    await waitForNamedObject(page, arcade, 'luma-valley-companion');
    const upstairsSave = await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
    const beforeStairs = JSON.parse(before ?? '{}');
    const afterStairs = JSON.parse(upstairsSave ?? '{}');
    expect(afterStairs.world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBe(true);
    expect(afterStairs).toEqual({
      ...beforeStairs,
      lastSavedAt: afterStairs.lastSavedAt,
      world: {
        ...beforeStairs.world,
        flags: { ...beforeStairs.world.flags, [STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]: true },
      },
    });
    const tee = STARLIGHT_GOLF_HOLES[0];
    await movePlayer(page, arcade, tee.x + 342, tee.y);
    const open = async () => tapArcadePoint(page, { x: tee.x + 214, y: tee.y });
    const tap = async (name: string) => page.getByRole('button', { name, exact: true }).tap();
    await open();
    await tap('Solo');
    await tap('Back');
    await tap('Multiplayer · 2–10');
    await tap('10 players');
    await tap('Confirm · 10 players');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBe(
      upstairsSave,
    );
    await tap('Pay 1 Shimmer and play');
    await tap('Putt');
    await tap('Save and exit');
    await expect(page.locator('dialog')).toHaveCount(0);
    await open();
    await tap('Resume for free');
    await expect(page.locator('dialog #turn')).toHaveText('Player 2 · Your turn');
    await tap('Exit');
    await tap('Save and exit');
    await expect(page.locator('dialog')).toHaveCount(0);
    await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
    expect(
      JSON.parse(await page.evaluate((key) => localStorage.getItem(key) ?? '{}', SAVE_STORAGE_KEY))
        .world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG],
    ).toBe(true);
    const upper = STARLIGHT_ARCADE_STAIRS.upper;
    await movePlayer(page, arcade, upper.x, upper.y - 85);
    await page.keyboard.down('ArrowDown');
    try {
      await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    } finally {
      await page.keyboard.up('ArrowDown');
    }
    await waitForNamedObject(page, arcade, 'luma-valley-companion');
    const after = JSON.parse(
      await page.evaluate((key) => localStorage.getItem(key) ?? '{}', SAVE_STORAGE_KEY),
    );
    expect(after.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(2);
    expect(after.activities.starlightArcade).toMatchObject({
      tickets: 25,
      golf: { players: 10, results: [1], closed: false },
    });
    expect(after.profile.currentLocationId).toBe(STARLIGHT_BEACH_LOCATION_ID);
    expect(after.world.flags[STARLIGHT_ARCADE_UPPER_FLOOR_FLAG]).toBeUndefined();
  });

  test('PT42 all six physical miniature golf greens share actual artwork and preserve round entry, with upstairs resident Talk', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const arcade = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Moonbeam Explorer';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 4;
    save.activities.starlightArcade = { tickets: 17 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    const ground = STARLIGHT_ARCADE_STAIRS.ground;
    await movePlayer(page, arcade, ground.x, ground.y + 100);
    await tapArcadePoint(page, { x: ground.x, y: ground.y - 5 });
    await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
    const economy = () =>
      page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
        return { inventory: stored.inventory, arcade: stored.activities.starlightArcade };
      }, SAVE_STORAGE_KEY);
    const before = await economy();
    for (const hole of STARLIGHT_GOLF_HOLES) {
      const side = hole.side === 'left' ? 1 : -1;
      await movePlayer(page, arcade, hole.x + side * 342, hole.y);
      const miniature = await visibleObject(page, arcade, `starlight-golf-hole:${hole.id}`);
      expect(miniature?.textureKey).toBe(`starlight-golf-preview:${hole.id}`);
      expect(miniature?.displayWidth).toBe(hole.width);
      expect(miniature?.displayHeight).toBe(hole.height);
      const title = await visibleObject(page, arcade, `starlight-golf-title:${hole.id}`);
      expect(title?.text).toBe(`${hole.title} · Par ${greens[hole.number - 1].par}`);
      await page.waitForTimeout(350);
      await page.screenshot({ path: test.info().outputPath(`miniature-hole-${hole.number}.png`) });
      if (hole.number <= 3) {
        await page.keyboard.press('KeyE', { delay: 120 });
      } else {
        await tapArcadePoint(page, { x: hole.x + side * (hole.width / 2 + 22), y: hole.y });
      }
      await expect(page.getByRole('button', { name: 'Solo', exact: true })).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Multiplayer · 2–10', exact: true }),
      ).toBeVisible();
      await page.locator('dialog #back').tap();
      await expect(page.locator('dialog')).toHaveCount(0);
      await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
      expect(await economy()).toEqual(before);
    }
    for (const [index, visitor] of STARLIGHT_GOLF_VISITORS.entries()) {
      await movePlayer(page, arcade, visitor.approach.x, visitor.approach.y);
      await waitForNamedObject(page, arcade, `village-interior-resident:${visitor.id}`);
      if (index === 1) await tapArcadePoint(page, { x: visitor.x, y: visitor.y - 20 });
      else await page.keyboard.press('KeyE', { delay: 120 });
      const resident = MOONBEAM_GOLF_RESIDENTS[index];
      const line = await visibleObject(page, arcade, 'dialogue-production-body');
      expect(line?.text).toBe(resident.talk.lines[0]);
      await waitForNamedObject(page, arcade, `dialogue-production-portrait-${visitor.id}`);
      await page.screenshot({
        path: test.info().outputPath(`golf-resident-${visitor.id.slice(9)}.png`),
      });
      await page.keyboard.press('KeyE', { delay: 120 });
      const stillOpen = async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find((s) => s.key === arcade)
          ?.objects.some((o) => o.name === 'dialogue-production-body' && o.visible) ?? false;
      if (await stillOpen()) await page.keyboard.press('KeyE', { delay: 120 });
      await expect.poll(stillOpen).toBe(false);
      if (index === 0) {
        await page.keyboard.press('KeyE', { delay: 120 });
        const second = await visibleObject(page, arcade, 'dialogue-production-body');
        expect(second?.text).toBe(resident.talk.lines[1]);
        await page.keyboard.press('KeyE', { delay: 120 });
        if (await stillOpen()) await page.keyboard.press('KeyE', { delay: 120 });
        await expect.poll(stillOpen).toBe(false);
      }
    }
    expect(await economy()).toEqual(before);
    const upper = STARLIGHT_ARCADE_STAIRS.upper;
    await movePlayer(page, arcade, upper.x, upper.y - 85);
    await page.keyboard.down('ArrowDown');
    try {
      await waitForNamedObject(page, arcade, 'starlight-arcade-stairs:ground');
    } finally {
      await page.keyboard.up('ArrowDown');
    }
    const scene = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === arcade);
    expect(
      scene?.objects.some((o) =>
        STARLIGHT_GOLF_VISITORS.some((v) => o.name === `village-interior-resident:${v.id}`),
      ),
    ).toBe(false);
  });

  test('PT42 six exact upstairs resident voices rotate on native Talk and cancel when dialogue closes', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await traceExtendedVoice(page);
    const arcade = 'StarlightArcadeScene';
    const save = createDefaultSave();
    save.profile.name = 'Moonbeam Listener';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 4;
    save.activities.starlightArcade = { tickets: 17 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    const ledger: typeof import('../../docs/work-packages/SOUND-VOICE-GOLF-RESIDENTS.json') =
      JSON.parse(
        readFileSync(
          new URL('../../docs/work-packages/SOUND-VOICE-GOLF-RESIDENTS.json', import.meta.url),
          'utf8',
        ),
      );
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    const ground = STARLIGHT_ARCADE_STAIRS.ground;
    await movePlayer(page, arcade, ground.x, ground.y + 100);
    await tapArcadePoint(page, { x: ground.x, y: ground.y - 5 });
    await waitForNamedObject(page, arcade, 'starlight-arcade-upper');
    const economy = () =>
      page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
        return { inventory: stored.inventory, arcade: stored.activities.starlightArcade };
      }, SAVE_STORAGE_KEY);
    const before = await economy();
    const stillOpen = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find((scene) => scene.key === arcade)
        ?.objects.some((obj) => obj.name === 'dialogue-production-body' && obj.visible) ?? false;
    for (const [index, visitor] of STARLIGHT_GOLF_VISITORS.entries()) {
      await movePlayer(page, arcade, visitor.approach.x, visitor.approach.y);
      await waitForNamedObject(page, arcade, `village-interior-resident:${visitor.id}`);
      const resident = MOONBEAM_GOLF_RESIDENTS[index];
      for (const text of resident.talk.lines) {
        const planned = ledger.planned.find(
          (line) => line.speakerId === visitor.id && line.spoken === text,
        );
        if (!planned) throw new Error('Missing exact golf speech ledger entry');
        const clip = ledger.shipped.find((line) => line.name === planned.name);
        const path = clip ? clip.path.slice('public'.length) : null;
        const oldCount = await extendedVoiceCount(page, path);
        if (index === 1) await tapArcadePoint(page, { x: visitor.x, y: visitor.y - 20 });
        else await page.keyboard.press('KeyE', { delay: 120 });
        const line = await visibleObject(page, arcade, 'dialogue-production-body');
        expect(line?.text).toBe(text);
        await waitForNamedObject(page, arcade, `dialogue-production-portrait-${visitor.id}`);
        if (path) {
          await page.waitForFunction((expected) => {
            const clips =
              (window as typeof window & { __extendedVoiceClips?: HTMLAudioElement[] })
                .__extendedVoiceClips ?? [];
            return clips.some(
              (clip) => clip.src.endsWith(expected) && !clip.paused && clip.currentTime > 0,
            );
          }, path);
          expect(await extendedVoiceCount(page, path)).toBe(oldCount + 1);
        } else {
          await page.waitForTimeout(350);
          expect(
            await page.evaluate((actor) => {
              const clips =
                (window as typeof window & { __extendedVoiceClips?: HTMLAudioElement[] })
                  .__extendedVoiceClips ?? [];
              return clips.some(
                (clip) => clip.src.includes('/audio/voice/' + actor + '/') && !clip.paused,
              );
            }, resident.id.slice(9)),
          ).toBe(false);
        }
        await page.keyboard.press('KeyE', { delay: 120 });
        if (await stillOpen()) await page.keyboard.press('KeyE', { delay: 120 });
        await expect.poll(stillOpen).toBe(false);
        await expectExtendedVoiceStopped(page, path);
      }
    }
    expect(await economy()).toEqual(before);
  });

  test('shows tickets in the portrait arcade HUD and in the Bag outside', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const beach = 'StarlightBeachScene';
    const save = createDefaultSave();
    save.profile.name = 'Arcade portrait';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.activities.starlightArcade = { tickets: 1000 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page, true);
    const liveBalance = page.locator('.mobile-exploration-tickets');
    await expect(liveBalance).toHaveText('1,000 arcade tickets');
    await expect(liveBalance).toBeVisible();
    expect(await liveBalance.evaluate((pill) => pill.scrollWidth <= pill.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await expect(page.locator('.mobile-exploration-tickets')).toBeHidden();
    await page.getByRole('button', { name: 'Bag', exact: true }).tap();
    const balance = await visibleObject(page, 'InventoryScene', 'bag-arcade-ticket-balance');
    expect(balance?.text).toBe('1,000 arcade tickets');
  });

  test('drags the Pier Puck mallet and reopens the paid match on the same receipt', async ({
    page,
  }) => {
    test.setTimeout(65_000);
    const arcade = 'StarlightArcadeScene';
    const game = 'PierPuckScene';
    const save = createDefaultSave();
    save.profile.name = 'Pier Puck player';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 1;
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    const readSave = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SAVE_STORAGE_KEY);
    await page.clock.install();
    await page.goto('/?diagnostics=1');
    await enterArcadeFromBeach(page);
    await movePlayer(page, arcade, 1620, 1155);
    const canvas = page.locator('#game-container canvas');
    const canvasSize = () => canvas.evaluate((el: HTMLCanvasElement) => [el.width, el.height]);
    const roomSize = await canvasSize();
    await tapArcadePoint(page, PIER_PUCK_CABINET.display);
    expect((await visibleObject(page, game, 'pier-puck-action-label'))?.text).toBe(
      'Start · 1 Shimmer',
    );
    const before = await readSave();
    expect(before.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(1);
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('Missing Pier Puck canvas');
    expect(bounds.width).toBeCloseTo(1024, 0);
    expect(bounds.height).toBeCloseTo(768, 0);
    const pixels = await canvas.evaluate((el: HTMLCanvasElement) => ({
      width: el.width,
      height: el.height,
    }));
    const point = (x: number, y: number) => ({
      x: bounds.x + (x * bounds.width) / pixels.width,
      y: bounds.y + (y * bounds.height) / pixels.height,
    });
    const surface = await visibleObject(page, game, 'pier-puck-drag');
    if (!surface) throw new Error('Missing playable half');
    expect(surface.displayWidth).toBeGreaterThan(pixels.width * 0.9);
    const onTable = (x: number, y: number) =>
      point(
        surface.boundsX + (x * surface.boundsWidth) / 720,
        surface.boundsY + ((y - 203) * surface.boundsHeight) / 203,
      );
    const tap = async (x: number, y: number) => {
      const position = point(x, y);
      await page.touchscreen.tap(position.x, position.y);
    };
    const button = async (name: string) => {
      const target = await visibleObject(page, game, `pier-puck-${name}`);
      if (!target) throw new Error(`Missing ${name}`);
      await tap(target.x, target.y);
    };
    // Step the real input handlers during the first serve. A slow runner must
    // not turn a single key press into a long hold or finish before the drag.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    // Let Phaser settle after pauseAt's clock jump before starting the paid match.
    await page.clock.runFor(12 * 16);
    await button('action');
    // The tap changes the button immediately. Only the game loop paints the serve.
    await expect
      .poll(
        async () => {
          await page.clock.runFor(32);
          return (await visibleObject(page, game, 'pier-puck-serve'))?.text;
        },
        { intervals: [16, 32] },
      )
      .toBe('Puck incoming!');
    expect((await visibleObject(page, game, 'pier-puck-action-label'))?.text).toBe('Pause');
    const paid = await readSave();
    expect(paid.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBeUndefined();
    expect(paid.activities.starlightArcade.rounds['pier-puck']).toEqual({ id: 1, settled: false });

    for (const [key, axis, direction] of [
      ['a', 'x', -1],
      ['ArrowRight', 'x', 1],
      ['w', 'y', -1],
      ['s', 'y', 1],
    ] as const) {
      const before = (await visibleObject(page, game, 'pier-puck-player'))?.[axis] ?? 0;
      await page.keyboard.down(key);
      try {
        await page.clock.runFor(64);
        const position = (await visibleObject(page, game, 'pier-puck-player'))?.[axis] ?? before;
        expect((position - before) * direction, `Mallet movement for ${key}`).toBeGreaterThan(10);
      } finally {
        await page.keyboard.up(key);
      }
    }

    await page.clock.runFor(32);
    const touch = await page.context().newCDPSession(page);
    try {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [onTable(360, 338)],
      });
      await page.clock.runFor(160);
      const mallet = await visibleObject(page, game, 'pier-puck-player');
      if (!mallet) throw new Error('Missing Pier Puck mallet');
      const x = ((mallet.x - surface.boundsX) * 720) / surface.boundsWidth;
      const y = 203 + ((mallet.y - surface.boundsY) * 203) / surface.boundsHeight;
      expect(Math.hypot(x - 360, y - 338)).toBeLessThan(8);
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [onTable(570, 238)],
      });
      await page.clock.runFor(400);
      expect((await visibleObject(page, game, 'pier-puck-player'))?.x).toBeGreaterThan(
        surface.boundsX + (surface.boundsWidth * 520) / 720,
      );
    } finally {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touch.detach();
    }
    await button('action');
    await page.clock.runFor(32);
    await page.clock.resume();
    await expect
      .poll(async () => (await visibleObject(page, game, 'pier-puck-serve'))?.text)
      .toBe('Paused');
    await button('back');
    await waitForNamedObject(page, arcade, 'world-player-unicorn');
    // The player is retained while the Arcade is paused. Wait for the room
    // canvas and the cabinet prompt to return before sending a single tap.
    await expect.poll(canvasSize).toEqual(roomSize);
    await expect
      .poll(async () => {
        const room = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === arcade);
        return room?.objects.find((o) => o.name === 'exploration-tablet-hint' && o.visible)?.text;
      })
      .toBe(PIER_PUCK_CABINET.title);
    await tapArcadePoint(page, PIER_PUCK_CABINET.display);
    expect((await visibleObject(page, game, 'pier-puck-action-label'))?.text).toBe('Resume round');
    await button('action');
    expect(await readSave()).toEqual(paid);
    const away = onTable(590, 361);
    await page.touchscreen.tap(away.x, away.y);
    await expect
      .poll(
        async () => {
          const scene = (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === game);
          return scene?.objects.find(({ name }) => name === 'pier-puck-result-action-label')?.text;
        },
        { timeout: 30_000 },
      )
      .toBe('Play again');
    expect((await visibleObject(page, game, 'pier-puck-result-title'))?.text).toBe(
      'The Harbour Keeper wins!',
    );
    expect((await visibleObject(page, game, 'pier-puck-result-score'))?.text).toBe(
      'You  0  –  3  Harbour Keeper',
    );
    expect((await visibleObject(page, game, 'pier-puck-result-tally'))?.text).toBe(
      '0 tickets earned',
    );
    const settled = await readSave();
    expect(settled.activities.starlightArcade.rounds['pier-puck']).toEqual({
      id: 1,
      settled: true,
    });
    expect(settled.activities.starlightArcade.tickets).toBe(0);
    // The result panel is created in update. Phaser admits its hit targets
    // to the input list in the next pre-update, after the labels are visible.
    await waitForNamedObject(page, game, 'pier-puck-result-back');
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    const back = (await getDiagnosticSnapshot(page)).scenes
      .find((scene) => scene.key === game)
      ?.objects.find(
        (object) => object.name === 'pier-puck-result-back' && object.visible && object.interactive,
      );
    if (!back) throw new Error('Missing interactive Pier Puck return button');
    await tap(back.x, back.y);
    await waitForNamedObject(page, arcade, 'world-player-unicorn');
    expect(await readSave()).toEqual(settled);
  });

  test('plays all three paid cabinets, talks to Starling and redeems a daily prize', async ({
    page,
  }) => {
    // This route finances and plays each cabinet before redeeming and reloading the save.
    // Allow for its real travel and cabinet animations under the software renderer.
    test.setTimeout(300_000);
    const beach = 'StarlightBeachScene';
    const arcade = 'StarlightArcadeScene';
    const pearl = 'PearlPitchScene';
    const reels = 'StarlightReelsScene';
    const claw = 'CloudClawScene';
    const prizes = getDailyArcadePrizes();
    const save = createDefaultSave();
    save.profile.name = 'Arcade player';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 3;
    save.activities.starlightArcade = { tickets: 25 };
    save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    await page.addInitScript(
      ({ key, seed }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
      },
      { key: SAVE_STORAGE_KEY, seed: save },
    );
    const readSave = () => page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
    const resume = async () => {
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
      await waitForNamedObject(page, beach, 'world-player-unicorn');
    };
    const touchControl = async (scene: string, name: string) => {
      await waitForNamedObject(page, scene, name);
      const snapshot = await getDiagnosticSnapshot(page);
      const button = snapshot.scenes
        .find(({ key }) => key === scene)
        ?.objects.find((object) => object.name === name && object.interactive);
      if (!button) throw new Error(`Touch control ${name} was missing.`);
      await (await arcadeCanvas(page)).tap(button.x, button.y);
    };
    const assertPosition = async (
      scene: string,
      point: { x: number; y: number },
      radius: number,
    ) => {
      await expect
        .poll(
          () =>
            page.evaluate(
              ({ key, x, y }) => {
                const api = (
                  window as typeof window & {
                    __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
                  }
                ).__UNICORN_VALLEY_DIAGNOSTICS__;
                const player = api?.arcadeSpriteMotion(key, 'world-player-unicorn');
                return player ? Math.hypot(player.x - x, player.y - y) : Infinity;
              },
              { key: scene, ...point },
            ),
          { timeout: 15_000 },
        )
        .toBeLessThan(radius);
    };

    await page.goto('/?diagnostics=1');
    await resume();
    await assertPosition(beach, STARLIGHT_BEACH_MAP.playerSpawn, 4);
    const originalSave = await readSave();
    await movePlayer(page, beach, BEACH_ARCADE_DOOR.outside.x, BEACH_ARCADE_DOOR.outside.y);
    await assertPosition(beach, BEACH_ARCADE_DOOR.outside, 4);
    await page.keyboard.down('ArrowUp');
    try {
      await waitForNamedObject(page, arcade, 'starlight-arcade-interior');
    } finally {
      await page.keyboard.up('ArrowUp');
    }
    await waitForNamedObject(page, arcade, 'luma-valley-companion');

    await tapArcadePoint(page, PEARL_PITCH_CABINET.display);
    await waitForNamedObject(page, pearl, 'pearl-pitch-ring');
    const sceneText = async (scene: string, name: string) =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === scene)
        ?.objects.find((object) => object.name === name)?.text;

    expect(await readSave()).toBe(originalSave);
    await expect.poll(() => sceneText(pearl, 'pearl-pitch-throw-label')).toBe('Start · 1 Shimmer');
    await touchControl(pearl, 'pearl-pitch-throw');
    await expect.poll(() => sceneText(pearl, 'pearl-pitch-throw-label')).toBe('Pitch');
    const pitchScreen = await arcadeCanvas(page);
    const field = await visibleObject(page, pearl, 'pearl-pitch-aim');
    const pitchButton = await visibleObject(page, pearl, 'pearl-pitch-throw');
    if (!field || !pitchButton) throw new Error('Missing pitch controls');
    const scale = field.displayWidth / 960;
    for (let shot = 0; shot < 5; shot++) {
      const aim = field.x + (shot % 2 === 0 ? 350 : -350) * scale;
      await pitchScreen.tap(aim, field.y);
      const peak = await page.waitForFunction(
        ({ key, target, tolerance }) => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          const ring = api
            ?.snapshot()
            .scenes.find((scene) => scene.key === key)
            ?.objects.find((object) => object.name === 'pearl-pitch-ring') as
            | { x?: number }
            | undefined;
          return Math.abs((ring?.x ?? Infinity) - target) < tolerance;
        },
        { key: pearl, target: aim, tolerance: 16 * scale },
      );
      await pitchScreen.tap(pitchButton.x, pitchButton.y);
      await peak.dispose();
      await expect
        .poll(() => sceneText(pearl, 'pearl-pitch-tally'))
        .toContain(`${4 - shot} pearls left`);
    }
    await waitForNamedObject(page, pearl, 'pearl-pitch-result');
    const paid = JSON.parse((await readSave()) ?? '{}');
    const tickets = paid.activities.starlightArcade.tickets;
    expect(tickets).toBeGreaterThan(25);
    expect(paid.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(2);
    await touchControl(pearl, 'pearl-pitch-replay');
    await expect.poll(() => sceneText(pearl, 'pearl-pitch-tally')).toBe('Balance: 2 Shimmers');
    await touchControl(pearl, 'pearl-pitch-back');
    await waitForNamedObject(page, arcade, 'world-player-unicorn');
    await assertPosition(arcade, PEARL_PITCH_CABINET.approach, 72);

    await tapArcadePoint(page, CLOUD_CLAW_CABINET.display);
    await expect.poll(() => sceneText(claw, 'cloud-claw-action-label')).toBe('Start · 1 Shimmer');
    await touchControl(claw, 'cloud-claw-action');
    const gantryX = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === claw)
        ?.objects.find(({ name }) => name === 'cloud-claw-gantry')?.x ?? 0;
    const centre = await gantryX();
    const screen = await arcadeCanvas(page);
    await screen.tap(screen.width * 0.26, screen.height * 0.56);
    expect(await gantryX()).toBe(centre);
    const lever = await visibleObject(page, claw, 'cloud-claw-lever');
    if (!lever) throw new Error('Missing claw lever');
    const touchscreen = await page.context().newCDPSession(page);
    const leverPoint = (fraction: number) =>
      screen.point(lever.x + lever.displayWidth * fraction, lever.y);
    try {
      await touchscreen.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [leverPoint(0)],
      });
      await touchscreen.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [leverPoint(-0.1)],
      });
      await expect.poll(gantryX).toBeLessThan(centre - 14);
    } finally {
      await touchscreen.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touchscreen.detach();
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      await expect.poll(() => sceneText(claw, 'cloud-claw-action-label')).toBe('Drop claw');
      await touchControl(claw, 'cloud-claw-action');
      await expect.poll(() => sceneText(claw, 'cloud-claw-action-label')).not.toBe('Grabbing…');
    }
    const plushies = (await sceneText(claw, 'cloud-claw-tally'))?.match(
      /Plushies caught: (\d) of 3/,
    );
    expect(plushies).not.toBeNull();
    const clawTickets = Number(plushies?.[1]) * 2;
    expect(await sceneText(claw, 'cloud-claw-status')).toBe(`${clawTickets} tickets earned`);
    expect(JSON.parse((await readSave()) ?? '{}').activities.starlightArcade.tickets).toBe(
      tickets + clawTickets,
    );
    await touchControl(claw, 'cloud-claw-back');
    await assertPosition(arcade, CLOUD_CLAW_CABINET.approach, 72);
    for (const aisle of [
      { x: 902, y: 1240 },
      { x: 1250, y: 1151 },
      { x: 1360, y: 1000 },
      { x: 1518, y: 862 },
      { x: 1760, y: 750 },
    ]) {
      await tapArcadePoint(page, aisle);
      await assertPosition(arcade, aisle, 34);
    }
    await tapArcadePoint(page, STARLIGHT_REELS_CABINET.display);
    await expect
      .poll(() => sceneText(reels, 'starlight-reels-action-label'))
      .toBe('Start · 1 Shimmer');
    const reelsAction = await visibleObject(page, reels, 'starlight-reels-action');
    const reel = await visibleObject(page, reels, 'starlight-reel:0');
    if (!reel || !reelsAction) throw new Error('Missing first reel');
    const reelScreen = await arcadeCanvas(page);
    await touchControl(reels, 'starlight-reels-action');
    const reelY = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === reels)
        ?.objects.find(({ name }) => name === 'starlight-reel:0')?.y ?? reel.y;
    await expect.poll(async () => Math.abs((await reelY()) - reel.y)).toBeGreaterThan(8);
    for (let reel = 0; reel < 3; reel++) {
      await expect
        .poll(() => sceneText(reels, 'starlight-reels-action-label'))
        .toBe(`Stop reel ${reel + 1}`);
      await page.waitForFunction(
        ({ key, name }) => {
          const api = (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
          ).__UNICORN_VALLEY_DIAGNOSTICS__;
          return api
            ?.snapshot()
            .scenes.find((scene) => scene.key === key)
            ?.objects.some(
              (object) => object.name === name && 'text' in object && object.text === 'Star',
            );
        },
        { key: reels, name: `starlight-reel:${reel}` },
      );
      await reelScreen.tap(reelsAction.x, reelsAction.y);
    }
    await expect.poll(() => sceneText(reels, 'starlight-reels-action-label')).toBe('Play again');
    const rows = await Promise.all(
      [':0', '', ':2'].map((suffix) =>
        Promise.all([0, 1, 2].map((reel) => sceneText(reels, `starlight-reel:${reel}${suffix}`))),
      ),
    );
    expect(rows.flat()).not.toContain(undefined);
    const matched = rows.filter(([first, second, third]) => first === second && second === third);
    const afterReels = JSON.parse((await readSave()) ?? '{}');
    const total = afterReels.activities.starlightArcade.tickets;
    expect(total).toBe(tickets + clawTickets + matched.length * 2);
    expect(await reelY()).toBeCloseTo(reel.y);
    expect(total).toBeGreaterThanOrEqual(3);
    expect(afterReels.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBeUndefined();
    await touchControl(reels, 'starlight-reels-action');
    await touchControl(reels, 'starlight-reels-action');
    await expect
      .poll(() => sceneText(reels, 'starlight-reels-status'))
      .toBe('You need 1 Shimmer to play.');
    expect(JSON.parse((await readSave()) ?? '{}')).toEqual(afterReels);
    await touchControl(reels, 'starlight-reels-back');
    await assertPosition(arcade, STARLIGHT_REELS_CABINET.approach, 72);
    for (const cabinet of STARLIGHT_REELS_CABINETS.slice(1)) {
      await tapArcadePoint(page, cabinet.display);
      await expect.poll(() => sceneText(reels, 'starlight-reels-title')).toBe(cabinet.title);
      await expect
        .poll(() => sceneText(reels, 'starlight-reels-action-label'))
        .toBe('Start · 1 Shimmer');
      await touchControl(reels, 'starlight-reels-action');
      await expect
        .poll(() => sceneText(reels, 'starlight-reels-status'))
        .toBe('You need 1 Shimmer to play.');
      expect(JSON.parse((await readSave()) ?? '{}')).toEqual(afterReels);
      await touchControl(reels, 'starlight-reels-back');
      await assertPosition(arcade, cabinet.approach, 72);
    }

    const gallery = STARLIGHT_ARCADE_BAYS.ground.find(({ id }) => id === 'reels');
    if (!gallery) throw new Error('Missing Reel Gallery');
    const entrance = arcadeBayEntrance(gallery);
    const galleryExit = { x: entrance.x - 110, y: entrance.y };
    await tapArcadePoint(page, galleryExit);
    await assertPosition(arcade, galleryExit, 34);
    await tapArcadePoint(page, { x: 1360, y: 676 });
    await assertPosition(arcade, { x: 1360, y: 676 }, 34);
    await tapArcadePoint(page, { x: 1360, y: 523 });
    await assertPosition(arcade, { x: 1360, y: 523 }, 34);
    await tapArcadePoint(page, STARLIGHT_PRIZE_COUNTER.display);
    await waitForNamedObject(page, arcade, 'dialogue-production-choice-2');
    await expect.poll(() => sceneText(arcade, 'dialogue-production-speaker-name')).toBe('Starling');
    await waitForNamedObject(page, arcade, 'dialogue-production-portrait-resident:starling');
    await touchControl(arcade, 'dialogue-production-choice-2');
    await expect
      .poll(() => sceneText(arcade, 'dialogue-production-body'))
      .toContain('changes each day');
    await touchControl(arcade, 'dialogue-production-continue');
    await tapArcadePoint(page, STARLIGHT_PRIZE_COUNTER.display);
    await touchControl(arcade, 'dialogue-production-choice-1');
    for (const { id } of prizes) {
      await waitForNamedObject(page, arcade, `starlight-prize-redeem:${id}`);
    }
    await expect
      .poll(() => sceneText(arcade, 'starlight-prize-balance'))
      .toBe(`${total} arcade tickets`);
    await touchControl(arcade, `starlight-prize-redeem:${prizes[0].id}`);
    await expect
      .poll(() => sceneText(arcade, 'starlight-prize-feedback'))
      .toContain('added to your Bag');
    await touchControl(arcade, 'starlight-prize-close');
    const newBalance = total - 25;
    const ticketLabel = `${newBalance} arcade ${newBalance === 1 ? 'ticket' : 'tickets'}`;
    await expect
      .poll(() => sceneText('ExplorationHudOverlayScene', 'exploration-hud-overlay-tickets-label'))
      .toBe(ticketLabel);
    const redeemed = JSON.parse((await readSave()) ?? '{}');
    const original = JSON.parse(originalSave ?? '{}');
    expect(redeemed.inventory.itemQuantities).toEqual({
      ...afterReels.inventory.itemQuantities,
      [prizes[0].id]: 1,
    });
    expect(redeemed.activities.starlightArcade).toEqual({
      tickets: total - 25,
      rounds: {
        'pearl-pitch': { id: 1, settled: true },
        'starlight-reels': { id: 1, settled: true },
        'cloud-claw': { id: 1, settled: true },
      },
    });
    expect(redeemed.quests).toEqual(original.quests);

    await movePlayer(page, arcade, STARLIGHT_ARCADE_EXIT.x, STARLIGHT_ARCADE_EXIT.y - 134);
    await tapArcadePoint(page, STARLIGHT_ARCADE_EXIT);
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await assertPosition(beach, BEACH_ARCADE_DOOR.outside, 4);
    await page.reload();
    await resume();
    await assertPosition(beach, STARLIGHT_BEACH_MAP.playerSpawn, 4);
    const reloaded = JSON.parse((await readSave()) ?? '{}');
    expect(reloaded.activities.starlightArcade).toEqual(redeemed.activities.starlightArcade);
    expect(reloaded.inventory.itemQuantities).toEqual(redeemed.inventory.itemQuantities);
  });
});

test.describe('WP07B cabinet practice', () => {
  test.use({ hasTouch: true });

  async function practice(page: Page, id: string, scene: string, variant?: string) {
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-catalogue-next');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:' + id);
    if (variant) await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:' + variant);
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForScene(page, scene);
    const read = async (suffix: string) =>
      (await getDiagnosticSnapshot(page)).scenes
        .find((s) => s.key === scene)
        ?.objects.find((o) => o.name === id + '-' + suffix && o.visible);
    const tap = async (suffix: string) => {
      await waitForNamedObject(page, scene, id + '-' + suffix);
      const target = await read(suffix);
      if (!target?.interactive) throw new Error('Missing interactive ' + suffix);
      await (await arcadeCanvas(page)).tap(target.x, target.y);
    };
    const label = async (suffix: string) => (await read(suffix))?.text;
    const leave = async () => {
      await tap('back');
      await waitForScene(page, 'JustGamesScene');
      expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBeNull();
    };
    return { tap, read, label, leave };
  }

  test('Pearl Pitch teaches a centred throw, locks the course and retains it on rotation', async ({
    page,
  }) => {
    const { tap, read, label, leave } = await practice(page, 'pearl-pitch', 'PearlPitchScene');
    await tap('mode-0');
    await expect.poll(() => label('status')).toContain('last two');
    await tap('throw');
    await expect.poll(() => label('shots')).toMatch(/Calm\s+2/);
    expect(await read('mode-2')).toBeUndefined();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => label('throw-label')).toBe('Resume');
    await tap('throw');
    await expect.poll(() => label('throw-label')).toBe('Pitch');
    expect(await label('shots')).toMatch(/Calm\s+2/);
    expect(await label('tally')).toContain('4 pearls left');
    await leave();
  });

  test('Cloud Claw gives three practice goals and rotates the first on replay', async ({
    page,
  }) => {
    const { tap, label, leave } = await practice(page, 'cloud-claw', 'CloudClawScene');
    await tap('mode-0');
    await expect.poll(() => label('status')).toContain('always holds');
    await tap('mode-2');
    await tap('action');
    for (const shape of ['bear', 'star', 'bunny']) {
      await expect.poll(() => label('guide')).toContain('Catch a ' + shape);
      await tap('action');
    }
    await expect.poll(() => label('action-label')).toBe('Play again');
    expect(await label('tally')).toContain('of 3');
    await tap('action');
    await expect.poll(() => label('action-label')).toBe('Start grabbing');
    await tap('action');
    await expect.poll(() => label('guide')).toContain('Catch a star');
    await leave();
  });

  for (const variant of ['easy', 'medium', 'hard']) {
    test(
      'Starlight Reels ' + variant + ' gives staged guidance and keeps all three stops',
      async ({ page }) => {
        const { tap, label, leave } = await practice(
          page,
          'starlight-reels',
          'StarlightReelsScene',
          variant,
        );
        await tap('action');
        await expect.poll(() => label('status')).toContain('first reel');
        await tap('action');
        await expect
          .poll(() => label('status'))
          .toContain(variant === 'easy' ? 'lights up' : 'same row');
        await tap('action');
        await expect.poll(() => label('action-label')).toBe('Stop reel 3');
        await tap('action');
        await expect.poll(() => label('action-label')).toBe('Play again');
        expect(await label('tally')).toMatch(/^[0246] points earned$/);
        await leave();
      },
    );
  }
});
