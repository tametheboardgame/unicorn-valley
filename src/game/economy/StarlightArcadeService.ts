import type { ItemId } from '../../content/contentTypes';
import { STARLIGHT_ARCADE_PRIZES } from '../../content/starlightArcadePrizes';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import type { MiniGameSession } from '../minigames/MiniGameSession';
import { PEARLS_PER_ROUND } from '../minigames/PearlPitchRules';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';

export function getStarlightArcadeProgress(save: SaveGame) {
  return save.activities.starlightArcade ?? { tickets: 0, settledPearlRounds: 0 };
}

export function earnsArcadeTickets(session: MiniGameSession): boolean {
  return (
    session.gameId === MINI_GAME_IDS.pearlPitch &&
    session.source === 'arcade' &&
    session.sideEffectPolicy === 'sandbox' &&
    session.returnTarget.sceneKey === 'StarlightArcadeScene'
  );
}

export class StarlightArcadeService {
  public constructor(private readonly saves: SaveService) {}

  public read(): SaveGame | null {
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    return loaded.status === 'loaded' ? loaded.save : null;
  }

  public award(
    session: MiniGameSession,
    round: number,
    score: number,
  ): 'saved' | 'already-saved' | 'retry' {
    if (
      !earnsArcadeTickets(session) ||
      !Number.isSafeInteger(round) ||
      round < 1 ||
      !Number.isSafeInteger(score) ||
      score < 1 ||
      score > PEARLS_PER_ROUND * 2
    ) {
      return 'retry';
    }
    const save = this.read();
    if (!save || save.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return 'retry';
    const progress = getStarlightArcadeProgress(save);
    if (round <= progress.settledPearlRounds) return 'already-saved';
    const tickets = progress.tickets + score;
    if (round !== progress.settledPearlRounds + 1 || !Number.isSafeInteger(tickets)) return 'retry';
    const write = this.saves.saveWithResult({
      ...save,
      activities: {
        ...save.activities,
        starlightArcade: { tickets, settledPearlRounds: round },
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
