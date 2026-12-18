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

/** The full maker can initialise an adventure only once, after New Game. */
export function createUnicornProfile(
  save: SaveGame,
  rawName: string,
  appearance: UnicornAppearance,
): SaveGame {
  if (hasNamedUnicorn(save)) return save;
  return {
    ...save,
    profile: {
      ...save.profile,
      name: normaliseUnicornName(rawName),
      appearance: serialiseUnicornAppearance(appearance),
    },
  };
}

/** Only copy changed hair fields. Leave legacy colours and shop metadata byte-for-byte intact. */
export function applySalonStyle(save: SaveGame, draft: UnicornAppearance): SaveGame {
  if (!hasNamedUnicorn(save)) return save;
  const before = save.profile.appearance;
  const original = parseUnicornAppearance(before);
  const values = parseUnicornAppearance(serialiseUnicornAppearance(draft));
  const changes: Record<string, string> = {};
  for (const key of ['maneStyle', 'maneColour', 'tailStyle', 'tailColour'] as const) {
    if (values[key] !== original[key]) changes[key] = values[key];
  }
  if (!Object.keys(changes).length) return save;
  return {
    ...save,
    profile: { ...save.profile, appearance: { ...before, ...changes } },
  };
}
