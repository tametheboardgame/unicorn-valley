import { expect, test, type Page } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY, type SaveGame } from '../../src/game/save/saveSchema';
import { HOLLOW_TREE_STAR_JAR_ITEM_ID } from '../../src/content/r6GladeHomeContent';
import {
  CRYSTAL_BROOK_WOODS_SIGN,
  CRYSTAL_BROOK_WOODS_THRESHOLD,
} from '../../src/game/world/CrystalBrookMap';
import {
  getDiagnosticSnapshot,
  openDiagnostics,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

const OUTDOOR_REWARDS = [
  'item:rainbow-run-finisher-ribbon',
  'item:crystal-cascade-finisher-ribbon',
  'item:pebble-curiosity-display',
  'item:brook-prism-mobile',
  HOLLOW_TREE_STAR_JAR_ITEM_ID,
  'item:butterfly-window-charm',
] as const;

async function seedReturner(page: Page) {
  const save = createDefaultSave('2026-12-31T10:00:00.000Z');
  save.profile.name = 'Star';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  save.world.flags['flag:atmosphere-time-manual-morning'] = true;
  for (const id of OUTDOOR_REWARDS) save.inventory.itemQuantities[id] = 1;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(value));
        localStorage.setItem(`${key}.schema.${value.schemaVersion}`, JSON.stringify(value));
      }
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

async function quantities(page: Page) {
  return page.evaluate((key) => {
    const save: SaveGame = JSON.parse(localStorage.getItem(key) ?? '{}');
    return save.inventory.itemQuantities;
  }, SAVE_STORAGE_KEY);
}

test('PT-12 PT-29 earned decoration rewards no longer float outside the Cottage but remain on the actual interior shelf', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seedReturner(page);
  const glade = 'MoonflowerGladeScene';
  await startScene(page, glade);
  await waitForNamedObject(page, glade, 'world-player-unicorn');
  await setArcadeSpritePosition(page, glade, 'world-player-unicorn', 850, 1082);
  await page.waitForTimeout(600);
  expect(
    (await objects(page, glade)).some((o) => o.name === 'glade-depth:outdoor-achievement-display'),
  ).toBe(false);
  const before = await quantities(page);
  for (const id of OUTDOOR_REWARDS) expect(before[id]).toBe(1);
  await page.screenshot({ path: test.info().outputPath('glade-former-outdoor-display.png') });

  const cottage = 'CottageInteriorScene';
  await startScene(page, cottage);
  for (const id of OUTDOOR_REWARDS) {
    await waitForNamedObject(page, cottage, `cottage-treasure:${id}`);
  }
  for (const id of OUTDOOR_REWARDS) expect((await quantities(page))[id]).toBe(before[id]);
  await page.screenshot({ path: test.info().outputPath('cottage-treasures-retained.png') });
});

test('PT-13 Nook root chimes retain scenic props but no silent Listen interaction; memory shelf remains accessible', async ({
  page,
}) => {
  await seedReturner(page);
  const nook = 'HollowTreeNookScene';
  await startScene(page, nook);
  await waitForNamedObject(page, nook, 'hollow-tree-nook:room');
  await waitForNamedObject(page, nook, 'world-player-unicorn');
  await setArcadeSpritePosition(page, nook, 'world-player-unicorn', 635, 260);
  await page.waitForTimeout(250);
  const near = await objects(page, nook);
  expect(near.filter((o) => o.name === 'hollow-tree-nook:root-chimes' && o.visible)).toHaveLength(
    3,
  );
  expect(near.some((o) => o.visible && o.text === 'Root chimes')).toBe(false);
  expect(
    near.some(
      (o) => o.visible && o.name === 'exploration-interaction-prompt-label' && o.text === 'Listen',
    ),
  ).toBe(false);
  await page.keyboard.press('KeyE', { delay: 110 });
  expect(
    (await objects(page, nook)).some(
      (o) => o.visible && o.text?.includes('Three hanging roots tap'),
    ),
  ).toBe(false);
  await setArcadeSpritePosition(page, nook, 'world-player-unicorn', 402, 392);
  await expect
    .poll(
      async () =>
        (await objects(page, nook)).find(
          (o) => o.name === 'exploration-interaction-prompt-label' && o.visible,
        )?.text,
    )
    .toBe('Inspect');
  await page.keyboard.press('KeyE', { delay: 110 });
  await expect
    .poll(
      async () =>
        (await objects(page, nook)).find(
          (o) => o.name === 'world-feedback-guidance-text' && o.visible,
        )?.text,
    )
    .toContain('tiny smooth dents');
});

test('PT-28 audit the Crystal Brook Woods sign without deleting the real gateway', async ({
  page,
}) => {
  await seedReturner(page);
  const brook = 'CrystalBrookScene';
  await startScene(page, brook);
  await waitForNamedObject(page, brook, 'world-player-unicorn');
  await waitForNamedObject(
    page,
    brook,
    'r6-region-gateway-art:crystal-brook:whispering-woods-sign',
  );
  await setArcadeSpritePosition(
    page,
    brook,
    'world-player-unicorn',
    CRYSTAL_BROOK_WOODS_SIGN.x + 122,
    CRYSTAL_BROOK_WOODS_SIGN.y + 50,
  );
  await page.waitForTimeout(1000);
  expect(
    (await objects(page, brook)).some(
      (o) => o.name === 'r6-region-gateway-art:crystal-brook:whispering-woods-sign' && o.visible,
    ),
  ).toBe(true);
  await page.screenshot({ path: test.info().outputPath('crystal-brook-woods-sign-audit.png') });
  await test.info().attach('woods-sign-nearby-named-objects', {
    body: JSON.stringify(
      (await objects(page, brook)).filter(
        (o) =>
          o.visible &&
          Math.hypot(o.x - CRYSTAL_BROOK_WOODS_SIGN.x, o.y - CRYSTAL_BROOK_WOODS_SIGN.y) <= 320,
      ),
      null,
      2,
    ),
    contentType: 'application/json',
  });
  await setArcadeSpritePosition(
    page,
    brook,
    'world-player-unicorn',
    CRYSTAL_BROOK_WOODS_THRESHOLD.approach.x,
    CRYSTAL_BROOK_WOODS_THRESHOLD.approach.y,
  );
  await page.keyboard.down('ArrowRight');
  try {
    await waitForScene(page, 'WhisperingWoodsScene');
  } finally {
    await page.keyboard.up('ArrowRight');
  }
});
