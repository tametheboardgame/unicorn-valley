import type { Page } from '@playwright/test';

export interface DiagnosticObject {
  name: string;
  visible: boolean;
  active: boolean;
}

export interface DiagnosticScene {
  key: string;
  objects: DiagnosticObject[];
}

export interface DiagnosticSnapshot {
  activeScenes: string[];
  scenes: DiagnosticScene[];
}

export interface BrowserDiagnosticsApi {
  snapshot(): DiagnosticSnapshot;
  sceneState(
    sceneKey: string,
  ): { raceStarted: boolean | null; raceFinished: boolean | null } | null;
  arcadeSpriteMotion(
    sceneKey: string,
    objectName: string,
  ): {
    x: number;
    y: number;
    speed: number;
    camera: { worldX: number; worldY: number; worldWidth: number; worldHeight: number };
  } | null;
  startScene(sceneKey: string, data?: object): void;
  setArcadeSpritePosition(sceneKey: string, objectName: string, x: number, y: number): void;
}

export async function movePlayer(
  page: Page,
  sceneKey: string,
  x: number,
  y: number,
): Promise<void> {
  await page.evaluate(
    ({ key, nextX, nextY }) => {
      const diagnostics = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      diagnostics?.setArcadeSpritePosition(key, 'world-player-unicorn', nextX, nextY);
    },
    { key: sceneKey, nextX: x, nextY: y },
  );
}

async function worldCanvasPoint(
  page: Page,
  sceneKey: string,
  point: { x: number; y: number },
  waitForCamera: boolean,
): Promise<{ x: number; y: number }> {
  const target = await page.evaluate(
    async ({ key, x, y, settle }) => {
      const api = (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: BrowserDiagnosticsApi }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      const readCamera = () => api?.arcadeSpriteMotion(key, 'world-player-unicorn')?.camera;
      const deadline = performance.now() + 12_000;
      let previous: ReturnType<typeof readCamera>;
      do {
        const view = readCamera();
        if (view) {
          const screenX = x - view.worldX;
          const screenY = y - view.worldY;
          const steady =
            previous &&
            Math.hypot(view.worldX - previous.worldX, view.worldY - previous.worldY) <= 1;
          if (
            (!settle || steady) &&
            screenX > 32 &&
            screenX < view.worldWidth - 32 &&
            screenY > 32 &&
            screenY < view.worldHeight - 32
          ) {
            // Measure on the same frame as the settled camera. A second browser
            // round trip could use stale bounds after tablet rotation.
            const canvas = document.querySelector<HTMLCanvasElement>('#game-container canvas');
            const bounds = canvas?.getBoundingClientRect();
            if (bounds?.width && bounds.height) {
              return {
                x: bounds.x + (screenX / view.worldWidth) * bounds.width,
                y: bounds.y + (screenY / view.worldHeight) * bounds.height,
              };
            }
          }
        }
        previous = view;
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      } while (performance.now() < deadline);
      return null;
    },
    { key: sceneKey, ...point, settle: waitForCamera },
  );
  if (!target) throw new Error('Missing world camera view');
  return target;
}

export async function tapWorldPoint(
  page: Page,
  sceneKey: string,
  point: { x: number; y: number },
  waitForCamera = false,
): Promise<void> {
  const target = await worldCanvasPoint(page, sceneKey, point, waitForCamera);
  await page.touchscreen.tap(target.x, target.y);
}

// Same painted target and real native pointer path, desktop or touch.
export async function pointerWorldPoint(
  page: Page,
  sceneKey: string,
  point: { x: number; y: number },
): Promise<void> {
  const target = await worldCanvasPoint(page, sceneKey, point, true);
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    await page.touchscreen.tap(target.x, target.y);
  } else {
    await page.mouse.click(target.x, target.y);
  }
}
