import {
  MAPLE_CAKE_QUEST_ID,
  HONEY_OAT_LOAF_ITEM_ID,
  MOONRISE_BAGUETTE_ITEM_ID,
  STARSEED_ROLLS_ITEM_ID,
  STRAWBERRY_STAR_DOUGHNUT_ITEM_ID,
  LEMON_SPARKLE_CUPCAKE_ITEM_ID,
  MOONFLOWER_CUPCAKE_ITEM_ID,
  SUNBEAM_SWIRL_ITEM_ID,
  WOBBLY_CAKE_SLICE_ITEM_ID,
  R6_BAKERY_STOCK,
  type BakeryStockEntry,
} from '../../content/r6VillageContent';
import { itemRegistry, questRegistry } from '../../content/registries';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';
import { applyShimmerEarnToSave, getShimmerBalanceFromSave } from './ShimmerEconomyService';

export const RESALE_ITEMS = [
  HONEY_OAT_LOAF_ITEM_ID,
  MOONRISE_BAGUETTE_ITEM_ID,
  STARSEED_ROLLS_ITEM_ID,
  SUNBEAM_SWIRL_ITEM_ID,
  STRAWBERRY_STAR_DOUGHNUT_ITEM_ID,
  LEMON_SPARKLE_CUPCAKE_ITEM_ID,
  MOONFLOWER_CUPCAKE_ITEM_ID,
  WOBBLY_CAKE_SLICE_ITEM_ID,
] as const;
type Product = (typeof RESALE_ITEMS)[number];

// The Bag mixes all sources. BakeryResale.test checks this allowlist against
// every vending slot without pulling Arcade stock into the village bundle.
const protectedItems = new Set<string>();
for (const quest of questRegistry.values()) {
  for (const step of quest.steps) {
    if ('itemId' in step) protectedItems.add(step.itemId);
    if ('itemIds' in step) for (const id of step.itemIds) protectedItems.add(id);
  }
}

function available(save: SaveGame, id: Product) {
  const stock: BakeryStockEntry | undefined = R6_BAKERY_STOCK.find((entry) => entry.itemId === id);
  const { inventory, profile, home } = save;
  const count = inventory.itemQuantities[id];
  if (
    !stock ||
    stock.unique ||
    stock.temporaryEffect ||
    stock.price < 2 ||
    (stock.unlockAfterQuestId &&
      save.quests.byQuestId[stock.unlockAfterQuestId]?.status !== 'completed') ||
    protectedItems.has(id) ||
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

export function bakeryOffers(service: SaveService) {
  const loaded = service.loadWithResult({ repairStorage: false });
  if (loaded.status !== 'loaded') return null;
  const save = loaded.save;
  const balance = getShimmerBalanceFromSave(save);
  const items = Object.freeze(
    RESALE_ITEMS.map((id) =>
      Object.freeze({
        id,
        owned: available(save, id),
        item: itemRegistry.get(id),
        unlockHint:
          id === WOBBLY_CAKE_SLICE_ITEM_ID &&
          save.quests.byQuestId[MAPLE_CAKE_QUEST_ID]?.status !== 'completed'
            ? 'Help Maple first'
            : '',
      }),
    ),
  );
  let used = false;
  return {
    items,
    balance,
    quote(amounts: readonly number[]) {
      if (used || amounts.length !== items.length) return null;
      const lines = items.map(({ id, item, owned }, index) => ({
        id,
        item,
        owned,
        quantity: amounts[index],
      }));
      if (
        lines.some(
          ({ quantity, owned }) =>
            !Number.isSafeInteger(quantity) || quantity < 0 || quantity > owned,
        )
      )
        return null;
      const selected = lines.filter((line) => line.quantity > 0);
      const proceeds = selected.reduce((sum, line) => sum + line.quantity, 0);
      const after = balance + proceeds;
      if (!proceeds || !Number.isSafeInteger(after)) return null;
      return {
        lines: selected.map((line) => ({ ...line })),
        proceeds,
        after,
        confirm() {
          if (used) return 'invalid';
          used = true;
          const current = service.loadWithResult({ repairStorage: false });
          if (current.status !== 'loaded') return 'failed';
          const latest = current.save;
          if (
            latest.createdAt !== save.createdAt ||
            latest.profile.name !== save.profile.name ||
            getShimmerBalanceFromSave(latest) !== balance ||
            selected.some(({ id, owned }) => available(latest, id) !== owned)
          )
            return 'stale';
          const next = applyShimmerEarnToSave(latest, proceeds);
          for (const { id, quantity, owned } of selected) {
            if (quantity === owned) delete next.inventory.itemQuantities[id];
            else next.inventory.itemQuantities[id] = owned - quantity;
          }
          return service.saveWithResult(next).status === 'saved' ? 'sold' : 'failed';
        },
      };
    },
  };
}
export type BakeryOffers = NonNullable<ReturnType<typeof bakeryOffers>>;
export type BakeryQuote = NonNullable<ReturnType<BakeryOffers['quote']>>;
