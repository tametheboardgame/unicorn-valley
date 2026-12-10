import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_TROPHY_ITEM_ID,
  GRAND_FINAL_UNICART_ITEM_ID,
} from '../../content/r65RaceExpansion';
import type { MiniGameSideEffectPolicy } from '../minigames/MiniGameSession';
import type { SaveGame } from '../save/saveSchema';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import { canBoardGrandFinalExpress } from './GrandFinalProgression';
import {
  type GrandFinalRun,
  getGrandFinalStandings,
  GRAND_FINAL_LENGTH,
  grandFinalProgress,
} from './GrandFinalRun';

/** A podium celebration requires an actual first-place full triathlon finish. */
export function isGrandFinalChampion(run: GrandFinalRun): boolean {
  const winner = getGrandFinalStandings(run)[0]?.racer;
  return Boolean(
    !run.practiceKartOnly &&
      winner?.id === 'player' &&
      winner.finishTimeSeconds !== null &&
      Number.isFinite(winner.finishTimeSeconds) &&
      winner.finishTimeSeconds > 0 &&
      winner.splitSeconds.length === 2 &&
      grandFinalProgress(winner) === GRAND_FINAL_LENGTH,
  );
}

export function applyGrandFinalResult(
  save: SaveGame,
  run: GrandFinalRun,
  policy: MiniGameSideEffectPolicy,
): { place: number; awarded: boolean; save: SaveGame } | null {
  const player = run.racers.find((racer) => racer.id === 'player');
  if (
    policy !== 'world' ||
    run.practiceKartOnly ||
    !player ||
    player.finishTimeSeconds === null ||
    !Number.isFinite(player.finishTimeSeconds) ||
    player.finishTimeSeconds <= 0 ||
    player.splitSeconds.length !== 2 ||
    grandFinalProgress(player) !== GRAND_FINAL_LENGTH ||
    save.profile.currentLocationId !== GRAND_FINAL_VENUE_LOCATION_ID ||
    !canBoardGrandFinalExpress(save)
  )
    return null;

  const place = getGrandFinalStandings(run).find(({ racer }) => racer.id === 'player')?.place;
  if (!place) return null;
  const time = Math.round(player.finishTimeSeconds * 1000);
  const previous = save.activities.racesById[GRAND_FINAL_RACE_ID];
  const bestTimeMs = Math.min(previous?.bestTimeMs ?? Infinity, time);
  const inventory = { ...save.inventory.itemQuantities };
  const awarded = place === 1 && !(inventory[GRAND_FINAL_TROPHY_ITEM_ID] > 0);
  if (place === 1) {
    inventory[GRAND_FINAL_TROPHY_ITEM_ID] = 1;
    inventory[GRAND_FINAL_UNICART_ITEM_ID] = 1;
  }
  const placeKey = 'record:grand-final-best-place';
  const existingPlace = save.activities.miniGameRecords[placeKey] ?? place;
  return {
    place,
    awarded,
    save: {
      ...save,
      world: { ...save.world, flags: { ...save.world.flags, [GRAND_FINAL_COMPLETED_FLAG]: true } },
      inventory: { ...save.inventory, itemQuantities: inventory },
      activities: {
        ...save.activities,
        racesById: {
          ...save.activities.racesById,
          [GRAND_FINAL_RACE_ID]: { bestTimeMs, ribbonIds: previous?.ribbonIds ?? [] },
        },
        miniGameRecords: {
          ...save.activities.miniGameRecords,
          [placeKey]: Math.min(existingPlace, place),
        },
      },
    },
  };
}
