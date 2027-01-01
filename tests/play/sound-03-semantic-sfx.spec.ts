import { expect, test } from '@playwright/test';
import { AUDIO_CATALOGUE } from '../../src/generated/audioCatalogue';

type Probe = { element: HTMLAudioElement; played: boolean; ended: boolean; failed: boolean };
interface Diagnostics {
  snapshot(): {
    activeScenes: string[];
    scenes: { key: string; objects: { name: string; visible: boolean; text: string | null }[] }[];
  };
  startScene(key: string, data?: object): Promise<void>;
  setArcadeSpritePosition(scene: string, name: string, x: number, y: number): void;
  selectRaceCourse(courseId: string): void;
  sceneState(key: string): { raceStarted?: boolean; raceGrounded?: boolean } | null;
}
type AudioWindow = typeof window & {
  __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics;
  __sound03Probes?: Probe[];
};

const SHIPPED = [
  'dialogue',
  'quest-complete',
  'friendship',
  'door',
  'decoration',
  'race-countdown',
  'race-go',
  'race-jump',
  'race-boost',
  'race-impact',
  'race-finish',
];

test('SOUND-03 decodes all eleven authored cues and plays real door and race countdown/go events without duplicates', async ({
  page,
}) => {
  test.setTimeout(75_000);
  for (const name of SHIPPED)
    expect(AUDIO_CATALOGUE.some(({ path }) => path === `/audio/sfx/world/${name}.mp3`)).toBe(true);

  await page.addInitScript(() => {
    localStorage.clear();
    const timestamp = new Date().toISOString();
    const save = {
      schemaVersion: 2,
      createdAt: timestamp,
      lastSavedAt: timestamp,
      profile: {
        name: null,
        appearance: {},
        currentLocationId: 'location:moonflower-glade',
        unlockedAbilityIds: [],
      },
      inventory: {
        itemQuantities: {},
        ownedCosmeticIds: [],
        ownedDecorationIds: [],
        specialItemIds: [],
      },
      relationships: { byCharacterId: {} },
      quests: { byQuestId: {} },
      world: {
        flags: { 'flag:pip-intro-appeared': true, 'flag:pip-welcome-complete': true },
        discoveredZoneIds: [],
        changedObjectIds: [],
        uniqueDiscoveryIds: [],
      },
      home: { ownedFurnitureIds: [], furnitureBySlot: {}, gardenFlags: {} },
      activities: { racesById: {}, miniGameRecords: {} },
      collections: { discoveryIds: [], memoryIds: [] },
    };
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem('unicorn-valley.save.schema.2', serialised);
    const probes: Probe[] = [];
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const element = Reflect.construct(target, args) as HTMLAudioElement;
        if (element.src.includes('/audio/sfx/')) {
          const probe: Probe = { element, played: false, ended: false, failed: false };
          probes.push(probe);
          element.addEventListener('playing', () => {
            probe.played = true;
          });
          element.addEventListener('ended', () => {
            probe.ended = true;
          });
          element.addEventListener('error', () => {
            probe.failed = true;
          });
        }
        return element;
      },
    });
    (window as AudioWindow).__sound03Probes = probes;
  });

  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
  await page.evaluate(async () => {
    await (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.startScene(
      'MoonflowerGladeScene',
    );
  });
  await page.waitForFunction(() =>
    (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes('MoonflowerGladeScene'),
  );
  await page.evaluate(() =>
    (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'MoonflowerGladeScene',
      'world-player-unicorn',
      560,
      790,
    ),
  );
  await page.waitForFunction(() =>
    (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .scenes.find(({ key }) => key === 'MoonflowerGladeScene')
      ?.objects.some(
        ({ name, visible, text }) =>
          name === 'exploration-interaction-prompt-label' && visible && text === 'Go inside',
      ),
  );
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() =>
    (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__
      ?.snapshot()
      .activeScenes.includes('CottageInteriorScene'),
  );
  const stats = async (name: string) =>
    page.evaluate((name) => {
      const probes = ((window as AudioWindow).__sound03Probes ?? []).filter(({ element }) =>
        element.src.endsWith(`/world/${name}.mp3`),
      );
      return {
        count: probes.length,
        played: probes.filter(({ played }) => played).length,
        ended: probes.filter(({ ended }) => ended).length,
        failed: probes.filter(({ failed }) => failed).length,
      };
    }, name);
  await expect.poll(async () => (await stats('door')).ended).toBe(1);
  expect(await stats('door')).toEqual({ count: 1, played: 1, ended: 1, failed: 0 });

  // Verify all real local clips can be fetched and decoded by the native
  // browser audio decoder (without adding extra gameplay playback).
  const durations = await page.evaluate(async (names) => {
    const context = new AudioContext();
    try {
      return await Promise.all(
        names.map(async (name) => {
          const response = await fetch(`/audio/sfx/world/${name}.mp3`);
          if (!response.ok) throw new Error(`Missing authored cue: ${name}`);
          return (await context.decodeAudioData(await response.arrayBuffer())).duration;
        }),
      );
    } finally {
      await context.close();
    }
  }, SHIPPED);
  expect(durations).toHaveLength(11);
  expect(durations.every((duration) => duration > 0.08 && duration < 1.5)).toBe(true);
  expect(durations[5]).toBeLessThan(0.3);
  expect(durations[6]).toBeLessThan(0.35);

  await page.evaluate(async () => {
    const diagnostics = (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
    diagnostics?.selectRaceCourse('race-course:rainbow-run-sunrise-sprint');
    await diagnostics?.startScene('RaceScene');
  });
  await page.waitForFunction(
    () =>
      (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.sceneState('RaceScene')
        ?.raceStarted === true,
  );
  await expect.poll(async () => (await stats('race-go')).ended).toBe(1);
  expect(await stats('race-countdown')).toEqual({ count: 3, played: 3, ended: 3, failed: 0 });
  expect(await stats('race-go')).toEqual({ count: 1, played: 1, ended: 1, failed: 0 });

  await page.locator('.global-mute-button').click();
  await page.evaluate(async () => {
    await (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.startScene('RaceScene');
  });
  await page.waitForFunction(
    () =>
      (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.sceneState('RaceScene')
        ?.raceStarted === false,
  );
  await page.waitForFunction(
    () =>
      (window as AudioWindow).__UNICORN_VALLEY_DIAGNOSTICS__?.sceneState('RaceScene')
        ?.raceStarted === true,
  );
  expect((await stats('race-countdown')).count).toBe(3);
  expect((await stats('race-go')).count).toBe(1);
});
