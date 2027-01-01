import { expect, type Page, test } from '@playwright/test';
import { AUDIO_CATALOGUE } from '../../src/generated/audioCatalogue';

interface AmbientProbe {
  source: AudioBufferSourceNode;
  gain: GainNode | null;
  stopped: boolean;
}
interface AmbientDiagnostics {
  snapshot(): { activeScenes: string[] };
  startScene(scene: string, data?: object): Promise<void>;
  setArcadeSpritePosition(scene: string, name: string, x: number, y: number): void;
}
type AudioWindow = typeof window & {
  __UNICORN_VALLEY_DIAGNOSTICS__?: AmbientDiagnostics;
  __sound02Probes?: AmbientProbe[];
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
    await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.07);
    await move(page, 'SunbeamVillageScene', 400, 450);
    await expect.poll(async () => Math.min(...(await activeGains(page)))).toBeLessThan(0.02);
  }

  await start(page, 'VillageInteriorScene', { interiorId: 'bakery' });
  await expect.poll(async () => (await activeGains(page)).length).toBe(Number(hasBed('hearth')));
  if (hasBed('hearth'))
    await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.02);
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
  await move(page, 'CottageInteriorScene', 270, 450);
  await expect.poll(async () => requested.has('hearth.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.065);
  await move(page, 'CottageInteriorScene', 1100, 800);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeLessThan(0.02);

  await start(page, 'CrystalBrookScene');
  await move(page, 'CrystalBrookScene', 3320, 790);
  await expect.poll(async () => requested.has('cascade.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.12);
  await move(page, 'CrystalBrookScene', 3320, 100);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeLessThan(0.02);

  await start(page, 'CrystalGrottoScene');
  await expect.poll(async () => requested.has('cavern.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.04);

  await start(page, 'WhisperingWoodsScene');
  await expect.poll(async () => requested.has('woodland.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.04);

  await start(page, 'StarlightBeachScene');
  await move(page, 'StarlightBeachScene', 1180, 2190);
  await expect.poll(async () => requested.has('surf.mp3')).toBe(true);
  await expect.poll(async () => (await activeGains(page)).length).toBe(1);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeGreaterThan(0.11);
  await move(page, 'StarlightBeachScene', 1580, 670);
  await expect.poll(async () => Math.max(...(await activeGains(page)))).toBeLessThan(0.02);
  await start(page, 'StarlightArcadeScene');
  await expect.poll(async () => (await activeGains(page)).length).toBe(0);
});
