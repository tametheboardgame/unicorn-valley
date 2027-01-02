import { expect, type Page, test } from '@playwright/test';
import { AUDIO_CATALOGUE } from '../../src/generated/audioCatalogue';
import { PEBBLE_FOUNTAIN_REPAIRED_FLAG } from '../../src/content/r4PebbleStory';
import { CRYSTAL_GROTTO_OPEN_FLAG } from '../../src/content/r6CrystalBrookDepthContent';
import { CRYSTAL_BROOK_GROTTO_THRESHOLD } from '../../src/game/world/CrystalBrookMap';

interface AmbientProbe {
  source: AudioBufferSourceNode;
  gain: GainNode | null;
  stopped: boolean;
}
interface AmbientDiagnostics {
  snapshot(): {
    activeScenes: string[];
    scenes: { key: string; objects: { name: string; visible: boolean; text: string | null }[] }[];
  };
  startScene(scene: string, data?: object): Promise<void>;
  setArcadeSpritePosition(scene: string, name: string, x: number, y: number): void;
}
type AudioWindow = typeof window & {
  __UNICORN_VALLEY_DIAGNOSTICS__?: AmbientDiagnostics;
  __sound02Probes?: AmbientProbe[];
  __sound02Music?: HTMLAudioElement[];
};
const hasBed = (name: string): boolean =>
  AUDIO_CATALOGUE.some(({ path }) => path === `/audio/ambience/world/${name}.mp3`);

async function start(page: Page, key: string, data?: object): Promise<void> {
  await page.evaluate(
    async ({ key, data }) => {
      const api = (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      await api?.startScene(key, data);
    },
    { key, data },
  );
  await page.waitForFunction(
    (key) =>
      (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot().activeScenes.includes(key),
    key,
  );
}
async function move(page: Page, scene: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ scene, x, y }) => {
      (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
        scene,
        'world-player-unicorn',
        x,
        y,
      );
    },
    { scene, x, y },
  );
}
async function activeGains(page: Page): Promise<number[]> {
  return page.evaluate(() =>
    ((window as AudioWindow).__sound02Probes ?? [])
      .filter(
        ({ source, stopped }) => source.loop && !stopped && source.context.state === 'running',
      )
      .map(({ gain }) => gain?.gain.value ?? 0)
      .sort((a, b) => a - b),
  );
}

async function musicAudible(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    ((window as AudioWindow).__sound02Music ?? []).some(
      (music) => !music.paused && music.currentTime > 0 && music.volume > 0.4,
    ),
  );
}

async function activeBedPeakAfterGain(page: Page): Promise<number> {
  return page.evaluate(() => {
    const active = ((window as AudioWindow).__sound02Probes ?? []).filter(
      ({ source, stopped }) => source.loop && !stopped && source.context.state === 'running',
    );
    let mixedPeak = 0;
    for (const { source, gain } of active) {
      const buffer = source.buffer;
      if (!buffer || !gain) continue;
      let peak = 0;
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        for (const sample of buffer.getChannelData(channel))
          peak = Math.max(peak, Math.abs(sample));
      }
      mixedPeak += peak * gain.gain.value;
    }
    return mixedPeak;
  });
}

async function installAmbientProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const probes: AmbientProbe[] = [];
    const native = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () {
      const source = native.call(this);
      const probe: AmbientProbe = { source, gain: null, stopped: false };
      probes.push(probe);
      const connect = source.connect;
      source.connect = function (...args: unknown[]) {
        if (args[0] instanceof GainNode) probe.gain = args[0];
        return Reflect.apply(connect, this, args);
      } as typeof source.connect;
      const stop = source.stop;
      source.stop = function (...args) {
        probe.stopped = true;
        return stop.apply(this, args);
      };
      return source;
    };
    (window as AudioWindow).__sound02Probes = probes;
    const music: HTMLAudioElement[] = [];
    const nativeAudio = window.Audio;
    window.Audio = new Proxy(nativeAudio, {
      construct(target, args) {
        const element = Reflect.construct(target, args) as HTMLAudioElement;
        if (element.src.includes('/audio/music/')) music.push(element);
        return element;
      },
    });
    (window as AudioWindow).__sound02Music = music;
  });
}

test('SOUND-02 keeps a bounded native ambience mix, respects mute and isolates bakery from other interiors', async ({
  page,
}) => {
  test.setTimeout(75_000);
  const failures: string[] = [];
  const ambientRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/audio/ambience/')) ambientRequests.push(request.url());
  });
  page.on('response', (response) => {
    if (response.url().includes('/audio/ambience/') && !response.ok())
      failures.push(`${response.url()}: ${response.status()}`);
  });
  page.on('requestfailed', (request) => {
    if (request.url().includes('/audio/ambience/')) failures.push(request.url());
  });
  await installAmbientProbe(page);

  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
  await start(page, 'MoonflowerGladeScene');
  await page.mouse.click(640, 350);
  const gladeCount = 1 + Number(hasBed('meadow'));
  await expect.poll(async () => (await activeGains(page)).length).toBe(gladeCount);
  await move(page, 'MoonflowerGladeScene', 1400, 900);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.23);
  await move(page, 'MoonflowerGladeScene', 450, 900);
  await expect.poll(async () => Math.min(...(await activeGains(page)))).toBeLessThan(0.02);
  if (hasBed('meadow'))
    await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.025);

  await page.locator('.global-mute-button').click();
  await expect.poll(async () => (await activeGains(page)).length).toBe(0);
  await page.locator('.global-mute-button').click();
  await expect.poll(async () => (await activeGains(page)).length).toBe(gladeCount);

  await start(page, 'SunbeamVillageScene');
  await move(page, 'SunbeamVillageScene', 1300, 1060);
  const villageCount = Number(hasBed('meadow')) + Number(hasBed('fountain'));
  await expect.poll(async () => (await activeGains(page)).length).toBe(villageCount);
  if (hasBed('fountain')) {
    // The default, unrepaired fountain deliberately has only a soft trickle.
    await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.02);
    await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeLessThan(0.05);
    const brokenMaximumGain = Math.max(...(await activeGains(page)));
    // Seed the real persisted repair state; the next village entry must read
    // it and make the same qualified fountain bed substantially more audible.
    await start(page, 'MoonflowerGladeScene');
    await page.evaluate((flag) => {
      const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
      save.world.flags[flag] = true;
      const serialised = JSON.stringify(save);
      localStorage.setItem('unicorn-valley.save', serialised);
      localStorage.setItem(`unicorn-valley.save.schema.${save.schemaVersion}`, serialised);
    }, PEBBLE_FOUNTAIN_REPAIRED_FLAG);
    await start(page, 'SunbeamVillageScene');
    await move(page, 'SunbeamVillageScene', 1300, 1060);
    await expect.poll(async () => (await activeGains(page)).length).toBe(villageCount);
    await expect
      .poll(async () => Math.max(...(await activeGains(page))))
      .toBeGreaterThan(Math.max(0.07, brokenMaximumGain * 1.7));
    await move(page, 'SunbeamVillageScene', 400, 450);
    await expect.poll(async () => Math.min(...(await activeGains(page)))).toBeLessThan(0.02);
  }

  await start(page, 'VillageInteriorScene', { interiorId: 'bakery' });
  await expect.poll(async () => (await activeGains(page)).length).toBe(Number(hasBed('hearth')));
  if (hasBed('hearth')) {
    await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.25);
    await expect.poll(() => musicAudible(page)).toBe(true);
    expect(await activeBedPeakAfterGain(page)).toBeLessThan(0.25);
  }
  await start(page, 'VillageInteriorScene', { interiorId: 'library' });
  await expect.poll(async () => (await activeGains(page)).length).toBe(0);

  // All requests made in this route are for actual, catalogued assets. Missing
  // optional provider work must not produce a network error or fake tone.
  expect(failures).toEqual([]);
  expect(ambientRequests.filter((url) => url.includes('/glade/stream.mp3'))).toHaveLength(1);
  for (const name of ['meadow', 'fountain', 'hearth'])
    expect(ambientRequests.filter((url) => url.includes(`/world/${name}.mp3`))).toHaveLength(
      Number(hasBed(name)),
    );
});

test('SOUND-02 actual authored region beds respond to canonical source distance and never persist indoors', async ({
  page,
}) => {
  test.setTimeout(75_000);
  for (const name of ['meadow', 'hearth', 'fountain', 'cascade', 'cavern', 'woodland', 'surf'])
    expect(hasBed(name), `SOUND-02 qualified asset ${name}`).toBe(true);
  await installAmbientProbe(page);
  const requested = new Set<string>();
  page.on('request', (request) => {
    if (request.url().includes('/audio/ambience/world/'))
      requested.add(request.url().split('/').pop() ?? '');
  });
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
  await start(page, 'MoonflowerGladeScene');
  await page.mouse.click(640, 350);
  await expect.poll(async () => (await activeGains(page)).length).toBe(2);

  await start(page, 'CottageInteriorScene');
  await expect.poll(async () => requested.has('hearth.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(() => musicAudible(page)).toBe(true);
  // Default inner door arrival is in the same room; it now hears a soft
  // tail rather than forcing the player to stand at the fireplace.
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.025);
  await move(page, 'CottageInteriorScene', 270, 450);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.26);
  expect(await activeBedPeakAfterGain(page)).toBeLessThan(0.25);
  await move(page, 'CottageInteriorScene', 1100, 800);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeLessThan(0.02);

  await start(page, 'CrystalBrookScene');
  await move(page, 'CrystalBrookScene', 3320, 790);
  await expect.poll(async () => requested.has('cascade.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.12);
  await move(page, 'CrystalBrookScene', 3320, 100);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeLessThan(0.02);

  // Seed only the real gate-open flag, then use the actual Brook entrance
  // interaction instead of launching the Grotto directly through diagnostics.
  await page.evaluate((flag) => {
    const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
    save.world.flags[flag] = true;
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem(`unicorn-valley.save.schema.${save.schemaVersion}`, serialised);
  }, CRYSTAL_GROTTO_OPEN_FLAG);
  const gate = CRYSTAL_BROOK_GROTTO_THRESHOLD.position;
  await move(page, 'CrystalBrookScene', gate.x, gate.y - 65);
  await page.waitForFunction(() =>
    (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .scenes.find(({ key }) => key === 'CrystalBrookScene')
      ?.objects.some(
        ({ name, visible, text }) =>
          name === 'exploration-interaction-prompt-label' && visible && text === 'Go inside',
      ),
  );
  await page.keyboard.down('KeyE');
  try {
    await page.waitForFunction(() =>
      (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .activeScenes.includes('CrystalGrottoScene'),
    );
  } finally {
    await page.keyboard.up('KeyE');
  }
  await expect.poll(async () => requested.has('cavern.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.28);
  await expect.poll(() => musicAudible(page)).toBe(true);
  expect(await activeBedPeakAfterGain(page)).toBeLessThan(0.25);

  await start(page, 'WhisperingWoodsScene');
  await expect.poll(async () => requested.has('woodland.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.26);
  await expect.poll(() => musicAudible(page)).toBe(true);
  expect(await activeBedPeakAfterGain(page)).toBeLessThan(0.25);

  await start(page, 'StarlightBeachScene');
  await move(page, 'StarlightBeachScene', 1180, 2190);
  await expect.poll(async () => requested.has('surf.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeCloseTo(0.217, 2);
  await move(page, 'StarlightBeachScene', 1580, 670);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeLessThan(0.02);
  await start(page, 'StarlightArcadeScene');
  await expect.poll(async () => (await activeGains(page)).length).toBe(0);
});
