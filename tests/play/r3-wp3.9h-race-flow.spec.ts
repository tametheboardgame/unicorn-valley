import {
  expectWinnerVoice,
  expectNoWinnerVoice,
  expectWinnerVoiceStopped,
  traceWinnerVoice,
} from '../support/winnerVoice';
import { expect, test, type Page } from '@playwright/test';

interface DiagnosticObjectSnapshot {
  name: string;
  x: number;
  y: number;
  text: string | null;
  visible: boolean;
  interactive: boolean;
}

interface DiagnosticSceneSnapshot {
  key: string;
  state: {
    raceStarted: boolean | null;
    raceFinished: boolean | null;
  };
  objects: DiagnosticObjectSnapshot[];
}

interface BrowserDiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: DiagnosticSceneSnapshot[];
}

async function getSnapshot(page: Page): Promise<BrowserDiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
    };
    const diagnostics = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((expectedScene) => {
    const diagnosticWindow = window as typeof window & {
      __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
    };
    const snapshot = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot();
    return (
      snapshot?.activeScenes.includes(expectedScene) === true &&
      snapshot.scenes.some(({ key }) => key === expectedScene)
    );
  }, sceneKey);
}

async function logicalClick(page: Page, logicalX: number, logicalY: number): Promise<void> {
  const snapshot = await getSnapshot(page);
  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  await page.mouse.click(
    bounds.x + (logicalX / snapshot.width) * bounds.width,
    bounds.y + (logicalY / snapshot.height) * bounds.height,
  );
}

// The current Meadow-to-Hub gateway and return route are covered by
// r6.5-wp19h4.4a-race-hub-extraction.spec.ts. The retired R3 KeyE/coordinate
// contract described a superseded approach, not the accepted walk-through.

test('Sunrise Sprint finish controls remain clickable after the result panel appears', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await traceWinnerVoice(page);
  await page.goto('/?scene=race&diagnostics=1');
  await waitForScene(page, 'RaceScene');

  // Observe the race flags directly. Serialising the whole track every frame
  // competes with the physics updates needed to reach the finish.
  const waitForRace = (flag: 'raceStarted' | 'raceFinished', timeout: number) =>
    page.waitForFunction(
      (key) => {
        const api = (
          window as typeof window & {
            __UNICORN_VALLEY_DIAGNOSTICS__?: {
              sceneState(scene: string): DiagnosticSceneSnapshot['state'] | null;
            };
          }
        ).__UNICORN_VALLEY_DIAGNOSTICS__;
        return api?.sceneState('RaceScene')?.[key] === true;
      },
      flag,
      { polling: 100, timeout },
    );

  await waitForRace('raceStarted', 30_000);
  await page.keyboard.down('d');
  try {
    await waitForRace('raceFinished', 35_000);
  } finally {
    await page.keyboard.up('d');
  }

  await page.waitForFunction(
    () => {
      const diagnosticWindow = window as typeof window & {
        __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
      };
      const race = diagnosticWindow.__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .scenes.find((scene) => scene.key === 'RaceScene');
      return (
        race?.objects.some(
          (object) => object.name === 'race-finish-restart-zone' && object.interactive,
        ) &&
        race.objects.some((object) => object.name === 'race-finish-exit-zone' && object.interactive)
      );
    },
    undefined,
    { timeout: 10_000 },
  );

  const finished = await getSnapshot(page);
  const captions =
    finished.scenes
      .find(({ key }) => key === 'RaceScene')
      ?.objects.filter(({ name, visible }) => name === 'race-announcer-caption' && visible) ?? [];
  const position = finished.scenes
    .find(({ key }) => key === 'RaceScene')
    ?.objects.find(({ text }) => text?.startsWith('You finished '))?.text;
  expect(position).toBeTruthy();
  let voice: string | null = null;
  if (position?.includes('1st')) {
    expect(captions).toHaveLength(1);
    expect(captions[0].text).toMatch(/Announcer: WINNER!.*Winner: You.*Your place: 1st/s);
    voice = await expectWinnerVoice(page);
  } else {
    expect(captions).toHaveLength(0);
    await expectNoWinnerVoice(page);
  }
  const exit = finished.scenes
    .find(({ key }) => key === 'RaceScene')
    ?.objects.find(({ name }) => name === 'race-finish-exit-zone');
  if (!exit) throw new Error('Missing return button');
  await logicalClick(page, exit.x, exit.y);

  await waitForScene(page, 'RainbowRunEntryScene');
  await expectWinnerVoiceStopped(page, voice);

  const returned = await getSnapshot(page);
  expect(returned.activeScenes).toContain('RainbowRunEntryScene');
  expect(returned.activeScenes).not.toContain('RainbowMeadowScene');
});
