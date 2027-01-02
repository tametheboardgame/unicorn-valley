import type { Page } from '@playwright/test';
import { waitForNamedObject } from './browserDiagnostics';

/** Existing regressions can set up their subject at a safe approach, but must
 * actually walk the final threshold. Always release controls after transition.
 */
export async function walkThroughDoor(
  page: Page,
  keys: string | readonly string[],
  destination: string,
): Promise<void> {
  const movement = typeof keys === 'string' ? [keys] : keys;
  for (const key of movement) await page.keyboard.down(key);
  try {
    await waitForNamedObject(page, destination, 'world-player-unicorn');
  } finally {
    for (const key of movement) await page.keyboard.up(key);
  }
}
