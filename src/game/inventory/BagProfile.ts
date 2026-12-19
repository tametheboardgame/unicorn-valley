import { ownedTwinkleWearables } from '../economy/TwinkleWardrobeService';
import { creatorAccessories, withAccessory } from '../player/AccessoryOwnership';
import {
  type AccessoryId,
  normaliseUnicornName,
  parseUnicornAppearance,
} from '../player/UnicornAppearance';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';

export interface BagAccessory {
  key: string;
  label: string;
  style: AccessoryId;
  itemId?: string;
}

export function bagWardrobe(save: SaveGame) {
  const look = save.profile.appearance;
  const choices: BagAccessory[] = [
    ...creatorAccessories(look).map(({ id, label }) => ({ key: id, label, style: id })),
    ...ownedTwinkleWearables(save).map(({ itemId, accessoryId, name }) => ({
      key: itemId,
      itemId,
      label: name,
      style: accessoryId,
    })),
    { key: 'none', label: 'No accessory', style: 'none' },
  ];
  const equipped = look.shopAccessoryItemId || parseUnicornAppearance(look).accessory;
  return { choices, equipped: choices.find((choice) => choice.key === equipped)?.key ?? 'none' };
}

export function saveBagProfile(
  service: SaveService,
  rawName: string,
  key: string,
  canEdit: () => boolean,
  adventureCreatedAt: string,
) {
  if (!canEdit()) return { error: 'Finish playing before changing your unicorn.' };
  if (!rawName.trim()) return { error: 'Give your unicorn a name.' };

  // Re-read at confirmation. The preview cannot supply styles, prices or ownership.
  const resultBefore = service.loadWithResult();
  if (resultBefore.status === 'storage-failed')
    return { error: 'Could not read your Bag. Please try again.' };
  const save = resultBefore.save;
  if (!save?.profile.name) return { error: 'Open your adventure to change your unicorn.' };
  if (save.createdAt !== adventureCreatedAt)
    return { error: 'Your adventure has changed. Please reopen your Bag.' };
  const { choices, equipped } = bagWardrobe(save);
  const choice = choices.find((entry) => entry.key === key);
  if (!choice) return { error: 'That accessory is no longer in your Bag.' };
  const name = normaliseUnicornName(rawName);
  const before = save.profile.appearance;
  if (name === save.profile.name && key === equipped) return { name, appearance: before };
  const appearance = key === equipped ? before : withAccessory(before, choice.style, choice.itemId);
  const result = service.saveWithResult({
    ...save,
    profile: { ...save.profile, name, appearance },
  });
  if (result.status !== 'saved') return { error: 'Could not save. Please try again.' };
  return { name, appearance };
}
