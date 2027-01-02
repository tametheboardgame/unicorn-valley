import {
  EXPLORATION_SNACK_MULTIPLIER,
  isExplorationSnackBoostActive,
} from '../runtime/StartupSharedRuntime';

export {
  activateExplorationSnackBoost,
  clearExplorationSnackBoost,
  EXPLORATION_GALLOP_MULTIPLIER,
  EXPLORATION_SNACK_DURATION_MS,
  EXPLORATION_SNACK_MULTIPLIER,
  ensureExplorationGallopTracking,
  explorationSpeedMultiplier,
  getExplorationSnackBoostRemainingMs,
  getExplorationSnackBoostRemainingSeconds,
  isExplorationGallopHeld,
  isExplorationSnackBoostActive,
  setTouchGallopHeld,
} from '../runtime/StartupSharedRuntime';

/** A snack changes player forward pace in Adventure races, never sandbox scores,
 * kart motors or the fixed reaction-speed Rider Trail. The original wall clock owns expiry. */
export function raceSnackSpeedMultiplier(
  adventure: boolean,
  supportsBoost = true,
  now = Date.now(),
): number {
  return adventure && supportsBoost && isExplorationSnackBoostActive(now)
    ? EXPLORATION_SNACK_MULTIPLIER
    : 1;
}
