import type { Page } from '@playwright/test';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';

// Crossing x=790 on a new save starts Pip's modal welcome. Isolate movement
// and interaction contracts from that first-run journey, even on fast frames.
export async function seedIntroducedPip(page: Page): Promise<void> {
  const save = createDefaultSave();
  save.profile.currentLocationId = 'location:moonflower-glade';
  save.world.flags['flag:pip-intro-appeared'] = true;
  save.world.flags['flag:pip-welcome-complete'] = true;
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    { key: SAVE_STORAGE_KEY, value: JSON.stringify(save) },
  );
}
