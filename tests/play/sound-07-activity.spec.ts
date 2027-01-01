import { expect, type Page, test } from '@playwright/test';
import { ACTIVITY_SFX_CUES, type ActivitySfxCue } from '../../src/content/activityAudioCues';
import { SHIMMER_ITEM_ID } from '../../src/game/economy/ShimmerEconomyService';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import {
  arcadeVendingApproach,
  STARLIGHT_ARCADE_VENDING,
} from '../../src/game/world/StarlightArcadeMap';
import {
  BEACH_ARCADE_DOOR,
  STARLIGHT_BEACH_LOCATION_ID,
} from '../../src/game/world/StarlightBeachMap';
import { AUDIO_CATALOGUE } from '../../src/generated/audioCatalogue';
import { arcadeCanvas } from '../support/arcadeCanvas';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForNamedObject,
  waitForReadySceneSnapshot,
  waitForScene,
} from '../support/browserDiagnostics';
import { movePlayer, tapWorldPoint } from '../support/starlightWorld';

type Probe = { path: string; played: boolean };
type AudioWindow = typeof window & { __activityAudio?: { clips: Probe[]; tones: number[] } };

async function installProbe(page: Page) {
  await page.addInitScript(() => {
    const clips: Probe[] = [];
    const tones: number[] = [];
    const nativeAudio = window.Audio;
    window.Audio = new Proxy(nativeAudio, {
      construct(target, args) {
        const audio = Reflect.construct(target, args) as HTMLAudioElement;
        if (audio.src.includes('/audio/sfx/')) {
          const request: Probe = { path: new URL(audio.src).pathname, played: false };
          clips.push(request);
          audio.addEventListener('playing', () => {
            request.played = true;
          });
        }
        return audio;
      },
    });
    const nativeOsc = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const node = nativeOsc.call(this);
      const nativeStart = node.start;
      node.start = (...args) => {
        tones.push(node.frequency.value);
        return nativeStart.apply(node, args);
      };
      return node;
    };
    (window as AudioWindow).__activityAudio = { clips, tones };
  });
}
const audio = (page: Page) =>
  page.evaluate(() => (window as AudioWindow).__activityAudio ?? { clips: [], tones: [] });
type Snapshot = Awaited<ReturnType<typeof audio>>;
const cuePath = (cue: ActivitySfxCue) => `/audio/sfx/activities/${cue}.mp3`;
const authored = (cue: ActivitySfxCue) => AUDIO_CATALOGUE.some(({ path }) => path === cuePath(cue));
async function heard(page: Page, before: Snapshot, cue: ActivitySfxCue) {
  expect(authored(cue)).toBe(true);
  await expect
    .poll(
      async () =>
        (await audio(page)).clips
          .slice(before.clips.length)
          .filter(({ path, played }) => path === cuePath(cue) && played).length,
    )
    .toBeGreaterThan(0);
}
async function tap(page: Page, scene: string, name: string) {
  const frame = await waitForReadySceneSnapshot(page, scene, name);
  const hit = frame.objects.find((o) => o.name === name && o.visible && o.interactive);
  if (!hit) throw new Error(`Missing action ${name}`);
  await (await arcadeCanvas(page)).tap(hit.x, hit.y);
}
const label = async (page: Page, scene: string, name: string) =>
  (await getDiagnosticSnapshot(page)).scenes
    .find(({ key }) => key === scene)
    ?.objects.find((o) => o.name === name && o.visible)?.text;
async function practice(page: Page, id: string, scene: string, variant?: string) {
  await openDiagnostics(page);
  await waitForScene(page, 'TitleScene');
  await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
  const hub = 'JustGamesScene';
  await waitForScene(page, hub);
  // Use the same real carousel route as table/cabinet practice.
  await clickNamedObject(page, hub, 'just-games-catalogue-next');
  await clickNamedObject(page, hub, `just-games-card:${id}`);
  if (variant) await clickNamedObject(page, hub, `just-games-variant:${variant}`);
  await clickNamedObject(page, hub, 'just-games-play');
  await waitForScene(page, scene);
}
async function assertNoOldUi(page: Page, before: Snapshot) {
  expect(
    (await audio(page)).clips
      .slice(before.clips.length)
      .filter(({ path }) => path.endsWith('/ui-soft-chime.mp3')),
  ).toHaveLength(0);
}

test.describe('activity audio native input', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('all eight exact local authored effects fetch and decode natively', async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto(cuePath('table-tap'));
    const original = ACTIVITY_SFX_CUES.slice(0, 8);
    expect(original.every(authored)).toBe(true);
    const durations = await page.evaluate(async (paths) => {
      const context = new AudioContext();
      try {
        return await Promise.all(
          paths.map(async (path) => {
            const response = await fetch(path);
            if (!response.ok) throw new Error(`Missing ${path}`);
            return (await context.decodeAudioData(await response.arrayBuffer())).duration;
          }),
        );
      } finally {
        await context.close();
      }
    }, original.map(cuePath));
    expect(durations).toHaveLength(8);
    expect(durations.every((duration) => duration > 0.08 && duration < 1)).toBe(true);
  });
  test('SOUND-08 nine new crystal, race and hatch effects fetch and decode natively', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto(cuePath('crystal-grow'));
    const added = ACTIVITY_SFX_CUES.slice(8, 17);
    expect(added).toHaveLength(9);
    expect(added.every(authored)).toBe(true);
    const durations = await page.evaluate(async (paths) => {
      const context = new AudioContext();
      try {
        return await Promise.all(
          paths.map(async (path) => {
            const response = await fetch(path);
            if (!response.ok) throw new Error('Missing ' + path);
            return (await context.decodeAudioData(await response.arrayBuffer())).duration;
          }),
        );
      } finally {
        await context.close();
      }
    }, added.map(cuePath));
    expect(durations).toHaveLength(9);
    expect(durations.every((duration) => duration > 0.35 && duration < 1.6)).toBe(true);
  });
  test('real Harbour billiards shot and pocket, no duplicate UI or adventure save', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await installProbe(page);
    const scene = 'TidepoolBilliardsScene';
    await practice(page, 'tidepool-billiards', scene);
    await tap(page, scene, 'tidepool-billiards-rack-0');
    await tap(page, scene, 'tidepool-billiards-action');
    await expect.poll(() => label(page, scene, 'tidepool-billiards-action-label')).toBe('Shoot');
    const before = await audio(page);
    await tap(page, scene, 'tidepool-billiards-action');
    await heard(page, before, 'table-tap');
    await expect
      .poll(() => label(page, scene, 'tidepool-billiards-tally'))
      .toContain('1 of 3 pocketed');
    await heard(page, before, 'table-score');
    await assertNoOldUi(page, before);
    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBeNull();
  });
  test('reel stops play independently via touch and keyboard; global mute prevents repeat feedback', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await installProbe(page);
    const scene = 'StarlightReelsScene';
    await practice(page, 'starlight-reels', scene, 'easy');
    await tap(page, scene, 'starlight-reels-action');
    await expect.poll(() => label(page, scene, 'starlight-reels-action-label')).toBe('Stop reel 1');
    const before = await audio(page);
    await tap(page, scene, 'starlight-reels-action');
    await expect.poll(() => label(page, scene, 'starlight-reels-action-label')).toBe('Stop reel 2');
    await heard(page, before, 'mechanical-spin');
    await assertNoOldUi(page, before);
    const next = await audio(page);
    await page.keyboard.press('KeyS');
    await expect.poll(() => label(page, scene, 'starlight-reels-action-label')).toBe('Stop reel 3');
    await heard(page, next, 'mechanical-spin');
    await assertNoOldUi(page, next);
    await page.locator('.global-mute-button').click();
    const muted = await audio(page);
    await tap(page, scene, 'starlight-reels-action');
    await expect.poll(() => label(page, scene, 'starlight-reels-action-label')).toBe('Play again');
    expect((await audio(page)).clips).toHaveLength(muted.clips.length);
    expect((await audio(page)).tones).toHaveLength(muted.tones.length);
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBeNull();
  });
  test('Moonbeam mini golf uses the authored audio for a committed putt', async ({ page }) => {
    test.setTimeout(75_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.addInitScript(() => localStorage.clear());
    await installProbe(page);
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');
    for (let i = 0; i < 2; i++)
      await clickNamedObject(page, 'JustGamesScene', 'just-games-catalogue-next');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:moonbeam-golf');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await expect(page.getByText(/Free practice · Six holes/)).toBeVisible();
    await page.getByRole('button', { name: 'Solo', exact: true }).click();
    await page.getByRole('button', { name: 'Skip tutorial' }).click();
    const score = page.locator('dialog section span');
    await expect(score).toContainText('Strokes 0');
    const before = await audio(page);
    await page.keyboard.press('Space');
    await expect(score).toContainText('Strokes 1');
    await heard(page, before, 'golf-strike');
    await page.getByRole('button', { name: 'Exit', exact: true }).click();
    await waitForScene(page, 'JustGamesScene');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBeNull();
  });
  test('Adventure vending uses real paid purchase, invalid code never dispenses', async ({
    page,
  }) => {
    test.setTimeout(65_000);
    await installProbe(page);
    const save = createDefaultSave();
    save.profile.name = 'Sound tester';
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 12;
    save.activities.starlightArcade = { tickets: 7 };
    await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key: SAVE_STORAGE_KEY,
      seed: save,
    });
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    await clickNamedObject(page, 'TitleScene', 'title-menu-continue');
    const beach = 'StarlightBeachScene';
    const scene = 'StarlightArcadeScene';
    await waitForNamedObject(page, beach, 'world-player-unicorn');
    await movePlayer(page, beach, BEACH_ARCADE_DOOR.outside.x, BEACH_ARCADE_DOOR.outside.y);
    await page.keyboard.down('ArrowUp');
    try {
      await waitForNamedObject(page, scene, 'starlight-arcade-interior');
    } finally {
      await page.keyboard.up('ArrowUp');
    }
    const machine = STARLIGHT_ARCADE_VENDING[0];
    const approach = arcadeVendingApproach(machine);
    await movePlayer(page, scene, approach.x, approach.y);
    await tapWorldPoint(page, scene, machine, true);
    await waitForNamedObject(page, scene, 'starlight-vending-key-ok');
    const press = (key: string) => tap(page, scene, `starlight-vending-key-${key}`);
    const feedback = () => label(page, scene, 'starlight-vending-feedback');
    await press('9');
    await press('9');
    const invalid = await audio(page);
    await press('ok');
    await expect.poll(feedback).toContain('Choose one of the numbers');
    expect((await audio(page)).clips).toHaveLength(invalid.clips.length);
    expect((await audio(page)).tones).toHaveLength(invalid.tones.length);
    // Retain true vending execution, but avoid random jam in this specific
    // successful-purchase contract; the full arcade suite covers the jam.
    await page.evaluate(() => {
      const random = Math.random;
      Math.random = () => 0.12 + random() * 0.88;
    });
    await press('1');
    await press('3');
    const purchase = await audio(page);
    await press('ok');
    await heard(page, purchase, 'mechanical-spin');
    await expect.poll(feedback).toBe('Apple Pop added to your Bag. Spent 3 tickets.');
    await heard(page, purchase, 'activity-success');
    await assertNoOldUi(page, purchase);
    const stored = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
      SAVE_STORAGE_KEY,
    );
    expect(stored.activities.starlightArcade.tickets).toBe(4);
    expect(stored.inventory.itemQuantities['item:arcade-apple-pop']).toBe(1);
    expect(stored.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(12);
  });
});

test.describe('SOUND-08 additional table activity audio', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('SOUND-08 Pearl Pitch actual centred scoring throw uses the table score effect', async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await installProbe(page);
    const scene = 'PearlPitchScene';
    await practice(page, 'pearl-pitch', scene);
    await tap(page, scene, 'pearl-pitch-mode-0');
    const before = await audio(page);
    await tap(page, scene, 'pearl-pitch-throw');
    await expect.poll(() => label(page, scene, 'pearl-pitch-shots')).toMatch(/Calm\s+2/);
    await heard(page, before, 'table-score');
    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY)).toBeNull();
  });
});
