import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { formatShimmers } from '../economy/formatShimmers';
import { applyShimmerEarnToSave } from '../economy/ShimmerEconomyService';
import type { SaveGame } from '../save/saveSchema';
import { didWinNovaFirstRace } from '../story/NovaFirstRaceStory';
import { getRaceCupForCourse, RIDER_CUP_EVENT_IDS } from './RaceHubCups';
import {
  getCupTrailBestScore,
  hasCupRaceWin,
  recordCupTrail,
  trailPlace,
} from './RainbowCupPoints';
import { RIDER_TRAILS, type RiderTrailKey } from './RiderTrialRun';

export const FINISH_SHIMMERS = 3;
export const PODIUM_BONUS = 2;

function pay(save: SaveGame, id: string, place: number, previousWin: boolean) {
  const flag = `flag:race-win:${id}`;
  const won = previousWin || save.world.flags[flag] === true;
  const firstWin = place === 1 && !won;
  const amount = firstWin
    ? 12
    : place === 1
      ? 8
      : place <= 3
        ? FINISH_SHIMMERS + PODIUM_BONUS
        : FINISH_SHIMMERS;
  const paid = applyShimmerEarnToSave(save, amount);
  // Remember a prior Nova win even when the story later records a loss.
  if (won || place === 1)
    paid.world = { ...paid.world, flags: { ...paid.world.flags, [flag]: true } };
  return { save: paid, amount, firstWin };
}

export function payRaceFinish(save: SaveGame, id: string, place: number) {
  const cup = getRaceCupForCourse(id);
  // Nova's Cup participation points alone do not prove she was beaten.
  const previousWin =
    id === NOVA_TUTORIAL_RACE_ID
      ? didWinNovaFirstRace(save)
      : !!cup && hasCupRaceWin(save, cup, id);
  return pay(save, id, place, previousWin);
}

export function finishRiderTrail(save: SaveGame, trail: RiderTrailKey, collected: number) {
  if (
    !Number.isInteger(collected) ||
    collected < 0 ||
    collected > RIDER_TRAILS[trail].sparkles.length
  )
    throw new Error('Invalid trail score');
  const best = getCupTrailBestScore(save, trail);
  const place = trailPlace(trail, collected);
  const paid = pay(
    save,
    RIDER_CUP_EVENT_IDS[trail],
    place,
    best !== null && trailPlace(trail, best) === 1,
  );
  return {
    ...recordCupTrail(paid.save, trail, collected),
    amount: paid.amount,
    firstWin: paid.firstWin,
    place,
  };
}

export function earningsLabel(amount: number, firstWin: boolean) {
  return `+${formatShimmers(amount)}${firstWin ? ' · First win!' : ''}`;
}
