import { expect, test } from '@playwright/test';
import { CRYSTAL_BROOK_GROTTO_THRESHOLD } from '../../src/game/world/CrystalBrookMap';
import { GROTTO_NOTES } from '../../src/game/world/MicroLocationTraversalMaps';
import {
  clickNamedObject,
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  startScene,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

interface SoundProbe {
  music: HTMLAudioElement[];
  sfx: string[];
  tones: number[];
  toneDurations: number[];
  beds: AudioBufferSourceNode[];
}
type GrottoWindow = typeof window & { __grottoSoundProbe?: SoundProbe };

test('Grotto real active quest plays exactly one bespoke note per keyboard/pointer activation, not reward chimes', async ({
  page,
}) => {
  test.setTimeout(75_000);
  await page.addInitScript(() => {
    localStorage.clear();
    const timestamp = new Date().toISOString();
    const save = {
      schemaVersion: 2,
      createdAt: timestamp,
      lastSavedAt: timestamp,
      profile: {
        name: 'Crystal Tester',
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
      quests: {
        byQuestId: {
          'quest:echo-crystal-song': {
            status: 'active',
            currentStepId: 'quest-step:echo-crystal-song:3',
            completedAt: null,
          },
        },
      },
      world: {
        flags: {
          'flag:pip-intro-appeared': true,
          'flag:pip-welcome-complete': true,
          'flag:r6-crystal-grotto-open': true,
          'flag:r6-echo-crystal-song-active': true,
        },
        discoveredZoneIds: [],
        changedObjectIds: [],
        uniqueDiscoveryIds: [
          'discovery:crystal-grotto-chamber',
          'discovery:crystalarium-opening-resonance',
        ],
      },
      home: { ownedFurnitureIds: [], furnitureBySlot: {}, gardenFlags: {} },
      activities: { racesById: {}, miniGameRecords: {} },
      collections: {
        discoveryIds: [
          'discovery:crystal-grotto-chamber',
          'discovery:crystalarium-opening-resonance',
        ],
        memoryIds: [],
      },
    };
    const serialised = JSON.stringify(save);
    localStorage.setItem('unicorn-valley.save', serialised);
    localStorage.setItem('unicorn-valley.save.schema.2', serialised);

    const probe: SoundProbe = {
      music: [],
      sfx: [],
      tones: [],
      toneDurations: [],
      beds: [],
    };
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const element = Reflect.construct(target, args) as HTMLAudioElement;
        if (element.src.includes('/audio/music/')) probe.music.push(element);
        if (element.src.includes('/audio/sfx/')) probe.sfx.push(element.src);
        return element;
      },
    });
    const nativeOscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const osc = nativeOscillator.call(this);
      const start = osc.start;
      const stop = osc.stop;
      let startedAt = 0;
      osc.stop = (when = 0) => {
        probe.toneDurations.push(when - startedAt);
        return stop.call(osc, when);
      };
      osc.start = (when = 0) => {
        startedAt = when;
        probe.tones.push(Math.round(osc.frequency.value * 100) / 100);
        return start.call(osc, when);
      };
      return osc;
    };
    const nativeBuffer = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () {
      const source = nativeBuffer.call(this);
      probe.beds.push(source);
      source.addEventListener('ended', () => {
        const index = probe.beds.indexOf(source);
        if (index >= 0) probe.beds.splice(index, 1);
      });
      return source;
    };
    (window as GrottoWindow).__grottoSoundProbe = probe;
  });
  const requested = new Set<string>();
  page.on('request', (request) => {
    if (request.url().includes('/audio/ambience/world/cavern.mp3')) requested.add('cavern');
  });
  await page.goto('/?diagnostics=1');
  await page.waitForFunction(() => '__UNICORN_VALLEY_DIAGNOSTICS__' in window);
  await startScene(page, 'CrystalBrookScene');
  const gate = CRYSTAL_BROOK_GROTTO_THRESHOLD.position;
  await setArcadeSpritePosition(
    page,
    'CrystalBrookScene',
    'world-player-unicorn',
    gate.x,
    gate.y - 65,
  );
  const prompt = async (scene: string) =>
    (await getDiagnosticSnapshot(page)).scenes
      .find(({ key }) => key === scene)
      ?.objects.find(
        ({ name, visible }) => name === 'exploration-interaction-prompt-label' && visible,
      )?.text;
  await expect.poll(() => prompt('CrystalBrookScene')).toBe('Go inside');
  await page.keyboard.down('KeyE');
  try {
    await waitForScene(page, 'CrystalGrottoScene');
  } finally {
    await page.keyboard.up('KeyE');
  }
  const grotto = 'CrystalGrottoScene';
  await waitForNamedObject(page, grotto, 'crystal-grotto:room');
  await expect.poll(() => requested.has('cavern')).toBe(true);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const probe = (window as GrottoWindow).__grottoSoundProbe;
        return (
          !!probe &&
          probe.music.some(
            (music) => !music.paused && music.currentTime > 0 && music.volume > 0.4,
          ) &&
          probe.beds.some(
            (source) => source.loop && source.context.state === 'running' && source.buffer,
          )
        );
      }),
    )
    .toBe(true);

  const audio = () =>
    page.evaluate(() => {
      const probe = (window as GrottoWindow).__grottoSoundProbe;
      return {
        tones: probe?.tones ?? [],
        durations: probe?.toneDurations ?? [],
        sfx: probe?.sfx ?? [],
      };
    });
  const saved = () =>
    page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('unicorn-valley.save') ?? '{}');
      return {
        discoveries: save.collections?.discoveryIds ?? [],
        quest: save.quests?.byQuestId?.['quest:echo-crystal-song'],
        chimes: save.inventory?.itemQuantities?.['item:echo-crystal-chime'] ?? 0,
      };
    });
  const notes = [
    ['low', [220, 440, 221.6]],
    ['bright', [523.25, 1046.5, 525.2]],
    ['bell', [783.99, 1250, 786.3]],
  ] as const;
  for (const [note, pitches] of notes) {
    const { x, y } = GROTTO_NOTES[note].approachPosition;
    await setArcadeSpritePosition(page, grotto, 'world-player-unicorn', x, y);
    await expect.poll(() => prompt(grotto)).toBe('Tap gently');
    const before = await audio();
    if (note === 'bright') {
      await page.keyboard.press('KeyE');
    } else {
      await clickNamedObject(
        page,
        grotto,
        `interaction-direct-zone:interaction:grotto-note-${note}`,
      );
    }
    await expect
      .poll(async () =>
        (await saved()).discoveries.includes(`discovery:crystal-grotto-${note}-note`),
      )
      .toBe(true);
    await expect
      .poll(async () => (await audio()).tones.slice(before.tones.length))
      .toEqual(pitches);
    const durations = (await audio()).durations.slice(before.durations.length);
    expect(durations).toHaveLength(3);
    expect(durations[0]).toBeGreaterThanOrEqual(5);
    expect(durations.every((seconds) => seconds > 3.8)).toBe(true);
    // Allow asynchronous legacy audio to start while the note rings.
    await page.waitForTimeout(1000);
    expect((await audio()).sfx.slice(before.sfx.length)).toEqual([]);
    expect((await audio()).tones.slice(before.tones.length)).toEqual(pitches);
  }
  await expect.poll(async () => (await saved()).quest?.status).toBe('completed');
  expect((await saved()).chimes).toBe(1);
  expect((await saved()).discoveries).toContain('discovery:crystal-grotto-song');

  // Replay after completion: a real interaction still plays the same sound, without giving duplicate rewards.
  const before = await audio();
  await clickNamedObject(page, grotto, 'interaction-direct-zone:interaction:grotto-note-bell');
  await expect
    .poll(async () => (await audio()).tones.slice(before.tones.length))
    .toEqual([783.99, 1250, 786.3]);
  expect((await saved()).chimes).toBe(1);
  expect((await audio()).sfx.slice(before.sfx.length)).toEqual([]);
});
