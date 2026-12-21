import type { Page } from '@playwright/test';

/** Adaptive cabinets can change their raster size without changing the boot config. */
export async function arcadeCanvas(page: Page) {
  const { x, y, width, height, scaleX, scaleY } = await page
    .locator('#game-container canvas')
    .evaluate((canvas: HTMLCanvasElement) => {
      const box = canvas.getBoundingClientRect();
      return {
        x: box.x,
        y: box.y,
        width: canvas.width,
        height: canvas.height,
        scaleX: box.width / canvas.width,
        scaleY: box.height / canvas.height,
      };
    });
  const point = (px: number, py: number) => ({ x: x + px * scaleX, y: y + py * scaleY });
  return {
    width,
    height,
    point,
    tap: (px: number, py: number) => page.touchscreen.tap(x + px * scaleX, y + py * scaleY),
  };
}
