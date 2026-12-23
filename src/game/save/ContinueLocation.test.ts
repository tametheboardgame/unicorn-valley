import { areaForScene, placeLabel, WORLD } from '../../content/everhorn';
import { describe, expect, it } from 'vitest';
import { COTTAGE_INTERIOR_LOCATION_ID } from '../world/CottageInteriorMap';
import { CRYSTAL_BROOK_LOCATION_ID } from '../world/CrystalBrookMap';
import { CRYSTAL_CUP_HUB_LOCATION_ID } from '../world/CrystalCupHubMap';
import { RAINBOW_MEADOW_LOCATION_ID } from '../world/RainbowMeadowMap';
import { RAINBOW_RUN_HUB_LOCATION_ID } from '../world/RainbowRunHubMap';
import { BEACH_CUP_HUB_LOCATION_ID, STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { SUNBEAM_VILLAGE_LOCATION_ID } from '../world/SunbeamVillageMap';
import {
  WHISPERING_WOODS_LOCATION_ID,
  WOODS_CUP_HUB_LOCATION_ID,
} from '../world/WhisperingWoodsMap';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import { CONTINUE_LOCATION_IDS, resolveContinueDestination } from './ContinueLocation';
import { DEFAULT_START_LOCATION_ID, NEW_GAME_START_LOCATION_ID } from './saveSchema';
import { MOONFLOWER_GLADE_LOCATION_ID } from './saveLocationCheckpoint';

describe('continue-location contract', () => {
  it.each([
    [DEFAULT_START_LOCATION_ID, 'CottageInteriorScene'],
    [NEW_GAME_START_LOCATION_ID, 'MoonflowerGladeScene'],
    [COTTAGE_INTERIOR_LOCATION_ID, 'CottageInteriorScene'],
    [MOONFLOWER_GLADE_LOCATION_ID, 'MoonflowerGladeScene'],
    [SUNBEAM_VILLAGE_LOCATION_ID, 'SunbeamVillageScene'],
    [RAINBOW_MEADOW_LOCATION_ID, 'RainbowMeadowScene'],
    [RAINBOW_RUN_HUB_LOCATION_ID, 'RainbowRunEntryScene'],
    [CRYSTAL_BROOK_LOCATION_ID, 'CrystalBrookScene'],
    [CRYSTAL_CUP_HUB_LOCATION_ID, 'CrystalCupEntryScene'],
    [WHISPERING_WOODS_LOCATION_ID, 'WhisperingWoodsScene'],
    [WOODS_CUP_HUB_LOCATION_ID, 'WoodsCupEntryScene'],
    [STARLIGHT_BEACH_LOCATION_ID, 'StarlightBeachScene'],
    [BEACH_CUP_HUB_LOCATION_ID, 'BeachCupEntryScene'],
    [GRAND_FINAL_VENUE_LOCATION_ID, 'GrandFinalVenueScene'],
  ])('restores %s into %s', (locationId, sceneKey) => {
    expect(resolveContinueDestination(locationId).sceneKey).toBe(sceneKey);
  });

  it('keeps the contract exhaustive for every currently resumable location', () => {
    expect(new Set(CONTINUE_LOCATION_IDS)).toEqual(
      new Set([
        DEFAULT_START_LOCATION_ID,
        NEW_GAME_START_LOCATION_ID,
        COTTAGE_INTERIOR_LOCATION_ID,
        MOONFLOWER_GLADE_LOCATION_ID,
        SUNBEAM_VILLAGE_LOCATION_ID,
        RAINBOW_MEADOW_LOCATION_ID,
        RAINBOW_RUN_HUB_LOCATION_ID,
        CRYSTAL_BROOK_LOCATION_ID,
        CRYSTAL_CUP_HUB_LOCATION_ID,
        WHISPERING_WOODS_LOCATION_ID,
        WOODS_CUP_HUB_LOCATION_ID,
        STARLIGHT_BEACH_LOCATION_ID,
        BEACH_CUP_HUB_LOCATION_ID,
        GRAND_FINAL_VENUE_LOCATION_ID,
      ]),
    );
  });

  it('names the parent area for every save without changing the saved scene', () => {
    expect(WORLD).toBe('Everhorn');
    for (const id of CONTINUE_LOCATION_IDS) {
      const { sceneKey } = resolveContinueDestination(id);
      expect(areaForScene(sceneKey)).toBeDefined();
      expect(placeLabel(sceneKey)).toMatch(/, Unicorn Valley$/);
    }
    expect(placeLabel('CottageInteriorScene')).toBe('Moonflower Glade, Unicorn Valley');
    expect(placeLabel('VillageInteriorScene', 'library')).toBe('Sunbeam Village, Unicorn Valley');
    expect(placeLabel('VillageInteriorScene', 'salon')).toBe('Rainbow Meadow, Unicorn Valley');
    expect(placeLabel('VillageInteriorScene', 'hornsmith')).toBe('Crystal Brook, Unicorn Valley');
    expect(placeLabel('StarlightArcadeScene')).toBe('Starlight Beach, Unicorn Valley');
    expect(placeLabel('UnknownScene')).toBe('Unicorn Valley');
  });

  it('falls back safely for an unknown legacy location', () => {
    expect(resolveContinueDestination('location:old-or-removed').sceneKey).toBe(
      'MoonflowerGladeScene',
    );
  });

  it('loads the extra race hubs and Starlight Beach on demand', () => {
    for (const locationId of CONTINUE_LOCATION_IDS) {
      expect(resolveContinueDestination(locationId).lazyScene).toBe(
        locationId === STARLIGHT_BEACH_LOCATION_ID ||
          locationId === CRYSTAL_CUP_HUB_LOCATION_ID ||
          locationId === WOODS_CUP_HUB_LOCATION_ID ||
          locationId === BEACH_CUP_HUB_LOCATION_ID ||
          locationId === GRAND_FINAL_VENUE_LOCATION_ID,
      );
    }
  });
});
