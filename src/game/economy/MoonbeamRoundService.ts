import type { SaveService } from '../save/SaveService';
import type { GolfReceipt, SaveGame } from '../save/saveSchema';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachLocation';
import { applyShimmerSpendToSave, getShimmerBalanceFromSave } from './ShimmerEconomyService';

export const golfPrice = 1;
export class MoonbeamRoundService {
  constructor(private readonly saves: SaveService) {}
  private read() {
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    return loaded.status === 'loaded' &&
      loaded.save.profile.currentLocationId === STARLIGHT_BEACH_LOCATION_ID
      ? loaded.save
      : null;
  }
  entry() {
    const save = this.read();
    if (!save) return null;
    const previous = save.activities.starlightArcade?.golf;
    return {
      balance: getShimmerBalanceFromSave(save),
      resume: previous && !previous.closed ? previous : null,
    };
  }
  private write(save: SaveGame, golf: GolfReceipt) {
    const result = this.saves.saveWithResult({
      ...save,
      activities: {
        ...save.activities,
        starlightArcade: { ...(save.activities.starlightArcade ?? { tickets: 0 }), golf },
      },
    });
    return result.status === 'saved' ? golf : null;
  }
  start(players: number) {
    const save = this.read();
    if (!save || !Number.isInteger(players) || players < 1 || players > 10) return null;
    const previous = save.activities.starlightArcade?.golf;
    if (previous && !previous.closed) return null;
    const paid = applyShimmerSpendToSave(save, golfPrice);
    const id = (previous?.id ?? 0) + 1;
    if (!paid || !Number.isSafeInteger(id)) return null;
    return this.write(paid, { id, players, results: [], closed: false });
  }
  // Save only completed turns. A stale screen cannot overwrite a newer turn.
  advance(receipt: GolfReceipt, score: number | null) {
    const save = this.read();
    const current = save?.activities.starlightArcade?.golf;
    if (
      !save ||
      !current ||
      current.closed ||
      receipt.closed ||
      current.id !== receipt.id ||
      current.players !== receipt.players ||
      current.results.length !== receipt.results.length ||
      current.results.some((strokes, index) => strokes !== receipt.results[index])
    )
      return null;
    if (
      score !== null &&
      (!Number.isSafeInteger(score) || score < 1 || (current.players > 1 && score > 8))
    )
      return null;
    const results = score === null ? current.results : [...current.results, score];
    return this.write(save, {
      ...current,
      results,
      closed: score === null || results.length === current.players * 6,
    });
  }
}
