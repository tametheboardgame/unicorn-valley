// Disposable owner preview only. This module and its callers must stay off product branches.
import { LUMA_COMPANION_HATCHED_FLAG } from '../../content/r4EggArc';
import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_TROPHY_ITEM_ID,
  GRAND_FINAL_UNICART_ITEM_ID,
} from '../../content/r65RaceExpansion';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createDefaultSave } from '../save/createDefaultSave';
import { LUMA_STAYS_HOME_FLAG } from '../story/LumaCompanionState';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import { isGrandFinalRoomId, type GrandFinalRoomId } from '../world/GrandFinalRooms';
import { applyGrandFinalInvitation, canBoardGrandFinalExpress } from './GrandFinalProgression';
import { getRiderTrailKey, RACE_HUB_CUPS } from './RaceHubCups';
import { recordCupTrail } from './RainbowCupPoints';

type ReviewDestination =
  | { scene: 'GrandFinalVenueScene' | 'TitleScene'; data?: undefined }
  | { scene: 'GrandFinalRoomScene'; data: { roomId: GrandFinalRoomId } };

export function prepareChampionshipVillageReview(): ReviewDestination {
  const params = new URLSearchParams(globalThis.location.search);
  const result = params.get('result');
  const service = getBrowserSaveService();
  if (service.loadWithResult({ repairStorage: false }).status === 'blocked-newer-version') {
    return { scene: 'TitleScene' };
  }
  let save = createDefaultSave();
  save.profile.name = 'Valley Racer';
  save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  save.world.flags[LUMA_STAYS_HOME_FLAG] = params.get('luma') === 'home';
  for (const cup of Object.values(RACE_HUB_CUPS)) {
    for (const courseId of cup.courseIds) {
      const trail = getRiderTrailKey(courseId);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
    }
  }
  save = applyGrandFinalInvitation(save, 'world').save;
  if (!canBoardGrandFinalExpress(save)) return { scene: 'TitleScene' };
  if (result === 'finisher' || result === 'champion') {
    save.world.flags[GRAND_FINAL_COMPLETED_FLAG] = true;
    save.activities.racesById[GRAND_FINAL_RACE_ID] = { bestTimeMs: 115_000, ribbonIds: [] };
    save.activities.miniGameRecords['record:grand-final-best-place'] =
      result === 'champion' ? 1 : 3;
    if (result === 'champion') {
      save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] = 1;
      save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] = 1;
    }
  }
  if (service.saveWithResult(save).status !== 'saved') return { scene: 'TitleScene' };
  const roomId = params.get('room');
  return isGrandFinalRoomId(roomId)
    ? { scene: 'GrandFinalRoomScene', data: { roomId } }
    : { scene: 'GrandFinalVenueScene' };
}
