import type { ItemId } from '../../content/contentTypes';
import { STARLIGHT_ARCADE_PRIZES } from '../../content/starlightArcadePrizes';
import type { MiniGameSession } from '../minigames/MiniGameSession';
import { PEARLS_PER_ROUND } from '../minigames/PearlPitchRules';
import { MAX_REEL_SCORE } from '../minigames/StarlightReelsRules';
import type { SaveService } from '../save/SaveService';
import type { SaveGame, StarlightArcadeProgress } from '../save/saveSchema';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { applyShimmerSpendToSave, getShimmerBalanceFromSave } from './ShimmerEconomyService';

type CabinetId = keyof NonNullable<StarlightArcadeProgress['rounds']>;
export const ARCADE_ROUND_PRICE = 1;
const MAX_TICKETS = { 'pearl-pitch': PEARLS_PER_ROUND * 2, 'starlight-reels': MAX_REEL_SCORE };

export function getStarlightArcadeProgress(save: SaveGame): StarlightArcadeProgress {
  return save.activities.starlightArcade ?? { tickets: 0 };
}

export function getArcadeCabinet(session: MiniGameSession): CabinetId | null {
  if (
    session.source !== 'world' ||
    session.sideEffectPolicy !== 'world' ||
    session.worldContext?.locationId !== STARLIGHT_BEACH_LOCATION_ID ||
    session.returnTarget.sceneKey !== 'StarlightArcadeScene' ||
    (session.gameId !== 'pearl-pitch' && session.gameId !== 'starlight-reels')
  )
    return null;
  return session.gameId;
}

export class StarlightArcadeService {
  public constructor(private readonly saves: SaveService) {}

  public read(): SaveGame | null {
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    return loaded.status === 'loaded' ? loaded.save : null;
  }

  public getEntry(session: MiniGameSession) {
    const gameId = getArcadeCabinet(session);
    const save = this.read();
    if (!gameId || save?.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return null;
    const round = getStarlightArcadeProgress(save).rounds?.[gameId];
    return { balance: getShimmerBalanceFromSave(save), resume: round?.settled === false };
  }

  public start(session: MiniGameSession): number | 'insufficient' | 'retry' {
    const gameId = getArcadeCabinet(session);
    const save = this.read();
    if (!gameId || save?.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return 'retry';
    const progress = getStarlightArcadeProgress(save);
    const previous = progress.rounds?.[gameId];
    if (previous?.settled === false) return previous.id;
    const paid = applyShimmerSpendToSave(save, ARCADE_ROUND_PRICE);
    if (!paid) return 'insufficient';
    const id = (previous?.id ?? 0) + 1;
    if (!Number.isSafeInteger(id)) return 'retry';
    const write = this.saves.saveWithResult({
      ...paid,
      activities: {
        ...paid.activities,
        starlightArcade: {
          ...progress,
          rounds: { ...progress.rounds, [gameId]: { id, settled: false } },
        },
      },
    });
    return write.status === 'saved' ? id : 'retry';
  }

  public award(
    session: MiniGameSession,
    round: number,
    score: number,
  ): 'saved' | 'already-saved' | 'retry' {
    const gameId = getArcadeCabinet(session);
    if (
      !gameId ||
      !Number.isSafeInteger(round) ||
      round < 1 ||
      !Number.isSafeInteger(score) ||
      score < 0 ||
      score > MAX_TICKETS[gameId]
    ) {
      return 'retry';
    }
    const save = this.read();
    if (!save || save.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return 'retry';
    const progress = getStarlightArcadeProgress(save);
    const entry = progress.rounds?.[gameId];
    if (entry?.id !== round) return 'retry';
    if (entry.settled) return 'already-saved';
    const tickets = progress.tickets + score;
    if (!Number.isSafeInteger(tickets)) return 'retry';
    const write = this.saves.saveWithResult({
      ...save,
      activities: {
        ...save.activities,
        starlightArcade: {
          ...progress,
          tickets,
          rounds: { ...progress.rounds, [gameId]: { id: round, settled: true } },
        },
      },
    });
    return write.status === 'saved' ? 'saved' : 'retry';
  }

  public redeem(id: ItemId): 'redeemed' | 'owned' | 'insufficient' | 'retry' {
    const prize = STARLIGHT_ARCADE_PRIZES.find((entry) => entry.id === id);
    const save = this.read();
    if (!prize || !save || save.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID)
      return 'retry';
    if ((save.inventory.itemQuantities[id] ?? 0) > 0) return 'owned';
    const progress = getStarlightArcadeProgress(save);
    if (progress.tickets < prize.tickets) return 'insufficient';
    const write = this.saves.saveWithResult({
      ...save,
      activities: {
        ...save.activities,
        starlightArcade: { ...progress, tickets: progress.tickets - prize.tickets },
      },
      inventory: {
        ...save.inventory,
        itemQuantities: { ...save.inventory.itemQuantities, [id]: 1 },
      },
    });
    return write.status === 'saved' ? 'redeemed' : 'retry';
  }
}
