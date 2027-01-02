import { expect, type Page, test } from '@playwright/test';
import { LOOKOUT_CHIME_CUES } from '../../src/game/audio/WorldSoundEffects';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { AUDIO_CATALOGUE } from '../../src/generated/audioCatalogue';
import {
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
} from '../support/browserDiagnostics';

const PLAYER = 'world-player-unicorn';
const WORLD_CUE_PREFIX = '/audio/sfx/world/';
const pathFor = (cue: string) => `${WORLD_CUE_PREFIX}${cue}.mp3`;
const available = (cue: string) => AUDIO_CATALOGUE.some(({ path }) => path === pathFor(cue));
interface Probe {
  created: string[];
  played: { path: string; volume: number }[];
}

async function openGame(page: Page): Promise<void> {
  const save = createDefaultSave();
  save.profile.name = 'Sound tester';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.clear();
      localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem('unicorn-valley.save.schema.2', JSON.stringify(value));
      const probe: Probe = { created: [], played: [] };
      const native = window.Audio;
      window.Audio = new Proxy(native, {
        construct(target, args) {
          const element = Reflect.construct(target, args) as HTMLAudioElement;
          const path = element.src ? new URL(element.src, location.href).pathname : '';
          if (path.includes('/audio/sfx/')) {
            probe.created.push(path);
            element.addEventListener('playing', () =>
              probe.played.push({ path, volume: element.volume }),
            );
          }
          return element;
        },
      });
      Object.assign(window, { worldSoundProbe: probe });
    },
    { key: SAVE_STORAGE_KEY, value: save },
  );
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
  // Real gesture unlocks native audio before entering the test destinations.
  await page.keyboard.press('Shift');
}

async function readProbe(page: Page): Promise<Probe> {
  return page.evaluate(() => (window as unknown as { worldSoundProbe: Probe }).worldSoundProbe);
}
async function count(page: Page, path?: string): Promise<number> {
  return (await readProbe(page)).played.filter(
    (item) =>
      item.volume > 0 &&
      (path ? item.path === path : item.path.startsWith(`${WORLD_CUE_PREFIX}hoof-`)),
  ).length;
}

async function place(page: Page, scene: string, x: number, y: number): Promise<void> {
  await waitForNamedObject(page, scene, PLAYER);
  await setArcadeSpritePosition(page, scene, PLAYER, x, y);
  // A diagnostic teleport itself is not movement and must never play a step.
  await page.waitForTimeout(250);
}

async function playerX(page: Page, scene: string): Promise<number> {
  const snapshot = await getDiagnosticSnapshot(page);
  const player = snapshot.scenes
    .find(({ key }) => key === scene)
    ?.objects.find(({ name }) => name === PLAYER);
  if (!player) throw new Error(`Missing world player in ${scene}`);
  return player.x;
}

async function walk(page: Page, scene: string, cue: string, x: number, y: number): Promise<void> {
  expect(available(cue), `Missing qualified ${cue} asset`).toBe(true);
  await place(page, scene, x, y);
  const before = await count(page, pathFor(cue));
  const initialX = await playerX(page, scene);
  await page.keyboard.down('ArrowRight');
  try {
    // Wait for actual displacement, rather than assuming fixed timing on software renderers.
    await expect
      .poll(async () => (await playerX(page, scene)) - initialX, {
        timeout: 18_000,
        intervals: [500, 1000],
      })
      .toBeGreaterThan(90);
    await expect.poll(() => count(page, pathFor(cue)), { timeout: 10_000 }).toBeGreaterThan(before);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await page.waitForTimeout(500);
  const rested = await count(page);
  await page.waitForTimeout(450);
  expect(await count(page)).toBe(rested);
}

test('world hoofsteps track actual grass and paved route movement, idle and blocked walking', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openGame(page);
  await startScene(page, 'MoonflowerGladeScene');
  await walk(page, 'MoonflowerGladeScene', 'hoof-grass', 500, 1050);
  // At a solid western boundary the player may settle by a few pixels once,
  // but sustained blocked input must not create a repeating step sequence.
  await place(page, 'MoonflowerGladeScene', 95, 1100);
  await page.keyboard.down('ArrowLeft');
  try {
    await page.waitForTimeout(450);
    const blocked = await count(page);
    await page.waitForTimeout(600);
    expect(await count(page)).toBe(blocked);
  } finally {
    await page.keyboard.up('ArrowLeft');
  }

  await startScene(page, 'SunbeamVillageScene');
  await walk(page, 'SunbeamVillageScene', 'hoof-stone', 420, 950);
  const probe = await readProbe(page);
  for (const cue of ['hoof-grass', 'hoof-stone']) {
    expect(probe.created.filter((path) => path === pathFor(cue)).length).toBe(1);
  }
});

test('wood and sand use different physical hoof sounds on the beach and in the cottage', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await openGame(page);
  await startScene(page, 'StarlightBeachScene');
  await walk(page, 'StarlightBeachScene', 'hoof-wood', 420, 1128);
  await walk(page, 'StarlightBeachScene', 'hoof-sand', 420, 1450);
  await startScene(page, 'CottageInteriorScene');
  await walk(page, 'CottageInteriorScene', 'hoof-wood', 500, 850);
  const probe = await readProbe(page);
  for (const cue of ['hoof-wood', 'hoof-sand']) {
    expect(probe.created.filter((path) => path === pathFor(cue)).length).toBe(1);
  }
});

test('fountain has a reachable secondary Splash action with its authored water sound', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await openGame(page);
  const scene = 'SunbeamVillageScene';
  await startScene(page, scene);
  await place(page, scene, 1750, 1100);
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === scene)
          ?.objects.find(
            ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
          )?.text,
    )
    .toBe('Splash');
  const before = await count(page, pathFor('fountain-splash'));
  await page.keyboard.press('KeyE');
  await expect.poll(() => count(page, pathFor('fountain-splash'))).toBe(before + 1);
});

test('Lookout bell, random ten-tone chimes and the bridge crystal play their own authored cues on actual interactions', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openGame(page);
  const activated = async (scene: string, interaction: string, label: string, cue: string) => {
    expect(available(cue)).toBe(true);
    await waitForNamedObject(page, scene, `interaction-direct-zone:${interaction}`);
    // The diagnostic zone positions are world coordinates, not camera-relative
    // canvas pixels. Use the in-world prompt and genuine keyboard interaction.
    await expect
      .poll(
        async () =>
          (await getDiagnosticSnapshot(page)).scenes
            .find(({ key }) => key === scene)
            ?.objects.find(
              ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
            )?.text,
      )
      .toBe(label);
    const before = await count(page, pathFor(cue));
    await page.keyboard.press('KeyE');
    await expect.poll(() => count(page, pathFor(cue)), { timeout: 12_000 }).toBe(before + 1);
  };
  const meadow = 'RainbowMeadowScene';
  await startScene(page, meadow);
  await place(page, meadow, 1045, 472);
  await activated(meadow, 'interaction:meadow-depth:windmill-bell', 'Ring', 'lookout-bell');
  const lookout = 'WindmillLookoutScene';
  await startScene(page, lookout);
  await place(page, lookout, 325, 430);
  const pool = LOOKOUT_CHIME_CUES.map(pathFor);
  for (const cue of LOOKOUT_CHIME_CUES) expect(available(cue)).toBe(true);
  await waitForNamedObject(page, lookout, 'interaction-direct-zone:interaction:windmill-chimes');
  await expect
    .poll(
      async () =>
        (await getDiagnosticSnapshot(page)).scenes
          .find(({ key }) => key === lookout)
          ?.objects.find(
            ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
          )?.text,
    )
    .toBe('Listen');
  const plays = async () =>
    (await readProbe(page)).played.filter((item) => pool.includes(item.path));
  let previous: string | undefined;
  for (let tap = 0; tap < 12; tap++) {
    const before = (await plays()).length;
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await plays()).length, { timeout: 12_000 }).toBe(before + 1);
    const latest = (await plays()).at(-1);
    expect(latest?.path).not.toBe(previous);
    expect(latest?.volume).toBeGreaterThan(0);
    previous = latest?.path;
  }
  const brook = 'CrystalBrookScene';
  await startScene(page, brook);
  await place(page, brook, 2440, 1170);
  await activated(
    brook,
    'interaction:brook-depth:singing-crystals',
    'Tap a crystal',
    'brook-crystal-tap',
  );
});

test('wading produces wet hoof sounds through real movement and stops when idle', async ({
  page,
}) => {
  test.setTimeout(100_000);
  await openGame(page);
  await startScene(page, 'RainbowMeadowScene');
  await walk(page, 'RainbowMeadowScene', 'hoof-water', 2920, 1260);
});
