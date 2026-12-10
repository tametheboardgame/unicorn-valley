export const EXPLORATION_SHELL_SCENES = new Set([
  'MoonflowerGladeScene',
  'CottageInteriorScene',
  'MoonflowerPatchScene',
  'HollowTreeNookScene',
  'SunbeamVillageScene',
  'VillageInteriorScene',
  'RainbowMeadowScene',
  'RainbowRunEntryScene',
  'CrystalCupEntryScene',
  'WoodsCupEntryScene',
  'BeachCupEntryScene',
  'GrandFinalVenueScene',
  'WindmillLookoutScene',
  'CrystalBrookScene',
  'CrystalGrottoScene',
  'WhisperingWoodsScene',
  'FireflyGroveScene',
  'StarlightBeachScene',
]);

const DEDICATED_AUDIO_SCENES = new Set([
  'GrandFinalVenueScene',
  'CrystalBrookScene',
  'WhisperingWoodsScene',
  'StarlightBeachScene',
]);

export function supportsExplorationShell(sceneKey: string): boolean {
  return EXPLORATION_SHELL_SCENES.has(sceneKey);
}

export function shellManagesSceneAudio(sceneKey: string): boolean {
  return !DEDICATED_AUDIO_SCENES.has(sceneKey);
}
