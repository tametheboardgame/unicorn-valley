// Disposable review branch only. The normal Adventure save stays separate.
import { LUMA_COMPANION_HATCHED_FLAG } from '../../content/r4EggArc';
import { STARLIGHT_BEACH_REGION_DISCOVERY_ID } from '../../content/r65StarlightBeach';
import { applyShimmerEarnToSave } from '../economy/ShimmerEconomyService';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createDefaultSave } from '../save/createDefaultSave';
import { LUMA_STAYS_HOME_FLAG } from '../story/LumaCompanionState';
import { STARLIGHT_BEACH_LOCATION_ID } from './StarlightBeachMap';

export function prepareStarlightArcadeReview(query: URLSearchParams): boolean {
  const service = getBrowserSaveService();
  const loaded = service.loadWithResult({ repairStorage: false });
  if (loaded.status === 'blocked-newer-version') return false;
  if (loaded.status === 'loaded')
    return loaded.save.profile.currentLocationId === STARLIGHT_BEACH_LOCATION_ID;
  const save = createDefaultSave();
  save.profile.name = 'Arcade Player';
  save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
  save.activities.starlightArcade = { tickets: 25 };
  save.collections.discoveryIds.push(STARLIGHT_BEACH_REGION_DISCOVERY_ID);
  save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
  save.world.flags[LUMA_STAYS_HOME_FLAG] = query.get('luma') === 'home';
  return service.saveWithResult(applyShimmerEarnToSave(save, 20)).status === 'saved';
}
