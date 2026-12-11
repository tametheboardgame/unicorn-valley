import { expect, type Page, test } from '@playwright/test';
import {
  LUMA_COMPANION_HATCHED_FLAG,
  PIP_STRANGE_EGG_FOUND_FLAG,
} from '../../src/content/r4EggArc';
import { CRYSTAL_GROTTO_GLOWING_FLAG } from '../../src/content/r6CrystalBrookDepthContent';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../src/content/r6GladeHomeContent';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import {
  getDiagnosticSnapshot,
  isNamedObjectVisible,
  setArcadeSpritePosition,
  startScene,
  waitForDiagnostics,
  waitForNamedObject,
} from '../support/browserDiagnostics';

interface DiagnosticObject {
  type: string;
  name: string;
  text: string | null;
  x: number;
  y: number;
  displayWidth: number;
  displayHeight: number;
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
}

async function villageSnapshot(page: Page): Promise<DiagnosticScene> {
  const value = await page.evaluate(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!api) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return api.snapshot();
  });
  const village = value.scenes.find(({ key }) => key === 'SunbeamVillageScene');
  if (!village) {
    throw new Error('Missing Sunbeam Village diagnostics.');
  }
  return village;
}

test('H3.1 removes legacy square, through-path residue and fake shopkeeper presentation', async ({
  page,
}) => {
  await page.goto('/?scene=village&diagnostics=1');

  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const village = api?.snapshot().scenes.find(({ key }) => key === 'SunbeamVillageScene');
    return Boolean(
      village?.objects.some(({ name }) => name === 'sunbeam-composition:base') &&
        village.objects.some(
          ({ name }) => name === 'environment-production:sunbeam-village:anchor',
        ),
    );
  });

  const village = await villageSnapshot(page);

  expect(village.objects.some(({ name }) => name === 'sunbeam-composition:base')).toBe(true);
  expect(village.objects.some(({ name }) => name === 'sunbeam-composition:grass')).toBe(false);

  const legacySquare = village.objects.find(
    (object) =>
      object.type === 'Rectangle' &&
      Math.abs(object.x - 1500) <= 1 &&
      Math.abs(object.y - 1050) <= 1 &&
      Math.abs(object.displayWidth - 1220) <= 1 &&
      Math.abs(object.displayHeight - 690) <= 1,
  );
  expect(legacySquare).toBeUndefined();
  expect(village.objects.some(({ text }) => text === 'Shopkeeper')).toBe(false);
  expect(
    village.objects.some(
      ({ type, name }) => type === 'Graphics' && name === 'world-traversal-polish-detail',
    ),
  ).toBe(false);

  for (const layer of ['anchor', 'background', 'ambient']) {
    expect(
      village.objects.some(
        ({ name }) => name === `environment-production:sunbeam-village:${layer}`,
      ),
    ).toBe(true);
  }

  for (const shopId of ['bakery', 'accessory-shop', 'library']) {
    expect(village.objects.some(({ name }) => name === `village-shopfront:${shopId}:wall`)).toBe(
      true,
    );
  }
});

test('Pip gives the route to Echo from Sunbeam after the Nook discovery', async ({ page }) => {
  const village = 'SunbeamVillageScene';
  const pip = 'core-npc:pip:world';
  const save = createDefaultSave('2026-12-10T12:00:00.000Z');
  save.world.flags[PIP_STRANGE_EGG_FOUND_FLAG] = true;
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.collections.discoveryIds.push(HOLLOW_TREE_HEART_DISCOVERY_ID);
  await page.addInitScript((state) => {
    if (!localStorage.getItem('unicorn-valley.save')) {
      const serialised = JSON.stringify(state);
      localStorage.setItem('unicorn-valley.save', serialised);
      localStorage.setItem(`unicorn-valley.save.schema.${state.schemaVersion}`, serialised);
    }
  }, save);
  const pipArt = page.waitForResponse((response) =>
    response.url().endsWith('/assets/unicorn/pip-painted.webp'),
  );
  await page.goto('/?scene=village&diagnostics=1');
  await waitForNamedObject(page, village, pip);
  expect((await pipArt).ok()).toBe(true);
  const resident = (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === village)
    ?.objects.find(({ name }) => name === pip);
  expect(resident?.textureKey).toBe('core-npc-production:pip:happy');
  expect(
    (await villageSnapshot(page)).objects.some(({ text, visible }) => text === 'Pip' && visible),
  ).toBe(true);
  if (!resident) throw new Error('Pip is unavailable.');
  await setArcadeSpritePosition(page, village, 'world-player-unicorn', resident.x - 52, resident.y);
  await page.keyboard.down('KeyE');
  try {
    await waitForNamedObject(page, village, 'dialogue-production-body', { polling: 75 });
  } finally {
    await page.keyboard.up('KeyE');
  }
  const conversation = (await villageSnapshot(page)).objects.find(
    ({ name, visible }) => name === 'dialogue-production-body' && visible,
  );
  expect(conversation?.text).toContain('Find Echo');
  await page.keyboard.press('Escape');
  const glade = 'MoonflowerGladeScene';
  await startScene(page, glade);
  await waitForNamedObject(page, glade, 'world-player-unicorn');
  expect(await isNamedObjectVisible(page, glade, pip)).toBe(false);
  await startScene(page, village);
  await waitForNamedObject(page, village, pip);
  await page.evaluate((flag) => {
    const saved = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
    saved.world.flags[flag] = true;
    const serialised = JSON.stringify(saved);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem(`unicorn-valley.save.schema.${saved.schemaVersion}`, serialised);
  }, CRYSTAL_GROTTO_GLOWING_FLAG);
  await setArcadeSpritePosition(page, village, 'world-player-unicorn', resident.x - 52, resident.y);
  await page.keyboard.press('KeyE');
  await expect
    .poll(
      async () =>
        (await villageSnapshot(page)).objects.find(
          ({ name, visible }) => name === 'dialogue-production-body' && visible,
        )?.text,
    )
    .toContain('Go straight to the Cottage');
  await page.evaluate(
    (flags) => {
      const saved = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
      for (const flag of flags) saved.world.flags[flag] = true;
      const serialised = JSON.stringify(saved);
      localStorage.setItem('unicorn-valley.save', serialised);
      localStorage.setItem(`unicorn-valley.save.schema.${saved.schemaVersion}`, serialised);
    },
    [CRYSTAL_GROTTO_GLOWING_FLAG, LUMA_COMPANION_HATCHED_FLAG],
  );
  await page.reload();
  await waitForDiagnostics(page);
  await startScene(page, village);
  await waitForNamedObject(page, village, 'sunbeam-composition:base');
  expect(await isNamedObjectVisible(page, village, pip)).toBe(false);
});
