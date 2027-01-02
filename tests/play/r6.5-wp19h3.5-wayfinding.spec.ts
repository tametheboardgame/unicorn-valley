import { expect, test } from '@playwright/test';

interface DiagnosticObject {
  depth: number;
  type: string;
  name: string;
  visible: boolean;
  x: number;
  y: number;
  displayWidth: number;
  text: string | null;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface BrowserDiagnosticsApi {
  snapshot(): { scenes: DiagnosticScene[] };
}

test('H3.5 uses physical village signs and gateway objects for wayfinding', async ({ page }) => {
  await page.goto('/?scene=village&diagnostics=1');

  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const village = api?.snapshot().scenes.find(({ key }) => key === 'SunbeamVillageScene');
    return Boolean(
      village?.objects.some(
        ({ name }) => name === 'sunbeam-composition:gateway:moonflower-glade:sign',
      ) &&
        village.objects.some(
          ({ name }) => name === 'sunbeam-composition:gateway:rainbow-meadow:sign',
        ) &&
        village.objects.some(({ name }) => name === 'sunbeam-composition:willow-garden:sign'),
    );
  });

  const objects = await page.evaluate(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const village = api?.snapshot().scenes.find(({ key }) => key === 'SunbeamVillageScene');
    if (!village) {
      throw new Error('Missing Sunbeam Village diagnostics.');
    }
    return village.objects;
  });

  const at = (name: string, x: number, y: number) => {
    const object = objects.find((candidate) => candidate.name === name);
    expect(object).toBeDefined();
    expect(object?.visible).toBe(true);
    expect(object?.x).toBeCloseTo(x, 0);
    expect(object?.y).toBeCloseTo(y, 0);
  };

  at('sunbeam-composition:gateway:moonflower-glade', 125, 950);
  at('sunbeam-composition:gateway:rainbow-meadow', 2875, 950);

  for (const id of ['moonflower-glade', 'rainbow-meadow'] as const) {
    const sign = objects.find(({ name }) => name === `sunbeam-composition:gateway:${id}:sign`);
    const signText = objects.find(
      ({ name }) => name === `sunbeam-composition:gateway:${id}:sign:text`,
    );
    const northPost = objects.find(
      ({ name }) => name === `sunbeam-composition:gateway:${id}:post:north`,
    );
    const southPost = objects.find(
      ({ name }) => name === `sunbeam-composition:gateway:${id}:post:south`,
    );

    const board = objects.find((o) => o.name === `sunbeam-composition:gateway:${id}:waymark`);
    const player = objects.find((o) => o.name === 'world-player-unicorn');
    const gateway = objects.find((o) => o.name === `sunbeam-composition:gateway:${id}`);
    expect(board?.depth).toBeLessThan(player?.depth ?? Number.NEGATIVE_INFINITY);
    expect(board?.depth).toBeLessThan(gateway?.depth ?? Number.NEGATIVE_INFINITY);
    expect(sign?.type).toBe('Rectangle');
    expect(signText?.type).toBe('Text');
    expect(sign?.y).toBeCloseTo(-145, 0);
    expect(signText?.y).toBeCloseTo(-146, 0);
    expect(sign?.x).toBeCloseTo(id === 'moonflower-glade' ? 285 : -285, 0);
    expect(signText?.x).toBeCloseTo(id === 'moonflower-glade' ? 285 : -285, 0);
    expect(northPost?.type).toBe('Rectangle');
    expect(southPost?.type).toBe('Rectangle');
    expect(northPost?.x).toBeCloseTo(id === 'moonflower-glade' ? 55 : -55, 0);
    expect(southPost?.x).toBeCloseTo(id === 'moonflower-glade' ? 55 : -55, 0);
    expect(northPost?.y).toBeLessThan(0);
    expect(southPost?.y).toBeGreaterThan(0);
  }

  expect(objects.some(({ name }) => name === 'village-life:story-map-sign')).toBe(false);

  const gardenSign = objects.find(({ name }) => name === 'sunbeam-composition:willow-garden:sign');
  const gardenSignText = objects.find(
    ({ name }) => name === 'sunbeam-composition:willow-garden:sign:text',
  );
  expect(gardenSign?.type).toBe('Rectangle');
  expect(gardenSign?.displayWidth).toBeCloseTo(286, 0);
  expect(gardenSignText?.type).toBe('Text');

  for (const npcId of ['willow', 'marigold', 'pebble'] as const) {
    expect(
      objects.some(({ name, visible }) => name === `village-npc-label:${npcId}` && visible),
    ).toBe(false);
  }
  expect(
    objects.some(
      ({ text, visible }) => visible && (text ?? '').toLowerCase().includes('pebble talk'),
    ),
  ).toBe(false);

  for (const shopId of ['bakery', 'accessory-shop', 'library'] as const) {
    expect(objects.some(({ name }) => name === `village-shopfront:${shopId}:sign`)).toBe(true);
    expect(objects.some(({ name }) => name === `village-shopfront:${shopId}:entry-cue`)).toBe(
      false,
    );
  }
});
