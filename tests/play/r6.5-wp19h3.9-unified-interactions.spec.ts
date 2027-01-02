import { walkThroughDoor } from '../support/walkThroughDoor';
import { expect, type Page, test } from '@playwright/test';
import {
  getDiagnosticSnapshot,
  setArcadeSpritePosition,
  waitForDiagnostics,
  waitForScene,
} from '../support/browserDiagnostics';

const PLAYER_NAME = 'world-player-unicorn';

async function pressInteraction(page: Page): Promise<void> {
  await page.keyboard.press('KeyE');
}

async function expectReaction(page: Page, expected: RegExp): Promise<void> {
  await expect
    .poll(async () => {
      const snapshot = await getDiagnosticSnapshot(page);
      return (
        snapshot.scenes
          .find(({ key }) => key === 'SunbeamVillageScene')
          ?.objects.find(({ name, visible }) => name === 'world-feedback-reaction-text' && visible)
          ?.text ?? ''
      );
    })
    .toMatch(expected);
}

test('H3.9 activates cottage entrances and Candylane inspection through shared targets', async ({
  page,
}) => {
  await page.goto('/?scene=village&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'SunbeamVillageScene');

  await setArcadeSpritePosition(page, 'SunbeamVillageScene', PLAYER_NAME, 1630, 1630);
  await page.waitForTimeout(120);
  await walkThroughDoor(page, ['ArrowLeft', 'ArrowUp'], 'VillageInteriorScene');
  await waitForScene(page, 'VillageInteriorScene');

  await page.goto('/?scene=village&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'SunbeamVillageScene');
  await setArcadeSpritePosition(page, 'SunbeamVillageScene', PLAYER_NAME, 2340, 1785);
  await page.waitForTimeout(120);
  await pressInteraction(page);
  await expectReaction(page, /Candylane[\s\S]*opening soon/i);
});

test('H3.9 gives both village exits one automatic shared interaction owner', async ({ page }) => {
  await page.goto('/?scene=village&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'SunbeamVillageScene');

  await setArcadeSpritePosition(page, 'SunbeamVillageScene', PLAYER_NAME, 330, 950);
  await walkThroughDoor(page, 'ArrowLeft', 'MoonflowerGladeScene');
  await waitForScene(page, 'MoonflowerGladeScene');

  await page.goto('/?scene=village&diagnostics=1');
  await waitForDiagnostics(page);
  await waitForScene(page, 'SunbeamVillageScene');
  await setArcadeSpritePosition(page, 'SunbeamVillageScene', PLAYER_NAME, 2640, 950);
  await walkThroughDoor(page, 'ArrowRight', 'RainbowMeadowScene');
  await waitForScene(page, 'RainbowMeadowScene');
});

test('H3.9 frames the shared resident heads in Willow, Marigold and Pebble dialogue', async ({
  page,
}) => {
  const residents = [
    { id: 'willow', x: 535, y: 1345 },
    { id: 'marigold', x: 1700, y: 1240 },
    { id: 'pebble', x: 2220, y: 1200 },
  ] as const;

  for (const resident of residents) {
    await page.goto('/?scene=village&diagnostics=1');
    await waitForDiagnostics(page);
    await waitForScene(page, 'SunbeamVillageScene');
    await setArcadeSpritePosition(page, 'SunbeamVillageScene', PLAYER_NAME, resident.x, resident.y);
    await page.waitForTimeout(120);
    await pressInteraction(page);

    await expect
      .poll(async () => {
        const snapshot = await getDiagnosticSnapshot(page);
        return (
          snapshot.scenes
            .find(({ key }) => key === 'SunbeamVillageScene')
            ?.objects.find(
              ({ name, visible }) =>
                name === `dialogue-production-portrait-${resident.id}` && visible,
            )?.textureKey ?? ''
        );
      })
      .toBe(`dialogue-head:village-core-resident:${resident.id}:idle`);

    await page.keyboard.press('Escape');
  }
});
