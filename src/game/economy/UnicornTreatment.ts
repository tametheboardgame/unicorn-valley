import { HORNSMITH_COST, SALON_COST } from './ServicePrices';
import { applyShimmerSpendToSave } from './ShimmerEconomyService';
import {
  HORN_STYLES,
  hornWork,
  parseUnicornAppearance,
  type HornStyleId,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import { canUseWorkshop } from '../story/CrystalSongProgress';
import { applySalonStyle } from '../save/profileRedesign';
import type { SaveGame } from '../save/saveSchema';
import type { SaveService } from '../save/SaveService';

type Treatment =
  | { service: 'salon'; draft: UnicornAppearance }
  | { service: 'hornsmith'; hornStyle: HornStyleId; hornWork: string };

export const WORKSHOP_LOCKED =
  'Play all three notes with Echo and talk to the Hornsmith outside first.';

// Recheck the active adventure, unlock and balance when the player confirms.
// The style and its cost must be committed in the same save.
export function saveUnicornTreatment(
  store: SaveService,
  opened: SaveGame,
  request: Treatment,
): { save: SaveGame } | { error: string } {
  const loaded = store.loadWithResult();
  if (loaded.status === 'storage-failed')
    return { error: 'Could not read your adventure. Please try again.' };
  const current = loaded.save;
  if (!current?.profile.name || current.createdAt !== opened.createdAt) {
    return { error: 'Your adventure has changed. Please go back and try again.' };
  }
  const before = current.profile.appearance;
  let next: SaveGame;
  if (request.service === 'salon') {
    next = applySalonStyle(current, request.draft);
    if (next === current) return { error: 'Choose a new style or go back for free.' };
  } else {
    if (!canUseWorkshop(current)) return { error: WORKSHOP_LOCKED };
    const work = { hornStyle: request.hornStyle, hornWork: request.hornWork };
    if (!HORN_STYLES.some(({ id }) => id === work.hornStyle) || hornWork(work) !== work.hornWork) {
      return { error: 'Please choose a valid horn design.' };
    }
    if (
      work.hornStyle === parseUnicornAppearance(before).hornStyle &&
      work.hornWork === hornWork(before)
    ) {
      return { error: 'Try a different design first.' };
    }
    next = { ...current, profile: { ...current.profile, appearance: { ...before, ...work } } };
  }
  const paid = applyShimmerSpendToSave(
    next,
    request.service === 'salon' ? SALON_COST : HORNSMITH_COST,
  );
  if (!paid) return { error: 'You need more Shimmers.' };
  const result = store.saveWithResult(paid);
  if (result.status !== 'saved') return { error: 'Could not save changes. Please try again.' };
  return { save: result.save };
}
