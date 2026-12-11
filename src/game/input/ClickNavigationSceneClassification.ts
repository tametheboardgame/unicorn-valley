export const CLICK_NAVIGATION_MAP_DATA_KEY = 'click-navigation-map';

export const CLICK_NAVIGATION_SUPPORTED_SCENES = [
  'MoonflowerGladeScene',
  'SunbeamVillageScene',
  'RainbowMeadowScene',
  'RainbowRunEntryScene',
  'CrystalCupEntryScene',
  'CrystalBrookScene',
  'WhisperingWoodsScene',
  'WoodsCupEntryScene',
  'BeachCupEntryScene',
  'GrandFinalVenueScene',
  'GrandFinalRoomScene',
  'StarlightBeachScene',
  'CottageInteriorScene',
  'VillageInteriorScene',
  'MoonflowerPatchScene',
  'HollowTreeNookScene',
  'WindmillLookoutScene',
  'CrystalGrottoScene',
  'FireflyGroveScene',
] as const;

export const CLICK_NAVIGATION_SCENE_CLASSIFICATION = {
  supported: CLICK_NAVIGATION_SUPPORTED_SCENES,
  intentionallyStatic: [
    'TitleScene',
    'UnicornCreatorScene',
    'InventoryScene',
    'WonderbookScene',
    'SettingsScene',
    'CottageDecorateScene',
    'ShopScene',
    'DoorwayStubScene',
    'PipEggHatchScene',
    'GrandFinalExpressScene',
    'GrandFinalRaceScene',
    'NovaTutorialRaceScene',
    'RaceScene',
    'FireflyLanternScene',
  ],
} as const;
