import { expect, type Page, test } from '@playwright/test';
import { clickNamedObject } from '../support/browserDiagnostics';

interface DiagnosticObjectSnapshot {
  name: string;
  text: string | null;
  x: number;
  y: number;
  displayHeight: number;
  visible: boolean;
  interactive: boolean;
}

interface DiagnosticSceneSnapshot {
  key: string;
  objects: DiagnosticObjectSnapshot[];
}

interface BrowserDiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticSceneSnapshot[];
}

interface BrowserDiagnosticsApi {
  snapshot(): BrowserDiagnosticSnapshot;
  startScene(sceneKey: string, data?: object): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

const AUDIO_STORAGE_KEY = 'unicorn-valley:audio-settings:v1';

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
}

async function sceneSnapshot(page: Page, sceneKey: string): Promise<DiagnosticSceneSnapshot> {
  return page.evaluate((key) => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const scene = api?.snapshot().scenes.find(({ key: candidate }) => candidate === key);
    if (!scene) {
      throw new Error(`Missing ${key}.`);
    }
    return scene;
  }, sceneKey);
}

async function openSettings(page: Page): Promise<void> {
  await page.evaluate(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    api?.startScene('MoonflowerGladeScene');
  });
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes('MoonflowerGladeScene') === true;
  });
  await clickNamedObject(page, 'MoonflowerGladeScene', 'exploration-shell-settings-nav-button');
  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    return api?.snapshot().activeScenes.includes('SettingsScene') === true;
  });
}

function findObject(scene: DiagnosticSceneSnapshot, name: string): DiagnosticObjectSnapshot {
  const object = scene.objects.find((candidate) => candidate.name === name);
  if (!object) throw new Error(`Missing ${name}.`);
  return object;
}

test.describe('R6.5-WP19G MP3 audio foundation', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('serves authored MP3s and exposes persistent music mode and slider controls', async ({
    page,
    request,
  }) => {
    test.setTimeout(75_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const mp3 = await request.get('/audio/sfx/ui-soft-chime.mp3');
    expect(mp3.ok()).toBe(true);
    expect((await mp3.body()).byteLength).toBeGreaterThan(1000);

    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await openSettings(page);

    let settings = await sceneSnapshot(page, 'SettingsScene');
    expect(findObject(settings, 'settings-section-sound').text).toBe('Sound');
    expect(findObject(settings, 'settings-section-music').text).toBe('Music');
    expect(findObject(settings, 'settings-section-effects').text).toBe('Ambience & Effects');
    expect(findObject(settings, 'settings-row-music-label').text).toContain('Scene music');
    expect(findObject(settings, 'settings-row-master-volume').displayHeight).toBeGreaterThan(
      findObject(settings, 'settings-row-muted').displayHeight,
    );
    expect(findObject(settings, 'settings-row-music-track').visible).toBe(false);

    const trackPicker = page.locator('select[aria-label="Chosen music track"]');
    await expect(trackPicker).toBeHidden();

    const master = page.locator('input[aria-label="All sound"]');
    await expect(master).toBeVisible();
    expect((await master.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await master.evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '0.7';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect
      .poll(() =>
        page.evaluate((key) => {
          const raw = localStorage.getItem(key);
          return raw ? (JSON.parse(raw) as { masterVolume?: number }).masterVolume : null;
        }, AUDIO_STORAGE_KEY),
      )
      .toBe(0.7);

    await clickNamedObject(page, 'SettingsScene', 'settings-tab-music');
    settings = await sceneSnapshot(page, 'SettingsScene');
    const mode = findObject(settings, 'settings-row-music');
    await clickNamedObject(page, 'SettingsScene', 'settings-row-music');
    await expect
      .poll(() =>
        page.evaluate((key) => {
          const raw = localStorage.getItem(key);
          return raw ? (JSON.parse(raw) as { musicEnabled?: boolean }).musicEnabled : null;
        }, AUDIO_STORAGE_KEY),
      )
      .toBe(false);

    settings = await sceneSnapshot(page, 'SettingsScene');
    const trackRow = findObject(settings, 'settings-row-music-track');
    expect(trackRow.visible).toBe(true);
    expect(trackRow.displayHeight).toBeGreaterThan(mode.displayHeight);
    expect(findObject(settings, 'settings-row-music-track-label').text).toBe('Chosen track');

    await expect(trackPicker).toBeVisible();
    expect((await trackPicker.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    const musicVolume = page.locator('input[aria-label="Music volume"]');
    await expect(musicVolume).toBeVisible();
    await expect(master).toBeHidden();

    await clickNamedObject(page, 'SettingsScene', 'settings-tab-effects');
    await expect(trackPicker).toBeHidden();
    await expect(musicVolume).toBeHidden();
    await expect(page.locator('input[aria-label="Ambience volume"]')).toBeVisible();
    await expect(page.locator('input[aria-label="Effects volume"]')).toBeVisible();
    expect(errors).toEqual([]);
  });
  test('Music picker is numerically ordered and has room for caption and focus on desktop', async ({
    page,
  }) => {
    test.setTimeout(75_000);
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await page.evaluate(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('SettingsScene', { returnScene: 'TitleScene' });
    });
    await page.waitForFunction(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.snapshot().activeScenes.includes('SettingsScene') === true;
    });
    await clickNamedObject(page, 'SettingsScene', 'settings-tab-music');
    await clickNamedObject(page, 'SettingsScene', 'settings-row-music');
    const picker = page.locator('select[aria-label="Chosen music track"]');
    await expect(picker).toBeVisible();
    const titles = await picker.locator('option').allTextContents();
    const numbers = titles.map((title) => Number(title.match(/^\d+/)?.[0])).filter(Number.isFinite);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(numbers[0]).toBe(1);
    await picker.selectOption({ label: '13 - Boardwalk Dash' });
    await expect(picker).toHaveValue('music:starlight-beach/13-boardwalk-dash');
    await picker.focus();
    const geometry = async () =>
      page.evaluate(() => {
        const canvas = document.querySelector('#game-container canvas')?.getBoundingClientRect();
        const control = document
          .querySelector('select[aria-label="Chosen music track"]')
          ?.getBoundingClientRect();
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        const objects = api?.snapshot().scenes.find((s) => s.key === 'SettingsScene')?.objects;
        const caption = objects?.find((o) => o.name === 'settings-row-music-track-label');
        const row = objects?.find((o) => o.name === 'settings-row-music-track');
        if (!canvas || !control || !caption || !row)
          return { captionGap: -100, bottomGap: -100, controlHeight: 0 };
        const scale = canvas.height / 720;
        return {
          captionGap: control.y - (canvas.y + (caption.y + caption.displayHeight / 2) * scale),
          bottomGap:
            canvas.y + (row.y + row.displayHeight / 2) * scale - (control.y + control.height),
          controlHeight: control.height,
        };
      });
    const fits = async () => {
      const g = await geometry();
      return g.controlHeight >= 44 && g.captionGap >= 5 && g.bottomGap >= 5;
    };
    await expect.poll(fits).toBe(true);
    await page.screenshot({ path: 'playtest-artifacts/screenshots/sound-music-1280.png' });
    await page.setViewportSize({ width: 800, height: 450 });
    await expect
      .poll(async () => {
        const g = await geometry();
        return {
          caption: g.captionGap >= 5,
          bottom: g.bottomGap >= 5,
          height: g.controlHeight >= 44,
        };
      })
      .toEqual({ caption: true, bottom: true, height: true });
    await page.screenshot({ path: 'playtest-artifacts/screenshots/sound-music-800.png' });
  });

  test('persists separate voice toggle and volume controls', async ({ page }) => {
    test.setTimeout(75_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await openSettings(page);
    const settings = await sceneSnapshot(page, 'SettingsScene');
    expect(findObject(settings, 'settings-row-voice-label').text).toContain('Voices: On');
    const voiceVolume = page.locator('input[aria-label="Voice volume"]');
    await expect(voiceVolume).toBeVisible();
    await voiceVolume.evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = '0.5';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect
      .poll(() =>
        page.evaluate(
          (key) => JSON.parse(localStorage.getItem(key) ?? '{}').voiceVolume,
          AUDIO_STORAGE_KEY,
        ),
      )
      .toBe(0.5);
    await clickNamedObject(page, 'SettingsScene', 'settings-row-voice');
    await expect
      .poll(() =>
        page.evaluate(
          (key) => JSON.parse(localStorage.getItem(key) ?? '{}').voiceEnabled,
          AUDIO_STORAGE_KEY,
        ),
      )
      .toBe(false);
    await clickNamedObject(page, 'SettingsScene', 'settings-row-voice');

    await expect
      .poll(() =>
        page.evaluate(
          (key) => JSON.parse(localStorage.getItem(key) ?? '{}').voiceEnabled,
          AUDIO_STORAGE_KEY,
        ),
      )
      .toBe(true);
    expect(errors).toEqual([]);
  });

  test('rotates real authored scene tracks and keeps the current track across a shared context', async ({
    page,
  }) => {
    test.setTimeout(75_000);
    // Observe real browser media elements instead of replacing playback. Seeking
    // to the end exercises the native ended event without waiting minutes.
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
      (window as typeof window & { __soundTestElements?: HTMLAudioElement[] }).__soundTestElements =
        elements;
    });
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await page.evaluate(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('MoonflowerGladeScene');
    });
    await page.waitForFunction(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.snapshot().activeScenes.includes('MoonflowerGladeScene') === true;
    });
    await page.mouse.click(640, 350);
    await page.waitForFunction(() => {
      const elements =
        (window as typeof window & { __soundTestElements?: HTMLAudioElement[] })
          .__soundTestElements ?? [];
      return elements.some(
        (e) =>
          e.src.includes('Morning%20by%20the%20Stream') && !e.paused && Number.isFinite(e.duration),
      );
    });
    await page.evaluate(() => {
      const elements =
        (window as typeof window & { __soundTestElements?: HTMLAudioElement[] })
          .__soundTestElements ?? [];
      const morning = elements.find(
        (e) => e.src.includes('Morning%20by%20the%20Stream') && !e.paused,
      );
      if (!morning) throw new Error('Glade theme not playing');
      if (morning.loop) throw new Error('Multi-track playlist is looping a single theme');
      morning.currentTime = Math.max(0, morning.duration - 0.25);
    });
    await page.waitForFunction(() => {
      const elements =
        (window as typeof window & { __soundTestElements?: HTMLAudioElement[] })
          .__soundTestElements ?? [];
      return elements.some((e) => e.src.includes('Moonlit%20Garden%20Whispers') && !e.paused);
    });
    const count = await page.evaluate(
      () =>
        (
          (window as typeof window & { __soundTestElements?: HTMLAudioElement[] })
            .__soundTestElements ?? []
        ).filter((e) => e.src.includes('Moonlit%20Garden%20Whispers')).length,
    );
    await page.evaluate(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('CottageInteriorScene');
    });
    await page.waitForFunction(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.snapshot().activeScenes.includes('CottageInteriorScene') === true;
    });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const elements =
            (window as typeof window & { __soundTestElements?: HTMLAudioElement[] })
              .__soundTestElements ?? [];
          const active = elements.filter((e) => e.src.includes('Moonlit%20Garden%20Whispers'));
          return { count: active.length, playing: active.some((e) => !e.paused) };
        }),
      )
      .toEqual({ count, playing: true });
    expect(count).toBe(1);
  });
  test('uses a continuous decoded stream loop with smoothly spatialized gain', async ({ page }) => {
    test.setTimeout(75_000);
    await page.addInitScript(() => {
      type Probe = { source: AudioBufferSourceNode; gain: GainNode | null; stopped: boolean };
      const probes: Probe[] = [];
      const native = AudioContext.prototype.createBufferSource;
      AudioContext.prototype.createBufferSource = function () {
        const source = native.call(this);
        const probe: Probe = { source, gain: null, stopped: false };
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
      (window as typeof window & { __streamProbes?: Probe[] }).__streamProbes = probes;
    });
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await page.evaluate(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('MoonflowerGladeScene');
    });
    await page.waitForFunction(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.snapshot().activeScenes.includes('MoonflowerGladeScene') === true;
    });
    await page.mouse.click(640, 350);
    await page.waitForFunction(() => {
      const probes =
        (
          window as typeof window & {
            __streamProbes?: {
              source: AudioBufferSourceNode;
              gain: GainNode | null;
              stopped: boolean;
            }[];
          }
        ).__streamProbes ?? [];
      return probes.some(
        (p) =>
          p.source.loop &&
          (p.source.buffer?.duration ?? 0) > 4.5 &&
          (p.source.buffer?.duration ?? 0) < 5 &&
          p.gain &&
          !p.stopped &&
          p.source.context.state === 'running',
      );
    });
    const move = async (x: number) =>
      page.evaluate((x) => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        api?.setArcadeSpritePosition('MoonflowerGladeScene', 'world-player-unicorn', x, 900);
      }, x);
    const gain = async () =>
      page.evaluate(() => {
        const probes =
          (
            window as typeof window & {
              __streamProbes?: {
                source: AudioBufferSourceNode;
                gain: GainNode | null;
                stopped: boolean;
              }[];
            }
          ).__streamProbes ?? [];
        const loops = probes.filter(
          (p) =>
            p.source.loop &&
            (p.source.buffer?.duration ?? 0) > 4.5 &&
            (p.source.buffer?.duration ?? 0) < 5 &&
            !p.stopped,
        );
        return { count: loops.length, gain: loops[0]?.gain?.gain.value ?? -1 };
      });
    await move(1400);
    await expect.poll(async () => (await gain()).gain).toBeGreaterThan(0.23);
    await move(450);
    await expect.poll(async () => (await gain()).gain).toBeLessThan(0.02);
    expect((await gain()).count).toBe(1);
    await move(1400);
    await expect.poll(async () => (await gain()).gain).toBeGreaterThan(0.23);
    // The global switch must silence the native node immediately; unmute
    // reuses the decoded bed at the same spatial gain.
    await page.locator('.global-mute-button').click();
    await expect.poll(async () => (await gain()).count).toBe(0);
    await page.locator('.global-mute-button').click();
    await expect.poll(async () => (await gain()).gain).toBeGreaterThan(0.23);
    await page.evaluate(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('CottageInteriorScene');
    });
    await expect.poll(async () => (await gain()).count).toBe(0);
  });

  test('plays approved Boardwalk music in Starlight Beach and keeps it in the shared beach context', async ({
    page,
  }) => {
    test.setTimeout(75_000);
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
      (window as typeof window & { __soundTestElements?: HTMLAudioElement[] }).__soundTestElements =
        elements;
    });
    await page.goto('/?diagnostics=1');
    await waitForDiagnostics(page);
    await page.evaluate(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('StarlightBeachScene');
    });
    await page.waitForFunction(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.snapshot().activeScenes.includes('StarlightBeachScene') === true;
    });
    await page.mouse.click(640, 350);
    await page.waitForFunction(() => {
      const elements =
        (window as typeof window & { __soundTestElements?: HTMLAudioElement[] })
          .__soundTestElements ?? [];
      return elements.some(
        (e) =>
          e.src.includes('13%20-%20Boardwalk%20Dash.mp3') &&
          e.loop &&
          !e.paused &&
          Number.isFinite(e.duration) &&
          e.currentTime > 0,
      );
    });
    await page.evaluate(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      api?.startScene('BeachCupEntryScene');
    });
    await page.waitForFunction(() => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return api?.snapshot().activeScenes.includes('BeachCupEntryScene') === true;
    });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const elements =
            (window as typeof window & { __soundTestElements?: HTMLAudioElement[] })
              .__soundTestElements ?? [];
          const tracks = elements.filter((e) => e.src.includes('13%20-%20Boardwalk%20Dash.mp3'));
          return { count: tracks.length, playing: tracks.some((e) => !e.paused) };
        }),
      )
      .toEqual({ count: 1, playing: true });
  });
  test.describe('portrait touch Music controls', () => {
    test.use({ viewport: { width: 800, height: 1280 }, hasTouch: true, isMobile: true });
    test('uses the same ordered soundtrack and spacious native labels', async ({ page }) => {
      test.setTimeout(75_000);
      await page.goto('/?diagnostics=1');
      await waitForDiagnostics(page);
      await page.evaluate(() => {
        const api = (
          window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        api?.startScene('SettingsScene', { returnScene: 'TitleScene' });
      });
      const panel = page.locator('.touch-settings');
      await expect(panel).toBeVisible();
      await panel.getByRole('button', { name: 'Music', exact: true }).click();
      await panel.getByRole('button', { name: 'Music: Scene music', exact: true }).click();
      const picker = panel.getByLabel('Chosen music track');
      await expect(picker).toBeVisible();
      const titles = await picker.locator('option').allTextContents();
      const nums = titles.map((title) => Number(title.match(/^\d+/)?.[0])).filter(Number.isFinite);
      expect(nums).toEqual([...nums].sort((a, b) => a - b));
      expect(nums[0]).toBe(1);
      expect((await picker.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
      await picker.selectOption({ label: '13 - Boardwalk Dash' });
      await expect(picker).toHaveValue('music:starlight-beach/13-boardwalk-dash');
      await page.screenshot({ path: 'playtest-artifacts/screenshots/sound-music-portrait.png' });
    });
  });
});
