import { AREAS } from '../../content/everhorn';
import type Phaser from 'phaser';
import { VILLAGE_INTERIOR_SCENE_DATA_KEY } from '../world/VillageInteriorMap';
import { WOODS_CUP_HUB_TITLE } from '../world/WhisperingWoodsMap';

export const EXPLORATION_LOCATION_TITLE_DATA = 'exploration-location-title';
export const EXPLORATION_ARCADE_TICKET_BALANCE_DATA = 'exploration-arcade-ticket-balance';

export function resolveArcadeTicketBalance(scene: Phaser.Scene): string | null {
  const balance = scene.data.get(EXPLORATION_ARCADE_TICKET_BALANCE_DATA);
  return typeof balance === 'string' ? balance : null;
}

const LOCATION_TITLES: Readonly<Record<string, string>> = {
  MoonflowerGladeScene: AREAS.glade,
  CottageInteriorScene: 'Moonflower Cottage',
  HollowTreeNookScene: 'Hollow Tree Nook',
  SunbeamVillageScene: AREAS.village,
  VillageInteriorScene: AREAS.village,
  RainbowMeadowScene: AREAS.meadow,
  RainbowRunEntryScene: 'Rainbow Run Race Hub',
  CrystalCupEntryScene: 'Crystal Cup Raceway',
  WoodsCupEntryScene: WOODS_CUP_HUB_TITLE,
  BeachCupEntryScene: 'Starlight Beach Cup',
  WindmillLookoutScene: 'Windmill Lookout',
  CrystalBrookScene: AREAS.brook,
  CrystalGrottoScene: 'Crystal Grotto',
  WhisperingWoodsScene: AREAS.woods,
  FireflyGroveScene: 'Firefly Grove',
  StarlightBeachScene: AREAS.beach,
  StarlightArcadeScene: 'Starlight Arcade',
  GrandFinalVenueScene: AREAS.championship,
  GrandFinalRoomScene: AREAS.championship,
};

export function resolveLocationTitle(scene: Phaser.Scene): string | null {
  const title = scene.data.get(EXPLORATION_LOCATION_TITLE_DATA);
  if (typeof title === 'string' && title.length > 0) return title;
  if (scene.scene.key === 'VillageInteriorScene') {
    const interiorId = scene.data.get(VILLAGE_INTERIOR_SCENE_DATA_KEY);
    if (interiorId === 'salon') return 'The Mane Attraction';
    if (interiorId === 'hornsmith') return 'Hornsmith’s Workshop';
    if (interiorId === 'bakery') return 'Sunbeam Bakery';
    if (interiorId === 'accessory-shop') return 'Twinkle & Thread';
    if (interiorId === 'library') return 'Story House';
  }
  return LOCATION_TITLES[scene.scene.key] ?? null;
}

export const EXPLORATION_SHELL_SCENES = new Set(Object.keys(LOCATION_TITLES));

const DEDICATED_AUDIO_SCENES = new Set([
  'GrandFinalVenueScene',
  'GrandFinalRoomScene',
  'CrystalBrookScene',
  'WhisperingWoodsScene',
  'StarlightBeachScene',
  'StarlightArcadeScene',
]);

export function supportsExplorationShell(sceneKey: string): boolean {
  return EXPLORATION_SHELL_SCENES.has(sceneKey);
}

export function shellManagesSceneAudio(sceneKey: string): boolean {
  return !DEDICATED_AUDIO_SCENES.has(sceneKey);
}
