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
  return {
    ...save,
    profile: {
      ...save.profile,
      name: normaliseUnicornName(rawName),
      appearance: serialiseUnicornAppearance(next),
    },
  };
}
