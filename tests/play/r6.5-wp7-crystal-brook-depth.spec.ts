import { expect, type Page, test } from '@playwright/test';
import { PIP_STRANGE_EGG_FOUND_FLAG } from '../../src/content/r4EggArc';
import {
  CRYSTAL_GROTTO_BELL_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_BRIGHT_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_LOW_NOTE_DISCOVERY_ID,
  CRYSTAL_GROTTO_OPEN_FLAG,
  ECHO_CRYSTAL_CHIME_ITEM_ID,
  ECHO_CRYSTAL_SONG_QUEST_ID,
} from '../../src/content/r6CrystalBrookDepthContent';
import {
  CRYSTALARIUM_TABLE_APPROACH,
  GROTTO_EXIT,
} from '../../src/game/world/MicroLocationTraversalMaps';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../src/content/r6GladeHomeContent';
import {
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
  CRYSTAL_BROOK_RIPPLE_OVERLOOK,
} from '../../src/game/world/CrystalBrookMap';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  isNamedObjectVisible,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
  waitForReadySceneSnapshot,
  waitForScene,
} from '../support/browserDiagnostics';
import { type BrowserDiagnosticsApi as MotionApi, tapWorldPoint } from '../support/starlightWorld';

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
  camera: { scrollX: number; scrollY: number };
}

interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
}

async function waitForDiagnostics(page: Page, illustrated = false): Promise<void> {
  await page.goto(illustrated ? '/?diagnostics=1&crystalariumLiveArt=1' : '/?diagnostics=1');
  await page.waitForFunction(() =>
    Boolean(
      (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi })
        .__UNICORN_VALLEY_DIAGNOSTICS__,
    ),
  );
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
  expect(depthObjects.some(({ name }) => name === 'brook-depth:crystalarium-nursery')).toBe(false);
  expect(depthObjects.some(({ name }) => name === 'brook-depth:crystalarium-garden')).toBe(true);
  expect(depthObjects.length).toBeGreaterThanOrEqual(8);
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

  const scene = 'CrystalGrottoScene';
  const smith = 'interaction-direct-zone:interaction:hornsmith';
  await waitForNamedObject(page, scene, smith);
  await clickNamedObject(page, scene, smith);
  await waitForNamedObject(page, scene, 'dialogue-production-portrait-hornsmith');
  const speech = await sceneSnapshot(page, scene);
  expect(speech.objects.find((o) => o.name === 'dialogue-production-speaker-name')?.text).toBe(
    'The Hornsmith',
  );
  await clickNamedObject(page, scene, 'dialogue-production-continue');
  await expect
    .poll(() => isNamedObjectVisible(page, scene, 'dialogue-production-panel'))
    .toBe(false);
  expect(await isNamedObjectVisible(page, scene, 'hornsmith-door')).toBe(true);
});

test('Echo opens the Grotto table for the first offering, then the song awards the chime and survives reload', async ({
  page,
}) => {
  test.setTimeout(150_000);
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

  await waitForDiagnostics(page, true);
  await startScene(page, brook);
  await page.evaluate(
    ({ egg, light }) => {
      const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
      save.world.flags[egg] = true;
      save.collections.discoveryIds.push(light);
      const serialised = JSON.stringify(save);
      localStorage.setItem('unicorn-valley.save', serialised);
      localStorage.setItem(`unicorn-valley.save.schema.${save.schemaVersion}`, serialised);
    },
    { egg: PIP_STRANGE_EGG_FOUND_FLAG, light: HOLLOW_TREE_HEART_DISCOVERY_ID },
  );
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
  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await getDiagnosticSnapshot(page)).activeScenes).toContain(brook);
  expect((await getDiagnosticSnapshot(page)).activeScenes).not.toContain(opening);
  expect((await getDiagnosticSnapshot(page)).activeScenes).not.toContain(grotto);
  await page.keyboard.press('ArrowDown', { delay: 800 });
  const stillOutside = await sceneSnapshot(page, brook);
  expect(stillOutside.objects.find(({ name }) => name === 'world-player-unicorn')?.y).toBeLessThan(
    archY,
  );
  expect((await getDiagnosticSnapshot(page)).activeScenes).not.toContain(grotto);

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

  await setArcadeSpritePosition(page, brook, 'world-player-unicorn', doorX, doorY - 85);
  await page.keyboard.down('ArrowDown');
  try {
    await waitForScene(page, grotto);
    await page.waitForTimeout(700);
    expect((await getDiagnosticSnapshot(page)).activeScenes).toContain(grotto);
  } finally {
    await page.keyboard.up('ArrowDown');
  }
  expect(await isNamedObjectVisible(page, grotto, 'supporting-resident:resident:echo')).toBe(false);
  expect(
    await page.evaluate(
      (flag) => JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}').world?.flags[flag],
      CRYSTAL_GROTTO_OPEN_FLAG,
    ),
  ).not.toBe(true);
  const approach = CRYSTALARIUM_TABLE_APPROACH;
  await setArcadeSpritePosition(page, grotto, 'world-player-unicorn', approach.x, approach.y);
  await expect
    .poll(
      async () =>
        (await sceneSnapshot(page, grotto)).objects.find(
          ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
        )?.text,
    )
    .toBe('Make an offering');
  await holdKeyUntil('KeyE', () => waitForScene(page, opening));
  const board = page.locator('[data-crystalarium-live="true"]');
  await board.locator('[data-crystalarium-action="well-low"]').click();
  await board.locator('.crystalarium-live-cell.is-guide-focus').click();
  await board.locator('.crystalarium-live-cell.is-guide-focus').click();
  await board.locator('[data-crystalarium-action="goal-continue"]').click();
  await board.locator('[data-crystalarium-action="offer"]').click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
        return save.activities?.crystalarium?.completed;
      }),
    )
    .toBe(1);
  const returnToGrotto = board.getByRole('button', { name: 'Back to the Grotto' });
  await expect(returnToGrotto).toBeVisible();
  // The pale success panel must not lend its dark text colour to the dark button.
  await expect(returnToGrotto).toHaveCSS('color', 'rgb(255, 244, 203)');
  await expect(returnToGrotto).toHaveCSS('background-color', 'rgb(25, 70, 106)');
  await expect(returnToGrotto).toHaveCSS('min-height', '48px');
  await returnToGrotto.hover();
  await expect(returnToGrotto).toHaveCSS('color', 'rgb(20, 43, 66)');
  await expect(returnToGrotto).toHaveCSS('background-color', 'rgb(255, 228, 160)');
  await returnToGrotto.click();

  await waitForScene(page, grotto);
  await waitForNamedObject(page, grotto, 'supporting-resident:resident:echo');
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
  const glow = 'crystal-grotto:completed-glow';
  const jewels = async () =>
    (await sceneSnapshot(page, grotto)).objects
      .filter((o) => o.visible && o.name.startsWith('crystal-grotto:echo-'))
      .map((o) => o.name.slice('crystal-grotto:echo-'.length));
  const played: string[] = [];
  expect(await jewels()).toEqual([]);
  await expect.poll(() => isNamedObjectVisible(page, grotto, glow)).toBe(false);

  // Walk around the pool to the floor that used to be cut off by the aqua crystal.
  const floor = await page.locator('#game-container canvas').boundingBox();
  if (!floor) throw new Error('Grotto canvas unavailable.');
  const game = await getDiagnosticSnapshot(page);
  await page.mouse.click(
    floor.x + (640 / game.width) * floor.width,
    floor.y + (337 / game.height) * floor.height,
  );
  await expect
    .poll(
      async () => {
        const player = (await sceneSnapshot(page, grotto)).objects.find(
          ({ name }) => name === 'world-player-unicorn',
        );
        return player ? Math.hypot(player.x - 640, player.y - 337) : Infinity;
      },
      { timeout: 12000 },
    )
    .toBeLessThan(30);

  for (const [note, discovery] of [
    ['low', CRYSTAL_GROTTO_LOW_NOTE_DISCOVERY_ID],
    ['bright', CRYSTAL_GROTTO_BRIGHT_NOTE_DISCOVERY_ID],
    ['bell', CRYSTAL_GROTTO_BELL_NOTE_DISCOVERY_ID],
  ] as const) {
    await clickNamedObject(page, grotto, `interaction-direct-zone:interaction:grotto-note-${note}`);
    await expect
      .poll(
        () =>
          page.evaluate(
            (id) =>
              JSON.parse(
                localStorage.getItem('unicorn-valley.save') ?? '{}',
              ).collections?.discoveryIds.includes(id),
            discovery,
          ),
        { timeout: 12000 },
      )
      .toBe(true);
    played.push(note);
    expect(await jewels()).toEqual(played);
    await expect
      .poll(
        async () =>
          (await sceneSnapshot(page, grotto)).objects.find(
            ({ name }) => name === 'exploration-interaction-prompt-label',
          )?.text,
      )
      .toBe('Tap gently');
  }
  await expect.poll(getStoryState).toEqual({ open: true, progress: 'completed', chimes: 1 });
  await expect.poll(() => isNamedObjectVisible(page, grotto, glow)).toBe(true);

  await page.reload();
  await waitForScene(page, 'TitleScene');
  await expect.poll(getStoryState).toEqual({ open: true, progress: 'completed', chimes: 1 });
  await startScene(page, grotto);
  await expect.poll(() => isNamedObjectVisible(page, grotto, glow)).toBe(true);

  expect(await jewels()).toEqual(['low', 'bright', 'bell']);
  await setArcadeSpritePosition(
    page,
    grotto,
    'world-player-unicorn',
    GROTTO_EXIT.approachPosition.x,
    GROTTO_EXIT.approachPosition.y,
  );
  await holdKeyUntil('ArrowDown', () => waitForScene(page, brook));
  await expect
    .poll(() => isNamedObjectVisible(page, brook, 'supporting-resident:resident:echo'))
    .toBe(false);
  await setArcadeSpritePosition(page, brook, 'world-player-unicorn', doorX, doorY - 85);
  await holdKeyUntil('ArrowDown', () => waitForScene(page, grotto));
  await waitForNamedObject(page, grotto, 'supporting-resident:resident:echo');
  await expect.poll(getStoryState).toEqual({ open: true, progress: 'completed', chimes: 1 });
  const cottage = 'CottageInteriorScene';
  await startScene(page, cottage, { playerPosition: { x: 520, y: 885 } });
  await waitForNamedObject(page, cottage, 'cottage-story:egg-nest:cracking');
  const dimensions = await getDiagnosticSnapshot(page);
  const { camera } = await sceneSnapshot(page, cottage);
  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('Canvas unavailable.');
  await page.mouse.click(
    canvas.x + ((420 - camera.scrollX) / dimensions.width) * canvas.width,
    canvas.y + ((888 - camera.scrollY) / dimensions.height) * canvas.height,
  );
  await waitForNamedObject(page, 'PipEggHatchScene', 'luma-hatch-reveal');
  await clickNamedObject(page, 'PipEggHatchScene', 'luma-hatch-welcome');
  await waitForScene(page, cottage);
});

// Watch the transient toast in the browser. Transferring the full scene on
// each poll can miss the response between frames on a software renderer.
async function waitForBrookMessage(page: Page, ...phrases: string[]) {
  await page.waitForFunction(
    (expected) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const scene = api?.snapshot().scenes.find(({ key }) => key === 'CrystalBrookScene');
      return scene?.objects.some(
        ({ visible, text }) => visible && expected.some((phrase) => text?.includes(phrase)),
      );
    },
    phrases,
    { timeout: 6000 },
  );
}

test.describe('Crystal Brook art and touch', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('Ripple stands clear of the bank, with a tappable name and a matching portrait', async ({
    page,
  }) => {
    await waitForDiagnostics(page);
    const brook = 'CrystalBrookScene';
    const { x, y } = CRYSTAL_BROOK_RIPPLE_OVERLOOK;
    await startScene(page, brook);
    const { objects } = await waitForReadySceneSnapshot(
      page,
      brook,
      'interaction-direct-zone:interaction:crystal-brook-ripple',
    );
    const sprite = objects.find((o) => o.name === 'crystal-brook:ripple:unicorn');
    const label = objects.find(
      (o) => o.name === 'unicorn-name-tag-label' && o.text === 'Ripple' && o.visible,
    );
    const contact = objects.find(
      (o) =>
        o.name === 'resident-hoof-shadow' &&
        o.visible &&
        Math.abs((o.boundsX ?? 0) + (o.boundsWidth ?? 0) / 2 - x) < 1,
    );
    expect(label).toBeDefined();
    expect(sprite?.visible).toBe(true);
    expect(contact).toBeDefined();
    // Use rendered bounds. The name and body are children of different containers.
    expect(Number(label?.boundsY) + Number(label?.boundsHeight)).toBeLessThan(
      Number(sprite?.boundsY),
    );
    expect(Math.abs(Number(contact?.boundsY) + Number(contact?.boundsHeight) / 2 - y)).toBeLessThan(
      8,
    );
    expect(objects.some((o) => o.text?.includes('The pale stream is shallow'))).toBe(false);
    expect(objects.find((o) => o.name === 'region-world-guidance')?.textureKey).toBe(
      'brook-art:bank:shallows',
    );
    await setArcadeSpritePosition(page, brook, 'world-player-unicorn', x - 270, y + 82);
    await tapWorldPoint(
      page,
      brook,
      { x, y: Number(label?.boundsY) + Number(label?.boundsHeight) / 2 },
      true,
    );
    const talk = await waitForReadySceneSnapshot(
      page,
      brook,
      'dialogue-production-portrait-ripple',
    );
    expect(talk.objects.some((o) => o.visible && o.text?.includes('I am Ripple'))).toBe(true);
    expect(
      talk.objects.some((o) => o.visible && o.name === 'dialogue-production-portrait-fallback'),
    ).toBe(false);
    const player = talk.objects.find((o) => o.name === 'world-player-unicorn');
    expect(Number(player?.x)).toBeLessThan(x - 90);
    expect(Math.hypot(Number(player?.x) - x, Number(player?.y) - y)).toBeLessThanOrEqual(150);
  });
  test('the Woods plinth stops a held direction and a tap routes around it', async ({ page }) => {
    await waitForDiagnostics(page);
    const brook = 'CrystalBrookScene';
    await startScene(page, brook);
    await setArcadeSpritePosition(page, brook, 'world-player-unicorn', 2975, 1366);
    // Read in the browser on every frame. A round trip per poll can miss
    // the arrival on busy software WebGL runners.
    const waitForPosition = (phase: 'approach' | 'arrival') =>
      page.waitForFunction(
        (phase) => {
          const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: MotionApi })
            .__UNICORN_VALLEY_DIAGNOSTICS__;
          const player = api?.arcadeSpriteMotion('CrystalBrookScene', 'world-player-unicorn');
          return (
            player &&
            (phase === 'approach'
              ? player.y > 1445
              : Math.hypot(player.x - 2975, player.y - 1611) < 26)
          );
        },
        phase,
        { timeout: phase === 'approach' ? 6000 : 12000 },
      );
    await page.keyboard.down('ArrowDown');
    try {
      await waitForPosition('approach');
      // Keep walking for several game frames so a missing body cannot pass on
      // a single sample taken while the unicorn is crossing the sign.
      const stopped = await page.evaluate(async () => {
        for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
        const api = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: MotionApi })
          .__UNICORN_VALLEY_DIAGNOSTICS__;
        const player = api?.arcadeSpriteMotion('CrystalBrookScene', 'world-player-unicorn');
        if (!player) throw Error('Brook player unavailable');
        return { x: player.x, y: player.y };
      });
      expect(stopped.y).toBeGreaterThan(1445);
      expect(stopped.y).toBeLessThan(1474);
      expect(stopped.x).toBeCloseTo(2975, 0);
    } finally {
      await page.keyboard.up('ArrowDown');
    }
    await tapWorldPoint(page, brook, { x: 2975, y: 1611 }, true);
    await waitForPosition('arrival');
  });

  test('tapping the deep bowl from outside the pool walks to the bank and looks in', async ({
    page,
  }) => {
    await waitForDiagnostics(page);
    const brook = 'CrystalBrookScene';
    await startScene(page, brook);
    await setArcadeSpritePosition(page, brook, 'world-player-unicorn', 1940, 1710);
    await tapWorldPoint(page, brook, { x: 1780, y: 1680 }, true);
    await waitForBrookMessage(page, 'The pool is almost perfectly still');
  });

  test('the cascade and north bridge chimes respond to taps from the bank', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await waitForDiagnostics(page);
    const brook = 'CrystalBrookScene';
    await startScene(page, brook);
    await setArcadeSpritePosition(page, brook, 'world-player-unicorn', 3100, 960);
    await tapWorldPoint(page, brook, { x: 3320, y: 785 }, true);
    await waitForBrookMessage(page, 'Cool mist', 'rainbow');
    await setArcadeSpritePosition(page, brook, 'world-player-unicorn', 2304, 1378);
    await tapWorldPoint(page, brook, { x: 2440, y: 1110 }, true);
    await waitForBrookMessage(page, 'river crystals chime');
    expect(errors).toEqual([]);
  });

  test('a portrait return restores the same bounded scenery and tappable pebbles', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await waitForDiagnostics(page);
    const brook = 'CrystalBrookScene';
    await startScene(page, brook);
    const inventory = async () => {
      const { objects } = await waitForReadySceneSnapshot(
        page,
        brook,
        'r6-region-gateway-art:crystal-brook:east-woodland',
      );
      const art = objects.filter(
        (o) => o.textureKey?.startsWith('brook-art:') && o.name !== 'brook-depth:mist-rainbow',
      );
      const keys = [...new Set(art.map((o) => o.textureKey))].sort();
      // Dense shoreline planting must share surfaces rather than upload per placement.
      expect(art.length).toBeGreaterThan(keys.length * 3);
      expect(keys).toContain('brook-art:bank:falls');
      const gravel = art.filter((o) => o.name === 'crystal-brook:path-gravel');
      expect(gravel.length).toBeGreaterThan(20);
      expect([...new Set(gravel.map((o) => o.textureKey))]).toEqual(['brook-art:bank:gravel']);
      expect(keys).toContain('brook-art:bank:nursery');
      expect(keys).toContain('brook-art:bank:keystone');
      expect(keys).toContain('brook-art:bank:sky-mirror');
      return { count: art.length, keys };
    };
    const first = await inventory();
    await startScene(page, 'WhisperingWoodsScene');
    await waitForNamedObject(page, 'WhisperingWoodsScene', 'woods-depth:firefly-grove-entrance');
    await page.setViewportSize({ width: 768, height: 1024 });
    await startScene(page, brook);
    expect(await inventory()).toEqual(first);
    await setArcadeSpritePosition(page, brook, 'world-player-unicorn', 1290, 1340);
    await tapWorldPoint(page, brook, { x: 1160, y: 1290 }, true);
    await waitForBrookMessage(page, 'tiny pebble tower');
    expect(errors).toEqual([]);
  });
});

test('a quick Brook return rebuilds Echo and the touch targets before the next population refresh', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await waitForDiagnostics(page);
  const brook = 'CrystalBrookScene';
  await startScene(page, brook);
  await waitForNamedObject(page, brook, 'supporting-resident:resident:echo');
  // Warm up both areas, then leave and return without waiting a population tick.
  await startScene(page, 'WhisperingWoodsScene');
  await startScene(page, brook);
  await waitForNamedObject(page, brook, 'supporting-resident:resident:echo');
  await page.evaluate(async () => {
    const api = (
      window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__: { startScene: (key: string) => Promise<void> };
      }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    await api.startScene('WhisperingWoodsScene');
    await api.startScene('CrystalBrookScene');
  });
  await waitForNamedObject(page, brook, 'brook-depth:reflection-pool');
  await waitForNamedObject(page, brook, 'supporting-resident:resident:echo');
  const { objects } = await sceneSnapshot(page, brook);
  for (const name of [
    'supporting-resident:resident:echo',
    'brook-depth:reflection-pool',
    'interaction-direct-zone:interaction:brook-depth:singing-crystals',
  ]) {
    expect(objects.filter((o) => o.name === name)).toHaveLength(1);
  }
  expect(errors).toEqual([]);
});
