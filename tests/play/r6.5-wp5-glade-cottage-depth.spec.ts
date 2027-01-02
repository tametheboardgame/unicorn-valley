import { expect, test, type Page } from '@playwright/test';
import { tapWorldPoint } from '../support/starlightWorld';
import { PIP_STRANGE_EGG_FOUND_FLAG } from '../../src/content/r4EggArc';
import { FIRST_SPARKLE_POSITION, PIP_POSITION } from '../../src/game/intro/PipIntro';
import { PIP_EGG_CLUE_SPOTS } from '../../src/game/story/PipEggArc';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  text: string | null;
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

async function snapshot(page: Page): Promise<DiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    const value = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot();
    if (!value) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return value;
  });
}

async function startScene(page: Page, sceneKey: string): Promise<void> {
  await page.evaluate((key) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.startScene(key);
  }, sceneKey);
  await page.waitForFunction((key) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot().activeScenes.includes(key);
  }, sceneKey);
}

async function finishPipDialogue(page: Page, lines: number) {
  for (let line = 0; line < lines; line += 1) {
    await waitForNamedObject(page, 'MoonflowerGladeScene', 'dialogue-production-continue');
    await clickNamedObject(page, 'MoonflowerGladeScene', 'dialogue-production-continue');
  }
}

function sceneFrom(value: DiagnosticSnapshot, key: string): DiagnosticScene {
  const scene = value.scenes.find((candidate) => candidate.key === key);
  if (!scene) {
    throw new Error(`Missing diagnostics for ${key}.`);
  }
  return scene;
}

test('Moonflower Glade gains authored home-depth interactions', async ({ page }) => {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
  await startScene(page, 'MoonflowerGladeScene');
  await page.waitForFunction(() =>
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .scenes.find(({ key }) => key === 'MoonflowerGladeScene')
      ?.objects.some(({ name }) => name === 'glade-depth:hollow-tree'),
  );

  const glade = sceneFrom(await snapshot(page), 'MoonflowerGladeScene');
  const art = (await getDiagnosticSnapshot(page)).scenes.find(
    (s) => s.key === 'MoonflowerGladeScene',
  );
  if (!art) throw new Error('The Glade is absent.');
  for (const name of [
    'glade-art:grass',
    'glade-art:deck',
    'hollow-tree:oak',
    'cottage-exterior:wall-finish:main',
  ]) {
    expect(art.objects.find((o) => o.name === name)?.textureKey, name).toBe('moonflower:glade');
  }
  expect(
    art.objects.filter((o) => o.name === 'glade-art:rail' && o.textureKey === 'moonflower:glade'),
  ).toHaveLength(2);
  expect(art.objects.some((o) => o.name === 'glade-depth:hollow-tree-open-doorway')).toBe(false);
  expect(glade.objects.some(({ name }) => name === 'glade-depth:hollow-tree')).toBe(true);
  expect(glade.objects.some(({ name }) => name === 'glade-depth:moonflower-bridge')).toBe(true);
  expect(glade.objects.some(({ name }) => name === 'glade-depth:garden-corner')).toBe(true);
});

test('Hollow Tree Nook is a real usable micro-location and Cottage has tactile home verbs', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );

  await startScene(page, 'HollowTreeNookScene');
  let current = sceneFrom(await snapshot(page), 'HollowTreeNookScene');
  expect(current.objects.some(({ name }) => name === 'hollow-tree-nook:room')).toBe(true);
  expect(current.objects.some(({ name }) => name === 'hollow-tree-nook:heart-shelf')).toBe(true);
  expect(current.objects.some(({ name }) => name === 'hollow-tree-nook:exit')).toBe(true);

  const nook = (await getDiagnosticSnapshot(page)).scenes.find(
    (s) => s.key === 'HollowTreeNookScene',
  );
  for (const [part, count] of [
    ['room', 1],
    ['heart-shelf', 1],
    ['memory-shelf', 1],
    ['root-table', 1],
    ['exit', 1],
    ['root-chimes', 3],
    ['mushroom', 3],
  ] as const) {
    expect(
      nook?.objects.filter(
        (o) =>
          o.name === `hollow-tree-nook:${part}` && o.textureKey === 'moonflower:nook' && o.visible,
      ),
      part,
    ).toHaveLength(count);
  }
  await startScene(page, 'CottageInteriorScene');
  await page.waitForFunction(() =>
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .scenes.find(({ key }) => key === 'CottageInteriorScene')
      ?.objects.some(({ name }) => name === 'cottage-furniture:bed-rear'),
  );
  current = sceneFrom(await snapshot(page), 'CottageInteriorScene');
  expect(current.objects.some(({ name }) => name === 'cottage-furniture:bed-rear')).toBe(true);
  expect(current.objects.some(({ name }) => name === 'cottage-furniture:sofa')).toBe(true);
  expect(current.objects.some(({ name }) => name === 'cottage-furniture:tea-table')).toBe(true);
  await expect
    .poll(async () => {
      const value = await getDiagnosticSnapshot(page);
      const cottage = value.scenes.find(({ key }) => key === 'CottageInteriorScene');
      const player = cottage?.objects.find(({ name }) => name === 'world-player-unicorn');
      return {
        inside: value.activeScenes.includes('CottageInteriorScene'),
        atThreshold: !!player && Math.abs(player.x - 750) <= 5 && Math.abs(player.y - 945) <= 5,
        exitPrompt: cottage?.objects.some(
          ({ name, visible, text }) =>
            name === 'exploration-interaction-prompt-label' && visible && text === 'Go outside',
        ),
      };
    })
    .toEqual({ inside: true, atThreshold: true, exitPrompt: false });
});

test('A fresh Pip and egg trail leads through the bridge and Nook and on to Sunbeam', async ({
  page,
}) => {
  const glade = 'MoonflowerGladeScene';
  const nook = 'HollowTreeNookScene';
  const player = 'world-player-unicorn';
  test.setTimeout(90_000);
  await page.goto('/?diagnostics=1');
  await waitForScene(page, 'TitleScene');
  await startScene(page, glade);

  async function nearAndInteract(
    scene: string,
    x: number,
    y: number,
    label: string,
    waitsForScene?: string,
  ) {
    await setArcadeSpritePosition(page, scene, player, x, y);
    await expect
      .poll(
        async () =>
          sceneFrom(await snapshot(page), scene).objects.find(
            ({ name }) => name === 'exploration-interaction-prompt-label',
          )?.text,
      )
      .toBe(label);
    await page.keyboard.press('KeyE', { delay: 110 });
    if (waitsForScene) await waitForScene(page, waitsForScene);
  }

  await setArcadeSpritePosition(page, glade, player, PIP_POSITION.x - 95, PIP_POSITION.y);
  await finishPipDialogue(page, 3);
  await nearAndInteract(glade, FIRST_SPARKLE_POSITION.x, FIRST_SPARKLE_POSITION.y, 'Pick up');
  await nearAndInteract(glade, PIP_POSITION.x - 95, PIP_POSITION.y, 'Talk');
  await finishPipDialogue(page, 3);
  for (const clue of PIP_EGG_CLUE_SPOTS) {
    await waitForNamedObject(page, glade, `pip-trail:${clue.id}`);
    await nearAndInteract(glade, clue.position.x, clue.position.y + 40, clue.actionLabel);
  }
  await nearAndInteract(glade, PIP_POSITION.x - 95, PIP_POSITION.y, 'Talk');
  await finishPipDialogue(page, 2);
  await expect
    .poll(() =>
      page.evaluate(
        (flag) =>
          JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}').world?.flags?.[flag],
        PIP_STRANGE_EGG_FOUND_FLAG,
      ),
    )
    .toBe(true);

  await nearAndInteract(glade, 2140, 729, 'Inspect the spirals');
  await expect
    .poll(
      async () =>
        sceneFrom(await snapshot(page), glade).objects.find(
          ({ name }) => name === 'world-feedback-guidance-text',
        )?.text,
    )
    .toContain('Moonflower Bridge');
  await nearAndInteract(glade, 1396, 916, 'Listen');
  await waitForNamedObject(page, glade, 'glade-depth:hollow-tree-open-doorway');
  await setArcadeSpritePosition(page, glade, player, 2200, 810);
  await page.keyboard.down('ArrowUp');
  try {
    await waitForScene(page, nook);
  } finally {
    await page.keyboard.up('ArrowUp');
  }

  async function pushFrom(x: number, y: number, key: string) {
    await setArcadeSpritePosition(page, nook, player, x, y);
    await page.keyboard.down(key);
    try {
      await page.waitForTimeout(620);
      const state = await getDiagnosticSnapshot(page);
      const rider = state.scenes
        .find(({ key }) => key === nook)
        ?.objects.find(({ name }) => name === player);
      if (!rider) throw new Error('The Nook player could not be found.');
      return rider;
    } finally {
      await page.keyboard.up(key);
    }
  }

  const corner = await pushFrom(943, 253, 'ArrowUp');
  expect(Math.hypot((corner.x - 640) / 484, (corner.y - 393) / 257)).toBeLessThanOrEqual(1.04);
  for (const [x, y, guardY] of [
    [402, 402, 345],
    [868, 402, 345],
    [636, 543, 482],
  ]) {
    const rider = await pushFrom(x, y, 'ArrowUp');
    expect(rider.y).toBeGreaterThan(guardY);
    expect(rider.y).toBeLessThan(y - 15);
  }
  await nearAndInteract(nook, 868, 389, 'Reach for the glow');
  await expect
    .poll(
      async () =>
        sceneFrom(await snapshot(page), nook).objects.find(
          ({ name }) => name === 'world-feedback-guidance-text',
        )?.text,
      { timeout: 7000 },
    )
    .toContain('Sunbeam Village');
  await setArcadeSpritePosition(page, nook, player, 640, 565);
  await page.keyboard.down('ArrowDown');
  try {
    await waitForScene(page, glade);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  await waitForNamedObject(page, glade, 'world-feedback-guidance-text');
  const revisit = (await getDiagnosticSnapshot(page)).scenes.find((s) => s.key === glade);
  expect(
    revisit?.objects.filter(
      (o) =>
        o.name === 'glade-depth:hollow-tree-open-doorway' && o.textureKey === 'moonflower:glade',
    ),
  ).toHaveLength(1);
});

test.describe('Painted Glade targets', () => {
  test.use({ hasTouch: true, viewport: { width: 768, height: 1024 } });
  test('tapping the shelf objects, tree spirals and cottage door uses the existing actions', async ({
    page,
  }) => {
    const glade = 'MoonflowerGladeScene';
    const nook = 'HollowTreeNookScene';
    const player = 'world-player-unicorn';
    await page.goto('/?diagnostics=1');
    await waitForScene(page, 'TitleScene');
    await startScene(page, nook);
    await waitForNamedObject(page, nook, 'hollow-tree-nook:memory-shelf');
    const guidance = async (key: string) =>
      sceneFrom(await snapshot(page), key).objects.find(
        (o) => o.name === 'world-feedback-guidance-text',
      )?.text;
    await setArcadeSpritePosition(page, nook, player, 402, 392);
    await tapWorldPoint(page, nook, { x: 402, y: 266 }, true);
    await expect.poll(() => guidance(nook)).toContain('tiny smooth dents');
    await setArcadeSpritePosition(page, nook, player, 868, 392);
    await tapWorldPoint(page, nook, { x: 868, y: 262 }, true);
    await expect.poll(() => guidance(nook)).toContain('waiting for its clues');
    await startScene(page, glade);
    await waitForNamedObject(page, glade, 'hollow-tree:oak');
    // A fresh game pauses the first trip east for Pip. Read all three lines before tapping.
    await setArcadeSpritePosition(page, glade, player, PIP_POSITION.x - 95, PIP_POSITION.y);
    await finishPipDialogue(page, 3);
    await expect.poll(() => guidance(glade)).toContain('bright green sparkle');
    // Closing dialogue guards the next 160 ms against click-through, even on a fast runner.
    await page.waitForTimeout(180);
    const currentPrompt = async () =>
      sceneFrom(await snapshot(page), glade).objects.find(
        (o) => o.name === 'exploration-interaction-prompt-label',
      )?.text;
    await setArcadeSpritePosition(page, glade, player, 2050, 700);
    await expect.poll(currentPrompt).toBe('Inspect the spirals');
    await tapWorldPoint(page, glade, { x: 2200, y: 551 }, true);
    await expect.poll(() => guidance(glade)).toContain('Moonflower Bridge');
    await setArcadeSpritePosition(page, glade, player, 560, 790);
    await tapWorldPoint(page, glade, { x: 560, y: 540 }, true);
    await waitForScene(page, 'CottageInteriorScene');
  });
});
