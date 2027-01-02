import { walkThroughDoor } from '../support/walkThroughDoor';
import { tapWorldPoint } from '../support/starlightWorld';
import { expect, test, type Page } from '@playwright/test';
import {
  LUMA_COMPANION_HATCHED_FLAG,
  PIP_STRANGE_EGG_FOUND_FLAG,
} from '../../src/content/r4EggArc';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { LUMA_STAYS_HOME_FLAG } from '../../src/game/story/LumaCompanionState';
import {
  COTTAGE_SEMANTIC_ANCHOR_IDS,
  resolveCottageSemanticAnchor,
} from '../../src/game/world/CottageSemanticAnchors';

import { setArcadeSpritePosition } from '../support/browserDiagnostics';

interface ObjectSnapshot {
  name: string;
  depth: number;
  text: string | null;
  textureKey?: string;
  x: number;
  y: number;
  bodyWidth: number | null;
  bodyHeight: number | null;
  displayWidth?: number;
  flipX?: boolean;
  interactive: boolean;
  visible: boolean;
}
interface SceneSnapshot {
  key: string;
  camera: {
    scrollX: number;
    scrollY: number;
  };
  objects: ObjectSnapshot[];
}
interface Snapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: SceneSnapshot[];
}
interface Diagnostics {
  snapshot(): Snapshot;
  startScene(key: string, data?: object): void;
  arcadeSpriteMotion(sceneKey: string, objectName: string): { x: number; y: number } | null;
  setArcadeSpritePosition(key: string, objectName: string, x: number, y: number): void;
}

async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!api) throw new Error('Diagnostics unavailable');
    return api.snapshot();
  });
}

function scene(value: Snapshot, key: string): SceneSnapshot {
  const found = value.scenes.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`Missing ${key}`);
  return found;
}

async function startScene(page: Page, key: string): Promise<void> {
  await page.waitForFunction(
    () =>
      (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
      ).__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .activeScenes.includes('TitleScene'),
    undefined,
    { timeout: 10_000 },
  );
  await page.evaluate((sceneKey) => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.startScene(sceneKey);
  }, key);
  await expect.poll(async () => (await snapshot(page)).activeScenes).toEqual([key]);
}

async function setPlayerPosition(page: Page, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ playerX, playerY }) =>
      (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
      ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
        'CottageInteriorScene',
        'world-player-unicorn',
        playerX,
        playerY,
      ),
    { playerX: x, playerY: y },
  );
}

async function clickWorldPoint(
  page: Page,
  sceneKey: string,
  worldX: number,
  worldY: number,
): Promise<void> {
  const value = await snapshot(page);
  const sceneSnapshot = scene(value, sceneKey);
  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('Canvas unavailable');
  await page.mouse.click(
    canvas.x + ((worldX - sceneSnapshot.camera.scrollX) / value.width) * canvas.width,
    canvas.y + ((worldY - sceneSnapshot.camera.scrollY) / value.height) * canvas.height,
  );
}

test('H2.9 binds the strange egg and its hatch flow to the canonical cottage nest', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('/?diagnostics=1');
  await startScene(page, 'CottageInteriorScene');

  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
    save.world.flags['flag:pip-strange-egg-found'] = true;
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem(`unicorn-valley.save.schema.${save.schemaVersion}`, serialised);
  });

  await expect
    .poll(async () => {
      const cottage = scene(await snapshot(page), 'CottageInteriorScene');
      const egg = cottage.objects.find(({ name }) => name === 'cottage-story:egg-nest:found');
      const blocker = cottage.objects.find(({ name }) => name === 'pip-egg-collider:cottage');
      return egg && blocker
        ? {
            egg: { x: egg.x, y: egg.y },
            blocker: { width: blocker.bodyWidth, height: blocker.bodyHeight },
          }
        : null;
    })
    .toEqual({
      egg: { x: 420, y: 900 },
      blocker: { width: 70, height: 36 },
    });

  await setPlayerPosition(page, 520, 885);
  await expect
    .poll(
      async () =>
        scene(await snapshot(page), 'CottageInteriorScene').objects.find(
          ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
        )?.text,
    )
    .toBe('Check egg');
  await page.keyboard.press('KeyE');

  await expect
    .poll(async () =>
      scene(await snapshot(page), 'CottageInteriorScene').objects.some(
        ({ text, visible }) => visible && text?.includes('carved spirals'),
      ),
    )
    .toBe(true);

  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
    save.collections.discoveryIds.push('discovery:hollow-tree-heart-light');
    save.world.flags['flag:r6-crystal-grotto-glowing'] = true;
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem(`unicorn-valley.save.schema.${save.schemaVersion}`, serialised);
  });

  await expect
    .poll(async () =>
      scene(await snapshot(page), 'CottageInteriorScene').objects.some(
        ({ name }) => name === 'cottage-story:egg-nest:cracking',
      ),
    )
    .toBe(true);

  await setPlayerPosition(page, 520, 885);
  await page.waitForTimeout(100);
  await clickWorldPoint(page, 'CottageInteriorScene', 420, 888);

  await expect.poll(async () => (await snapshot(page)).activeScenes).toEqual(['PipEggHatchScene']);

  await expect
    .poll(async () => {
      const hatch = (await snapshot(page)).scenes.find(({ key }) => key === 'PipEggHatchScene');
      return (
        hatch?.objects.some(({ text, visible }) => text === 'Hello, Luma!' && visible) ?? false
      );
    })
    .toBe(true);

  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('Canvas unavailable');
  await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + canvas.height * (631 / 720));
  await expect
    .poll(async () => (await snapshot(page)).activeScenes)
    .toEqual(['CottageInteriorScene']);

  const flags = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
    return save.world.flags;
  });
  expect(flags['flag:pip-strange-egg-hatch-ready']).toBe(false);
  expect(flags['flag:companion-luma-hatched']).toBe(true);
});

test.describe('Cottage egg touch approach', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('tap the nest from across the Cottage to approach, then hatch with the same shared target', async ({
    page,
  }) => {
    test.setTimeout(75_000);
    const save = createDefaultSave('2026-12-01T10:00:00.000Z');
    save.world.flags[PIP_STRANGE_EGG_FOUND_FLAG] = true;
    save.world.flags['flag:r6-crystal-grotto-glowing'] = true;
    save.collections.discoveryIds.push('discovery:hollow-tree-heart-light');
    await page.addInitScript(
      (value) => localStorage.setItem('unicorn-valley.save', JSON.stringify(value)),
      save,
    );
    await page.goto('/?diagnostics=1');
    const cottage = 'CottageInteriorScene';
    await startScene(page, cottage);
    await expect
      .poll(async () =>
        scene(await snapshot(page), cottage).objects.some(
          ({ name, visible, interactive }) =>
            name === 'cottage-story:egg-inspect' && visible && interactive,
        ),
      )
      .toBe(true);
    await setPlayerPosition(page, 700, 850);
    await tapWorldPoint(page, cottage, { x: 420, y: 875 }, true);
    await expect
      .poll(async () => (await snapshot(page)).activeScenes)
      .toEqual(['PipEggHatchScene']);
    expect(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}').world.flags[
            'flag:pip-strange-egg-hatch-ready'
          ],
      ),
    ).toBe(true);
  });
});

test('H2.9 uses the smaller detailed strange egg with collision in Moonflower Glade', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await startScene(page, 'CottageInteriorScene');

  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
    save.collections.discoveryIds = Array.from(
      new Set([...(save.collections.discoveryIds ?? []), 'discovery:moonflower-sparkle']),
    );
    save.world.uniqueDiscoveryIds = Array.from(
      new Set([...(save.world.uniqueDiscoveryIds ?? []), 'discovery:moonflower-sparkle']),
    );
    save.world.flags['flag:pip-intro-appeared'] = true;
    save.world.flags['flag:pip-welcome-complete'] = true;
    save.quests.byQuestId['quest:pips-strange-egg'] = {
      status: 'active',
      currentStepId: 'quest-step:pips-strange-egg:4',
      completedAt: null,
    };
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem(`unicorn-valley.save.schema.${save.schemaVersion}`, serialised);
  });

  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.startScene('MoonflowerGladeScene');
  });
  await expect
    .poll(async () => (await snapshot(page)).activeScenes)
    .toEqual(['MoonflowerGladeScene']);

  await expect
    .poll(async () => {
      const glade = scene(await snapshot(page), 'MoonflowerGladeScene');
      const egg = glade.objects.find(
        ({ name }) => name === 'pip-trail:interaction:pip-strange-egg',
      );
      const art = glade.objects.find(({ name }) => name === 'pip-egg-art:found');
      const blocker = glade.objects.find(({ name }) => name === 'pip-egg-collider:glade');
      return egg && art && blocker
        ? {
            egg: { x: egg.x, y: egg.y },
            artVisible: art.visible,
            blocker: { width: blocker.bodyWidth, height: blocker.bodyHeight },
          }
        : null;
    })
    .toEqual({
      egg: { x: 2075, y: 1260 },
      artVisible: true,
      blocker: { width: 66, height: 34 },
    });
});

test('Luma follows an older hatched save and remembers the Cottage choice across reload', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const save = createDefaultSave();
  save.world.flags[PIP_STRANGE_EGG_FOUND_FLAG] = true;
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  await page.addInitScript((initialSave) => {
    if (!localStorage.getItem('unicorn-valley.save')) {
      localStorage.setItem('unicorn-valley.save', JSON.stringify(initialSave));
    }
  }, save);

  const cottage = 'CottageInteriorScene';
  const actorName = 'luma-valley-companion';
  const corner = resolveCottageSemanticAnchor(COTTAGE_SEMANTIC_ANCHOR_IDS.lumaNest).position;
  const actor = async (key: string) =>
    (await snapshot(page)).scenes
      .find(({ key: candidate }) => key === candidate)
      ?.objects.find(({ name }) => name === actorName);
  const awaitAction = async (label: string) => {
    await expect
      .poll(async () =>
        scene(await snapshot(page), cottage).objects.some(
          ({ text, visible }) => text === label && visible,
        ),
      )
      .toBe(true);
  };

  await page.goto('/?diagnostics=1');
  await startScene(page, cottage);
  await expect.poll(async () => Boolean(await actor(cottage))).toBe(true);
  await expect
    .poll(async () => {
      const nest = scene(await snapshot(page), cottage).objects.find(
        ({ name }) => name === 'luma-cottage-nest',
      );
      return nest && { x: nest.x, y: nest.y };
    })
    .toEqual(corner);
  await setPlayerPosition(page, corner.x + 38, corner.y + 33);
  await awaitAction('Stay home');
  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await actor(cottage))?.x).toBe(corner.x);
  await expect
    .poll(() =>
      page.evaluate((flag) => {
        const payload = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
        return payload.world?.flags?.[flag];
      }, LUMA_STAYS_HOME_FLAG),
    )
    .toBe(true);

  await setPlayerPosition(page, 750, 875);
  await walkThroughDoor(page, 'ArrowDown', 'MoonflowerGladeScene');
  await expect
    .poll(async () => (await snapshot(page)).activeScenes)
    .toContain('MoonflowerGladeScene');
  expect(await actor('MoonflowerGladeScene')).toBeUndefined();

  await page.reload();
  await startScene(page, cottage);
  await expect.poll(async () => (await actor(cottage))?.x).toBe(corner.x);
  await setPlayerPosition(page, corner.x + 38, corner.y + 33);
  await awaitAction('Come with me');
  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await actor(cottage))?.x).not.toBe(corner.x);

  await setPlayerPosition(page, 750, 875);
  await walkThroughDoor(page, 'ArrowDown', 'MoonflowerGladeScene');
  await expect.poll(async () => Boolean(await actor('MoonflowerGladeScene'))).toBe(true);
});

test.describe('Luma on the trail', () => {
  test.use({ hasTouch: true, viewport: { width: 1180, height: 760 } });

  test('Luma can be sent to her nest after talking on the trail by keyboard or touch', async ({
    page,
  }) => {
    const save = createDefaultSave();
    save.world.flags[PIP_STRANGE_EGG_FOUND_FLAG] = true;
    save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    await page.addInitScript((initialSave) => {
      if (!localStorage.getItem('unicorn-valley.save')) {
        localStorage.setItem('unicorn-valley.save', JSON.stringify(initialSave));
      }
    }, save);

    const lookout = 'WindmillLookoutScene';
    const safePoint = { x: 360, y: 460 };
    const playerName = 'world-player-unicorn';
    const lumaName = 'luma-valley-companion';
    const talkZone = 'interaction-direct-zone:interaction:luma:talk';
    const dialogueBody = 'dialogue-production-body';
    const savedHomePreference = () =>
      page.evaluate((flag) => {
        const payload = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
        return payload.world?.flags?.[flag];
      }, LUMA_STAYS_HOME_FLAG);
    const objects = async () => scene(await snapshot(page), lookout).objects;
    const find = async (name: string) => (await objects()).find((item) => item.name === name);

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
      (window as typeof window & { __lumaClips?: HTMLAudioElement[] }).__lumaClips = clips;
    });
    await page.goto('/?diagnostics=1');
    await startScene(page, lookout);
    await expect.poll(async () => Boolean(await find(lumaName))).toBe(true);
    expect((await find('luma-companion-body'))?.displayWidth).toBe(54);

    await setArcadeSpritePosition(page, lookout, playerName, safePoint.x, safePoint.y);
    await page.keyboard.down('ArrowRight');
    try {
      // The same distance takes longer when Chromium renders the lookout in software.
      await page.waitForFunction(
        ({ key, name }) => {
          const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics })
            .__UNICORN_VALLEY_DIAGNOSTICS__;
          return (api?.arcadeSpriteMotion(key, name)?.x ?? 0) > 715;
        },
        { key: lookout, name: playerName },
        { timeout: 12_000 },
      );
    } finally {
      await page.keyboard.up('ArrowRight');
    }

    await expect
      .poll(async () => {
        const world = await objects();
        const leader = world.find(({ name }) => name === playerName);
        const luma = world.find(({ name }) => name === lumaName);
        return leader && luma ? leader.x - luma.x : 0;
      })
      .toBeGreaterThan(105);
    expect((await find('luma-companion-body'))?.flipX).toBe(false);

    const beforeTurn = await find(lumaName);
    if (!beforeTurn) throw new Error('Luma is missing before the unicorn turns.');
    expect(await find(talkZone)).toBeUndefined();
    await page.keyboard.press('ArrowLeft', { delay: 85 });
    await expect.poll(async () => (await find(talkZone))?.visible).toBe(true);
    await expect
      .poll(async () => {
        const luma = await find(lumaName);
        return luma ? Math.abs(luma.x - beforeTurn.x) : Number.POSITIVE_INFINITY;
      })
      .toBeLessThan(25);

    await expect.poll(async () => (await find('exploration-tablet-hint'))?.text).toBe('Luma');
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await find(dialogueBody))?.text).toBe('Lum… Luma!');
    await page.waitForFunction(() =>
      ((window as typeof window & { __lumaClips?: HTMLAudioElement[] }).__lumaClips ?? []).some(
        (e) =>
          e.src.endsWith('/audio/voice/luma/luma-choice-5256827b44e9.mp3') && e.currentTime > 0,
      ),
    );

    await expect
      .poll(async () =>
        (await objects()).some(({ text, visible }) => text === 'Send home' && visible),
      )
      .toBe(true);
    await expect
      .poll(async () => (await find('dialogue-production-portrait-luma'))?.textureKey)
      .toBe('dialogue-head:painted-luma');
    await expect
      .poll(async () => (await find('dialogue-production-portrait-fallback'))?.visible)
      .toBe(false);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await find(dialogueBody))?.visible ?? false).toBe(false);
    expect(await savedHomePreference()).toBeFalsy();

    const luma = await find(lumaName);
    if (!luma) throw new Error('Luma is missing after the greeting.');
    const canvas = await page.locator('canvas').boundingBox();
    if (!canvas) throw new Error('Canvas unavailable.');
    const state = await snapshot(page);
    const { camera } = scene(state, lookout);
    await page.touchscreen.tap(
      canvas.x + ((luma.x - camera.scrollX) / state.width) * canvas.width,
      canvas.y + ((luma.y - 6 - camera.scrollY) / state.height) * canvas.height,
    );
    await expect.poll(async () => (await find(dialogueBody))?.text).toBe('Lum… Luma!');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await find(dialogueBody))?.visible ?? false).toBe(false);
    expect(await savedHomePreference()).toBeFalsy();

    await page.keyboard.down('ArrowLeft');
    try {
      await expect
        .poll(async () => {
          const world = await objects();
          const leader = world.find(({ name }) => name === playerName);
          const follower = world.find(({ name }) => name === lumaName);
          const sprite = world.find(({ name }) => name === 'luma-companion-body');
          return Boolean(
            leader && follower && leader.x < 440 && follower.x - leader.x > 105 && sprite?.flipX,
          );
        })
        .toBe(true);
    } finally {
      await page.keyboard.up('ArrowLeft');
    }

    await page.keyboard.press('ArrowRight', { delay: 85 });
    await expect.poll(async () => (await find(talkZone))?.visible).toBe(true);
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await find(dialogueBody))?.text).toBe('Lum… Luma!');
    await page.keyboard.press('2');
    await expect.poll(async () => Boolean(await find(lumaName))).toBe(false);
    await expect.poll(savedHomePreference).toBe(true);

    await page.reload();
    await startScene(page, 'CottageInteriorScene');
    await expect
      .poll(async () => {
        const objects = scene(await snapshot(page), 'CottageInteriorScene').objects;
        const nest = objects.find(({ name }) => name === 'luma-cottage-nest');
        const luma = objects.find(({ name }) => name === lumaName);
        return Boolean(nest && luma && nest.x === luma.x && nest.y === luma.y);
      })
      .toBe(true);
  });
});

test.describe('Painted Cottage', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('the mantel and treasure shelf can be tapped on the artwork with a full collection', async ({
    page,
  }) => {
    const key = 'CottageInteriorScene';
    const save = createDefaultSave();
    const rewards = [
      'moonflower-lantern',
      'rainbow-run-finisher-ribbon',
      'rainbow-run-podium-rosette',
      'pebble-curiosity-display',
      'brook-prism-mobile',
      'crystal-cascade-finisher-ribbon',
      'crystal-cascade-podium-rosette',
      'hollow-tree-star-jar',
      'butterfly-window-charm',
      'windmill-sky-pennant',
      'echo-crystal-chime',
      'fern-firefly-lantern',
    ];
    for (const reward of rewards) save.inventory.itemQuantities[`item:${reward}`] = 1;
    save.inventory.itemQuantities['item:starter-daisy-vase'] = 1;
    save.home.furnitureBySlot['cottage-slot:treasure-shelf'] = 'item:starter-daisy-vase';
    await page.addInitScript((value) => {
      if (!localStorage.getItem('unicorn-valley.save'))
        localStorage.setItem('unicorn-valley.save', JSON.stringify(value));
    }, save);
    await page.goto('/?diagnostics=1');
    await startScene(page, key);
    const objects = async () => scene(await snapshot(page), key).objects;
    const room = await objects();
    const shelf = room.find((o) => o.name === 'cottage-furniture:treasure-shelf');
    expect(shelf?.textureKey).toBe('moonflower:interior');
    if (!shelf) throw new Error('Cottage treasure shelf is missing');
    expect(room.filter((o) => o.text === 'Moonflower Cottage').map((o) => o.name)).toEqual([
      'exploration-location-title',
    ]);
    const display = room.filter((o) => o.name.startsWith('cottage-treasure:'));
    expect(display).toHaveLength(rewards.length);
    expect(new Set(display.map((o) => [o.x, o.y].join(','))).size).toBe(rewards.length);
    for (const o of display) {
      expect(o.textureKey).toBe('moonflower:interior');
      expect(Math.abs(o.x - 1280)).toBeLessThan(90);
      expect(o.y).toBeLessThan(313);
      expect(o.depth).toBeGreaterThan(shelf.depth);
    }
    expect(
      room.find((o) => o.name === 'cottage-decoration-art:item:starter-daisy-vase')?.depth,
    ).toBeGreaterThan(shelf.depth);
    const response = async () =>
      (await objects()).find((o) => o.name === 'world-feedback-reaction-text' && o.visible)?.text;
    await setPlayerPosition(page, 1120, 470);
    await tapWorldPoint(page, key, { x: 1280, y: 249 }, true);
    await expect.poll(response).toContain('Star Jar');
    await setPlayerPosition(page, 290, 477);
    await tapWorldPoint(page, key, { x: 270, y: 308 }, true);
    await expect.poll(response).toContain('Warm hooves');
  });
});
