import { describe, expect, it } from 'vitest';
import { CLICK_NAVIGATION_SCENE_CLASSIFICATION } from './ClickNavigationSceneClassification';
import { clickNavigationStepScale } from './ClickNavigationStep';

describe('click-navigation scene classification', () => {
  it('includes every explorable world and keeps static/race/modal screens explicit', () => {
    expect(CLICK_NAVIGATION_SCENE_CLASSIFICATION.supported).toEqual(
      expect.arrayContaining([
        'MoonflowerGladeScene',
        'RainbowRunEntryScene',
        'CrystalCupEntryScene',
        'WoodsCupEntryScene',
        'BeachCupEntryScene',
        'CottageInteriorScene',
        'VillageInteriorScene',
        'CrystalGrottoScene',
        'FireflyGroveScene',
      ]),
    );
    expect(CLICK_NAVIGATION_SCENE_CLASSIFICATION.intentionallyStatic).toEqual(
      expect.arrayContaining(['TitleScene', 'InventoryScene', 'RaceScene']),
    );
    expect(
      CLICK_NAVIGATION_SCENE_CLASSIFICATION.supported.filter((scene) =>
        CLICK_NAVIGATION_SCENE_CLASSIFICATION.intentionallyStatic.includes(scene as never),
      ),
    ).toEqual([]);
  });
});

describe('clickNavigationStepScale', () => {
  it('preserves authored speed when the next physics step stays short of the waypoint', () => {
    expect(clickNavigationStepScale(100, 0, 480, 0, 1 / 60)).toBe(1);
  });

  it('stops an extra catch-up step at the waypoint without passing it', () => {
    expect(clickNavigationStepScale(4, 0, 480, 0, 1 / 60)).toBeCloseTo(0.5);
    expect(clickNavigationStepScale(0, 0, 240, 0, 1 / 60)).toBe(0);
  });

  it('does not continue past a waypoint already behind the motion vector', () => {
    expect(clickNavigationStepScale(-7, 1, 480, 0, 1 / 60)).toBe(0);
  });

  it('preserves the direction on a diagonal', () => {
    expect(clickNavigationStepScale(3, 4, 180, 240, 1 / 30)).toBeCloseTo(0.5);
  });
});
