import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_RACE_ID,
  PETAL_PARADE_RACE_ID,
} from '../../content/r65RaceExpansion';
import { isPagesPreviewHost } from '../config/pagesPreviewHost';
import {
  getBeachCupUnlockState,
  getCrystalCupUnlockState,
  getWoodsCupUnlockState,
  RACE_HUB_CUPS,
  type RaceHubCup,
} from '../racing/RaceHubCups';
import { isSunriseSprintUnlocked } from '../racing/RaceProgression';
import { hasFinishedRegularRace } from '../racing/RainbowCup';
import type { SaveGame } from '../save/saveSchema';
import {
  getMiniGameDefinition,
  MINI_GAME_IDS,
  type MiniGameVariantDefinition,
} from './MiniGameCatalogue';

export type JustGamesRaceCup = RaceHubCup | 'grand-final';

export interface JustGamesRaceGroup {
  id: JustGamesRaceCup;
  title: string;
  variants: MiniGameVariantDefinition[];
}

/** Explicit, page-local test switch; never exposes locked races at either production root. */
export function isJustGamesRacePreview(
  search: string,
  hostname: string,
  development = false,
): boolean {
  const query = new URLSearchParams(search);
  if (hostname === 'everhorn.pages.dev' || hostname === 'unicorn-valley.pages.dev') return false;
  const allowedHost =
    development ||
    isPagesPreviewHost(hostname) ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1';
  return allowedHost && query.get('diagnostics') === '1' && query.get('allRaces') === '1';
}

export function justGamesRacePreviewEnabled(): boolean {
  const location = globalThis.location;
  return Boolean(
    location && isJustGamesRacePreview(location.search, location.hostname, import.meta.env.DEV),
  );
}

function isCupUnlocked(save: SaveGame, cup: RaceHubCup): boolean {
  switch (cup) {
    case 'meadow':
      // The tutorial is Adventure-only. The ordinary Meadow races open
      // when Nova unlocks Sunrise Sprint; preserve a legacy completed Petal record.
      return isSunriseSprintUnlocked(save) || hasFinishedRegularRace(save, PETAL_PARADE_RACE_ID);
    case 'crystal':
      return getCrystalCupUnlockState(save).unlocked;
    case 'woods':
      return getWoodsCupUnlockState(save).unlocked;
    case 'beach':
      return getBeachCupUnlockState(save).unlocked;
  }
}

/** Derive groups from the Adventure's canonical Cup ordering; do not grant any flags. */
export function getJustGamesRaceGroups(
  save: SaveGame | null,
  preview = false,
): JustGamesRaceGroup[] {
  const racing = getMiniGameDefinition(MINI_GAME_IDS.rainbowRunRacing);
  const variantsFor = (courseIds: readonly string[]) =>
    courseIds.flatMap((id) => {
      const variant = racing.variants.find((candidate) => candidate.id === id);
      return variant?.justGamesVisible ? [variant] : [];
    });
  const groups: JustGamesRaceGroup[] = (Object.keys(RACE_HUB_CUPS) as RaceHubCup[])
    .filter((cup) => preview || (save !== null && isCupUnlocked(save, cup)))
    .map((cup) => ({
      id: cup,
      title: RACE_HUB_CUPS[cup].title,
      variants: variantsFor(RACE_HUB_CUPS[cup].courseIds),
    }));

  // Nova’s story tutorial intentionally has no practice catalogue variant.
  // Invitation/qualification is not completion. The persisted finish flag
  // and valid full-race time are written by Adventure's Grand Final result.
  if (
    preview ||
    (save &&
      (save.world.flags[GRAND_FINAL_COMPLETED_FLAG] === true ||
        hasFinishedRegularRace(save, GRAND_FINAL_RACE_ID)))
  ) {
    groups.push({
      id: 'grand-final',
      title: 'Valley Grand Final',
      variants: variantsFor([GRAND_FINAL_RACE_ID]),
    });
  }
  return groups;
}

export function canLaunchJustGamesRace(
  save: SaveGame | null,
  variantId: string | undefined,
  preview = false,
): boolean {
  return getJustGamesRaceGroups(save, preview).some(({ variants }) =>
    variants.some(({ id }) => id === variantId),
  );
}
