import {
  STARLIGHT_FERRY_ADVANCE_FARE,
  STARLIGHT_FERRY_ADVANCE_TICKET_ITEM_ID,
  STARLIGHT_FERRY_ADVANCE_TICKET_PURCHASED_FLAG,
} from '../../content/r65StarlightBeach';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';
import { applyShimmerSpendToSave } from './ShimmerEconomyService';

export type FerryAdvanceTicketStatus = 'available' | 'already-owned' | 'unavailable';
export type FerryAdvanceTicketPurchase =
  | 'purchased'
  | 'already-owned'
  | 'insufficient-funds'
  | 'persistence-failed';

function hasPurchased(save: SaveGame): boolean {
  return (
    save.world.flags[STARLIGHT_FERRY_ADVANCE_TICKET_PURCHASED_FLAG] === true ||
    (save.inventory.itemQuantities[STARLIGHT_FERRY_ADVANCE_TICKET_ITEM_ID] ?? 0) > 0
  );
}

/** One optional, Adventure-only advance fare. No travel or future fare is unlocked here. */
export class StarlightFerryTicketService {
  public constructor(private readonly saveService: SaveService) {}

  public getStatus(): FerryAdvanceTicketStatus {
    const result = this.saveService.loadWithResult({ repairStorage: false });
    if (result.status === 'empty') return 'available';
    if (result.status !== 'loaded') return 'unavailable';
    return hasPurchased(result.save) ? 'already-owned' : 'available';
  }

  public purchase(): FerryAdvanceTicketPurchase {
    const result = this.saveService.loadWithResult();
    if (result.status !== 'loaded') return 'persistence-failed';
    if (hasPurchased(result.save)) return 'already-owned';

    const spent = applyShimmerSpendToSave(result.save, STARLIGHT_FERRY_ADVANCE_FARE);
    if (!spent) return 'insufficient-funds';

    // Charge, ticket and one-time purchase marker are one durable save operation.
    const saved = this.saveService.saveWithResult({
      ...spent,
      inventory: {
        ...spent.inventory,
        itemQuantities: {
          ...spent.inventory.itemQuantities,
          [STARLIGHT_FERRY_ADVANCE_TICKET_ITEM_ID]: 1,
        },
      },
      world: {
        ...spent.world,
        flags: {
          ...spent.world.flags,
          [STARLIGHT_FERRY_ADVANCE_TICKET_PURCHASED_FLAG]: true,
        },
      },
    });
    return saved.status === 'saved' ? 'purchased' : 'persistence-failed';
  }
}
