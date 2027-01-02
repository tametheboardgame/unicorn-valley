import { expect, type Page, test } from '@playwright/test';
import { dialogueRegistry } from '../../src/content/registries';
import { VOICE_BINDINGS } from '../../src/content/voiceBindings';
import {
  PEBBLE_COLLECTION_INTRO,
  RIPPLE_SHELL_INTRO,
  TANSY_MAP_HINTS,
} from '../../src/game/story/SidequestGuidance';
import { SKIPPER_WIND_LINES } from '../../src/game/story/SkipperWindStory';
import { CRYSTAL_BROOK_RIPPLE_OVERLOOK } from '../../src/game/world/CrystalBrookMap';
import { RAINBOW_RUN_HUB_LAYOUT } from '../../src/game/world/RainbowRunHubMap';
import { SUNBEAM_VILLAGE_LAYOUT } from '../../src/game/world/SunbeamVillageLayout';
import { SUNBEAM_VILLAGE_MAP } from '../../src/game/world/SunbeamVillageMap';
import { AUDIO_CATALOGUE } from '../../src/generated/audioCatalogue';

import { repairedVoicePath } from '../support/storyRepairVoice';

const PLAYER_NAME = 'world-player-unicorn';
const PIP_APPROACH = { x: 1110, y: 825 } as const;
const WILLOW_APPROACH = { x: 620, y: 1345 } as const;
const MARIGOLD_APPROACH = { x: 1700, y: 1240 } as const;
const RETIRED_CONVERSATION_SCENES = [
  'WillowStoryScene',
  'MarigoldPicnicScene',
  'NovaStoryScene',
  'LumiStoryScene',
  'PebbleStoryScene',
  'RippleStoryScene',
  'PipEggStoryScene',
] as const;

interface DiagnosticObject {
  name: string;
  text: string | null;
  textureKey: string | null;
  alpha: number;
  visible: boolean;
  interactive: boolean;
  x: number;
  y: number;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface DiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  namedVisibleObjectPositions(sceneKey: string, objectName: string): { x: number; y: number }[];
  namedObjects(sceneKey: string, objectName: string): { objects: DiagnosticObject[] };
  startScene(sceneKey: string, data?: object): Promise<void>;
  arcadeSpriteMotion(sceneKey: string, objectName: string): { x: number; y: number } | null;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

interface QuestVoiceFixture {
  items?: Record<string, number>;
  returnQuest?: string;
  completeQuest?: string;
  worldFlags?: Record<string, boolean>;
  firstRaceWon?: boolean;
  discoveryIds?: string[];
  relationships?: Record<string, { friendshipPoints: number; flags: string[] }>;
}

async function seedPipReady(
  page: Page,
  reducedMotion = false,
  fixture: QuestVoiceFixture = {},
): Promise<void> {
  await page.addInitScript(
    ({ useReducedMotion, state }) => {
      localStorage.clear();
      const timestamp = new Date().toISOString();
      const save = {
        schemaVersion: 2,
        createdAt: timestamp,
        lastSavedAt: timestamp,
        profile: {
          name: null,
          appearance: {},
          currentLocationId: 'location:moonflower-glade',
          unlockedAbilityIds: [],
        },
        inventory: {
          itemQuantities: state.items ?? {},
          ownedCosmeticIds: [],
          ownedDecorationIds: [],
          specialItemIds: [],
        },
        relationships: { byCharacterId: state.relationships ?? {} },
        quests: {
          byQuestId: {
            ...(state.returnQuest
              ? {
                  [state.returnQuest]: {
                    status: 'active',
                    currentStepId: `quest-step:${state.returnQuest.slice('quest:'.length)}:2`,
                    completedAt: null,
                  },
                }
              : {}),
            ...(state.completeQuest
              ? {
                  [state.completeQuest]: {
                    status: 'completed',
                    currentStepId: null,
                    completedAt: timestamp,
                  },
                }
              : {}),
          },
        },
        world: {
          flags: {
            'flag:pip-intro-appeared': true,
            'flag:pip-welcome-complete': true,
            'flag:nova-first-race-won': state.firstRaceWon ?? false,
            ...state.worldFlags,
          },
          discoveredZoneIds: [],
          changedObjectIds: [],
          uniqueDiscoveryIds: state.discoveryIds ?? [],
        },
        home: {
          ownedFurnitureIds: [],
          furnitureBySlot: {},
          gardenFlags: {},
        },
        activities: {
          racesById: {},
          miniGameRecords: {},
        },
        collections: {
          discoveryIds: state.discoveryIds ?? [],
          memoryIds: [],
        },
      };
      const serialisedSave = JSON.stringify(save);
      localStorage.setItem('unicorn-valley.save', serialisedSave);
      localStorage.setItem('unicorn-valley.save.schema.2', serialisedSave);
      if (useReducedMotion) {
        localStorage.setItem(
          'unicorn-valley:accessibility-settings:v1',
          JSON.stringify({ reducedMotion: true, highVisibilityInteractions: false }),
        );
      }
    },
    { useReducedMotion: reducedMotion, state: fixture },
  );
}

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
}

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

async function sceneSnapshot(page: Page, sceneKey: string): Promise<DiagnosticScene> {
  const scene = (await snapshot(page)).scenes.find(({ key }) => key === sceneKey);
  if (!scene) {
    throw new Error(`Missing diagnostic scene ${sceneKey}.`);
  }
  return scene;
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.snapshot().activeScenes.includes(expectedScene) === true;
  }, sceneKey);
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate(async (key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    await diagnostics.startScene(key);
  }, sceneKey);
  await waitForScene(page, sceneKey);
}

async function positionPlayer(page: Page, sceneKey: string, x: number, y: number): Promise<void> {
  await page.waitForFunction(
    ({ key, playerName, targetX, targetY }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      // Check that the player is ready and position it in the same browser task.
      if (!diagnostics?.arcadeSpriteMotion(key, playerName)) return false;
      diagnostics.setArcadeSpritePosition(key, playerName, targetX, targetY);
      return true;
    },
    { key: sceneKey, playerName: PLAYER_NAME, targetX: x, targetY: y },
    { timeout: 12_000 },
  );
}

function namedObject(scene: DiagnosticScene, name: string): DiagnosticObject {
  const matches = scene.objects.filter((candidate) => candidate.name === name);
  const object = matches.find((candidate) => candidate.visible) ?? matches.at(-1);
  if (!object) {
    throw new Error(`Missing diagnostic object: ${name}`);
  }
  return object;
}

function hasVisibleNamedObject(scene: DiagnosticScene, name: string): boolean {
  return scene.objects.some((object) => object.name === name && object.visible);
}

async function waitForVisibleObject(
  page: Page,
  sceneKey: string,
  name: string,
  timeout = 12_000,
): Promise<void> {
  await expect
    .poll(
      async () => {
        // Lazy scene loading can temporarily leave no active snapshot. Keep polling
        // for the named visible object, rather than throwing before the scene is ready.
        const scene = (await snapshot(page)).scenes.find(({ key }) => key === sceneKey);
        return scene !== undefined && hasVisibleNamedObject(scene, name);
      },
      { timeout, intervals: [250, 500, 1_000] },
    )
    .toBe(true);
}

async function waitForHiddenObject(page: Page, sceneKey: string, name: string): Promise<void> {
  await expect
    .poll(async () => hasVisibleNamedObject(await sceneSnapshot(page, sceneKey), name))
    .toBe(false);
}

async function waitForTalkTarget(page: Page, sceneKey: string, label: string): Promise<void> {
  await expect
    .poll(async () => {
      const scene = await sceneSnapshot(page, sceneKey);
      const hasTalkAction = scene.objects.some(
        (object) =>
          object.visible &&
          object.name === 'exploration-interaction-prompt-label' &&
          object.text === 'Talk',
      );
      const hasTargetLabel = scene.objects.some(
        (object) => object.visible && object.text === label,
      );
      return hasTalkAction && hasTargetLabel;
    })
    .toBe(true);
}

async function openPipConversation(page: Page): Promise<void> {
  await startScene(page, 'MoonflowerGladeScene');
  await positionPlayer(page, 'MoonflowerGladeScene', PIP_APPROACH.x, PIP_APPROACH.y);
  await waitForTalkTarget(page, 'MoonflowerGladeScene', 'Pip');
  await page.keyboard.press('KeyE');
  await waitForVisibleObject(page, 'MoonflowerGladeScene', 'dialogue-production-panel');
}

async function assertMigratedConversationStarts(
  page: Page,
  sceneKey: 'SunbeamVillageScene' | 'RainbowRunEntryScene',
  speaker: 'Willow' | 'Marigold' | 'Nova',
  position: { x: number; y: number },
): Promise<void> {
  await positionPlayer(page, sceneKey, position.x, position.y);
  await waitForTalkTarget(page, sceneKey, speaker);
  await page.keyboard.press('KeyE');
  await waitForVisibleObject(page, sceneKey, 'dialogue-production-panel');

  const scene = await sceneSnapshot(page, sceneKey);
  expect(namedObject(scene, 'dialogue-production-speaker-name').text).toBe(speaker);
  expect(namedObject(scene, 'dialogue-production-body').visible).toBe(true);
  expect(namedObject(scene, 'dialogue-production-continue').interactive).toBe(true);
  for (const retiredScene of RETIRED_CONVERSATION_SCENES) {
    expect((await snapshot(page)).activeScenes).not.toContain(retiredScene);
  }

  await page.keyboard.press('Escape');
  await waitForHiddenObject(page, sceneKey, 'dialogue-production-panel');
}

test('ordinary Pip conversation stays in-world, stable and explicitly paced', async ({ page }) => {
  await seedPipReady(page);
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await openPipConversation(page);

  let scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  const positionAtOpen = namedObject(scene, PLAYER_NAME);
  expect(namedObject(scene, 'dialogue-production-portrait-frame').y).toBeGreaterThan(500);
  expect(namedObject(scene, 'dialogue-production-body').y).toBeGreaterThan(450);
  expect(namedObject(scene, 'dialogue-production-speaker-name').text).toBe('Pip');
  expect(namedObject(scene, 'dialogue-production-body').text).toBe(
    "Oh! Hello! I'm Pip. I'm a glimmerling. Sorry about the smoke. I was practising a dramatic entrance!",
  );
  expect(namedObject(scene, 'dialogue-production-continue-label').text).toBe('Continue');
  expect(hasVisibleNamedObject(scene, 'exploration-interaction-prompt')).toBe(false);
  expect(hasVisibleNamedObject(scene, 'exploration-tablet-hint-panel')).toBe(false);

  await waitForVisibleObject(page, 'MoonflowerGladeScene', 'dialogue-production-portrait-pip');
  scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  expect(namedObject(scene, 'dialogue-production-portrait-pip').textureKey).toBe(
    'dialogue-head:core-npc-production:pip:happy',
  );

  const activeScenes = (await snapshot(page)).activeScenes;
  expect(activeScenes).toContain('MoonflowerGladeScene');
  for (const retiredScene of RETIRED_CONVERSATION_SCENES) {
    expect(activeScenes).not.toContain(retiredScene);
  }

  await page.waitForTimeout(400);
  scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  const positionDuringConversation = namedObject(scene, PLAYER_NAME);
  expect(positionDuringConversation.x).toBeCloseTo(positionAtOpen.x, 1);
  expect(positionDuringConversation.y).toBeCloseTo(positionAtOpen.y, 1);

  await page.screenshot({ path: 'playtest-artifacts/screenshots/wp19e-pip-dialogue-desktop.png' });

  await page.keyboard.press('KeyE');
  await expect
    .poll(
      async () =>
        namedObject(await sceneSnapshot(page, 'MoonflowerGladeScene'), 'dialogue-production-body')
          .text,
    )
    .toBe(
      "Welcome to Moonflower Glade! You're in Unicorn Valley, a province of Everhorn. That cosy cottage is your new home!",
    );
  expect(
    namedObject(
      await sceneSnapshot(page, 'MoonflowerGladeScene'),
      'dialogue-production-continue-label',
    ).text,
  ).toBe('Continue');

  await page.keyboard.press('KeyE');
  await expect
    .poll(
      async () =>
        namedObject(await sceneSnapshot(page, 'MoonflowerGladeScene'), 'dialogue-production-body')
          .text,
    )
    .toBe(
      'First, I spotted a bright green sparkle beside the path. Go and take a look. I will wait right here!',
    );
  scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  expect(namedObject(scene, 'dialogue-production-continue-label').text).toBe('Done');

  await page.keyboard.press('KeyE');
  await waitForHiddenObject(page, 'MoonflowerGladeScene', 'dialogue-production-panel');
});

test('Pip welcome plays the authored voice and advancing cancels it', async ({ page }) => {
  await seedPipReady(page);
  await page.addInitScript(() => {
    const elements: HTMLAudioElement[] = [];
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const element = Reflect.construct(target, args) as HTMLAudioElement;
        elements.push(element);
        return element;
      },
    });
    (window as typeof window & { __pipVoiceElements?: HTMLAudioElement[] }).__pipVoiceElements =
      elements;
  });
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await openPipConversation(page);
  await page.waitForFunction(() => {
    const elements =
      (window as typeof window & { __pipVoiceElements?: HTMLAudioElement[] }).__pipVoiceElements ??
      [];
    return elements.some(
      (e) => e.src.includes('/audio/voice/pip/welcome-hello.mp3') && !e.paused && e.currentTime > 0,
    );
  });
  await page.keyboard.press('KeyE');
  await expect
    .poll(() =>
      page.evaluate(() => {
        const elements =
          (window as typeof window & { __pipVoiceElements?: HTMLAudioElement[] })
            .__pipVoiceElements ?? [];
        const voice = elements.filter((e) => e.src.includes('/audio/voice/pip/welcome-hello.mp3'));
        return voice.length === 1 && voice.every((e) => e.paused);
      }),
    )
    .toBe(true);
  await expect
    .poll(
      async () =>
        namedObject(await sceneSnapshot(page, 'MoonflowerGladeScene'), 'dialogue-production-body')
          .text,
    )
    .toContain('Welcome to Moonflower Glade!');
});

test('supporting resident uses the shared dialogue family with production portrait identity', async ({
  page,
}) => {
  await seedPipReady(page);
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await startScene(page, 'MoonflowerGladeScene');

  await expect
    .poll(async () => {
      const scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
      return scene.objects.some((object) => object.name === 'supporting-resident:resident:juniper');
    })
    .toBe(true);
  let scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  const resident = namedObject(scene, 'supporting-resident:resident:juniper');
  await positionPlayer(page, 'MoonflowerGladeScene', resident.x, resident.y);
  await waitForTalkTarget(page, 'MoonflowerGladeScene', 'Juniper');
  // Juniper follows a live route. Activate immediately once the shared Talk prompt is visible
  // rather than taking another diagnostic snapshot that can let her move back out of range.
  await page.keyboard.press('KeyE');
  await waitForVisibleObject(page, 'MoonflowerGladeScene', 'dialogue-production-panel');
  await waitForVisibleObject(
    page,
    'MoonflowerGladeScene',
    'dialogue-production-portrait-resident:juniper',
    20_000,
  );

  scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  expect(namedObject(scene, 'dialogue-production-portrait-frame').y).toBeGreaterThan(500);
  expect(namedObject(scene, 'dialogue-production-body').y).toBeGreaterThan(450);
  expect(namedObject(scene, 'dialogue-production-speaker-name').text).toBe('Juniper');
  const portrait = namedObject(scene, 'dialogue-production-portrait-resident:juniper');
  expect(portrait.visible).toBe(true);
  expect(portrait.textureKey).toBe('dialogue-head:supporting-resident:resident:juniper:idle');
  expect(namedObject(scene, 'dialogue-production-portrait-fallback').visible).toBe(false);
  expect(namedObject(scene, 'dialogue-production-continue-label').text).toBe('Done');
  await page.screenshot({
    path: 'playtest-artifacts/screenshots/wp19e-juniper-dialogue-desktop.png',
  });
});

test('Willow, Marigold and Nova conversations activate from their current shared Talk actions', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    if (window.location.origin !== 'null') window.localStorage.clear();
  });

  const cases = [
    ['SunbeamVillageScene', 'Willow', WILLOW_APPROACH],
    ['SunbeamVillageScene', 'Marigold', MARIGOLD_APPROACH],
    ['RainbowRunEntryScene', 'Nova', RAINBOW_RUN_HUB_LAYOUT.nova],
  ] as const;

  for (const [sceneKey, speaker, position] of cases) {
    // Fully unload Phaser between cases. Re-navigating directly from a live
    // dialogue scene can leave the prior document servicing the next wait.
    await page.goto('about:blank');
    // Load the authored entry scene through Boot/Preload, not a diagnostic scene switch.
    // The latter can race with the initial scene lifecycle and leave the hub inactive.
    const route = sceneKey === 'RainbowRunEntryScene' ? 'race-hub' : 'village';
    await page.goto(`/?scene=${route}&diagnostics=1`);
    await waitForDiagnostics(page);
    await assertMigratedConversationStarts(page, sceneKey, speaker, position);
  }
});

test('Reduced Motion keeps conversation reveal and advance decoration static', async ({ page }) => {
  await seedPipReady(page, true);
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await openPipConversation(page);

  let scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  const firstIndicator = namedObject(scene, 'dialogue-production-advance-indicator');
  const firstBody = namedObject(scene, 'dialogue-production-body');
  expect(firstBody.alpha).toBeCloseTo(1, 4);

  await page.waitForTimeout(800);
  scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
  const secondIndicator = namedObject(scene, 'dialogue-production-advance-indicator');
  const secondBody = namedObject(scene, 'dialogue-production-body');
  expect(secondBody.alpha).toBeCloseTo(1, 4);
  expect(secondIndicator.x).toBeCloseTo(firstIndicator.x, 4);
});

test('Pip dialogue card renders across all four supported display classes', async ({ page }) => {
  test.setTimeout(120_000);
  await seedPipReady(page);
  const viewports = [
    ['desktop', { width: 1280, height: 720 }],
    ['tablet-landscape', { width: 1180, height: 820 }],
    ['phone-landscape', { width: 844, height: 390 }],
    ['phone-portrait', { width: 390, height: 844 }],
  ] as const;

  for (const [label, viewport] of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('about:blank');
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await openPipConversation(page);

    const scene = await sceneSnapshot(page, 'MoonflowerGladeScene');
    expect(namedObject(scene, 'dialogue-production-panel').visible).toBe(true);
    expect(namedObject(scene, 'dialogue-production-speaker-name').text).toBe('Pip');
    expect(namedObject(scene, 'dialogue-production-continue').interactive).toBe(true);
    await page.screenshot({
      path: `playtest-artifacts/screenshots/wp19e-pip-dialogue-${label}.png`,
    });
  }
});

function pebbleApproach(): { x: number; y: number } {
  const marker = SUNBEAM_VILLAGE_MAP.npcMarkers.find(({ id }) => id === 'pebble');
  if (!marker) throw new Error('Missing Pebble Talk marker');
  return marker.position;
}

const CAST_VOICE_ROUTES = [
  {
    speaker: 'Willow',
    speakerKey: 'willow',
    dialogueId: 'dialogue:willow-moonflowers-intro',
    scene: 'SunbeamVillageScene',
    route: 'village',
    approach: WILLOW_APPROACH,
  },
  {
    speaker: 'Nova',
    speakerKey: 'nova',
    dialogueId: 'dialogue:nova-first-race-intro',
    scene: 'RainbowRunEntryScene',
    route: 'race-hub',
    approach: RAINBOW_RUN_HUB_LAYOUT.nova,
  },
  {
    speaker: 'Ripple',
    speakerKey: 'ripple',
    dialogueId: 'dialogue:ripple-brook-song-intro',
    scene: 'CrystalBrookScene',
    route: 'brook',
    approach: CRYSTAL_BROOK_RIPPLE_OVERLOOK,
  },
  {
    speaker: 'Willow',
    speakerKey: 'willow',
    dialogueId: 'dialogue:willow-moonflowers-prepared',
    scene: 'SunbeamVillageScene',
    route: 'village',
    approach: WILLOW_APPROACH,
    fixture: { items: { 'item:willow-moonflower': 3 } },
  },
  {
    speaker: 'Willow',
    speakerKey: 'willow',
    dialogueId: 'dialogue:willow-moonflowers-return',
    scene: 'SunbeamVillageScene',
    route: 'village',
    approach: WILLOW_APPROACH,
    fixture: { items: { 'item:willow-moonflower': 3 }, returnQuest: 'quest:willows-moonflowers' },
  },
  {
    speaker: 'Nova',
    speakerKey: 'nova',
    dialogueId: 'dialogue:nova-first-race-result-win',
    scene: 'RainbowRunEntryScene',
    route: 'race-hub',
    approach: RAINBOW_RUN_HUB_LAYOUT.nova,
    fixture: { returnQuest: 'quest:nova-first-race', firstRaceWon: true },
  },
  {
    speaker: 'Nova',
    speakerKey: 'nova',
    dialogueId: 'dialogue:nova-first-race-result-finish',
    scene: 'RainbowRunEntryScene',
    route: 'race-hub',
    approach: RAINBOW_RUN_HUB_LAYOUT.nova,
    fixture: { returnQuest: 'quest:nova-first-race', firstRaceWon: false },
  },
  {
    speaker: 'Ripple',
    speakerKey: 'ripple',
    dialogueId: 'dialogue:ripple-brook-song-return',
    scene: 'CrystalBrookScene',
    route: 'brook',
    approach: CRYSTAL_BROOK_RIPPLE_OVERLOOK,
    fixture: { returnQuest: 'quest:ripple-brook-song' },
  },
  {
    speaker: 'Marigold',
    speakerKey: 'marigold',
    dialogueId: 'dialogue:marigold-picnic-waiting-for-cake',
    scene: 'SunbeamVillageScene',
    route: 'village',
    approach: MARIGOLD_APPROACH,
  },
  {
    speaker: 'Lumi',
    speakerKey: 'lumi',
    dialogueId: 'dialogue:lumi-starwell-intro',
    scene: 'WhisperingWoodsScene',
    route: 'woods',
    approach: { x: 2870, y: 1530 },
    fixture: { worldFlags: { 'flag:r5-woods-starwell-revealed': true } },
  },
  {
    speaker: 'Pebble',
    speakerKey: 'pebble',
    dialogueId: 'dialogue:pebble-odd-things-intro',
    scene: 'SunbeamVillageScene',
    route: 'village',
    approach: pebbleApproach(),
  },
] as const;

for (const route of CAST_VOICE_ROUTES) {
  test(`SOUND-04 ${route.speaker} ${route.dialogueId} ${route.dialogueId === 'dialogue:pebble-odd-things-intro' || route.dialogueId === 'dialogue:ripple-brook-song-intro' ? 'corrected caption, no stale voice' : 'reachable registered dialogue plays each authored line and stops on advance'}`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    const lines = dialogueRegistry.get(route.dialogueId).nodes.map((node) => {
      if (node.type !== 'line') throw new Error('Expected a registered spoken introduction line');
      const binding = VOICE_BINDINGS[`${route.dialogueId}|${node.id}`];
      if (
        !binding ||
        binding.speakerId !== `character:${route.speakerKey}` ||
        binding.text !== node.text
      )
        throw new Error(`Missing exact spoken binding: ${node.id}`);
      return {
        text: node.text,
        path: binding.path,
        catalogueId: `voice:${binding.path.slice('/audio/voice/'.length, -4)}`,
      };
    });
    const missing = lines.filter(
      (line) =>
        !AUDIO_CATALOGUE.some((asset) => asset.id === line.catalogueId && asset.path === line.path),
    );
    // This contract explicitly qualifies only complete local voice packs. If a
    // generation failed, unit/fallback tests still apply; report this skipped
    // native route as unqualified, rather than marking partial recordings green.
    test.skip(
      missing.length > 0,
      `Optional cast audio incomplete: ${missing.map((line) => line.path).join(', ')}`,
    );
    await seedPipReady(page, false, 'fixture' in route ? route.fixture : {});
    await page.addInitScript(() => {
      const elements: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const element = Reflect.construct(target, args) as HTMLAudioElement;
          elements.push(element);
          return element;
        },
      });
      (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] }).__castVoiceElements =
        elements;
    });
    // As in the existing migrated Talk-route acceptance, load the authored
    // scene through real Boot/Preload and activate the actual shared Talk action.
    await page.goto(`/?scene=${route.route}&diagnostics=1`);
    await waitForDiagnostics(page);
    await positionPlayer(page, route.scene, route.approach.x, route.approach.y);
    await waitForTalkTarget(page, route.scene, route.speaker);
    await page.keyboard.press('KeyE');
    // PT-11/PT-24: the former location clues are misleading. The new exact
    // captions await a new recording. Never use the outdated voice for them.
    const correctedCaption =
      route.dialogueId === 'dialogue:pebble-odd-things-intro'
        ? PEBBLE_COLLECTION_INTRO
        : route.dialogueId === 'dialogue:ripple-brook-song-intro'
          ? RIPPLE_SHELL_INTRO
          : null;
    if (correctedCaption) {
      await expect
        .poll(
          async () =>
            namedObject(await sceneSnapshot(page, route.scene), 'dialogue-production-body').text,
        )
        .toBe(correctedCaption);
      expect(
        namedObject(await sceneSnapshot(page, route.scene), 'dialogue-production-speaker-name')
          .text,
      ).toBe(route.speaker);
      await page.waitForTimeout(500);
      expect(
        await page.evaluate(
          (paths) => {
            const elements =
              (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
                .__castVoiceElements ?? [];
            return elements.some(
              (element) => paths.some((path) => element.src.endsWith(path)) && !element.paused,
            );
          },
          lines.map((line) => line.path),
        ),
      ).toBe(false);
      const newPath = repairedVoicePath(`character:${route.speakerKey}`, correctedCaption);
      if (newPath) await waitForSpeech(page, newPath);
      await page.keyboard.press('KeyE');
      if (newPath) await assertSpeechStopped(page, newPath);
      return;
    }
    for (const [index, line] of lines.entries()) {
      await page.waitForFunction(
        ({ expectedPath, previousPath }) => {
          const elements =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return (
            elements.some(
              (element) =>
                element.src.endsWith(expectedPath) && !element.paused && element.currentTime > 0,
            ) &&
            (!previousPath ||
              elements
                .filter((element) => element.src.endsWith(previousPath))
                .every((element) => element.paused))
          );
        },
        { expectedPath: line.path, previousPath: index ? lines[index - 1].path : null },
      );
      const scene = await sceneSnapshot(page, route.scene);
      expect(namedObject(scene, 'dialogue-production-speaker-name').text).toBe(route.speaker);
      expect(namedObject(scene, 'dialogue-production-body').text).toBe(line.text);
      await page.keyboard.press('KeyE');
    }
    await expect
      .poll(() =>
        page.evaluate(
          (paths) => {
            const elements =
              (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
                .__castVoiceElements ?? [];
            return paths.every((path) => {
              const voice = elements.filter((element) => element.src.endsWith(path));
              return voice.length === 1 && voice[0].paused;
            });
          },
          lines.map((line) => line.path),
        ),
      )
      .toBe(true);
  });
}

test('SOUND-04 cold voice metadata load cannot speak a skipped Willow line', async ({ page }) => {
  test.setTimeout(75_000);
  await seedPipReady(page);
  await page.addInitScript(() => {
    const elements: HTMLAudioElement[] = [];
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const element = Reflect.construct(target, args) as HTMLAudioElement;
        elements.push(element);
        return element;
      },
    });
    (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] }).__castVoiceElements =
      elements;
  });
  let release: () => void = () => undefined;
  let requested = false;
  const permit = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/assets\/voiceBindings-[^/]+\.js(?:\?.*)?$/, async (route) => {
    requested = true;
    await permit;
    await route.continue();
  });
  try {
    await page.goto('/?scene=village&diagnostics=1');
    await waitForDiagnostics(page);
    await positionPlayer(page, 'SunbeamVillageScene', WILLOW_APPROACH.x, WILLOW_APPROACH.y);
    await waitForTalkTarget(page, 'SunbeamVillageScene', 'Willow');
    await page.keyboard.press('KeyE');
    await waitForVisibleObject(page, 'SunbeamVillageScene', 'dialogue-production-panel');
    await expect.poll(() => requested).toBe(true);
    const dialogue = dialogueRegistry.get('dialogue:willow-moonflowers-intro');
    const first = dialogue.nodes[0];
    const second = dialogue.nodes[1];
    if (first.type !== 'line' || second.type !== 'line') throw new Error('Expected Willow lines');
    const body = async () =>
      namedObject(await sceneSnapshot(page, 'SunbeamVillageScene'), 'dialogue-production-body')
        .text;
    await expect.poll(body).toBe(first.text);
    await page.keyboard.press('KeyE');
    await expect.poll(body).toBe(second.text);
    release();
    await page.waitForFunction(() => {
      const clips =
        (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
          .__castVoiceElements ?? [];
      return clips.some(
        (clip) =>
          clip.src.endsWith('/willow-moonflowers-intro-2.mp3') &&
          !clip.paused &&
          clip.currentTime > 0,
      );
    });
    expect(
      await page.evaluate(() => {
        const clips =
          (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
            .__castVoiceElements ?? [];
        return clips.some((clip) => clip.src.endsWith('/willow-moonflowers-intro-1.mp3'));
      }),
    ).toBe(false);
    await page.keyboard.press('Escape');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const clips =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return clips
            .filter((clip) => clip.src.includes('/audio/voice/'))
            .every((clip) => clip.paused);
        }),
      )
      .toBe(true);
  } finally {
    release();
  }
});

for (const [key, picked] of [
  ['1', 'sunshine'],
  ['2', 'moonflower'],
  ['3', 'rainbow'],
] as const) {
  test(`SOUND-04 Marigold real picnic ${picked} choice uses exact prompt and response audio`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    const dialogueId = 'dialogue:marigold-picnic-intro';
    const session = dialogueRegistry.get(dialogueId);
    const names = [
      'marigold-picnic-intro-1',
      'marigold-picnic-theme-choice',
      `marigold-picnic-${picked}-picked`,
    ];
    const nodes = names.map((name) => {
      const node = session.nodes.find(({ id }) => id === `dialogue-node:${name}`);
      if (!node) throw new Error(`Missing picnic node ${name}`);
      return node;
    });
    const paths = nodes.map((node) => {
      const binding = VOICE_BINDINGS[`${dialogueId}|${node.id}`];
      if (!binding) throw new Error(`Missing picnic recording ${node.id}`);
      return binding.path;
    });
    test.skip(
      paths.some((path) => !AUDIO_CATALOGUE.some((a) => a.path === path)),
      'Optional picnic audio incomplete',
    );
    await seedPipReady(page, false, { completeQuest: 'quest:maple-wobbly-cake-plan' });
    await page.addInitScript(() => {
      const elements: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const element = Reflect.construct(target, args) as HTMLAudioElement;
          elements.push(element);
          return element;
        },
      });
      (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] }).__castVoiceElements =
        elements;
    });
    const scene = 'SunbeamVillageScene';
    await page.goto('/?scene=village&diagnostics=1');
    await waitForDiagnostics(page);
    await positionPlayer(page, scene, MARIGOLD_APPROACH.x, MARIGOLD_APPROACH.y);
    await waitForTalkTarget(page, scene, 'Marigold');
    await page.keyboard.press('KeyE');
    for (const [index, node] of nodes.entries()) {
      await page.waitForFunction(
        ({ path, prior }) => {
          const clips =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return (
            clips.some((c) => c.src.endsWith(path) && !c.paused && c.currentTime > 0) &&
            (!prior || clips.filter((c) => c.src.endsWith(prior)).every((c) => c.paused))
          );
        },
        { path: paths[index], prior: index ? paths[index - 1] : null },
      );
      expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
        node.type === 'line' ? node.text : node.prompt,
      );
      await page.keyboard.press(node.type === 'choice' ? key : 'KeyE');
    }
    await expect
      .poll(() =>
        page.evaluate(() => {
          const clips =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return clips.filter((c) => c.src.includes('/audio/voice/')).every((c) => c.paused);
        }),
      )
      .toBe(true);
  });
}

const COTTAGE_VOICE_ROUTES = [
  {
    speaker: 'Willow',
    key: 'willow',
    quest: 'quest:willows-moonflowers',
    flag: 'flag:willow-garden-planted',
    x: 545,
    y: 600,
  },
  {
    speaker: 'Nova',
    key: 'nova',
    quest: 'quest:nova-first-race',
    flag: 'flag:sunrise-sprint-unlocked',
    x: 990,
    y: 570,
  },
] as const;

for (const route of COTTAGE_VOICE_ROUTES) {
  test(`SOUND-04 ${route.speaker} real cottage visitor speaks and cancels on advancing`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await seedPipReady(page, false, {
      completeQuest: route.quest,
      worldFlags: { [route.flag]: true },
      relationships: { [`character:${route.key}`]: { friendshipPoints: 5, flags: [] } },
    });
    await page.addInitScript(() => {
      const elements: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const element = Reflect.construct(target, args) as HTMLAudioElement;
          elements.push(element);
          return element;
        },
      });
      (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] }).__castVoiceElements =
        elements;
    });
    const scene = 'CottageInteriorScene';
    await page.goto('/?scene=cottage&diagnostics=1');
    await waitForDiagnostics(page);
    await positionPlayer(page, scene, route.x, route.y);
    await expect
      .poll(async () =>
        (await sceneSnapshot(page, scene)).objects.some(
          (object) => object.visible && object.text === 'Say hello',
        ),
      )
      .toBe(true);
    await page.keyboard.press('KeyE', { delay: 120 });
    const id = `dialogue:${route.key}-cottage-visit` as const;
    const lines = dialogueRegistry.get(id).nodes.map((node) => {
      if (node.type !== 'line') throw new Error('Expected visitor line');
      const binding = VOICE_BINDINGS[`${id}|${node.id}`];
      expect(binding.text).toBe(node.text);
      return { text: node.text, path: binding.path };
    });
    for (const [index, line] of lines.entries()) {
      await page.waitForFunction(
        ({ path, previous }) => {
          const elements =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return (
            elements.some((e) => e.src.endsWith(path) && !e.paused && e.currentTime > 0) &&
            (!previous || elements.filter((e) => e.src.endsWith(previous)).every((e) => e.paused))
          );
        },
        { path: line.path, previous: index ? lines[index - 1].path : null },
      );
      const current = await sceneSnapshot(page, scene);
      expect(namedObject(current, 'dialogue-production-speaker-name').text).toBe(route.speaker);
      expect(namedObject(current, 'dialogue-production-body').text).toBe(line.text);
      await page.keyboard.press('KeyE', { delay: 120 });
    }
    await waitForHiddenObject(page, scene, 'dialogue-production-panel');
    await expect
      .poll(() =>
        page.evaluate(
          (paths) => {
            const elements =
              (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
                .__castVoiceElements ?? [];
            return paths.every(
              (path) =>
                elements.some((e) => e.src.endsWith(path)) &&
                elements.filter((e) => e.src.endsWith(path)).every((e) => e.paused),
            );
          },
          lines.map((x) => x.path),
        ),
      )
      .toBe(true);
  });
}

const PIP_COMPLETE_VOICE_ROUTES = [
  {
    id: 'dialogue:pip-welcome',
    scene: 'MoonflowerGladeScene',
    route: 'glade',
    discover: false,
    short: false,
  },
  {
    id: 'dialogue:pip-strange-egg-intro',
    scene: 'MoonflowerGladeScene',
    route: 'glade',
    discover: true,
    short: false,
  },
  {
    id: 'dialogue:world-conversation-short',
    scene: 'SunbeamVillageScene',
    route: 'village',
    discover: true,
    short: true,
  },
] as const;

for (const route of PIP_COMPLETE_VOICE_ROUTES) {
  test(`SOUND-04 Pip complete pack ${route.id} speaks exact lines and cancels`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await seedPipReady(page, false, {
      discoveryIds: route.short
        ? ['discovery:moonflower-sparkle', 'discovery:hollow-tree-heart-light']
        : route.discover
          ? ['discovery:moonflower-sparkle']
          : [],
      ...(route.short ? { completeQuest: 'quest:pips-strange-egg' } : {}),
      worldFlags: route.short ? { 'flag:pip-strange-egg-found': true } : {},
    });
    await page.addInitScript(() => {
      const elements: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const element = Reflect.construct(target, args) as HTMLAudioElement;
          elements.push(element);
          return element;
        },
      });
      (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] }).__castVoiceElements =
        elements;
    });
    await page.goto(`/?scene=${route.route}&diagnostics=1`);
    await waitForDiagnostics(page);
    if (route.short) {
      const a = SUNBEAM_VILLAGE_LAYOUT.entrances.moonflowerGlade.approach;
      await positionPlayer(page, route.scene, a.x + 135, a.y - 32);
    } else {
      await positionPlayer(page, route.scene, PIP_APPROACH.x, PIP_APPROACH.y);
    }
    await waitForTalkTarget(page, route.scene, 'Pip');
    await page.keyboard.press('KeyE');
    const lines = route.short
      ? [
          {
            text: 'The Hollow Tree’s light woke the egg. Find Echo in Crystal Brook, east of Rainbow Meadow.',
            path: '/audio/voice/pip/pip-world-handoff-08.mp3',
          },
        ]
      : dialogueRegistry.get(route.id).nodes.map((node) => {
          if (node.type !== 'line') throw new Error('Expected Pip speech line');
          const binding = VOICE_BINDINGS[`${route.id}|${node.id}`];
          expect(binding.text).toBe(node.text);
          return { text: node.text, path: binding.path };
        });
    for (const [index, line] of lines.entries()) {
      await page.waitForFunction(
        ({ path, previous }) => {
          const elements =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return (
            elements.some((e) => e.src.endsWith(path) && !e.paused && e.currentTime > 0) &&
            (!previous || elements.filter((e) => e.src.endsWith(previous)).every((e) => e.paused))
          );
        },
        { path: line.path, previous: index ? lines[index - 1].path : null },
      );
      const current = await sceneSnapshot(page, route.scene);
      expect(namedObject(current, 'dialogue-production-speaker-name').text).toBe('Pip');
      expect(namedObject(current, 'dialogue-production-body').text).toBe(line.text);
      if (index === lines.length - 1) await page.keyboard.press('Escape');
      else await page.keyboard.press('KeyE');
    }
    await waitForHiddenObject(page, route.scene, 'dialogue-production-panel');
    await expect
      .poll(() =>
        page.evaluate(
          (paths) => {
            const elements =
              (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
                .__castVoiceElements ?? [];
            return paths.every(
              (path) =>
                elements.some((e) => e.src.endsWith(path)) &&
                elements.filter((e) => e.src.endsWith(path)).every((e) => e.paused),
            );
          },
          lines.map((x) => x.path),
        ),
      )
      .toBe(true);
  });
}

const RESIDENT_BATCH_ONE_ROUTES = [
  {
    actor: 'echo',
    name: 'Echo',
    scene: 'CrystalBrookScene',
    route: 'brook',
    caption:
      'See the arch with the golden notes? Go inside and play Crystalarium at the table. Grow and merge matching crystals, then make your first offering. I’ll meet you by the singing pool.',
    path: '/audio/voice/echo/echo-short-d0f79bc8d4be.mp3',
  },
  {
    actor: 'maple',
    name: 'Maple',
    scene: 'SunbeamVillageScene',
    route: 'village',
    caption:
      'I need a celebration cake with personality. Pick a colour plan in the Bakery, then bring the magnificently wobbly result back to me!',
    path: '/audio/voice/maple/maple-short-db2a11c8946e.mp3',
  },
  {
    actor: 'tansy',
    name: 'Tansy',
    scene: 'SunbeamVillageScene',
    route: 'village',
    caption: TANSY_MAP_HINTS.notice,
    path: '/audio/voice/tansy/tansy-short-bb50b8b4c0b9.mp3',
  },
] as const;

for (const route of RESIDENT_BATCH_ONE_ROUTES) {
  test(`SOUND-04 resident ${route.name} actual quest introduction ${route.actor === 'tansy' ? 'corrected caption, no stale voice' : route.actor === 'echo' ? 'uses current caption without stale speech' : 'uses authored speech'}`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await seedPipReady(page, false, {
      worldFlags: { 'flag:atmosphere-time-manual-morning': true },
    });
    await page.addInitScript(() => {
      const elements: HTMLAudioElement[] = [];
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const element = Reflect.construct(target, args) as HTMLAudioElement;
          elements.push(element);
          return element;
        },
      });
      (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] }).__castVoiceElements =
        elements;
    });
    await page.goto(`/?scene=${route.route}&diagnostics=1`);
    await waitForDiagnostics(page);
    // Read the moving, actual resident and put the player beside its current
    // physical target in the same frame. Interaction is the real Talk input.
    await page.waitForFunction(
      ({ scene, actor }) => {
        const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
          .__UNICORN_VALLEY_DIAGNOSTICS__;
        if (!api?.arcadeSpriteMotion(scene, 'world-player-unicorn')) return false;
        const positions = api.namedVisibleObjectPositions(
          scene,
          `supporting-resident:resident:${actor}`,
        );
        if (positions.length !== 1) return false;
        api.setArcadeSpritePosition(
          scene,
          'world-player-unicorn',
          positions[0].x + 35,
          positions[0].y + 40,
        );
        return true;
      },
      { scene: route.scene, actor: route.actor },
    );
    await page.waitForFunction(
      ({ scene, name }) => {
        const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
          .__UNICORN_VALLEY_DIAGNOSTICS__;
        return (
          api
            ?.namedObjects(scene, 'exploration-interaction-prompt-label')
            .objects.some((o) => o.visible && o.text === 'Talk') &&
          api.namedObjects(scene, 'exploration-tablet-hint').objects.some((o) => o.text === name)
        );
      },
      { scene: route.scene, name: route.name },
    );
    await page.keyboard.press('KeyE');
    await waitForVisibleObject(page, route.scene, 'dialogue-production-panel');
    await expect
      .poll(
        async () =>
          namedObject(await sceneSnapshot(page, route.scene), 'dialogue-production-speaker-name')
            .text,
      )
      .toBe(route.name);
    expect(
      namedObject(await sceneSnapshot(page, route.scene), 'dialogue-production-body').text,
    ).toBe(route.caption);
    // Updated exact captions must use their refreshed recording, never the older clip.
    if (route.actor === 'echo' || route.actor === 'tansy') {
      await page.waitForTimeout(500);
      expect(
        await page.evaluate(
          ({ path, strict }) => {
            const elements =
              (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
                .__castVoiceElements ?? [];
            return elements.some(
              (element) => element.src.endsWith(path) && (strict || !element.paused),
            );
          },
          { path: route.path, strict: route.actor === 'echo' },
        ),
      ).toBe(false);
      const newPath = repairedVoicePath(`resident:${route.actor}`, route.caption);
      if (newPath) await waitForSpeech(page, newPath);
      await page.keyboard.press('Escape');
      await waitForHiddenObject(page, route.scene, 'dialogue-production-panel');
      if (newPath) await assertSpeechStopped(page, newPath);
      return;
    }
    await page.waitForFunction((path) => {
      const elements =
        (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
          .__castVoiceElements ?? [];
      return elements.some((e) => e.src.endsWith(path) && !e.paused && e.currentTime > 0);
    }, route.path);
    await page.keyboard.press('Escape');
    await waitForHiddenObject(page, route.scene, 'dialogue-production-panel');
    await expect
      .poll(() =>
        page.evaluate((path) => {
          const elements =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return (
            elements.some((e) => e.src.endsWith(path)) &&
            elements.filter((e) => e.src.endsWith(path)).every((e) => e.paused)
          );
        }, route.path),
      )
      .toBe(true);
  });
}

async function traceResidentSpeech(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const clips: HTMLAudioElement[] = [];
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const element = Reflect.construct(target, args) as HTMLAudioElement;
        clips.push(element);
        return element;
      },
    });
    (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] }).__castVoiceElements =
      clips;
  });
}

async function waitForSpeech(page: Page, path: string): Promise<void> {
  await page.waitForFunction((expected) => {
    const clips =
      (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
        .__castVoiceElements ?? [];
    return clips.some(
      (clip) => clip.src.endsWith(expected) && !clip.paused && clip.currentTime > 0,
    );
  }, path);
}

async function assertSpeechStopped(page: Page, path: string): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate((expected) => {
        const clips = (
          (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
            .__castVoiceElements ?? []
        ).filter((clip) => clip.src.endsWith(expected));
        return clips.length > 0 && clips.every((clip) => clip.paused);
      }, path),
    )
    .toBe(true);
}

test('SOUND-04 resident Quill real storykeeper choice and follow-up use exact speech', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await seedPipReady(page, false, { worldFlags: { 'flag:atmosphere-time-manual-morning': true } });
  await traceResidentSpeech(page);
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  const scene = 'VillageInteriorScene';
  await page.evaluate(() => {
    const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    api?.startScene('VillageInteriorScene', { interiorId: 'library' });
  });
  await waitForScene(page, scene);
  await positionPlayer(page, scene, 600, 760);
  await waitForTalkTarget(page, scene, 'Quill');
  await page.keyboard.press('KeyE');
  const first = '/audio/voice/quill/quill-choice-f0e3c9d60788.mp3';
  const follow = '/audio/voice/quill/quill-choice-follow-up-9d398a242be5.mp3';
  await waitForSpeech(page, first);
  expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
    'Quill closes a little blue book around a silver bookmark. “Looking for a story or just a quiet corner?”',
  );
  await page.keyboard.press('4');
  await waitForSpeech(page, follow);
  expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
    'The newest Valley story cards live with the rest of the library now. I like watching the shelves fill up with adventures that really happened.',
  );
  await assertSpeechStopped(page, first);
  await page.keyboard.press('Escape');
  await waitForHiddenObject(page, scene, 'dialogue-production-panel');
  await assertSpeechStopped(page, follow);
});

const RESIDENT_LEGACY_ROUTES = [
  {
    name: 'Fern',
    route: 'woods',
    scene: 'WhisperingWoodsScene',
    x: 2850,
    y: 1150,
    prompt: 'Listen with Fern',
    caption: 'Follow the patient lights first',
    path: '/audio/voice/fern/fern-legacy-npc-feedback-d51efa3fb16e.mp3',
  },
  {
    name: 'Coral',
    route: 'beach',
    scene: 'StarlightBeachScene',
    x: 900,
    y: 1050,
    prompt: 'Talk to Coral',
    caption: 'Three unusual shells keep turning up',
    path: '/audio/voice/coral/coral-legacy-npc-feedback-d66d36ba8e46.mp3',
  },
  {
    name: 'Skipper',
    route: 'beach',
    scene: 'StarlightBeachScene',
    x: 2400,
    y: 940,
    prompt: 'Talk to Skipper',
    caption: SKIPPER_WIND_LINES.intro,
    path: '/audio/voice/skipper/skipper-legacy-npc-feedback-c9ff81e6c727.mp3',
  },
] as const;

for (const route of RESIDENT_LEGACY_ROUTES) {
  test(`SOUND-04 resident ${route.name} actual non-modal quest feedback ${route.name === 'Skipper' ? 'corrected caption, no stale voice' : 'speaks and stops on scene departure'}`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await seedPipReady(page, false, {
      worldFlags: { 'flag:atmosphere-time-manual-morning': true },
    });
    await traceResidentSpeech(page);
    await page.goto(`/?scene=${route.route}&diagnostics=1`);
    await waitForDiagnostics(page);
    await waitForScene(page, route.scene);
    await positionPlayer(page, route.scene, route.x, route.y);
    await page.waitForFunction(
      ({ scene, prompt }) => {
        const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
          .__UNICORN_VALLEY_DIAGNOSTICS__;
        return api
          ?.namedObjects(scene, 'exploration-interaction-prompt-label')
          .objects.some((o) => o.visible && o.text === prompt);
      },
      { scene: route.scene, prompt: route.prompt },
    );
    await page.keyboard.press('KeyE');
    if (route.name === 'Skipper') {
      await expect
        .poll(async () =>
          (await sceneSnapshot(page, route.scene)).objects.some(
            (o) => o.visible && o.text?.includes(route.caption),
          ),
        )
        .toBe(true);
      await page.waitForTimeout(500);
      expect(
        await page.evaluate((path) => {
          const elements =
            (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
              .__castVoiceElements ?? [];
          return elements.some((element) => element.src.endsWith(path) && !element.paused);
        }, route.path),
      ).toBe(false);
      const newPath = repairedVoicePath(
        'resident:skipper',
        `🪁 Skipper: “${route.caption}”`,
        'legacy-npc-feedback',
      );
      if (newPath) await waitForSpeech(page, newPath);
      await startScene(page, 'TitleScene');
      if (newPath) await assertSpeechStopped(page, newPath);
      return;
    }
    await waitForSpeech(page, route.path);
    expect(
      (await sceneSnapshot(page, route.scene)).objects.some(
        (o) => o.visible && o.text?.includes(route.caption),
      ),
    ).toBe(true);
    await startScene(page, 'TitleScene');
    await assertSpeechStopped(page, route.path);
  });
}

const SHOPKEEPER_VOICE_ROUTES = [
  {
    interior: 'bakery',
    name: 'Cinnamon',
    x: 750,
    y: 545,
    prompt: 'Cinnamon smiles from between the counters. “What can I help you with?”',
    response:
      'Maple has been sketching a celebration cake outside. If she recruits you, I have plenty of bowls and absolutely no fear of sprinkles.',
    first: '/audio/voice/cinnamon/cinnamon-choice-c2acfc0def91.mp3',
    follow: '/audio/voice/cinnamon/cinnamon-choice-follow-up-b1d9eeef2b56.mp3',
  },
  {
    interior: 'accessory-shop',
    name: 'Velvet',
    x: 760,
    y: 650,
    prompt: 'Velvet gives the nearest display a tiny adjustment. “Looking for something special?”',
    response:
      'I change the displays whenever the light changes. A ribbon can look completely different in morning sunshine than it does under evening lanterns.',
    first: '/audio/voice/velvet/velvet-choice-a27557b21550.mp3',
    follow: '/audio/voice/velvet/velvet-choice-follow-up-a34013d03f46.mp3',
  },
] as const;
for (const route of SHOPKEEPER_VOICE_ROUTES) {
  test(`SOUND-04 resident ${route.name} real shopkeeper dialogue speaks the selected response`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await seedPipReady(page, false, {
      worldFlags: { 'flag:atmosphere-time-manual-morning': true },
    });
    await traceResidentSpeech(page);
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    const scene = 'VillageInteriorScene';
    await page.evaluate((interiorId) => {
      const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: DiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('VillageInteriorScene', { interiorId });
    }, route.interior);
    await waitForScene(page, scene);
    await positionPlayer(page, scene, route.x, route.y);
    await waitForTalkTarget(page, scene, route.name);
    await page.keyboard.press('KeyE');
    await waitForSpeech(page, route.first);
    expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
      route.prompt,
    );
    await page.keyboard.press('2');
    await waitForSpeech(page, route.follow);
    expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
      route.response,
    );
    await assertSpeechStopped(page, route.first);
    await page.keyboard.press('Escape');
    await assertSpeechStopped(page, route.follow);
  });
}

test('SOUND-04 resident Hornsmith real sleeping-tools conversation uses the authored clip', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await seedPipReady(page, false, {
    worldFlags: { 'flag:r6-crystal-grotto-open': true },
    discoveryIds: ['discovery:crystal-grotto-chamber'],
  });
  await traceResidentSpeech(page);
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  const scene = 'CrystalGrottoScene';
  await startScene(page, scene);
  await positionPlayer(page, scene, 205, 335);
  await waitForTalkTarget(page, scene, 'The Hornsmith');
  await page.keyboard.press('KeyE');
  const path = '/audio/voice/hornsmith/hornsmith-short-58ea687afa24.mp3';
  await waitForSpeech(page, path);
  expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
    'My tools are asleep! Play all three notes with Echo to wake them.',
  );
  await page.keyboard.press('Escape');
  await assertSpeechStopped(page, path);
});

const HUB_VOICE_ROUTES = [
  {
    scene: 'RainbowRunEntryScene',
    host: 'Sunny',
    x: 715,
    y: 832,
    text: 'Welcome! Pick a gate and give it a go.',
    path: '/audio/voice/sunny/sunny-short-fa8937ae8d33.mp3',
  },
  {
    scene: 'CrystalCupEntryScene',
    host: 'Facet',
    x: 635,
    y: 640,
    text: 'Those shiny paths are full of sparkles. See how many you can spot!',
    path: '/audio/voice/facet/facet-short-e681cb126b36.mp3',
  },
  {
    scene: 'BeachCupEntryScene',
    host: 'Shellby',
    x: 970,
    y: 505,
    text: 'Welcome to the Beach Cup! Two races on the sand, two out on the waves.',
    path: '/audio/voice/shellby/shellby-short-ea7e2d0d63b4.mp3',
  },
] as const;
for (const route of HUB_VOICE_ROUTES) {
  test(`SOUND-04 resident ${route.host} actual race hub introduction uses exact frozen speech`, async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await seedPipReady(page, false, {
      worldFlags: { 'flag:atmosphere-time-manual-morning': true },
    });
    await traceResidentSpeech(page);
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    await startScene(page, route.scene);
    await positionPlayer(page, route.scene, route.x, route.y);
    await waitForTalkTarget(page, route.scene, route.host);
    await page.keyboard.press('KeyE', { delay: 120 });
    await waitForSpeech(page, route.path);
    expect(
      namedObject(await sceneSnapshot(page, route.scene), 'dialogue-production-body').text,
    ).toBe(route.text);
    await page.keyboard.press('Escape');
    await assertSpeechStopped(page, route.path);
  });
}

test('SOUND-08 Luma hatch reveal plays a single original creature chirrup', async ({ page }) => {
  test.setTimeout(60_000);
  await seedPipReady(page);
  await traceResidentSpeech(page);
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  // A normal user gesture enables audio before the genuine scene reveal.
  await page.mouse.click(10, 10);
  // Audio-only actual scene reveal; the separate full egg journey test owns persistence.
  await startScene(page, 'PipEggHatchScene');
  await waitForVisibleObject(page, 'PipEggHatchScene', 'luma-hatch-reveal');
  const path = '/audio/sfx/activities/luma-chirp.mp3';
  await page.waitForFunction(
    (path) =>
      (
        (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
          .__castVoiceElements ?? []
      ).some((e) => e.src.endsWith(path) && e.currentTime > 0),
    path,
  );
  expect(
    await page.evaluate(
      (path) =>
        (
          (window as typeof window & { __castVoiceElements?: HTMLAudioElement[] })
            .__castVoiceElements ?? []
        ).filter((e) => e.src.endsWith(path)).length,
      path,
    ),
  ).toBe(1);
  await startScene(page, 'TitleScene');
  await assertSpeechStopped(page, path);
});

test('SOUND-04 Marina current fixed fare choice and actual ticket purchase response use authored speech', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seedPipReady(page, false, { items: { 'item:rainbow-run-sparkle': 12 } });
  await traceResidentSpeech(page);
  const scene = 'StarlightBeachScene';
  await page.goto('/?scene=beach&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, scene);
  await positionPlayer(page, scene, 1706, 2443);
  await waitForTalkTarget(page, scene, 'Captain Marina');
  await page.keyboard.press('KeyE', { delay: 120 });
  const first = '/audio/voice/marina/marina-choice-c6cae24e0d50.mp3';
  const follow = '/audio/voice/marina/marina-short-44040f1d7c71.mp3';
  await waitForSpeech(page, first);
  expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
    'The boat is not ready to go yet, but you can buy one advance ticket for 5 Shimmers. Keep it until we sail!',
  );
  await page.keyboard.press('2');
  await waitForSpeech(page, follow);
  expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
    'Here is your ticket! It is safe in your bag. See you when the ferry opens!',
  );
  await assertSpeechStopped(page, first);
  await page.keyboard.press('Escape');
  await assertSpeechStopped(page, follow);
});

test('SOUND-04 Sunny real choice speaks the previously unvoiced fixed racing tip', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await seedPipReady(page);
  await traceResidentSpeech(page);
  await page.goto('/?diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  const scene = 'RainbowRunEntryScene';
  await startScene(page, scene);
  await positionPlayer(page, scene, 715, 832);
  await waitForTalkTarget(page, scene, 'Sunny');
  await page.keyboard.press('KeyE', { delay: 120 });
  await waitForSpeech(page, '/audio/voice/sunny/sunny-short-fa8937ae8d33.mp3');
  await page.keyboard.press('1');
  const follow = '/audio/voice/sunny/sunny-choice-follow-up-1a24d4e85142.mp3';
  await waitForSpeech(page, follow);
  expect(namedObject(await sceneSnapshot(page, scene), 'dialogue-production-body').text).toBe(
    'At Sunrise Sprint, jump a little before you reach a log.',
  );
  await page.keyboard.press('Escape');
  await assertSpeechStopped(page, follow);
});
