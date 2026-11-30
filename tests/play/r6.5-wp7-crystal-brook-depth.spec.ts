import { expect, type Page, test } from '@playwright/test';
import {
  CRYSTAL_GROTTO_BELL_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_BRIGHT_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_LOW_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_OPEN_FLAG,
  ECHO_CRYSTAL_CHIME_ITEM_ID,
  ECHO_CRYSTAL_SONG_QUEST_ID,
} from '../../src/content/r6CrystalBrookDepthContent';
import { CRYSTAL_BROOK_GROTTO_THRESHOLD } from '../../src/game/world/CrystalBrookMap';
import {
  clickNamedObject,
  isNamedObjectVisible,
  setArcadeSpritePosition,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  text: string | null;
  visible: boolean;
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
  await page.waitForFunction((key) => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    try {
      diagnostics?.startScene(key);
      return diagnostics?.snapshot().activeScenes.includes(key) ?? false;
    } catch {
      return false;
    }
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

test('Crystal Brook exposes repeated non-race curiosity and an Echo resident', async ({ page }) => {
  await waitForDiagnostics(page);
  await startScene(page, 'CrystalBrookScene');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = diagnostics?.snapshot().scenes.find(({ key }) => key === 'CrystalBrookScene');
    return (
      scene?.objects.some(({ name }) => name === 'brook-depth:crystal-grotto-entrance') ?? false
    );
  });

  const brook = await sceneSnapshot(page, 'CrystalBrookScene');
  const depthObjects = brook.objects.filter(({ name }) => name.startsWith('brook-depth:'));
  // Echo's body is now the only conversation affordance: no detached lyric marker.
  expect(depthObjects.some(({ name }) => name === 'brook-depth:echo-crystal-song')).toBe(false);
  expect(depthObjects.some(({ name }) => name === 'brook-depth:crystal-grotto')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'brook-depth:waterfall-mist')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'brook-depth:reflection-pool')).toBe(true);
  expect(depthObjects.some(({ name }) => name === 'brook-depth:singing-crystals')).toBe(true);
  expect(depthObjects.length).toBeGreaterThanOrEqual(9);
  expect(brook.objects.some(({ name }) => name === 'supporting-resident:resident:echo')).toBe(true);
});

test('Crystal Grotto is a real movable micro-location with three authored notes', async ({
  page,
}) => {
  await waitForDiagnostics(page);
  await startScene(page, 'CrystalGrottoScene');
  await page.waitForFunction(() => {
    const diagnostics = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = diagnostics?.snapshot().scenes.find(({ key }) => key === 'CrystalGrottoScene');
    return scene?.objects.some(({ name }) => name === 'crystal-grotto:room') ?? false;
  });

  const grotto = await sceneSnapshot(page, 'CrystalGrottoScene');
  expect(grotto.objects.some(({ name }) => name === 'crystal-grotto:room')).toBe(true);
  expect(grotto.objects.some(({ name }) => name === 'crystal-grotto:pool')).toBe(true);
  expect(grotto.objects.some(({ name }) => name === 'crystal-grotto:low-crystal')).toBe(true);
  expect(grotto.objects.some(({ name }) => name === 'crystal-grotto:bright-crystal')).toBe(true);
  expect(grotto.objects.some(({ name }) => name === 'crystal-grotto:bell-crystal')).toBe(true);
  expect(grotto.objects.some(({ name }) => name === 'crystal-grotto:exit')).toBe(true);
});

test('Echo’s song opens the Grotto, awards the chime and stays complete after reload', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const brook = 'CrystalBrookScene';
  const opening = 'CrystalariumActivityScene';
  const grotto = 'CrystalGrottoScene';
  const { x: doorX, y: archY } = CRYSTAL_BROOK_GROTTO_THRESHOLD.position;
  const doorY = archY - 65;
  const holdKeyUntil = async (key: string, confirmed: () => Promise<void>) => {
    await page.keyboard.down(key);
    try {
      await confirmed();
    } finally {
      await page.keyboard.up(key);
    }
  };

  await waitForDiagnostics(page);
  await startScene(page, brook);
  await waitForNamedObject(page, brook, 'brook-depth:crystal-grotto-entrance');
  await setArcadeSpritePosition(page, brook, 'world-player-unicorn', doorX, doorY);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, brook)).objects.find(
          ({ name }) => name === 'exploration-interaction-prompt-label',
        )?.text,
    )
    .toBe('Listen at the sealed arch');

  await waitForNamedObject(page, brook, 'supporting-resident:resident:echo');
  const echo = (await sceneSnapshot(page, brook)).objects.find(
    ({ name }) => name === 'supporting-resident:resident:echo',
  );
  if (!echo) throw new Error('Echo’s resident is missing.');
  await setArcadeSpritePosition(page, brook, 'world-player-unicorn', echo.x - 35, echo.y);
  await expect
    .poll(async () => {
      const { objects } = await sceneSnapshot(page, brook);
      return ['exploration-interaction-prompt-label', 'exploration-tablet-hint'].map(
        (target) => objects.find(({ name, visible }) => name === target && visible)?.text,
      );
    })
    .toEqual(['Talk', 'Echo']);
  await holdKeyUntil('KeyE', async () => {
    await expect
      .poll(
        async () =>
          (await sceneSnapshot(page, brook)).objects.find(
            ({ name, visible }) => name === 'dialogue-production-speaker-name' && visible,
          )?.text,
      )
      .toBe('Echo');
  });
  await holdKeyUntil('Escape', async () => {
    await expect
      .poll(() => isNamedObjectVisible(page, brook, 'dialogue-production-panel'))
      .toBe(false);
  });

  await setArcadeSpritePosition(page, brook, 'world-player-unicorn', doorX, doorY);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, brook)).objects.find(
          ({ name }) => name === 'exploration-interaction-prompt-label',
        )?.text,
    )
    .toBe('Play opening melody');
  await holdKeyUntil('KeyE', () => waitForScene(page, opening));
  await waitForNamedObject(page, opening, 'crystalarium-cell:0');
  for (const index of [0, 5, 2, 4, 1, 6]) {
    await clickNamedObject(page, opening, `crystalarium-cell:${index}`);
  }
  await waitForNamedObject(page, opening, 'crystalarium-finish');
  await clickNamedObject(page, opening, 'crystalarium-finish');

  await waitForScene(page, brook);
  await setArcadeSpritePosition(page, brook, 'world-player-unicorn', doorX, doorY);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, brook)).objects.find(
          ({ name }) => name === 'exploration-interaction-prompt-label',
        )?.text,
    )
    .toBe('Go inside');
  await holdKeyUntil('KeyE', () => waitForScene(page, grotto));
  const getStoryState = () =>
    page.evaluate(
      ({ flagId, questId, itemId }) => {
        const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
        return {
          open: save.world?.flags[flagId],
          progress: save.quests?.byQuestId[questId]?.status,
          chimes: save.inventory?.itemQuantities[itemId] ?? 0,
        };
      },
      {
        flagId: CRYSTAL_GROTTO_OPEN_FLAG,
        questId: ECHO_CRYSTAL_SONG_QUEST_ID,
        itemId: ECHO_CRYSTAL_CHIME_ITEM_ID,
      },
    );
  await expect.poll(getStoryState).toEqual({ open: true, progress: 'active', chimes: 0 });

  for (const [x, y, discovery] of [
    [315, 365, CRYSTAL_GROTTO_LOW_NOTE_DISCOVERY_ID],
    [650, 245, CRYSTAL_GROTTO_BRIGHT_NOTE_DISCOVERY_ID],
    [955, 390, CRYSTAL_GROTTO_BELL_NOTE_DISCOVERY_ID],
  ] as const) {
    await setArcadeSpritePosition(page, grotto, 'world-player-unicorn', x, y);
    await expect
      .poll(
        async () =>
          (await sceneSnapshot(page, grotto)).objects.find(
            ({ name }) => name === 'exploration-interaction-prompt-label',
          )?.text,
      )
      .toBe('Tap gently');
    await holdKeyUntil('KeyE', async () => {
      await expect
        .poll(() =>
          page.evaluate(
            (id) =>
              JSON.parse(
                localStorage.getItem('unicorn-valley.save') ?? '{}',
              ).collections?.discoveryIds.includes(id),
            discovery,
          ),
        )
        .toBe(true);
    });
  }
  await expect.poll(getStoryState).toEqual({ open: true, progress: 'completed', chimes: 1 });

  await page.reload();
  await waitForScene(page, 'TitleScene');
  await expect.poll(getStoryState).toEqual({ open: true, progress: 'completed', chimes: 1 });
});
