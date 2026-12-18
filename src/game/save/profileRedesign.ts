import { withAccessory } from '../player/AccessoryOwnership';
import {
  normaliseUnicornName,
  parseUnicornAppearance,
  serialiseUnicornAppearance,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import type { SaveGame } from './saveSchema';

export function hasNamedUnicorn(save: SaveGame): boolean {
  return Boolean(save.profile.name);
}

export function applyProfileRedesign(
  save: SaveGame,
  rawName: string,
  appearance: UnicornAppearance,
): SaveGame {
  const original = parseUnicornAppearance(save.profile.appearance);
  const { marking, markingColour } = original;
  const next = hasNamedUnicorn(save) ? { ...appearance, marking, markingColour } : appearance;
  const before = save.profile.appearance;
  const shopItem = original.accessory === next.accessory ? before.shopAccessoryItemId : undefined;
  const look = serialiseUnicornAppearance(next);
  return {
    ...save,
    profile: {
      ...save.profile,
      name: normaliseUnicornName(rawName),
      appearance: hasNamedUnicorn(save)
        ? withAccessory(before, next.accessory, shopItem, look)
        : look,
    },
  };
}
