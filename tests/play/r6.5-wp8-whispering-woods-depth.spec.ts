import { pointerWorldPoint, tapWorldPoint } from '../support/starlightWorld';
import { expect, type Page, test } from '@playwright/test';
import {
  ANCIENT_FRIENDLY_TREE_DISCOVERY_ID,
  FERN_FIREFLY_LANTERN_ITEM_ID,
  FERN_FIREFLY_WAY_QUEST_ID,
  FERN_LIGHT_TRAIL_DISCOVERY_ID,
  FIREFLY_GROVE_HEART_DISCOVERY_ID,
  FIREFLY_GROVE_LIT_FLAG,
  HOLLOW_LOG_PEEK_DISCOVERY_ID,
  LITTLE_MOSS_TAIL_DISCOVERY_ID,
  TINY_TRACKS_ACTIVE_FLAG,
  TINY_TRACKS_COMPLETE_FLAG,
  TINY_TRACKS_DISCOVERY_ID,
  TINY_TRACKS_QUEST_ID,
  WOODS_LIGHT_TRAIL_FLAG,
} from '../../src/content/r6WhisperingWoodsDepthContent';
import {
  getDiagnosticSnapshot,
  isNamedObjectVisible,
  openDiagnostics,
  setArcadeSpritePosition,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
}

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are not installed.');
    }
    diagnostics.startScene(key);
  }, sceneKey);
  await page.waitForFunction((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(key) ?? false;
  }, sceneKey);
}

async function sceneSnapshot(page: Page, sceneKey: string): Promise<DiagnosticScene> {
  return page.evaluate((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = diagnostics?.snapshot().scenes.find((candidate) => candidate.key === key);
    if (!scene) {
      throw new Error(`Missing diagnostics for ${key}.`);
    }
    return scene;
  }, sceneKey);
}

test('Whispering Woods has dense WP8 curiosity, Fern life and a physical Lantern state', async ({
  page,
}) => {
  await waitForDiagnostics(page);
  await startScene(page, 'WhisperingWoodsScene');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const woods = diagnostics?.snapshot().scenes.find(({ key }) => key === 'WhisperingWoodsScene');
    return (
      woods?.objects.some(({ name }) => name === 'woods-depth:firefly-grove-entrance') &&
      woods.objects.some(({ name }) => name === 'supporting-resident:resident:fern') &&
      woods.objects.some(({ name }) => name === 'firefly-lantern-world-status')
    );
  });

  const woods = await sceneSnapshot(page, 'WhisperingWoodsScene');
  const depthObjects = woods.objects.filter(({ name }) => name.startsWith('woods-depth:'));
  expect(depthObjects.some(({ name }) => name === 'woods-depth:fern-firefly-clue')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'woods-depth:firefly-grove')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'woods-depth:mooncap-sequence')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'woods-depth:mushroom-ring')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'woods-depth:tiny-tracks')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'woods-depth:hidden-leaf-path')).toBe(true);
  expect(depthObjects.length).toBeGreaterThanOrEqual(11);

  const lanternStatus = woods.objects.find(({ name }) => name === 'firefly-lantern-world-status');
  expect(lanternStatus?.text).toContain('golden lights');
});

test('Firefly Grove is a real movable micro-location with authored story landmarks', async ({
  page,
}) => {
  await waitForDiagnostics(page);
  await startScene(page, 'FireflyGroveScene');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const grove = diagnostics?.snapshot().scenes.find(({ key }) => key === 'FireflyGroveScene');
    return grove?.objects.some(({ name }) => name === 'firefly-grove:room') ?? false;
  });

  const grove = await sceneSnapshot(page, 'FireflyGroveScene');
  expect(grove.objects.some(({ name }) => name === 'firefly-grove:room')).toBe(true);
  expect(grove.objects.some(({ name }) => name === 'firefly-grove:pool')).toBe(true);
  expect(grove.objects.some(({ name }) => name === 'firefly-grove:friendly-tree')).toBe(true);
  expect(grove.objects.some(({ name }) => name === 'firefly-grove:lantern-plant')).toBe(true);
  expect(grove.objects.some(({ name }) => name === 'firefly-grove:exit')).toBe(true);
});

async function observeSceneObjects(page: Page, scene: string) {
  return (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === scene)?.objects ?? [];
}

async function interactAt(page: Page, scene: string, x: number, y: number, label: string) {
  await setArcadeSpritePosition(page, scene, 'world-player-unicorn', x, y);
  await expect
    .poll(async () =>
      (await observeSceneObjects(page, scene)).some(
        ({ name, text, visible }) =>
          name === 'exploration-interaction-prompt-label' && text === label && visible,
      ),
    )
    .toBe(true);
  await page.keyboard.press('KeyE');
}

async function expectWorldMessage(page: Page, scene: string, words: string) {
  // Observe every rendered frame. Serialising the entire forest on each
  // remote poll can miss the brief message at the end of a walk.
  await page.waitForFunction(
    ({ scene, words }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api
        ?.snapshot()
        .scenes.find(({ key }) => key === scene)
        ?.objects.some(({ text, visible }) => visible && text?.includes(words));
    },
    { scene, words },
    { timeout: 6000 },
  );
}

test('Tiny Tracks leads through the hollow log to the saved Little Moss-tail discovery', async ({
  page,
}) => {
  const woods = 'WhisperingWoodsScene';
  await openDiagnostics(page, '/?scene=woods&diagnostics=1');
  await waitForScene(page, woods);
  await waitForNamedObject(page, woods, 'woods-depth:tiny-tracks');

  const readJourney = () =>
    page.evaluate(
      ({ quest, active, complete, discoveries }) => {
        const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
        const found = save.collections?.discoveryIds ?? [];
        return {
          status: save.quests?.byQuestId[quest]?.status ?? 'not-started',
          active: save.world?.flags[active] === true,
          complete: save.world?.flags[complete] === true,
          clues: discoveries.map((id) => found.includes(id)),
        };
      },
      {
        quest: TINY_TRACKS_QUEST_ID,
        active: TINY_TRACKS_ACTIVE_FLAG,
        complete: TINY_TRACKS_COMPLETE_FLAG,
        discoveries: [
          TINY_TRACKS_DISCOVERY_ID,
          HOLLOW_LOG_PEEK_DISCOVERY_ID,
          LITTLE_MOSS_TAIL_DISCOVERY_ID,
        ],
      },
    );

  await interactAt(page, woods, 1030, 820, 'Inspect');
  await expectWorldMessage(page, woods, 'vanish under a hollow log');
  await expect
    .poll(readJourney)
    .toEqual({ status: 'active', active: true, complete: false, clues: [true, false, false] });

  await interactAt(page, woods, 1740, 720, 'Wait and watch');
  await expectWorldMessage(page, woods, 'peek in the hollow log first');
  expect(await readJourney()).toEqual({
    status: 'active',
    active: true,
    complete: false,
    clues: [true, false, false],
  });

  await interactAt(page, woods, 1460, 760, 'Peek inside');
  await expectWorldMessage(page, woods, 'rustling ferns farther east');
  await interactAt(page, woods, 1740, 720, 'Wait and watch');
  await expect
    .poll(readJourney)
    .toEqual({ status: 'completed', active: false, complete: true, clues: [true, true, true] });

  await page.reload();
  await waitForScene(page, woods);
  await interactAt(page, woods, 1740, 720, 'Wait and watch');
  await expectWorldMessage(page, woods, 'shy moss-tail neighbour');
  expect(await readJourney()).toEqual({
    status: 'completed',
    active: false,
    complete: true,
    clues: [true, true, true],
  });
});

for (const entry of ['Listen with Fern', 'Talk to Fern'] as const) {
  test(`Fern’s trail via ${entry} leads into Firefly Grove and leaves the lantern and permanent lights`, async ({
    page,
  }) => {
    const woods = 'WhisperingWoodsScene';
    const grove = 'FireflyGroveScene';
    await openDiagnostics(page, '/?scene=woods&diagnostics=1');
    await waitForScene(page, woods);
    await waitForNamedObject(page, woods, 'woods-depth:fern-firefly-clue');

    const readJourney = () =>
      page.evaluate(
        ({ quest, lit, trail, reward, clues }) => {
          const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
          return {
            status: save.quests?.byQuestId[quest]?.status ?? 'not-started',
            lit: save.world?.flags[lit] === true,
            trail: save.world?.flags[trail] === true,
            lanterns: save.inventory?.itemQuantities[reward] ?? 0,
            clues: clues.map((clue) => save.collections?.discoveryIds.includes(clue) === true),
          };
        },
        {
          quest: FERN_FIREFLY_WAY_QUEST_ID,
          lit: FIREFLY_GROVE_LIT_FLAG,
          trail: WOODS_LIGHT_TRAIL_FLAG,
          reward: FERN_FIREFLY_LANTERN_ITEM_ID,
          clues: [
            FERN_LIGHT_TRAIL_DISCOVERY_ID,
            ANCIENT_FRIENDLY_TREE_DISCOVERY_ID,
            FIREFLY_GROVE_HEART_DISCOVERY_ID,
          ],
        },
      );

    await interactAt(page, woods, 3130, 780, 'Check gate');
    await expectWorldMessage(page, woods, 'Fern keeps watching');
    expect((await readJourney()).status).toBe('not-started');

    if (entry === 'Listen with Fern') {
      await interactAt(page, woods, 2850, 1150, 'Listen with Fern');
      await expectWorldMessage(page, woods, 'Follow the patient lights');
    } else {
      const fernName = 'supporting-resident:resident:fern';
      await waitForNamedObject(page, woods, fernName);
      await expect
        .poll(async () => {
          const fern = (await observeSceneObjects(page, woods)).find(
            ({ name }) => name === fernName,
          );
          if (!fern) return false;
          await setArcadeSpritePosition(page, woods, 'world-player-unicorn', fern.x, fern.y + 66);
          return (await observeSceneObjects(page, woods)).some(
            ({ name, visible, text }) =>
              name === 'exploration-tablet-hint' && visible && text === 'Fern',
          );
        })
        .toBe(true);
      // Fern can move from the selected position to her trail between
      // separate browser RPCs. Target her actual live native hit area so a
      // stale nearest-target KeyE cannot accidentally invoke Follow instead.
      const fernTarget = 'interaction-direct-zone:interaction:resident:resident:fern';
      await waitForNamedObject(page, woods, fernTarget);
      // The named object is in WORLD coordinates. Project its live hit area
      // through the current scrolling camera and the real canvas bounds
      // on the same rendered frame before dispatching the native mouse click.
      const hit = await page.evaluate(({ scene, name }) => {
        const api = (window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: {
            namedObjects(scene: string, objectName: string): {
              objects: { name: string; x: number; y: number; visible: boolean; interactive: boolean }[];
            };
            arcadeSpriteMotion(scene: string, name: string): {
              camera: { worldX: number; worldY: number; worldWidth: number; worldHeight: number };
            } | null;
          };
        }).__UNICORN_VALLEY_DIAGNOSTICS__;
        const zone = api?.namedObjects(scene, name).objects.find(
          (object) => object.name === name && object.visible && object.interactive,
        );
        const camera = api?.arcadeSpriteMotion(scene, 'world-player-unicorn')?.camera;
        const bounds = document.querySelector<HTMLCanvasElement>('#game-container canvas')?.getBoundingClientRect();
        if (!zone || !camera || !bounds) throw new Error('Missing live Fern hit area');
        const x = (zone.x - camera.worldX) / camera.worldWidth;
        const y = (zone.y - camera.worldY) / camera.worldHeight;
        if (x <= 0 || x >= 1 || y <= 0 || y >= 1) throw new Error('Fern hit area is off camera');
        return { x: bounds.x + x * bounds.width, y: bounds.y + y * bounds.height };
      }, { scene: woods, name: fernTarget });
      await page.mouse.click(hit.x, hit.y);
      await expect
        .poll(
          async () =>
            (await observeSceneObjects(page, woods)).find(
              ({ name, visible }) => name === 'dialogue-production-speaker-name' && visible,
            )?.text,
        )
        .toBe('Fern');
      await expectWorldMessage(page, woods, 'Follow the patient lights');
      await page.keyboard.press('Enter');
      await expect.poll(async () => (await readJourney()).status).toBe('active');
      await page.waitForTimeout(200);
    }
    await interactAt(page, woods, 2860, 970, 'Follow');
    await expectWorldMessage(page, woods, 'Go inside and touch the bark');
    await setArcadeSpritePosition(page, woods, 'world-player-unicorn', 3130, 925);
    await pointerWorldPoint(page, woods, { x: 3130, y: 741 });
    await waitForScene(page, grove);
    await waitForNamedObject(page, grove, 'firefly-grove:lantern-plant');
    const glow = 'firefly-grove:completed-glow';
    expect(await isNamedObjectVisible(page, grove, glow)).toBe(false);

    await interactAt(page, grove, 825, 315, 'Watch the lights');
    await expectWorldMessage(page, grove, 'touch the bark of the old tree first');
    expect(await readJourney()).toEqual({
      status: 'active',
      lit: false,
      trail: false,
      lanterns: 0,
      clues: [true, false, false],
    });
    await interactAt(page, grove, 335, 330, 'Touch the bark');
    await expectWorldMessage(page, grove, 'Look for the lantern plant');
    await interactAt(page, grove, 825, 315, 'Watch the lights');
    const completed = {
      status: 'completed',
      lit: true,
      trail: true,
      lanterns: 1,
      clues: [true, true, true],
    };
    await expect.poll(readJourney).toEqual(completed);
    await waitForNamedObject(page, grove, glow);
    await waitForNamedObject(page, grove, 'firefly-grove:open-flower');
    expect(await isNamedObjectVisible(page, grove, 'firefly-grove:lantern-plant')).toBe(false);

    await setArcadeSpritePosition(page, grove, 'world-player-unicorn', 640, 565);
    await pointerWorldPoint(page, grove, { x: 640, y: 632 });
    await waitForScene(page, woods);
    await page.reload();
    await waitForScene(page, woods);
    await setArcadeSpritePosition(page, woods, 'world-player-unicorn', 3130, 925);
    await pointerWorldPoint(page, woods, { x: 3130, y: 741 });
    await waitForScene(page, grove);
    await waitForNamedObject(page, grove, glow);
    await waitForNamedObject(page, grove, 'firefly-grove:open-flower');
    expect(await isNamedObjectVisible(page, grove, 'firefly-grove:lantern-plant')).toBe(false);
    await interactAt(page, grove, 825, 315, 'Watch the lights');
    await expectWorldMessage(page, grove, 'permanent trail outside');
    await expectWorldMessage(page, grove, 'Coral at Shell Cove');
    expect(await readJourney()).toEqual(completed);
  });
}

test.describe('Woods touch route', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('the Mooncap Trail sign itself starts the race from the lodge entrance', async ({
    page,
  }) => {
    const woods = 'WhisperingWoodsScene',
      hub = 'WoodsCupEntryScene';
    await openDiagnostics(page, '/?scene=woods&diagnostics=1');
    await waitForNamedObject(page, woods, 'woods-cup-door');
    await setArcadeSpritePosition(page, woods, 'world-player-unicorn', 1065, 720);
    await tapWorldPoint(page, woods, { x: 1180, y: 432 }, true);
    await waitForNamedObject(page, hub, 'r6.5-wp12-race-entry:mooncap-trail');
    await tapWorldPoint(page, hub, { x: 185, y: 187 }, true);
    await waitForNamedObject(
      page,
      'RaceScene',
      'r6.5-wp12-race-theme:race-course:whispering-woods-mooncap-trail',
    );
  });
  test('a tap on the open arch walks past Fern to the pool and back out', async ({ page }) => {
    const woods = 'WhisperingWoodsScene',
      grove = 'FireflyGroveScene';
    await openDiagnostics(page, '/?scene=woods&diagnostics=1');
    await waitForNamedObject(page, woods, 'woods-depth:fern-firefly-clue');
    // Stage only the first approach. Walking, crossing, rippling and leaving all use touch.
    await setArcadeSpritePosition(page, woods, 'world-player-unicorn', 2745, 1115);
    await tapWorldPoint(page, woods, { x: 2850, y: 1150 }, true);
    await expectWorldMessage(page, woods, 'Follow the patient lights');
    await tapWorldPoint(page, woods, { x: 2860, y: 970 }, true);
    await expectWorldMessage(page, woods, 'Go inside and touch the bark');
    await tapWorldPoint(page, woods, { x: 3130, y: 741 }, true);
    await waitForNamedObject(page, grove, 'firefly-grove:pool');
    await tapWorldPoint(page, grove, { x: 620, y: 470 });
    await expectWorldMessage(page, grove, 'Three fireflies');
    await tapWorldPoint(page, grove, { x: 640, y: 636 });
    await waitForNamedObject(page, woods, 'woods-depth:firefly-grove-entrance');
    const player = (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === woods)
      ?.objects.find((o) => o.name === 'world-player-unicorn');
    expect(player).toBeDefined();
    expect(Math.hypot((player?.x ?? 0) - 3110, (player?.y ?? 0) - 902)).toBeLessThan(25);
  });
});
