import { SUNBEAM_VILLAGE_LAYOUT } from '../../src/game/world/SunbeamVillageLayout';
import { walkThroughDoor } from '../support/walkThroughDoor';
import { expect, type Page, test } from '@playwright/test';
import {
  getDiagnosticSnapshot,
  waitForNamedObject,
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

  const rosehip = SUNBEAM_VILLAGE_LAYOUT.residences.find(({ id }) => id === 'rosehip-cottage');
  if (!rosehip) throw new Error('Missing the actual Rosehip Cottage approach');
  // Align on the painted entrance from the south. Separate sequential keydown
  // calls previously sent Left for a full frame burst before Up, missing the
  // small doorway; the intended cardinal ingress now uses actual Up movement.
  await setArcadeSpritePosition(
    page,
    'SunbeamVillageScene',
    PLAYER_NAME,
    rosehip.doorstep.x,
    rosehip.doorstep.y + 90,
  );
  await page.waitForTimeout(120);
  await walkThroughDoor(page, 'ArrowUp', 'VillageInteriorScene');
  await waitForScene(page, 'VillageInteriorScene');
  await waitForNamedObject(
    page,
    'VillageInteriorScene',
    'village-interior:rosehip-cottage:room-shell',
  );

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
