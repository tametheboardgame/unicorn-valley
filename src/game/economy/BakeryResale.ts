import {
  HONEY_OAT_LOAF_ITEM_ID,
  MOONRISE_BAGUETTE_ITEM_ID,
  STARSEED_ROLLS_ITEM_ID,
  R6_BAKERY_STOCK,
} from '../../content/r6VillageContent';
import { itemRegistry } from '../../content/registries';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';
import { applyShimmerEarnToSave, getShimmerBalanceFromSave } from './ShimmerEconomyService';

export const RESALE_BREADS = [
  HONEY_OAT_LOAF_ITEM_ID,
  MOONRISE_BAGUETTE_ITEM_ID,
  STARSEED_ROLLS_ITEM_ID,
] as const;
type Bread = (typeof RESALE_BREADS)[number];

function available(save: SaveGame, id: Bread) {
  const stock = R6_BAKERY_STOCK.find((entry) => entry.itemId === id);
  const { inventory, profile, home } = save;
  const count = inventory.itemQuantities[id];
  if (
    !stock ||
    stock.unique ||
    stock.temporaryEffect ||
    stock.price < 2 ||
    itemRegistry.get(id).category !== 'food' ||
    inventory.specialItemIds.includes(id) ||
    inventory.ownedDecorationIds.includes(id) ||
    inventory.ownedCosmeticIds.includes(id) ||
    home.ownedFurnitureIds.includes(id) ||
    Object.values(home.furnitureBySlot).includes(id) ||
    Object.values(profile.appearance).includes(id)
  )
    return 0;
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

// Issue one-use offers from a snapshot. Never trust an amount or a payout supplied by the UI.
export function bakeryOffers(service: SaveService) {
  const loaded = service.loadWithResult({ repairStorage: false });
  if (loaded.status !== 'loaded') return null;
  const save = loaded.save;
  const balance = getShimmerBalanceFromSave(save);
  return RESALE_BREADS.map((id) => {
    const owned = available(save, id);
    let used = false;
    return {
      id,
      owned,
      balance,
      item: itemRegistry.get(id),
      confirm(quantity: number) {
        if (
          used ||
          !Number.isSafeInteger(quantity) ||
          quantity < 1 ||
          quantity > owned ||
          !Number.isSafeInteger(balance + quantity)
        )
          return 'invalid';
        used = true;
        const current = service.loadWithResult({ repairStorage: false });
        if (current.status !== 'loaded') return 'failed';
        const latest = current.save;
        if (
          latest.createdAt !== save.createdAt ||
          available(latest, id) !== owned ||
          getShimmerBalanceFromSave(latest) !== balance
        )
          return 'stale';
        const next = applyShimmerEarnToSave(latest, quantity);
        if (quantity === owned) delete next.inventory.itemQuantities[id];
        else next.inventory.itemQuantities[id] = owned - quantity;
        return service.saveWithResult(next).status === 'saved' ? 'sold' : 'failed';
      },
    };
  });
}
export type BakeryOffer = NonNullable<ReturnType<typeof bakeryOffers>>[number];
