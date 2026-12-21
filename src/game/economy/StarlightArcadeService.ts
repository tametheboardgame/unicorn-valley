import { CROSSING_MAX_TICKETS, LEVEL_COUNT } from '../minigames/CritterCrossingRules';
import { crossingProgress } from '../../content/valleyCritters';
import type { ItemId } from '../../content/contentTypes';
import { getDailyArcadePrizes } from '../../content/starlightArcadePrizes';
import {
  STARLIGHT_VENDING_STOCK,
  type StarlightVendingMachine,
} from '../../content/starlightArcadeVendingStock';
import { CLAW_TRIES } from '../minigames/CloudClawRules';
import { LANTERN_MAX_PER_TOSS, LANTERN_TOSSES } from '../minigames/LanternDartsRules';
import type { MiniGameSession } from '../minigames/MiniGameSession';
import { MOONLIGHT_MAX_SCORE } from '../minigames/MoonlightMazeRules';
import { PEARLS_PER_ROUND } from '../minigames/PearlPitchRules';
import { PIER_PUCK_MAX_TICKETS } from '../minigames/PierPuckRules';
import { PIER_PULSE_MAX_SCORE } from '../minigames/PierPulseRules';
import { getReelCabinet, MAX_REEL_SCORE } from '../minigames/StarlightReelsRules';
import { BILLIARD_TARGETS, BILLIARD_TICKETS_PER_BALL } from '../minigames/TidepoolBilliardsRules';
import type { SaveService } from '../save/SaveService';
import type { SaveGame, StarlightArcadeProgress } from '../save/saveSchema';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { applyShimmerSpendToSave, getShimmerBalanceFromSave } from './ShimmerEconomyService';

type CabinetId = keyof NonNullable<StarlightArcadeProgress['rounds']>;
export const ARCADE_ROUND_PRICE = 1;
const MAX_TICKETS: Readonly<Record<CabinetId, number>> = {
  'pearl-pitch': PEARLS_PER_ROUND * 2,
  'starlight-reels': MAX_REEL_SCORE,
  'starlight-reels-medium': MAX_REEL_SCORE,
  'starlight-reels-hard': MAX_REEL_SCORE,
  'cloud-claw': CLAW_TRIES * 2,
  'pier-puck': PIER_PUCK_MAX_TICKETS,
  'tidepool-billiards': BILLIARD_TARGETS * BILLIARD_TICKETS_PER_BALL,
  'critter-crossing': CROSSING_MAX_TICKETS,
  'pier-pulse': PIER_PULSE_MAX_SCORE,
  'lantern-darts': LANTERN_TOSSES * LANTERN_MAX_PER_TOSS,
  'moonlight-maze': MOONLIGHT_MAX_SCORE,
};

function isArcadeGame(gameId: string): gameId is CabinetId {
  return Object.hasOwn(MAX_TICKETS, gameId);
}

export function getStarlightArcadeProgress(save: SaveGame): StarlightArcadeProgress {
  return save.activities.starlightArcade ?? { tickets: 0 };
}

export function getArcadeCabinet(session: MiniGameSession): CabinetId | null {
  if (
    session.source !== 'world' ||
    session.sideEffectPolicy !== 'world' ||
    session.worldContext?.locationId !== STARLIGHT_BEACH_LOCATION_ID ||
    session.returnTarget.sceneKey !== 'StarlightArcadeScene' ||
    !isArcadeGame(session.gameId)
  )
    return null;
  return session.gameId === 'starlight-reels'
    ? getReelCabinet(session.variantId).id
    : session.gameId;
}

export class StarlightArcadeService {
  public constructor(
    private readonly saves: SaveService,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  public stock() {
    return getDailyArcadePrizes(this.clock());
  }

  public read(): SaveGame | null {
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    return loaded.status === 'loaded' ? loaded.save : null;
  }

  public getEntry(session: MiniGameSession) {
    const gameId = getArcadeCabinet(session);
    const save = this.read();
    if (!gameId || save?.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return null;
    if (gameId === 'critter-crossing' && !crossingProgress(save).open) return null;
    const round = getStarlightArcadeProgress(save).rounds?.[gameId];
    return { balance: getShimmerBalanceFromSave(save), resume: round?.settled === false };
  }

  public crossingSelection() {
    const save = this.read();
    const progress = save ? getStarlightArcadeProgress(save) : undefined;
    const round = progress?.rounds?.['critter-crossing'];
    const cleared = progress?.crossingCleared ?? (round?.settled ? 1 : 0);
    return { cleared, resume: round?.settled === false ? (round.level ?? 1) : null };
  }
  public start(session: MiniGameSession, level = 1): number | 'insufficient' | 'retry' {
    const gameId = getArcadeCabinet(session);
    const save = this.read();
    if (!gameId || save?.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return 'retry';
    const progress = getStarlightArcadeProgress(save);
    if (gameId === 'critter-crossing' && !crossingProgress(save).open) return 'retry';
    const previous = progress.rounds?.[gameId];
    if (gameId === 'critter-crossing') {
      const limit = Math.min(
        LEVEL_COUNT,
        1 + (progress.crossingCleared ?? (previous?.settled ? 1 : 0)),
      );
      if (!Number.isInteger(level) || level < 1 || level > limit) return 'retry';
      if (previous?.settled === false && (previous.level ?? 1) !== level) return 'retry';
    }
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
          ...(gameId === 'critter-crossing'
            ? { crossingCleared: progress.crossingCleared ?? (previous?.settled ? 1 : 0) }
            : {}),
          rounds: {
            ...progress.rounds,
            [gameId]: { id, settled: false, ...(gameId === 'critter-crossing' ? { level } : {}) },
          },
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
    if (gameId === 'critter-crossing' && !crossingProgress(save).open) return 'retry';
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
          ...(gameId === 'critter-crossing'
            ? { crossingCleared: Math.max(progress.crossingCleared ?? 0, entry.level ?? 1) }
            : {}),
          rounds: { ...progress.rounds, [gameId]: { id: round, settled: true } },
        },
      },
    });
    return write.status === 'saved' ? 'saved' : 'retry';
  }

  public redeem(id: ItemId): 'redeemed' | 'owned' | 'insufficient' | 'off-shelf' | 'retry' {
    const prize = this.stock().find((entry) => entry.id === id);
    const save = this.read();
    if (!save || save.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return 'retry';
    if (!prize) return 'off-shelf';
    if ((save.inventory.itemQuantities[id] ?? 0) > 0) return 'owned';
    const result = this.buyWithTickets(save, id, prize.tickets);
    return result === 'purchased' ? 'redeemed' : result;
  }

  public buyVending(
    machine: StarlightVendingMachine,
    id: ItemId,
  ): 'purchased' | 'insufficient' | 'off-shelf' | 'retry' {
    const item = STARLIGHT_VENDING_STOCK[machine]?.find((entry) => entry.id === id);
    const save = this.read();
    if (!save || save.profile.currentLocationId !== STARLIGHT_BEACH_LOCATION_ID) return 'retry';
    if (!item) return 'off-shelf';
    return this.buyWithTickets(save, id, item.tickets);
  }

  private buyWithTickets(
    save: SaveGame,
    id: ItemId,
    cost: number,
  ): 'purchased' | 'insufficient' | 'retry' {
    const progress = getStarlightArcadeProgress(save);
    if (progress.tickets < cost) return 'insufficient';
    const quantity = (save.inventory.itemQuantities[id] ?? 0) + 1;
    if (!Number.isSafeInteger(quantity)) return 'retry';
    const write = this.saves.saveWithResult({
      ...save,
      activities: {
        ...save.activities,
        starlightArcade: { ...progress, tickets: progress.tickets - cost },
      },
      inventory: {
        ...save.inventory,
        itemQuantities: { ...save.inventory.itemQuantities, [id]: quantity },
      },
    });
    return write.status === 'saved' ? 'purchased' : 'retry';
  }
}
