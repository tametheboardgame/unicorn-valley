import { expect, test, type Page } from '@playwright/test';

interface FramePerformanceSnapshot {
  sampleCount: number;
  averageFrameMs: number;
  p95FrameMs: number;
  worstFrameMs: number;
  longFrameCount: number;
}

interface TransitionMeasurement {
  elapsedMs: number;
  performance: FramePerformanceSnapshot;
}

interface BrowserDiagnosticsApi {
  snapshot(): { activeScenes: string[] };
  performance(): FramePerformanceSnapshot;
  resetPerformance(): void;
  startScene(sceneKey: string, data?: object): void;
}

const MIN_PERFORMANCE_SAMPLES = 60;
const PERFORMANCE_SAMPLE_TIMEOUT_MS = 15_000;
const NORMAL_P95_BUDGET_MS = 120;
const SEVERE_P95_CEILING_MS = 180;
const SLOW_RUNNER_DEGRADATION_FACTOR = 1.35;
const NORMAL_TRANSITION_BUDGET_MS = 1000;
const SEVERE_TRANSITION_CEILING_MS = 1500;
const SLOW_RUNNER_TRANSITION_MARGIN = 1.1;

async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    return Boolean(diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__);
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    return diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes(expectedScene);
  }, sceneKey);
}

async function waitForPerformanceSamples(
  page: Page,
  minimumSamples = MIN_PERFORMANCE_SAMPLES,
): Promise<FramePerformanceSnapshot> {
  await page.waitForFunction(
    (minimum) => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
      };
      return (
        (diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.performance().sampleCount ?? 0) >= minimum
      );
    },
    minimumSamples,
    { timeout: PERFORMANCE_SAMPLE_TIMEOUT_MS },
  );

  return page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    const profile = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.performance();
    if (!profile) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return profile;
  });
}

async function measureTransition(page: Page, sceneKey: string): Promise<TransitionMeasurement> {
  const startedAt = await page.evaluate((targetScene) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    const diagnostics = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    diagnostics.resetPerformance();
    const start = performance.now();
    diagnostics.startScene(targetScene);
    return start;
  }, sceneKey);

  await waitForScene(page, sceneKey);
  return page.evaluate((start) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    const diagnostics = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return {
      elapsedMs: performance.now() - start,
      performance: diagnostics.performance(),
    };
  }, startedAt);
}

async function measureSettledPerformance(page: Page): Promise<FramePerformanceSnapshot> {
  await page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.resetPerformance();
  });
  return waitForPerformanceSamples(page);
}

async function measureMovementPerformance(page: Page): Promise<FramePerformanceSnapshot> {
  await page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
    };
    diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.resetPerformance();
  });

  await page.keyboard.down('ArrowRight');
  try {
    return await waitForPerformanceSamples(page, 90);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
}

function settledP95Ceiling(initialP95FrameMs: number): number {
  return Math.min(
    SEVERE_P95_CEILING_MS,
    Math.max(NORMAL_P95_BUDGET_MS, initialP95FrameMs * SLOW_RUNNER_DEGRADATION_FACTOR),
  );
}

function transitionElapsedCeiling(initialP95FrameMs: number): number {
  if (initialP95FrameMs <= NORMAL_P95_BUDGET_MS) {
    return NORMAL_TRANSITION_BUDGET_MS;
  }

  return Math.min(
    SEVERE_TRANSITION_CEILING_MS,
    NORMAL_TRANSITION_BUDGET_MS *
      (initialP95FrameMs / NORMAL_P95_BUDGET_MS) *
      SLOW_RUNNER_TRANSITION_MARGIN,
  );
}

interface SceneTimings {
  transition?: TransitionMeasurement;
  settled?: FramePerformanceSnapshot;
  moving?: FramePerformanceSnapshot;
}

async function checkWorldTimings(page: Page, timings: Record<string, SceneTimings>): Promise<void> {
  await page.goto('/?scene=glade&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'MoonflowerGladeScene');

  const initial = await measureSettledPerformance(page);
  timings.MoonflowerGladeScene = { settled: initial };
  expect(initial.sampleCount).toBeGreaterThanOrEqual(MIN_PERFORMANCE_SAMPLES);
  expect(initial.p95FrameMs, 'runner baseline is severely slow').toBeLessThan(
    SEVERE_P95_CEILING_MS,
  );
  expect(initial.worstFrameMs).toBeLessThan(500);
  const p95Ceiling = settledP95Ceiling(initial.p95FrameMs);
  const transitionCeiling = transitionElapsedCeiling(initial.p95FrameMs);

  for (const sceneKey of ['SunbeamVillageScene', 'RainbowMeadowScene', 'CrystalBrookScene']) {
    const transition = await measureTransition(page, sceneKey);
    timings[sceneKey] = { transition };
    expect(transition.elapsedMs, `${sceneKey} transition took too long`).toBeLessThan(
      transitionCeiling,
    );
    expect(
      transition.performance.worstFrameMs,
      `${sceneKey} transition produced a severe frame hitch`,
    ).toBeLessThan(500);

    const profile = await measureSettledPerformance(page);
    timings[sceneKey].settled = profile;
    expect(profile.sampleCount).toBeGreaterThanOrEqual(MIN_PERFORMANCE_SAMPLES);
    expect(
      profile.p95FrameMs,
      `${sceneKey} settled p95 regressed beyond the runner baseline`,
    ).toBeLessThan(p95Ceiling);
    expect(profile.worstFrameMs).toBeLessThan(500);

    if (sceneKey === 'SunbeamVillageScene') {
      const movingProfile = await measureMovementPerformance(page);
      timings[sceneKey].moving = movingProfile;
      expect(movingProfile.sampleCount).toBeGreaterThanOrEqual(90);
      expect(
        movingProfile.p95FrameMs,
        'Sunbeam Village movement p95 regressed beyond the runner baseline',
      ).toBeLessThan(p95Ceiling);
      expect(
        movingProfile.worstFrameMs,
        'Sunbeam Village movement produced a severe frame hitch',
      ).toBeLessThan(500);
    }
  }
}

test('production world transitions stay responsive and avoid severe frame hitches', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const timings: Record<string, SceneTimings> = {};
  try {
    await checkWorldTimings(page, timings);
  } finally {
    // Leave a partial trace when an early assertion fails. Keep reporting outside all samples.
    for (const [scene, { transition, settled, moving }] of Object.entries(timings)) {
      const ms = (value?: number) => (value === undefined ? 'n/a' : value.toFixed(1));
      console.info(
        `[world] ${scene} ms: entry=${ms(transition?.elapsedMs)} hitch=${ms(transition?.performance.worstFrameMs)} settled-p95=${ms(settled?.p95FrameMs)} moving-p95=${ms(moving?.p95FrameMs)}`,
      );
    }
    await test.info().attach('world-timings', {
      contentType: 'application/json',
      body: JSON.stringify(timings),
    });
  }
});
