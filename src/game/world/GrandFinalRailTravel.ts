import { canBoardGrandFinalExpress } from '../racing/GrandFinalProgression';
import type { SaveGame } from '../save/saveSchema';
import { GRAND_FINAL_VENUE_LOCATION_ID } from './GrandFinalLocation';
import { STARLIGHT_BEACH_LOCATION_ID } from './StarlightBeachLocation';

export { GRAND_FINAL_PLATFORM_BOARD_POINT } from './GrandFinalLocation';

export const GRAND_FINAL_TRAIN_RIDDEN_FLAG = 'flag:grand-final-train-ridden';
export type GrandFinalTravelDirection = 'outbound' | 'return';

export function getGrandFinalJourney(direction: GrandFinalTravelDirection) {
  return direction === 'outbound'
    ? {
        origin: STARLIGHT_BEACH_LOCATION_ID,
        destination: GRAND_FINAL_VENUE_LOCATION_ID,
        originScene: 'StarlightBeachScene' as const,
        destinationScene: 'GrandFinalVenueScene' as const,
      }
    : {
        origin: GRAND_FINAL_VENUE_LOCATION_ID,
        destination: STARLIGHT_BEACH_LOCATION_ID,
        originScene: 'GrandFinalVenueScene' as const,
        destinationScene: 'StarlightBeachScene' as const,
      };
}

/** Only a completed journey changes the saved location. No ticket is consumed. */
export function applyGrandFinalJourneyArrival(
  save: SaveGame,
  direction: GrandFinalTravelDirection,
): SaveGame | null {
  const journey = getGrandFinalJourney(direction);
  if (!canBoardGrandFinalExpress(save) || save.profile.currentLocationId !== journey.origin)
    return null;
  return {
    ...save,
    profile: { ...save.profile, currentLocationId: journey.destination },
    world: { ...save.world, flags: { ...save.world.flags, [GRAND_FINAL_TRAIN_RIDDEN_FLAG]: true } },
  };
}
