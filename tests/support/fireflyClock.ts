import { expect, type Page } from '@playwright/test';
import { getDiagnosticSnapshot } from './browserDiagnostics';

interface FireflyObject {
  name: string;
  active: boolean;
  visible: boolean;
  text: string | null;
}

async function fireflyObject(page: Page, name: string, visible = true) {
  return page.evaluate(
    ({ name, visible }) => {
      const diagnostics = (
        window as typeof window & {
          __UNICORN_VALLEY_DIAGNOSTICS__?: {
            snapshot(): { scenes: { key: string; objects: FireflyObject[] }[] };
          };
        }
      ).__UNICORN_VALLEY_DIAGNOSTICS__;
      return diagnostics
        ?.snapshot()
        .scenes.find((scene) => scene.key === 'FireflyLanternScene')
        ?.objects.find(
          (object) => object.name === name && object.active && (!visible || object.visible),
        );
    },
    { name, visible },
  );
}

// Keep game time independent of the runner's scheduling and diagnostics latency.
// Advance real Phaser frames until the observable target is presented, not past it.
export async function waitForClockedFireflyObject(page: Page, name: string) {
  await expect
    .poll(
      async () => {
        await page.clock.runFor(64);
        return Boolean(await fireflyObject(page, name));
      },
      { intervals: [0] },
    )
    .toBe(true);
}

export async function freezeFireflyClock(page: Page) {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 250);
}

// Read the moving container centre, then dispatch real mouse/touch input to
// the canvas. Never invoke a callback or bypass Phaser hit testing.
export async function pointAtFirefly(page: Page) {
  const snapshot = await getDiagnosticSnapshot(page);
  const target = snapshot.scenes
    .find(({ key }) => key === 'FireflyLanternScene')
    ?.objects.find(({ name, visible }) => name === 'firefly-lantern-target' && visible);
  const canvas = page.locator('#game-container canvas');
  const bounds = await canvas.boundingBox();
  // Lantern adapts Phaser's logical canvas to portrait. The root diagnostic
  // width/height report the startup config (1280×720), not the resized canvas.
  const logical = await canvas.evaluate((element: HTMLCanvasElement) => ({
    width: element.width,
    height: element.height,
  }));
  if (!target || !bounds || !logical.width || !logical.height)
    throw new Error('Missing visible firefly or canvas');
  return {
    x: bounds.x + (target.x / logical.width) * bounds.width,
    y: bounds.y + (target.y / logical.height) * bounds.height,
  };
}

export async function clickFirefly(page: Page, touch = false) {
  // Allow InputPlugin pre-update to register the new child zone.
  await page.clock.runFor(64);
  const { x, y } = await pointAtFirefly(page);
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await page.clock.runFor(64);
}

export async function catchEightClockedFireflies(page: Page) {
  for (let light = 0; light < 8; light += 1) {
    await waitForClockedFireflyObject(page, 'firefly-lantern-target');
    expect((await fireflyObject(page, 'firefly-status'))?.text).toContain(`${light + 1} of 8`);
    await clickFirefly(page);
    expect(await fireflyObject(page, 'firefly-lantern-target', false)).toBeUndefined();
    expect((await fireflyObject(page, 'firefly-score'))?.text).toContain(`${light + 1} / 8`);
  }
  await waitForClockedFireflyObject(page, 'firefly-result-panel');
}
