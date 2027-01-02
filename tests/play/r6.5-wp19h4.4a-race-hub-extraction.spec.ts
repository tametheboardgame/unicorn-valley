import { pointerWorldPoint } from '../support/starlightWorld';
import { NOVA_STORY_COPY } from '../../src/game/story/NovaStoryCopy';
import { tapWorldPoint } from '../support/starlightWorld';
import { GAME_HEIGHT, GAME_WIDTH } from '../../src/game/config/gameConstants';
import {
  expectStoryRepairVoice,
  expectStoryRepairVoiceStopped,
  traceStoryRepairVoice,
} from '../support/storyRepairVoice';
import { expect, type Page, test } from '@playwright/test';
import { NOVA_FIRST_RACE_QUEST_ID, SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../src/content/r3Quests';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../src/content/r3RaceIds';
import { NOVA_COTTAGE_VISIT_SEEN_FLAG } from '../../src/content/r4FriendVisits';
import {
  NOVA_NO_FINISH_LINE_QUEST_ID,
  FRIENDSHIP_ROUTE_PENNANT_ITEM_ID,
  NOVA_NO_FINISH_LINE_COMPLETE_FLAG,
} from '../../src/content/r6ExistingValleyQuestPack';
import { NOVA_RACE_HUB_COMMITTED_FLAG } from '../../src/game/story/NovaFirstRaceStory';
import { getQuestStepId } from '../../src/game/quests/QuestEngine';
import { PICNIC_READY_FLAG, PICNIC_SUNSHINE_FLAG } from '../../src/content/r4PicnicEvent';
import { CRYSTAL_CASCADE_FINISHER_RIBBON_ITEM_ID } from '../../src/content/r5RaceContent';
import { CRYSTAL_CASCADE_RACE_ID } from '../../src/content/r5RaceIds';
import { MAPLE_CAKE_QUEST_ID } from '../../src/content/r6VillageContent';
import { PETAL_PARADE_RACE_ID } from '../../src/content/r65RaceExpansion';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import {
  CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD,
  CRYSTAL_BROOK_LOCATION_ID,
} from '../../src/game/world/CrystalBrookMap';
import {
  CRYSTAL_CUP_HUB_LAYOUT,
  CRYSTAL_CUP_HUB_LOCATION_ID,
} from '../../src/game/world/CrystalCupHubMap';
import {
  RAINBOW_MEADOW_LAYOUT,
  RAINBOW_MEADOW_LOCATION_ID,
} from '../../src/game/world/RainbowMeadowMap';
import {
  RAINBOW_RUN_CLUBHOUSE,
  RAINBOW_RUN_HUB_LAYOUT,
  RAINBOW_RUN_HUB_LOCATION_ID,
} from '../../src/game/world/RainbowRunHubMap';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  waitForNamedObject,
  waitForReadySceneSnapshot,
} from '../support/browserDiagnostics';

const PLAYER_NAME = 'world-player-unicorn';

interface DiagnosticObject {
  type: string;
  text?: string | null;
  name: string;
  visible: boolean;
  x: number;
  y: number;
  depth: number;
  displayHeight: number;
  boundsX: number;
  boundsY: number;
  boundsWidth: number;
  boundsHeight: number;
  bodyWidth: number | null;
  bodyHeight: number | null;
  textureKey: string | null;
}

interface DiagnosticScene {
  key: string;
  camera: { height: number; worldHeight: number };
  objects: DiagnosticObject[];
  state?: { raceStarted: boolean };
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface DiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  namedObjects(sceneKey: string, objectName: string): { objects: DiagnosticObject[] };
  sceneState(
    sceneKey: string,
  ): { raceStarted: boolean | null; raceFinished: boolean | null } | null;
  selectRaceCourse(courseId: string): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expected) => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.sceneState(expected) != null;
  }, sceneKey);
}

async function readScene(page: Page, sceneKey: string): Promise<DiagnosticScene> {
  return page.evaluate((key) => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = api?.snapshot().scenes.find((candidate) => candidate.key === key);
    if (!scene) {
      throw new Error(`Missing diagnostic scene ${key}.`);
    }
    return scene;
  }, sceneKey);
}

async function sceneObjects(page: Page, sceneKey: string): Promise<DiagnosticObject[]> {
  return (await readScene(page, sceneKey)).objects;
}

function displayedHeight(scene: DiagnosticScene, name: string): number {
  const sprite = scene.objects.find((object) => object.name === name && object.visible);
  if (!sprite) throw new Error(`Missing visible sprite ${name} in ${scene.key}.`);
  return (sprite.displayHeight * scene.camera.height) / scene.camera.worldHeight;
}

async function positionPlayer(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ key, targetX, targetY }) => {
      const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!api) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      api.setArcadeSpritePosition(key, 'world-player-unicorn', targetX, targetY);
    },
    { key: sceneKey, targetX: x, targetY: y },
  );
}

async function assertSharedSpeechFrame(page: Page) {
  const scene = await readScene(page, HUB);
  const frame = scene.objects.find(
    (object) => object.name === 'dialogue-production-portrait-frame' && object.visible,
  );
  if (!frame) throw new Error('Missing actual shared dialogue frame');
  const zoom = scene.camera.height / scene.camera.worldHeight;
  const cx = GAME_WIDTH / 2;
  const cy = GAME_HEIGHT / 2;
  expect(frame.boundsWidth * zoom).toBeCloseTo(144, 0);
  expect(frame.boundsHeight * zoom).toBeCloseTo(144, 0);
  expect(cx + (frame.boundsX + frame.boundsWidth / 2 - cx) * zoom).toBeCloseTo(124, 0);
  expect(cy + (frame.boundsY + frame.boundsHeight / 2 - cy) * zoom).toBeCloseTo(550, 0);
  const control = scene.objects.find(
    (object) =>
      object.visible &&
      (object.name === 'dialogue-production-choice-1' ||
        object.name === 'dialogue-production-continue'),
  );
  if (!control) throw new Error('Missing shared dialogue action');
  expect(control.boundsHeight * zoom).toBeCloseTo(58, 0);
}

async function expectActualHubVoice(page: Page, path: string) {
  await page.waitForFunction((expected) => {
    const clips =
      (window as typeof window & { __storyRepairClips?: HTMLAudioElement[] }).__storyRepairClips ??
      [];
    return clips.some(
      (clip) => clip.src.endsWith(expected) && !clip.paused && clip.currentTime > 0,
    );
  }, path);
}

for (const viewport of [
  { name: 'landscape tablet', width: 1280, height: 800 },
  { name: 'portrait phone', width: 390, height: 844 },
]) {
  test.describe(`shared race hub speech on ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: true });
    test('Sunny choice and follow-up use the exact same screen size with actual touch and voice', async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await traceStoryRepairVoice(page);
      await page.goto('/?scene=race-hub&diagnostics=1');
      await waitForNamedObject(page, HUB, PLAYER_NAME);
      const host = RAINBOW_RUN_HUB_LAYOUT.host;
      await positionPlayer(page, HUB, host.x, host.y + 52);
      await tapWorldPoint(page, HUB, { x: host.x, y: host.y - 22 }, true);
      await waitForNamedObject(page, HUB, 'dialogue-production-portrait-resident:sunny');
      await assertSharedSpeechFrame(page);
      const hello = '/audio/voice/sunny/sunny-short-fa8937ae8d33.mp3';
      await expectActualHubVoice(page, hello);
      await page.screenshot({ path: test.info().outputPath('sunny-choice-standard.png') });
      const snapshot = await getDiagnosticSnapshot(page);
      const box = await page.locator('canvas').boundingBox();
      if (!box) throw new Error('Missing game canvas');
      // Screen-space coordinates from the canonical expanded choice layout,
      // not camera/world coordinates. Exercise the actual native touchscreen.
      await page.touchscreen.tap(
        box.x + (430 / snapshot.width) * box.width,
        box.y + (636 / snapshot.height) * box.height,
      );
      await expectStoryRepairVoiceStopped(page, hello);
      await expect
        .poll(async () =>
          (await sceneObjects(page, HUB)).some(
            (o) =>
              o.visible && o.text === 'At Sunrise Sprint, jump a little before you reach a log.',
          ),
        )
        .toBe(true);
      await assertSharedSpeechFrame(page);
      const tip = '/audio/voice/sunny/sunny-choice-follow-up-1a24d4e85142.mp3';
      await expectActualHubVoice(page, tip);
      await page.screenshot({ path: test.info().outputPath('sunny-line-standard.png') });
      await page.touchscreen.tap(
        box.x + (1080 / snapshot.width) * box.width,
        box.y + (636 / snapshot.height) * box.height,
      );
      await expectStoryRepairVoiceStopped(page, tip);
      await expect
        .poll(async () =>
          (await sceneObjects(page, HUB)).some(
            (o) => o.visible && o.name === 'dialogue-production-panel',
          ),
        )
        .toBe(false);
    });
  });
}

test('Rainbow Run has its clubhouse, promenade and individually signed race entrances', async ({
  page,
}) => {
  await page.goto('/?scene=village&diagnostics=1');
  await waitForNamedObject(page, 'SunbeamVillageScene', 'core-npc:pebble:world');
  const village = await readScene(page, 'SunbeamVillageScene');
  const residentHeight = displayedHeight(village, 'core-npc:pebble:world');
  const villagePlayer = village.objects.find(({ name }) => name === PLAYER_NAME);

  await page.goto('/?scene=race-hub&diagnostics=1');
  await waitForScene(page, 'RainbowRunEntryScene');

  await page.waitForFunction(() => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    const hub = api?.snapshot().scenes.find(({ key }) => key === 'RainbowRunEntryScene');
    return (
      hub?.objects.some(({ name }) => name === 'rainbow-run-hub:race-gate') &&
      hub.objects.some(({ name }) => name === 'r6.5-wp12-race-entry:petal-parade')
    );
  });

  const plaza = await readScene(page, HUB);
  const { objects } = plaza;
  for (const name of [
    'rainbow-run-hub:ground',
    'rainbow-run-hub:clubhouse',
    'rainbow-run-hub:promenade',
    'rainbow-run-hub:nova-gate',
    'rainbow-run-hub:race-gate',
    'core-npc:nova:race-hub',
    'rainbow-run-plaza:nova-name',
    'rainbow-run-plaza:sunny',
    'r6.5-wp12-race-entry:petal-parade',
  ]) {
    expect(objects.some((object) => object.name === name && object.visible)).toBe(true);
  }
  expect(objects.some(({ name }) => name === 'r6.5-wp12-race-entry:rainbow-cup')).toBe(false);
  expect(objects.some(({ name }) => /:(clover|breeze|daisy)$/.test(name))).toBe(false);
  expect(plaza.camera.worldHeight).toBeGreaterThan(village.camera.worldHeight);
  for (const name of [PLAYER_NAME, 'core-npc:nova:race-hub', 'rainbow-run-plaza:sunny']) {
    expect(displayedHeight(plaza, name), name).toBeCloseTo(residentHeight, 0);
  }
  const hubPlayer = objects.find(({ name }) => name === PLAYER_NAME);
  expect(hubPlayer?.bodyWidth).toBeCloseTo(villagePlayer?.bodyWidth ?? 0);
  expect(hubPlayer?.bodyHeight).toBeCloseTo(villagePlayer?.bodyHeight ?? 0);

  const { x, y } = RAINBOW_RUN_HUB_LAYOUT.host;
  await positionPlayer(page, HUB, x, y + 52);
  await interact(page, HUB, 'Sunny');
  await waitForNamedObject(page, HUB, 'dialogue-production-portrait-resident:sunny');
  await assertSharedSpeechFrame(page);
  await page.screenshot({ path: test.info().outputPath('sunny-native-shared.png') });
  const portrait = (await sceneObjects(page, HUB)).find(
    ({ name }) => name === 'dialogue-production-portrait-resident:sunny',
  );
  const sunny = objects.find(({ name }) => name === 'rainbow-run-plaza:sunny');
  expect(portrait?.textureKey).toBe(`dialogue-head:${sunny?.textureKey}`);
  await page.keyboard.press('Enter', { delay: 120 });
  await expect
    .poll(async () =>
      (await sceneObjects(page, HUB)).some(({ text }) => text?.includes('jump a little before')),
    )
    .toBe(true);
  await assertSharedSpeechFrame(page);
  await page.keyboard.press('Enter', { delay: 120 });
  const nova = RAINBOW_RUN_HUB_LAYOUT.nova;
  await positionPlayer(page, HUB, nova.x, nova.y + 60);
  await interact(page, HUB, 'Nova');
  await waitForNamedObject(page, HUB, 'dialogue-production-portrait-nova');
  await assertSharedSpeechFrame(page);
  await page.screenshot({ path: test.info().outputPath('nova-native-shared.png') });
  await page.keyboard.press('Escape', { delay: 120 });
});

test('H4.4A walks through the Meadow/Hub gateway in both directions', async ({ page }) => {
  await page.goto('/?scene=meadow&diagnostics=1');
  await waitForScene(page, 'RainbowMeadowScene');
  await waitForNamedObject(page, 'RainbowMeadowScene', 'supporting-resident:resident:clover');
  await waitForNamedObject(page, 'RainbowMeadowScene', 'supporting-resident:resident:breeze');

  // Walk through the authored north boundary. This is independent of the nearby
  // explicit Enter Race Hub prompt and is preserved by the H4.7 replacement owner.
  const gate = RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance;
  await positionPlayer(page, 'RainbowMeadowScene', gate.approach.x, gate.approach.y);
  await page.keyboard.down('ArrowUp');
  try {
    await waitForScene(page, 'RainbowRunEntryScene');
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await waitForNamedObject(page, 'RainbowRunEntryScene', PLAYER_NAME);

  const exit = RAINBOW_RUN_HUB_LAYOUT.meadowExit.walkThroughPosition;
  await expect(page.locator('.world-door-transition')).toHaveCount(0);
  await pointerWorldPoint(page, 'RainbowRunEntryScene', exit);
  await waitForScene(page, 'RainbowMeadowScene');
  await waitForNamedObject(page, 'RainbowMeadowScene', PLAYER_NAME);

  const meadow = await sceneObjects(page, 'RainbowMeadowScene');
  const player = meadow.find(({ name }) => name === PLAYER_NAME);
  expect(player?.x).toBeCloseTo(gate.approach.x, 0);
  expect(player?.y).toBeCloseTo(gate.approach.y, 0);
});

test('the Rainbow Run clubhouse has Daisy and a Cup display, and a Cup race exits by its gate', async ({
  page,
}) => {
  const save = createDefaultSave();
  save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?scene=race-hub&diagnostics=1');
  await waitForNamedObject(page, HUB, PLAYER_NAME);
  await page.keyboard.down('ArrowUp');
  try {
    await expect
      .poll(
        async () =>
          (await sceneObjects(page, HUB)).find(({ name }) => name === PLAYER_NAME)?.y ?? 1048,
      )
      .toBeLessThan(1033);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await page.keyboard.press('ArrowUp', { delay: 500 });
  await waitForNamedObject(page, HUB, 'rainbow-run-clubhouse:interior');
  await waitForNamedObject(page, HUB, 'rainbow-run-clubhouse:daisy');
  await waitForNamedObject(page, HUB, 'rainbow-run-clubhouse:trophy');
  const clubhouse = await readScene(page, HUB);
  expect(clubhouse.objects.some(({ name }) => /:(clover|breeze|sunny)$/.test(name))).toBe(false);
  expect(displayedHeight(clubhouse, 'rainbow-run-clubhouse:daisy')).toBeCloseTo(
    displayedHeight(clubhouse, PLAYER_NAME),
    0,
  );
  const daisy = RAINBOW_RUN_CLUBHOUSE.host;
  await positionPlayer(page, HUB, daisy.x, daisy.y + 60);
  await interact(page, HUB, 'Daisy');
  await waitForNamedObject(page, HUB, 'dialogue-production-portrait-resident:daisy');
  await assertSharedSpeechFrame(page);
  await page.screenshot({ path: test.info().outputPath('daisy-native-shared.png') });
  await clickNamedObject(page, HUB, 'dialogue-production-choice-2');
  await expect
    .poll(async () =>
      (await sceneObjects(page, HUB)).some(({ text }) =>
        text?.includes('once you finish your first event'),
      ),
    )
    .toBe(true);
  await page.keyboard.press('KeyE', { delay: 120 });

  const board = RAINBOW_RUN_CLUBHOUSE.records;
  const boardName = 'r6.5-wp12-race-entry:meadow-cup';
  await waitForNamedObject(page, HUB, boardName);
  await positionPlayer(page, HUB, board.x, board.y + 65);
  await page.keyboard.down('ArrowUp');
  try {
    await expect
      .poll(async () => (await sceneObjects(page, HUB)).find(({ name }) => name === PLAYER_NAME)?.y)
      .toBeLessThan(board.y - 25);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  const objectsAtBoard = await sceneObjects(page, HUB);
  const unicorn = objectsAtBoard.find(({ name }) => name === PLAYER_NAME);
  const sign = objectsAtBoard.find(({ name }) => name === boardName);
  expect(unicorn?.depth).toBeGreaterThan(sign?.depth ?? Number.POSITIVE_INFINITY);
  await interact(page, HUB, 'Rainbow Meadow Cup');
  await waitForNamedObject(page, HUB, 'r6.5-wp12-rainbow-cup-overlay');
  await clickNamedObject(page, HUB, `rainbow-cup-race:${PETAL_PARADE_RACE_ID}`);
  await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
  await waitForNamedObject(page, 'RaceScene', 'race-obstacle-jump-marker');
  const race = await sceneObjects(page, 'RaceScene');
  const depth = (name: string) => race.find((object) => object.name === name)?.depth ?? -1;
  expect(depth('nova-modern-racer')).toBeLessThan(depth('race-player-unicorn'));
  expect(depth('race-racer:racer:clover')).toBeGreaterThan(depth('race-player-unicorn'));
  expect(depth('race-racer:racer:breeze')).toBeGreaterThan(depth('race-racer:racer:clover'));
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, HUB, 'rainbow-run-hub:promenade');
  await waitForNamedObject(page, HUB, PLAYER_NAME);
  const { x, y } = RAINBOW_RUN_HUB_LAYOUT.expandedRaceEntries.petalParade;
  const player = (await sceneObjects(page, HUB)).find(({ name }) => name === PLAYER_NAME);
  expect(player?.x).toBeCloseTo(x, 0);
  expect(player?.y).toBeCloseTo(y + 76, 0);
});

test('H4.4A race exits return to the Race Hub rather than Rainbow Meadow', async ({ page }) => {
  await page.goto('/?scene=race&diagnostics=1');
  await waitForScene(page, 'RaceScene');
  // Wait for the real race HUD/input owner, not merely the scene-active flag,
  // before sending Escape (consistent with the passing ENG-WP1.2 reproduction).
  await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
  await page.keyboard.press('Escape');
  await waitForScene(page, 'RainbowRunEntryScene');

  const snapshot = await page.evaluate(() => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot();
  });
  expect(snapshot?.activeScenes).toContain('RainbowRunEntryScene');
  expect(snapshot?.activeScenes).not.toContain('RainbowMeadowScene');
});

test('PT03 legacy Brook gateway cannot chain a held Up into the Crystal Cup clubhouse', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const save = createDefaultSave();
  save.profile.name = 'Legacy gateway tester';
  save.profile.currentLocationId = CRYSTAL_BROOK_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, 'CrystalBrookScene', PLAYER_NAME);
  const gate = CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach;
  await positionPlayer(page, 'CrystalBrookScene', gate.x, gate.y);
  const hub = 'CrystalCupEntryScene';
  await page.keyboard.down('ArrowUp');
  try {
    await waitForNamedObject(page, hub, 'crystal-cup-hub:clubhouse');
    // Sample light named-object state throughout the held key and retreat,
    // not just a final screenshot that could miss a quick chained transition.
    await page.evaluate((hub) => {
      const win = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: {
          namedVisibleObjectPositions(scene: string, name: string): unknown[];
        };
        __pt03ArriveProbe?: { timer: number; stayedExterior: boolean };
      };
      const probe = { timer: 0, stayedExterior: true };
      probe.timer = window.setInterval(() => {
        const api = win.__UNICORN_VALLEY_DIAGNOSTICS__;
        if (
          api &&
          (!api.namedVisibleObjectPositions(hub, 'crystal-cup-hub:clubhouse').length ||
            api.namedVisibleObjectPositions(hub, 'crystal-cup-clubhouse:interior').length)
        ) {
          probe.stayedExterior = false;
        }
      }, 50);
      win.__pt03ArriveProbe = probe;
    }, hub);
    // Keep the SAME physical key down long enough to reach another doorway.
    await page.waitForTimeout(900);
    expect(
      (await sceneObjects(page, hub)).some(({ name }) => name === 'crystal-cup-clubhouse:interior'),
    ).toBe(false);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await page.waitForTimeout(550);
  await waitForNamedObject(page, hub, 'crystal-cup-hub:clubhouse');
  // Move away from the clubhouse threshold then deliberately walk into it
  // again. A fresh crossing, unlike inherited arrival movement, works.
  const retreat = {
    x: CRYSTAL_CUP_HUB_LAYOUT.clubhouse.returnPoint.x,
    y: CRYSTAL_CUP_HUB_LAYOUT.clubhouse.returnPoint.y + 20,
  };
  // Use actual click-to-walk on the plaza; a held Down with slow browser
  // polling can overshoot into the entirely legitimate southern Brook exit.
  const screen = await page.evaluate(
    ({ hub, retreat }) => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: {
            arcadeSpriteMotion(
              scene: string,
              name: string,
            ): {
              camera: { worldX: number; worldY: number; worldWidth: number; worldHeight: number };
            } | null;
          };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const camera = api?.arcadeSpriteMotion(hub, 'world-player-unicorn')?.camera;
      const canvas = document.querySelector<HTMLCanvasElement>('#game-container canvas');
      const bounds = canvas?.getBoundingClientRect();
      if (!camera || !bounds) throw new Error('Missing plaza camera');
      return {
        x: bounds.x + ((retreat.x - camera.worldX) / camera.worldWidth) * bounds.width,
        y: bounds.y + ((retreat.y - camera.worldY) / camera.worldHeight) * bounds.height,
      };
    },
    { hub, retreat },
  );
  await page.mouse.click(screen.x, screen.y);
  await page.waitForFunction(
    ({ hub, retreat }) => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: {
            arcadeSpriteMotion(
              scene: string,
              name: string,
            ): { x: number; y: number; speed: number } | null;
          };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const motion = api?.arcadeSpriteMotion(hub, 'world-player-unicorn');
      return (
        !!motion && Math.hypot(motion.x - retreat.x, motion.y - retreat.y) < 25 && motion.speed < 5
      );
    },
    { hub, retreat },
    { timeout: 12_000, polling: 100 },
  );
  await waitForNamedObject(page, hub, 'crystal-cup-hub:clubhouse');
  expect(
    await page.evaluate(() => {
      const probe = (
        window as typeof window & {
          __pt03ArriveProbe?: { timer: number; stayedExterior: boolean };
        }
      ).__pt03ArriveProbe;
      if (!probe) return false;
      window.clearInterval(probe.timer);
      return probe.stayedExterior;
    }),
  ).toBe(true);
  await page.keyboard.down('ArrowUp');
  try {
    await waitForNamedObject(page, hub, 'crystal-cup-clubhouse:interior');
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await waitForNamedObject(page, hub, 'crystal-cup-hub:host:resident:glint');
});

test('PT03 a released legacy gateway key allows an intentional fresh clubhouse click', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const save = createDefaultSave();
  save.profile.name = 'Fresh doorway tester';
  save.profile.currentLocationId = CRYSTAL_BROOK_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, 'CrystalBrookScene', PLAYER_NAME);
  const gate = CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach;
  await positionPlayer(page, 'CrystalBrookScene', gate.x, gate.y);
  const hub = 'CrystalCupEntryScene';
  const cdp = await page.context().newCDPSession(page);
  const key = { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 };
  const doorway = CRYSTAL_CUP_HUB_LAYOUT.clubhouse.walkThrough;
  try {
    // Native CDP key and mouse events are used here to avoid the Playwright
    // trace's multiple serialized handles and before/after snapshots between
    // key release and a new click. No movement or scene state is injected.
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
    const captured = await cdp.send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const deadline = performance.now() + 12000;
        const observe = () => {
          const motion = window.__UNICORN_VALLEY_DIAGNOSTICS__?.arcadeSpriteMotion(
            ${JSON.stringify(hub)}, 'world-player-unicorn');
          const bounds = document.querySelector('#game-container canvas')?.getBoundingClientRect();
          if (!motion || !bounds || document.querySelector('.world-door-transition')) {
            if (performance.now() >= deadline) return resolve(null);
            requestAnimationFrame(observe);
            return;
          }
          const camera = motion.camera;
          resolve({
            x: bounds.x + ((${doorway.x} - camera.worldX) / camera.worldWidth) * bounds.width,
            y: bounds.y + ((${doorway.y - 35} - camera.worldY) / camera.worldHeight) * bounds.height,
            distance: Math.hypot(motion.x - ${doorway.x}, motion.y - ${doorway.y})
          });
        };
        observe();
      })`,
      awaitPromise: true,
      returnByValue: true,
    });
    const target = captured.result.value as { x: number; y: number; distance: number } | null;
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
    expect(target).not.toBeNull();
    expect(target?.distance).toBeGreaterThan(70);
    if (!target) throw new Error('Missing fresh door position');
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: target.x,
      y: target.y,
      button: 'left',
      clickCount: 1,
    });
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: target.x,
      y: target.y,
      button: 'left',
      clickCount: 1,
    });
  } finally {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
    await cdp.detach();
  }
  await waitForNamedObject(page, hub, 'crystal-cup-clubhouse:interior');
  await waitForNamedObject(page, hub, 'crystal-cup-hub:host:resident:glint');
});

test('PT03 an occupied doorway only accepts a deliberate released-key tap', async ({ page }) => {
  test.setTimeout(60_000);
  const save = createDefaultSave();
  save.profile.name = 'Occupied doorway tester';
  save.profile.currentLocationId = CRYSTAL_BROOK_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, 'CrystalBrookScene', PLAYER_NAME);
  const gate = CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach;
  await positionPlayer(page, 'CrystalBrookScene', gate.x, gate.y);
  const hub = 'CrystalCupEntryScene';
  const doorway = CRYSTAL_CUP_HUB_LAYOUT.clubhouse.walkThrough;
  await page.keyboard.down('ArrowUp');
  try {
    await page.waitForFunction(
      ({ hub, doorway }) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: {
              arcadeSpriteMotion(scene: string, name: string): { x: number; y: number } | null;
            };
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const motion = api?.arcadeSpriteMotion(hub, 'world-player-unicorn');
        return !!motion && Math.hypot(motion.x - doorway.x, motion.y - doorway.y) <= 32;
      },
      { hub, doorway },
      { timeout: 12000, polling: 50 },
    );
    await page.waitForTimeout(700);
    await waitForNamedObject(page, hub, 'crystal-cup-hub:clubhouse');
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  // An occupied real threshold must not enter automatically just because the
  // carried key is released. Only a new explicit tap on that exact door does.
  await page.waitForTimeout(500);
  await waitForNamedObject(page, hub, 'crystal-cup-hub:clubhouse');
  const target = await page.evaluate(
    ({ hub, doorway }) => {
      const api = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: {
            arcadeSpriteMotion(
              scene: string,
              name: string,
            ): {
              x: number;
              y: number;
              speed: number;
              camera: { worldX: number; worldY: number; worldWidth: number; worldHeight: number };
            } | null;
          };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const motion = api?.arcadeSpriteMotion(hub, 'world-player-unicorn');
      const bounds = document
        .querySelector<HTMLCanvasElement>('#game-container canvas')
        ?.getBoundingClientRect();
      if (!motion || !bounds) throw new Error('Missing occupied plaza player');
      const camera = motion.camera;
      return {
        distance: Math.hypot(motion.x - doorway.x, motion.y - doorway.y),
        speed: motion.speed,
        x: bounds.x + ((doorway.x - camera.worldX) / camera.worldWidth) * bounds.width,
        y: bounds.y + ((doorway.y - 60 - camera.worldY) / camera.worldHeight) * bounds.height,
      };
    },
    { hub, doorway },
  );
  expect(target.distance).toBeLessThanOrEqual(34);
  expect(target.speed).toBeLessThan(5);
  await page.mouse.click(target.x, target.y);
  await waitForNamedObject(page, hub, 'crystal-cup-clubhouse:interior');
  await waitForNamedObject(page, hub, 'crystal-cup-hub:host:resident:glint');
});

test('Crystal Cup Raceway explains a locked course and resumes at the saved hub', async ({
  page,
}) => {
  const save = createDefaultSave();
  save.profile.name = 'Hub tester';
  save.profile.currentLocationId = CRYSTAL_BROOK_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, 'CrystalBrookScene', PLAYER_NAME);
  const gate = CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach;
  await positionPlayer(page, 'CrystalBrookScene', gate.x, gate.y);
  const hub = 'CrystalCupEntryScene';
  await page.keyboard.down('ArrowUp');
  try {
    await page.waitForFunction(
      () => {
        const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
          .__UNICORN_VALLEY_DIAGNOSTICS__;
        return api?.snapshot().activeScenes.includes('CrystalCupEntryScene');
      },
      undefined,
      { timeout: 8_000 },
    );
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await waitForNamedObject(page, hub, PLAYER_NAME);
  const start = CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach;
  await positionPlayer(page, hub, start.x, start.y);
  await expectInteractionAction(page, hub, 'Check unlock');
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForNamedObject(page, hub, 'world-feedback-guidance-text');
  const feedback = (await sceneObjects(page, hub)).find(
    ({ name }) => name === 'world-feedback-guidance-text',
  );
  expect(feedback).toMatchObject({
    text: 'Talk to Nova left of the clubhouse at Rainbow Run Race Hub to start your first race.',
  });

  await page.reload();
  await waitForScene(page, 'TitleScene');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForScene(page, hub);
  await waitForNamedObject(page, hub, PLAYER_NAME);
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForScene(page, 'CrystalBrookScene');
  await waitForNamedObject(page, 'CrystalBrookScene', PLAYER_NAME);
  const player = (await sceneObjects(page, 'CrystalBrookScene')).find(
    ({ name }) => name === PLAYER_NAME,
  );
  expect(player?.x).toBeCloseTo(CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach.x, 0);
  expect(player?.y).toBeCloseTo(CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach.y, 0);
});

test('an eligible Crystal Cup save can exit, finish and return from Crystal Cascade', async ({
  page,
}) => {
  test.setTimeout(75_000);
  const save = createDefaultSave();
  save.profile.name = 'Returning racer';
  save.profile.currentLocationId = CRYSTAL_CUP_HUB_LOCATION_ID;
  save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = { bestTimeMs: 15_420, ribbonIds: [] };
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  const hub = 'CrystalCupEntryScene';
  await waitForScene(page, hub);
  await waitForNamedObject(page, hub, PLAYER_NAME);
  const start = CRYSTAL_CUP_HUB_LAYOUT.raceGate.approach;
  await positionPlayer(page, hub, start.x, start.y);
  await page.keyboard.press('KeyE', { delay: 120 });
  const race = await waitForReadySceneSnapshot(page, 'RaceScene', 'race-assistance-control');
  const labels = race.objects.filter(({ visible }) => visible).map(({ text }) => text);
  expect(labels.filter((text) => text?.includes('Crystal Cascade'))).toEqual([
    'Rainbow Run • Crystal Cascade',
  ]);
  expect(labels.filter((text) => text?.endsWith('START'))).toEqual(['START']);
  expect(labels.filter((text) => text?.match(/FINISH!?$/))).toEqual(['FINISH!']);
  expect(labels.some((text) => text?.includes('PRISM CURRENT'))).toBe(true);
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForScene(page, hub);
  await waitForNamedObject(page, hub, PLAYER_NAME);
  await positionPlayer(page, hub, start.x, start.y);
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForScene(page, 'RaceScene');
  await page.waitForFunction(() => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().scenes.find(({ key }) => key === 'RaceScene')?.state?.raceStarted;
  });

  await page.keyboard.down('ArrowRight');
  try {
    await waitForNamedObject(page, 'RaceScene', 'race-finish-exit-zone');
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  const result = await page.evaluate(
    ({ key, raceId, ribbonId }) => {
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
      return {
        finish: saved.activities?.racesById[raceId]?.bestTimeMs,
        ribbon: saved.inventory?.itemQuantities[ribbonId],
      };
    },
    {
      key: SAVE_STORAGE_KEY,
      raceId: CRYSTAL_CASCADE_RACE_ID,
      ribbonId: CRYSTAL_CASCADE_FINISHER_RIBBON_ITEM_ID,
    },
  );
  expect(result.finish).toBeGreaterThan(0);
  expect(result.ribbon).toBe(1);
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForScene(page, hub);
});

const MEADOW = 'RainbowMeadowScene';
const HUB = 'RainbowRunEntryScene';
const TUTORIAL = 'NovaTutorialRaceScene';

async function readSave(page: Page): Promise<SaveGame> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) throw new Error('Adventure progress was not saved.');
    return JSON.parse(raw);
  }, SAVE_STORAGE_KEY);
}

async function continueInMeadow(page: Page, picnicReady: boolean): Promise<void> {
  const save = createDefaultSave();
  save.profile.name = 'Meadow racer';
  save.profile.currentLocationId = RAINBOW_MEADOW_LOCATION_ID;
  if (picnicReady) {
    save.world.flags[PICNIC_READY_FLAG] = true;
    save.world.flags[PICNIC_SUNSHINE_FLAG] = true;
    save.quests.byQuestId[MAPLE_CAKE_QUEST_ID] = {
      status: 'completed',
      currentStepId: null,
      completedAt: save.lastSavedAt,
    };
  }
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, MEADOW, PLAYER_NAME);
}

async function walkFromMeadowApproachToHub(page: Page): Promise<void> {
  await page.keyboard.down('ArrowUp');
  try {
    await waitForNamedObject(page, HUB, PLAYER_NAME);
  } finally {
    await page.keyboard.up('ArrowUp');
  }
}

async function enterHubFromMeadow(page: Page, picnicReady: boolean): Promise<void> {
  await continueInMeadow(page, picnicReady);
  const entrance = RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance.approach;
  await positionPlayer(page, MEADOW, entrance.x, entrance.y);
  await walkFromMeadowApproachToHub(page);
  await waitForNamedObject(page, HUB, PLAYER_NAME);
}

async function interact(page: Page, scene: string, target: string, action?: string): Promise<void> {
  // Read both observable labels from the same snapshot before sending input.
  await expect
    .poll(async () => {
      const objects = await sceneObjects(page, scene);
      return {
        target: objects.find(({ name, visible }) => name === 'exploration-tablet-hint' && visible)
          ?.text,
        action: action
          ? objects.find(
              ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
            )?.text
          : undefined,
      };
    })
    .toEqual({ target, action });
  // The world guards against click-through immediately after a modal closes.
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyE', { delay: 120 });
}

async function talkToNova(page: Page, scene: string, lines: number): Promise<void> {
  await interact(page, scene, 'Nova');
  await waitForNamedObject(page, scene, 'dialogue-production-panel');
  for (let line = 0; line < lines; line += 1) {
    await page.keyboard.press('KeyE', { delay: 120 });
  }
  await waitForNamedObject(page, scene, 'nova-race-decision-yes');
}

async function expectInteractionAction(page: Page, scene: string, label: string): Promise<void> {
  await expect
    .poll(async () => {
      return (await sceneObjects(page, scene)).find(
        ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
      )?.text;
    })
    .toBe(label);
}

async function expectNovaGateClue(page: Page, text: string): Promise<void> {
  const gate = RAINBOW_RUN_HUB_LAYOUT.tutorialGate.approach;
  await positionPlayer(page, HUB, gate.x, gate.y);
  await interact(page, HUB, 'Nova’s First Run', 'Check unlock');
  await expect
    .poll(
      async () =>
        (await sceneObjects(page, HUB)).find(
          ({ name, visible }) => name === 'world-feedback-guidance-text' && visible,
        )?.text,
    )
    .toContain(text);
}

async function waitForRaceState(
  page: Page,
  scene: string,
  state: 'raceStarted' | 'raceFinished',
): Promise<void> {
  // Full scene snapshots traverse every rendered object and its bounds. Poll only
  // the existing lightweight state contract while the real race is running.
  await page.waitForFunction(
    ({ key, field }) => {
      const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.sceneState(key)?.[field] === true;
    },
    { key: scene, field: state },
    { polling: 150 },
  );
}

async function runToFinish(page: Page, scene: string, finishMarker: string): Promise<void> {
  await waitForRaceState(page, scene, 'raceStarted');
  await page.keyboard.down('ArrowRight');
  try {
    await waitForRaceState(page, scene, 'raceFinished');
    await waitForNamedObject(page, scene, finishMarker, { polling: 150 });
  } finally {
    await page.keyboard.up('ArrowRight');
  }
}

test('a fresh racing save unlocks Sunrise Sprint through Nova and resumes at Rainbow Run', async ({
  page,
}) => {
  // Keep the combined actual racing allowance at 90s (45s per race).
  // Bound setup, hand-in, return and cold Continue independently of racing.
  test.setTimeout(190_000);
  const { nova, tutorialGate, expandedRaceEntries } = RAINBOW_RUN_HUB_LAYOUT;
  // Observe native sound output from the real tutorial route (not direct cue injection).
  await page.addInitScript(() => {
    const tones: { frequency: number; running: boolean }[] = [];
    const played: { name: string; volume: number }[] = [];
    const nativeOsc = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const osc = nativeOsc.call(this);
      const start = osc.start;
      osc.start = (when = 0) => {
        tones.push({ frequency: osc.frequency.value, running: this.state === 'running' });
        return start.call(osc, when);
      };
      return osc;
    };
    const NativeAudio = window.Audio;
    window.Audio = new Proxy(NativeAudio, {
      construct(target, args) {
        const element = Reflect.construct(target, args) as HTMLAudioElement;
        if (
          element.src.includes('/audio/sfx/world/race-') ||
          element.src.includes('/audio/music/rainbow-run/')
        ) {
          element.addEventListener('playing', () =>
            played.push({
              name: decodeURIComponent(element.src.split('/').at(-1) ?? ''),
              volume: element.volume,
            }),
          );
        }
        return element;
      },
    });
    Object.assign(window, { novaSoundProbe: { tones, played } });
  });
  await test.step(
    'Discover the locked gates and start Nova’s First Run',
    async () => {
      await enterHubFromMeadow(page, false);
      await expectNovaGateClue(page, 'Talk to Nova left of the clubhouse');

      const petal = expandedRaceEntries.petalParade;
      await positionPlayer(page, HUB, petal.x, petal.y);
      await interact(page, HUB, 'Petal Parade', 'Check unlock');
      await expect
        .poll(
          async () =>
            (await sceneObjects(page, HUB)).find(
              ({ name, visible }) => name === 'world-feedback-guidance-text' && visible,
            )?.text,
        )
        .toContain('Talk to Nova');

      await positionPlayer(page, HUB, nova.x - 100, nova.y);
      await talkToNova(page, HUB, 3);
      await page.keyboard.press('Escape');
      await positionPlayer(page, HUB, tutorialGate.approach.x, tutorialGate.approach.y);
      await interact(page, HUB, 'Nova’s First Run', 'Start race');
      await waitForNamedObject(page, TUTORIAL, 'race-assistance-control', { polling: 150 });
    },
    { timeout: 30_000 },
  );

  await test.step(
    'Complete Nova’s First Run and verify the result',
    async () => {
      await waitForRaceState(page, TUTORIAL, 'raceStarted');
      await page.keyboard.down('ArrowRight');
      try {
        await page.keyboard.press('Space', { delay: 120 });
        await waitForRaceState(page, TUTORIAL, 'raceFinished');
        await waitForNamedObject(page, TUTORIAL, 'race-return-to-nova-touch-zone', {
          polling: 150,
        });
      } finally {
        await page.keyboard.up('ArrowRight');
      }
      const sound = () =>
        page.evaluate(() => {
          const w = window as unknown as {
            novaSoundProbe: {
              tones: { frequency: number; running: boolean }[];
              played: { name: string; volume: number }[];
            };
            __UNICORN_VALLEY_DIAGNOSTICS__: {
              sceneState(key: string): { racePlayerFinishPlace: number | null };
            };
          };
          return {
            ...w.novaSoundProbe,
            place:
              w.__UNICORN_VALLEY_DIAGNOSTICS__.sceneState('NovaTutorialRaceScene')
                .racePlayerFinishPlace,
          };
        });
      await expect
        .poll(async () => {
          const data = await sound();
          const frequencies = data.tones
            .filter((tone) => tone.running)
            .map((tone) => tone.frequency);
          const effects = data.played.filter((clip) => clip.volume > 0);
          return {
            countdown: frequencies.filter((f) => Math.abs(f - 740) < 0.01).length,
            go: frequencies.filter((f) => Math.abs(f - 1040) < 0.01).length,
            jump: effects.filter((clip) => clip.name === 'race-jump.mp3').length,
            impact: effects.filter((clip) => clip.name === 'race-impact.mp3').length,
            boost: effects.filter((clip) => clip.name === 'race-boost.mp3').length,
            correctFinish:
              effects.filter((clip) => clip.name === 'race-finish.mp3').length ===
                (data.place === 1 ? 0 : 1) &&
              frequencies.filter((f) => Math.abs(f - 1174.66) < 0.01).length ===
                (data.place === 1 ? 1 : 0),
            rankKnown: data.place !== null && data.place >= 1,
            music: effects.some((clip) => clip.name === '08 - Speedy Sprints.mp3'),
          };
        })
        .toEqual(
          expect.objectContaining({
            countdown: 3,
            go: 1,
            jump: 1,
            impact: 1,
            boost: 1,
            rankKnown: true,
            correctFinish: true,
            music: true,
          }),
        );
      const tutorialSave = await readSave(page);
      expect(tutorialSave.activities.racesById[NOVA_TUTORIAL_RACE_ID]?.bestTimeMs).toBeGreaterThan(
        0,
      );
      expect(tutorialSave.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG]).not.toBe(true);
      await page.keyboard.press('Space', { delay: 120 });
      expect(await sceneObjects(page, TUTORIAL)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'race-return-to-nova-touch-zone', visible: true }),
        ]),
      );
    },
    { timeout: 45_000 },
  );

  await test.step(
    'Return to Nova, hand in the quest and start Sunrise Sprint',
    async () => {
      await page.keyboard.press('Escape', { delay: 120 });
      await waitForNamedObject(page, HUB, 'core-npc:nova:race-hub', { polling: 150 });
      const returned = (await sceneObjects(page, HUB)).find(({ name }) => name === PLAYER_NAME);
      expect(returned?.x).toBeCloseTo(tutorialGate.approach.x, 0);
      expect(returned?.y).toBeCloseTo(tutorialGate.approach.y + 76, 0);
      await positionPlayer(page, HUB, nova.x - 100, nova.y);
      await talkToNova(page, HUB, 2);
      const handInSave = await readSave(page);
      expect(handInSave.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]?.status).toBe('completed');
      expect(handInSave.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG]).toBe(true);
      // Simulate a previously selected course to verify that Nova's prompt picks Sunrise Sprint.
      await page.evaluate((courseId) => {
        const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
          .__UNICORN_VALLEY_DIAGNOSTICS__;
        api?.selectRaceCourse(courseId);
      }, PETAL_PARADE_RACE_ID);
      expect(await sceneObjects(page, HUB)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'nova-race-decision', x: 640, y: 360 }),
          expect.objectContaining({ text: 'Start Sunrise Sprint?', visible: true }),
        ]),
      );
      await clickNamedObject(page, HUB, 'nova-race-decision-yes');
      await waitForNamedObject(page, 'RaceScene', 'race-assistance-control');
      expect(await sceneObjects(page, 'RaceScene')).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ text: expect.stringContaining('Sunrise Sprint') }),
        ]),
      );
    },
    { timeout: 25_000 },
  );

  const sunriseTime = await test.step(
    'Complete Sunrise Sprint and verify the persisted result',
    async () => {
      await runToFinish(page, 'RaceScene', 'race-finish-exit-zone');
      const raceSave = await readSave(page);
      const sunriseTime = raceSave.activities.racesById[SUNRISE_SPRINT_RACE_ID]?.bestTimeMs;
      expect(sunriseTime).toBeGreaterThan(0);
      expect(raceSave.activities.racesById[PETAL_PARADE_RACE_ID]).toBeUndefined();

      return sunriseTime;
    },
    { timeout: 45_000 },
  );

  await test.step(
    'Return from Sunrise Sprint to Rainbow Run',
    async () => {
      await page.keyboard.press('Escape', { delay: 120 });
      await waitForNamedObject(page, HUB, PLAYER_NAME, { polling: 150 });
    },
    { timeout: 15_000 },
  );

  await test.step(
    'Reload the actual racing save and continue to Rainbow Run',
    async () => {
      await page.reload();
      await waitForNamedObject(page, 'TitleScene', 'title-menu-continue', { polling: 150 });
      await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
      await waitForNamedObject(page, HUB, PLAYER_NAME, { polling: 150 });
      const continuedSave = await readSave(page);
      expect(continuedSave.profile.currentLocationId).toBe(RAINBOW_RUN_HUB_LOCATION_ID);
      expect(continuedSave.activities.racesById[SUNRISE_SPRINT_RACE_ID]?.bestTimeMs).toBe(
        sunriseTime,
      );
    },
    { timeout: 25_000 },
  );
});

async function expectDialogue(page: Page, scene: string, text: string): Promise<void> {
  await expect
    .poll(
      async () =>
        (await sceneObjects(page, scene)).find(
          ({ name, visible }) => name === 'dialogue-production-body' && visible,
        )?.text,
    )
    .toContain(text);
}

test('Nova’s gate and Sunny point returning players to Picnic Hill', async ({ page }) => {
  await traceStoryRepairVoice(page);
  await enterHubFromMeadow(page, true);
  await expectNovaGateClue(page, 'Picnic Hill in Rainbow Meadow');
  expect(
    (await sceneObjects(page, HUB)).some(({ name }) => name === 'core-npc:nova:race-hub'),
  ).toBe(false);
  const host = RAINBOW_RUN_HUB_LAYOUT.host;
  await positionPlayer(page, HUB, host.x, host.y);
  await interact(page, HUB, 'Sunny', 'Talk');
  await expectDialogue(page, HUB, 'Ask her to meet you here');
  const hostPath = await expectStoryRepairVoice(
    page,
    'resident:sunny',
    NOVA_STORY_COPY.picnicHostHint,
  );
  await page.keyboard.press('KeyE', { delay: 120 });
  await expectStoryRepairVoiceStopped(page, hostPath);
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, MEADOW, 'core-npc:nova:picnic');
});

test('Nova walks out of the picnic on invitation, persists the handoff and returns from her tutorial to the hub', async ({
  page,
}) => {
  test.setTimeout(110_000);
  await traceStoryRepairVoice(page);
  await continueInMeadow(page, true);
  await waitForNamedObject(page, MEADOW, 'core-npc:nova:picnic');
  const { x, y } = RAINBOW_MEADOW_LAYOUT.picnicHill.nova;
  const picnic = () =>
    sceneObjects(page, MEADOW).then((objects) =>
      objects.find(({ name }) => name === 'core-npc:nova:picnic'),
    );
  expect((await picnic())?.y).toBeCloseTo(y + 4, 0);
  await page.waitForTimeout(600);
  expect((await picnic())?.y).toBeCloseTo(y + 4, 0);
  await positionPlayer(page, MEADOW, x + 100, y - 70);
  await interact(page, MEADOW, 'Nova');
  await expectDialogue(page, MEADOW, 'lovely picnic');
  const choicePath = await expectStoryRepairVoice(
    page,
    'character:nova',
    NOVA_STORY_COPY.picnicPrompt,
    'choice',
  );
  await page.keyboard.press('2', { delay: 120 });
  await expectStoryRepairVoiceStopped(page, choicePath);
  await expectDialogue(page, MEADOW, 'No rush');
  const noPath = await expectStoryRepairVoice(
    page,
    'character:nova',
    NOVA_STORY_COPY.picnicNo,
    'choice-follow-up',
  );
  await page.keyboard.press('KeyE', { delay: 120 });
  await expectStoryRepairVoiceStopped(page, noPath);
  expect((await readSave(page)).world.flags[NOVA_RACE_HUB_COMMITTED_FLAG]).not.toBe(true);
  expect((await picnic())?.visible).toBe(true);
  await interact(page, MEADOW, 'Nova');
  await clickNamedObject(page, MEADOW, 'dialogue-production-choice-1');
  await expectDialogue(page, MEADOW, 'Follow whenever');
  const yesPath = await expectStoryRepairVoice(
    page,
    'character:nova',
    NOVA_STORY_COPY.picnicYes,
    'choice-follow-up',
  );
  await page.keyboard.press('KeyE', { delay: 120 });
  await expectStoryRepairVoiceStopped(page, yesPath);
  const departure = 'core-npc:nova:departing';
  await waitForNamedObject(page, MEADOW, departure);
  const moving = () =>
    sceneObjects(page, MEADOW).then((objects) => objects.find(({ name }) => name === departure));
  const initialX = (await moving())?.x ?? x;
  await expect
    .poll(async () => Math.abs(((await moving())?.x ?? initialX) - initialX))
    .toBeGreaterThan(10);
  expect((await readSave(page)).world.flags[NOVA_RACE_HUB_COMMITTED_FLAG]).toBe(true);
  expect(await picnic()).toBeUndefined();
  expect((await readSave(page)).quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]?.status).not.toBe(
    'active',
  );

  // Cold Continue midway through the authored walk must retain the destination and one Nova.
  await page.reload();
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, MEADOW, PLAYER_NAME);
  expect(await picnic()).toBeUndefined();
  const entrance = RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance.approach;
  await positionPlayer(page, MEADOW, entrance.x, entrance.y);
  await walkFromMeadowApproachToHub(page);
  await waitForNamedObject(page, HUB, 'core-npc:nova:race-hub');
  const nova = RAINBOW_RUN_HUB_LAYOUT.nova;
  expect(
    (await sceneObjects(page, HUB)).filter(({ name }) => name === 'core-npc:nova:race-hub'),
  ).toHaveLength(1);
  await positionPlayer(page, HUB, nova.x - 100, nova.y);
  await talkToNova(page, HUB, 3);
  await page.keyboard.press('Enter', { delay: 120 });
  await waitForNamedObject(page, TUTORIAL, 'race-assistance-control');
  await runToFinish(page, TUTORIAL, 'race-return-to-nova-touch-zone');
  await clickNamedObject(page, TUTORIAL, 'race-return-to-nova-touch-zone');
  await waitForNamedObject(page, HUB, 'core-npc:nova:race-hub');
  const returned = await readSave(page);
  expect(returned.profile.currentLocationId).toBe(RAINBOW_RUN_HUB_LOCATION_ID);
  expect(returned.activities.racesById[NOVA_TUTORIAL_RACE_ID]?.bestTimeMs).toBeGreaterThan(0);
  await positionPlayer(page, HUB, nova.x - 100, nova.y);
  await talkToNova(page, HUB, 2);
  expect((await readSave(page)).world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG]).toBe(true);
  await clickNamedObject(page, HUB, 'nova-race-decision-no');
  await expect
    .poll(async () =>
      (await sceneObjects(page, HUB)).some(({ name }) => name === 'nova-race-decision'),
    )
    .toBe(false);
});

test('Clover’s real route card unlocks the untimed route and exactly one pennant, then Nova offers onward racing guidance', async ({
  page,
}) => {
  test.setTimeout(130_000);
  await traceStoryRepairVoice(page);
  const save = createDefaultSave();
  save.profile.name = 'Returning racer';
  save.profile.currentLocationId = RAINBOW_MEADOW_LOCATION_ID;
  save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
  save.relationships.byCharacterId['character:nova'] = {
    friendshipPoints: 5,
    flags: [NOVA_COTTAGE_VISIT_SEEN_FLAG],
  };
  save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID] = {
    status: 'completed',
    currentStepId: null,
    completedAt: save.lastSavedAt,
  };
  save.activities.racesById[SUNRISE_SPRINT_RACE_ID] = { bestTimeMs: 15420, ribbonIds: [] };
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, MEADOW, PLAYER_NAME);
  await positionPlayer(page, MEADOW, 2200, 870);
  await interact(page, MEADOW, 'Clover’s no-finish-line route card', 'Read');
  const checkStep = (index: number) =>
    expect
      .poll(
        async () =>
          (await readSave(page)).quests.byQuestId[NOVA_NO_FINISH_LINE_QUEST_ID]?.currentStepId,
      )
      .toBe(getQuestStepId(NOVA_NO_FINISH_LINE_QUEST_ID, index));
  await checkStep(0);
  const entrance = RAINBOW_MEADOW_LAYOUT.hubFeatures.rainbowRunEntrance.approach;
  const nova = RAINBOW_RUN_HUB_LAYOUT.nova;
  const goToNova = async () => {
    await positionPlayer(page, MEADOW, entrance.x, entrance.y);
    await walkFromMeadowApproachToHub(page);
    await waitForNamedObject(page, HUB, 'core-npc:nova:race-hub');
    await positionPlayer(page, HUB, nova.x - 100, nova.y);
    await interact(page, HUB, 'Nova');
  };
  await goToNova();
  await expectDialogue(page, HUB, 'Clover’s map');
  const cloverStart = await expectStoryRepairVoice(
    page,
    'character:nova',
    NOVA_STORY_COPY.clover[0],
  );
  await page.keyboard.press('KeyE', { delay: 120 });
  await expectStoryRepairVoiceStopped(page, cloverStart);
  await checkStep(1);
  expect((await sceneObjects(page, HUB)).some(({ name }) => name === 'nova-race-decision')).toBe(
    false,
  );
  await page.keyboard.press('Escape', { delay: 120 });
  await waitForNamedObject(page, MEADOW, PLAYER_NAME);
  const route = [
    { position: { x: 1770, y: 770 }, label: 'First untimed route flag', action: 'Loop around' },
    {
      position: RAINBOW_MEADOW_LAYOUT.picnicHill.noFinishLineLandmark,
      label: 'Second untimed route flag',
      action: 'Climb slowly',
    },
    {
      position: { x: 1580, y: 565 },
      label: 'Final untimed route flag',
      action: 'Follow the curve',
    },
  ];
  for (let i = 0; i < route.length; i++) {
    const { position, label, action } = route[i];
    await positionPlayer(page, MEADOW, position.x, position.y);
    await interact(page, MEADOW, label, action);
    await checkStep(i + 2);
  }
  await goToNova();
  await expectDialogue(page, HUB, 'Friendship Route Pennant');
  const cloverEnd = await expectStoryRepairVoice(page, 'character:nova', NOVA_STORY_COPY.clover[4]);
  await page.keyboard.press('KeyE', { delay: 120 });
  await expectStoryRepairVoiceStopped(page, cloverEnd);
  const complete = await readSave(page);
  expect(complete.quests.byQuestId[NOVA_NO_FINISH_LINE_QUEST_ID]?.status).toBe('completed');
  expect(complete.world.flags[NOVA_NO_FINISH_LINE_COMPLETE_FLAG]).toBe(true);
  expect(complete.inventory.itemQuantities[FRIENDSHIP_ROUTE_PENNANT_ITEM_ID]).toBe(1);
  await interact(page, HUB, 'Nova');
  await expectDialogue(page, HUB, 'Crystal Cascade is open');
  const sunrisePath = await expectStoryRepairVoice(
    page,
    'character:nova',
    NOVA_STORY_COPY.sunriseComplete,
  );
  await page.keyboard.press('KeyE', { delay: 120 });
  await expectStoryRepairVoiceStopped(page, sunrisePath);
  expect((await sceneObjects(page, HUB)).some(({ name }) => name === 'nova-race-decision')).toBe(
    false,
  );
  expect((await readSave(page)).inventory.itemQuantities[FRIENDSHIP_ROUTE_PENNANT_ITEM_ID]).toBe(1);
});

test('PT03 a fresh inward key works at the occupied clubhouse wall without backing out', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const save = createDefaultSave();
  save.profile.name = 'First contact tester';
  save.profile.currentLocationId = CRYSTAL_BROOK_LOCATION_ID;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await waitForNamedObject(page, 'TitleScene', 'title-menu-continue');
  await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
  await waitForNamedObject(page, 'CrystalBrookScene', PLAYER_NAME);
  const gate = CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.approach;
  await positionPlayer(page, 'CrystalBrookScene', gate.x, gate.y);
  const hub = 'CrystalCupEntryScene';
  const doorway = CRYSTAL_CUP_HUB_LAYOUT.clubhouse.walkThrough;
  const cdp = await page.context().newCDPSession(page);
  const key = { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 };
  try {
    // The inherited key moves normally into the plaza but cannot activate
    // its adjacent clubhouse. Keep holding until the actual wall stops us.
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
    await page.waitForFunction(
      ({ hub, doorway }) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: {
              arcadeSpriteMotion(
                scene: string,
                name: string,
              ): {
                x: number;
                y: number;
                speed: number;
              } | null;
            };
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const motion = api?.arcadeSpriteMotion(hub, 'world-player-unicorn');
        return !!motion && Math.hypot(motion.x - doorway.x, motion.y - doorway.y) <= 34;
      },
      { hub, doorway },
      { timeout: 12000, polling: 50 },
    );
    await page.waitForTimeout(600);
    await waitForNamedObject(page, hub, 'crystal-cup-hub:clubhouse');
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
    // No backwards movement or idle radial re-arming. A new Up press at
    // the same real face is sufficient, even before residual velocity settles.
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
    await waitForNamedObject(page, hub, 'crystal-cup-clubhouse:interior');
  } finally {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
    await cdp.detach();
  }
  await waitForNamedObject(page, hub, 'crystal-cup-hub:host:resident:glint');
  await expect(page.locator('.world-door-transition')).toHaveCount(0);
});
