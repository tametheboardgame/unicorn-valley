import type { Page } from '@playwright/test';

export interface DiagnosticObjectSnapshot {
  name: string;
  text?: string | null;
  textureKey?: string | null;
  visible: boolean;
  alpha?: number;
  interactive: boolean;
  x: number;
  y: number;
  displayWidth?: number;
  displayHeight?: number;
  boundsX?: number;
  boundsY?: number;
  boundsWidth?: number;
  boundsHeight?: number;
}

export interface DiagnosticSceneSnapshot {
  key: string;
  objects: DiagnosticObjectSnapshot[];
}

export interface BrowserDiagnosticSnapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: DiagnosticSceneSnapshot[];
}

interface BrowserDiagnosticsApi {
  snapshot(): BrowserDiagnosticSnapshot;
  sceneState(sceneKey: string): object | null;
  namedVisibleObjectPositions(sceneKey: string, objectName: string): { x: number; y: number }[];
  namedObjects(
    sceneKey: string,
    objectName: string,
  ): { width: number; height: number; objects: DiagnosticObjectSnapshot[] };
  startScene(sceneKey: string, data?: object): void;
  primeRainbowDiscTiming(): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

type DiagnosticWindow = typeof window & {
  __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi;
};

export async function waitForDiagnostics(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    Boolean((window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__),
  );
}

export async function openDiagnostics(page: Page, url = '/?diagnostics=1'): Promise<void> {
  await page.goto(url);
  await waitForDiagnostics(page);
}

export async function getDiagnosticSnapshot(page: Page): Promise<BrowserDiagnosticSnapshot> {
  return page.evaluate(() => {
    const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    return diagnostics.snapshot();
  });
}

/**
 * Capture the same observable scene snapshot that satisfied readiness. Separate
 * waitForScene/waitForNamedObject/snapshot calls can straddle a scene transition,
 * producing a false missing-scene assertion even when the ready object was seen.
 *
 * By default readiness requires a visible, player-observable object. A few
 * legacy environment-production anchors are intentionally invisible zones;
 * callers may explicitly request presence-only for those structural markers.
 * This gate never replaces gameplay, input or non-interactivity assertions.
 */
export async function waitForReadySceneSnapshot(
  page: Page,
  sceneKey: string,
  readyObjectName: string,
  markerVisibility: 'visible' | 'present' = 'visible',
): Promise<DiagnosticSceneSnapshot> {
  const handle = await page.waitForFunction(
    ({ key, name, visibility }) => {
      const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics?.sceneState(key)) return false;
      const matches =
        visibility === 'present'
          ? diagnostics.namedObjects(key, name).objects
          : diagnostics.namedVisibleObjectPositions(key, name);
      if (!matches.length) return false;
      const snapshot = diagnostics.snapshot();
      if (!snapshot.activeScenes.includes(key)) return false;
      const scene = snapshot.scenes.find((candidate) => candidate.key === key);
      if (
        !scene?.objects.some(
          (object) => object.name === name && (visibility === 'present' || object.visible),
        )
      ) {
        return false;
      }
      return scene;
    },
    { key: sceneKey, name: readyObjectName, visibility: markerVisibility },
  );
  try {
    return (await handle.jsonValue()) as DiagnosticSceneSnapshot;
  } finally {
    await handle.dispose();
  }
}

export async function waitForScene(page: Page, sceneKey: string): Promise<void> {
  await page.waitForFunction((key) => {
    const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
    return diagnostics?.sceneState(key) != null;
  }, sceneKey);
}

export async function startScene(page: Page, sceneKey: string, data?: object): Promise<void> {
  await page.evaluate(
    ({ key, sceneData }) => {
      const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      diagnostics.startScene(key, sceneData);
    },
    { key: sceneKey, sceneData: data },
  );
  await waitForScene(page, sceneKey);
}

export async function waitForNamedObject(
  page: Page,
  sceneKey: string,
  objectName: string,
  options?: { polling?: number },
): Promise<void> {
  await page.waitForFunction(
    ({ key, name }) => {
      const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      return (diagnostics?.namedVisibleObjectPositions(key, name).length ?? 0) > 0;
    },
    { key: sceneKey, name: objectName },
    options,
  );
}

export async function isNamedObjectVisible(
  page: Page,
  sceneKey: string,
  objectName: string,
): Promise<boolean> {
  return page.evaluate(
    ({ key, name }) => {
      const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      return (diagnostics?.namedVisibleObjectPositions(key, name).length ?? 0) > 0;
    },
    { key: sceneKey, name: objectName },
  );
}

export async function clickNamedObject(
  page: Page,
  sceneKey: string,
  objectName: string,
): Promise<void> {
  const overlayAttribute =
    sceneKey === 'JustGamesScene'
      ? 'data-just-games-action'
      : sceneKey === 'TitleScene'
        ? 'data-title-action'
        : null;
  if (overlayAttribute) {
    const overlay = page.locator(`[${overlayAttribute}=${JSON.stringify(objectName)}]`);
    if (await overlay.isVisible()) {
      await overlay.click();
      return;
    }
  }
  const snapshot = await page.evaluate(
    ({ key, name }) => {
      const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) throw new Error('Browser diagnostics are unavailable.');
      return diagnostics.namedObjects(key, name);
    },
    { key: sceneKey, name: objectName },
  );
  const object = snapshot.objects.find(
    (candidate) => candidate.name === objectName && candidate.visible && candidate.interactive,
  );
  if (!object) {
    throw new Error(`Interactive ${sceneKey}/${objectName} is not visible.`);
  }

  const canvas = page.locator('#game-container canvas');
  const bounds = await canvas.boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  if (snapshot.width <= 0 || snapshot.height <= 0) {
    throw new Error('Browser diagnostics returned invalid logical canvas dimensions.');
  }

  await page.mouse.click(
    bounds.x + (object.x / snapshot.width) * bounds.width,
    bounds.y + (object.y / snapshot.height) * bounds.height,
  );
}

export async function dragNamedObjectTo(
  page: Page,
  sceneKey: string,
  objectName: string,
  targetX: number,
  targetY: number,
): Promise<void> {
  const snapshot = await page.evaluate(
    ({ key, name }) => {
      const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) throw new Error('Browser diagnostics are unavailable.');
      return diagnostics.namedObjects(key, name);
    },
    { key: sceneKey, name: objectName },
  );
  const object = snapshot.objects.find(
    (candidate) => candidate.name === objectName && candidate.visible && candidate.interactive,
  );
  if (!object) {
    throw new Error(`Interactive ${sceneKey}/${objectName} is not visible for dragging.`);
  }

  const canvas = page.locator('#game-container canvas');
  const bounds = await canvas.boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  if (snapshot.width <= 0 || snapshot.height <= 0) {
    throw new Error('Browser diagnostics returned invalid logical canvas dimensions.');
  }

  const startX = bounds.x + (object.x / snapshot.width) * bounds.width;
  const startY = bounds.y + (object.y / snapshot.height) * bounds.height;
  const endX = bounds.x + (targetX / snapshot.width) * bounds.width;
  const endY = bounds.y + (targetY / snapshot.height) * bounds.height;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(endX, endY, { steps: 8 });
  await page.mouse.up();
}

export async function primeRainbowDiscTiming(page: Page): Promise<void> {
  await page.evaluate(() => {
    const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Browser diagnostics are unavailable.');
    }
    diagnostics.primeRainbowDiscTiming();
  });
}

export async function setArcadeSpritePosition(
  page: Page,
  sceneKey: string,
  objectName: string,
  x: number,
  y: number,
): Promise<void> {
  await page.evaluate(
    ({ key, name, nextX, nextY }) => {
      const diagnostics = (window as DiagnosticWindow).__UNICORN_VALLEY_DIAGNOSTICS__;
      if (!diagnostics) {
        throw new Error('Browser diagnostics are unavailable.');
      }
      diagnostics.setArcadeSpritePosition(key, name, nextX, nextY);
    },
    { key: sceneKey, name: objectName, nextX: x, nextY: y },
  );
}
