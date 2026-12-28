import { expect, type Page } from '@playwright/test';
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

export async function catchEightClockedFireflies(page: Page) {
  for (let light = 0; light < 8; light += 1) {
    await waitForClockedFireflyObject(page, 'firefly-lantern-target');
    expect((await fireflyObject(page, 'firefly-status'))?.text).toContain(`${light + 1} of 8`);
    await page.keyboard.press('Enter');
    await page.clock.runFor(64);
    expect(await fireflyObject(page, 'firefly-lantern-target', false)).toBeUndefined();
    expect((await fireflyObject(page, 'firefly-score'))?.text).toContain(`${light + 1} / 8`);
  }
  await waitForClockedFireflyObject(page, 'firefly-result-panel');
}
