// Player-facing geography. Scene and save identifiers stay stable across the rebrand.
export const WORLD = 'Everhorn';
export const PROVINCE = 'Unicorn Valley';
export const AREAS = {
  glade: 'Moonflower Glade',
  village: 'Sunbeam Village',
  meadow: 'Rainbow Meadow',
  brook: 'Crystal Brook',
  woods: 'Whispering Woods',
  beach: 'Starlight Beach',
  championship: 'Championship Village',
  candylane: 'Candylane',
} as const;

type Area = (typeof AREAS)[keyof typeof AREAS];

// Candylane has a name but no playable route yet.
const sceneAreas = new Map<string, Area>([
  ['MoonflowerGladeScene', AREAS.glade],
  ['CottageInteriorScene', AREAS.glade],
  ['HollowTreeNookScene', AREAS.glade],
  ['SunbeamVillageScene', AREAS.village],
  ['VillageInteriorScene', AREAS.village],
  ['RainbowMeadowScene', AREAS.meadow],
  ['RainbowRunEntryScene', AREAS.meadow],
  ['WindmillLookoutScene', AREAS.meadow],
  ['CrystalBrookScene', AREAS.brook],
  ['CrystalGrottoScene', AREAS.brook],
  ['CrystalCupEntryScene', AREAS.brook],
  ['WhisperingWoodsScene', AREAS.woods],
  ['FireflyGroveScene', AREAS.woods],
  ['WoodsCupEntryScene', AREAS.woods],
  ['StarlightBeachScene', AREAS.beach],
  ['BeachCupEntryScene', AREAS.beach],
  ['StarlightArcadeScene', AREAS.beach],
  ['GrandFinalVenueScene', AREAS.championship],
  ['GrandFinalRoomScene', AREAS.championship],
]);

export function areaForScene(scene: string, interior?: unknown): Area | undefined {
  if (scene === 'VillageInteriorScene') {
    if (interior === 'salon') return AREAS.meadow;
    if (interior === 'hornsmith') return AREAS.brook;
  }
  return sceneAreas.get(scene);
}

export function placeLabel(scene: string, interior?: unknown): string {
  const area = areaForScene(scene, interior);
  return area ? `${area}, ${PROVINCE}` : PROVINCE;
}
