import { expect, test } from '@playwright/test';
import { waitForReadySceneSnapshot, startScene } from '../support/browserDiagnostics';

interface DiagnosticObject {
  name: string;
  visible: boolean;
  x: number;
  y: number;
}

interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

interface BrowserDiagnosticsApi {
  snapshot(): { scenes: DiagnosticScene[] };
}

test('H3.3 renders one scene-owned plaza and routed village path network', async ({ page }) => {
  await page.goto('/?scene=village&diagnostics=1');

  await page.waitForFunction(() => {
    const api = (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
    ).__UNICORN_VALLEY_DIAGNOSTICS__;
    const village = api?.snapshot().scenes.find(({ key }) => key === 'SunbeamVillageScene');
    return Boolean(
      village?.objects.some(({ name }) => name === 'sunbeam-composition:plaza') &&
        village.objects.some(({ name }) => name === 'sunbeam-composition:path-network') &&
        village.objects.filter(({ name }) => name === 'sunbeam-composition:plaza-marker').length ===
          4 &&
        village.objects.some(({ name }) => name === 'village-life:bench'),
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

  for (const name of ['sunbeam-composition:plaza', 'sunbeam-composition:path-network']) {
    const object = objects.find((candidate) => candidate.name === name);
    expect(object).toBeDefined();
    expect(object?.visible).toBe(true);
  }

  expect(objects.filter(({ name }) => name === 'sunbeam-composition:plaza-marker')).toHaveLength(4);
  expect(objects.some(({ name }) => name === 'sunbeam-composition:path:fountain')).toBe(false);

  expect(objects.some(({ name }) => name === 'exploration-path-polish')).toBe(false);
  expect(objects.some(({ name }) => name === 'world-traversal-polish-detail')).toBe(false);
  expect(objects.some(({ name }) => name === 'visual-tightening-detail')).toBe(false);

  const fountain = objects.find(({ name }) => name === 'sunbeam-fountain:basin');
  expect(fountain?.x).toBeCloseTo(1500, 0);
  expect(fountain?.y).toBeCloseTo(1060, 0);

  const bench = objects.find(({ name }) => name === 'village-life:bench');
  expect(bench?.x).toBeCloseTo(1180, 0);
  expect(bench?.y).toBeCloseTo(1660, 0);
});

test('Sunbeam keeps one painted chessboard and one location title on a return visit', async ({
  page,
}) => {
  const village = 'SunbeamVillageScene';
  const readDetails = async () => {
    // The board is built during scene creation. The HUD becomes visible on the
    // next update. Check the same frame for both, including after a return.
    const { objects } = await waitForReadySceneSnapshot(
      page,
      village,
      'exploration-location-title',
    );
    expect(objects.some((o) => o.visible && o.name === 'sunbeam-art:chess-inlay')).toBe(true);
    const street = objects.filter((o) => o.textureKey === 'sunbeam:street' && o.visible);
    for (const landmark of [
      'sunbeam-composition:path-network',
      'sunbeam-composition:plaza',
      'village-shopfront:bakery:structure',
      'village-shopfront:accessory-shop:structure',
      'village-shopfront:library:structure',
      'sunbeam-residence:rosehip-cottage:structure',
      'sunbeam-residence:bluebell-cottage:structure',
      'sunbeam-residence:sunpetal-cottage:structure',
      'sunbeam-playground:slide',
    ])
      expect(
        street.filter((o) => o.name === landmark),
        landmark,
      ).toHaveLength(1);
    expect(street.filter((o) => o.name.startsWith('sunbeam-fountain:basin'))).toHaveLength(1);
    const surfaces = objects.flatMap((o) =>
      o.textureKey?.startsWith('sunbeam-art:') ? [o.textureKey] : [],
    );
    expect(surfaces.filter((key) => key === 'sunbeam-art:chess-inlay')).toHaveLength(1);
    expect(surfaces.filter((key) => key.startsWith('sunbeam-art:flowers-'))).toHaveLength(4);
    expect(surfaces).toContain('sunbeam-art:pins');
    expect(surfaces).toContain('sunbeam-art:chess-sign');
    expect(objects.some((o) => o.visible && o.text === 'SUNBEAM CHESS')).toBe(true);
    expect(objects.some((o) => /[♔-♟🍭🍬]/u.test(o.text ?? ''))).toBe(false);
    expect(
      objects.filter((o) => o.visible && o.text === 'Sunbeam Village').map((o) => o.name),
    ).toEqual(['exploration-location-title']);
    return surfaces.sort();
  };
  await page.goto('/?scene=village&diagnostics=1');
  const first = await readDetails();
  await startScene(page, 'MoonflowerGladeScene');
  await startScene(page, village);
  expect(await readDetails()).toEqual(first);
});
