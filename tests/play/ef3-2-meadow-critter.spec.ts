import { expect, test } from '@playwright/test';
import { DOTTIE_QUEST } from '../../src/content/meadowCritter';
import { RAINBOW_MEADOW_LAYOUT } from '../../src/game/world/RainbowMeadowMap';
import { SAVE_STORAGE_KEY } from '../../src/game/save/saveSchema';
import { getDiagnosticSnapshot, waitForNamedObject } from '../support/browserDiagnostics';
import { movePlayer, tapWorldPoint } from '../support/starlightWorld';

test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
test('Dottie follows after reload and has one home after the rescue', async ({ page }) => {
  test.setTimeout(85000);
  const key = 'RainbowMeadowScene';
  const { den, pond } = RAINBOW_MEADOW_LAYOUT.critter;
  const ready = () => waitForNamedObject(page, key, 'dottie');
  const progress = () =>
    page.evaluate(
      ({ storage, id }) => JSON.parse(localStorage.getItem(storage) ?? '{}').quests.byQuestId[id],
      { storage: SAVE_STORAGE_KEY, id: DOTTIE_QUEST },
    );
  const critters = async () =>
    (await getDiagnosticSnapshot(page)).scenes
      .find((s) => s.key === key)
      ?.objects.filter((o) => o.name === 'dottie' && o.visible);
  const visit = async (p: typeof den | typeof pond) => {
    await movePlayer(page, key, p.x, p.y + 84);
    await tapWorldPoint(page, key, { x: p.x, y: p.y - 36 }, true);
  };
  await page.goto('/?scene=meadow&diagnostics=1');
  await ready();
  await movePlayer(page, key, den.x, den.y - 115);
  await page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
  const building = (await getDiagnosticSnapshot(page)).scenes
    .find((s) => s.key === key)
    ?.objects.find((o) => o.name === 'dottie-den');
  expect(building?.alpha).toBe(1);
  await visit(den);
  await expect
    .poll(progress)
    .toMatchObject({ status: 'active', currentStepId: 'quest-step:dottie-home:0' });
  await visit(pond);
  await expect.poll(progress).toMatchObject({ currentStepId: 'quest-step:dottie-home:1' });
  await page.reload();
  await ready();
  await expect.poll(async () => (await critters())?.[0].x).toBeLessThan(800);
  await visit(den);
  await expect.poll(progress).toMatchObject({ status: 'completed' });
  const finished = await progress();
  await page.reload();
  await ready();
  expect(await critters()).toHaveLength(1);
  expect((await critters())?.[0].x).toBeCloseTo(den.x + 89);
  await visit(den);
  expect(await progress()).toEqual(finished);
});
