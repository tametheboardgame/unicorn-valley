import {
  UNICART_ACCESSORIES,
  UNICART_PAINTS,
  VICTORY_CAFE_STOCK,
} from '../../content/championshipVillageShops';
import type { ItemId } from '../../content/contentTypes';
import { GRAND_FINAL_UNICART_ITEM_ID } from '../../content/r65RaceExpansion';
import { gameEventBus } from '../events/GameEventBus';
import type { SaveService } from '../save/SaveService';
import type { SaveGame } from '../save/saveSchema';
import { applyShimmerSpendToSave } from './ShimmerEconomyService';

export type UnicartSlot = 'paint' | 'accessory';
const UNICART_OPTIONS = { paint: UNICART_PAINTS, accessory: UNICART_ACCESSORIES };
type UnicartOption = (typeof UNICART_OPTIONS)[UnicartSlot][number];
export type UnicartStyle = {
  body: number;
  trim: number;
  decal: (typeof UNICART_ACCESSORIES)[number]['id'];
};

export const DEFAULT_UNICART_STYLE: UnicartStyle = {
  body: UNICART_PAINTS[0].colour,
  trim: UNICART_ACCESSORIES[0].colour,
  decal: 'none',
};

type ShopResult =
  | 'purchased'
  | 'fitted'
  | 'already-fitted'
  | 'insufficient'
  | 'locked'
  | 'unavailable';

export function ownsChampionUnicart(save: SaveGame): boolean {
  return (save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] ?? 0) > 0;
}

export function ownsUnicartOption(save: SaveGame, option: UnicartOption): boolean {
  return option.itemId === null || (save.inventory.itemQuantities[option.itemId] ?? 0) > 0;
}

export function getEquippedUnicart(save: SaveGame) {
  return {
    paint:
      UNICART_PAINTS.find(
        (option) => option.id === save.profile.unicart?.paint && ownsUnicartOption(save, option),
      ) ?? UNICART_PAINTS[0],
    accessory:
      UNICART_ACCESSORIES.find(
        (option) =>
          option.id === save.profile.unicart?.accessory && ownsUnicartOption(save, option),
      ) ?? UNICART_ACCESSORIES[0],
  };
}

export function getChampionUnicartStyle(save: SaveGame): UnicartStyle | undefined {
  if (!ownsChampionUnicart(save)) return undefined;
  const { paint, accessory } = getEquippedUnicart(save);
  return { body: paint.colour, trim: accessory.colour, decal: accessory.id };
}

function addShopItem(save: SaveGame, itemId: ItemId): SaveGame {
  return {
    ...save,
    inventory: {
      ...save.inventory,
      itemQuantities: {
        ...save.inventory.itemQuantities,
        [itemId]: (save.inventory.itemQuantities[itemId] ?? 0) + 1,
      },
    },
  };
}

export class ChampionshipVillageShopService {
  public constructor(private readonly saves: SaveService) {}

  public buyTreat(itemId: ItemId): ShopResult {
    const stock = VICTORY_CAFE_STOCK.find((entry) => entry.itemId === itemId);
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    if (!stock || loaded.status !== 'loaded') return 'unavailable';
    const spent = applyShimmerSpendToSave(loaded.save, stock.price);
    if (!spent) return 'insufficient';
    if (this.saves.saveWithResult(addShopItem(spent, itemId)).status !== 'saved')
      return 'unavailable';
    try {
      gameEventBus.emit('ITEM_COLLECTED', { itemId, quantity: 1 });
    } catch {
      // The purchase is already saved. Keep the receipt even if a listener fails.
    }
    return 'purchased';
  }

  public fitUnicartOption(slot: UnicartSlot, id: string): ShopResult {
    const option = UNICART_OPTIONS[slot].find((entry) => entry.id === id);
    const loaded = this.saves.loadWithResult({ repairStorage: false });
    if (!option || loaded.status !== 'loaded') return 'unavailable';
    const { save } = loaded;
    if (!ownsChampionUnicart(save)) return 'locked';
    const equipped = getEquippedUnicart(save);
    if (equipped[slot].id === id) return 'already-fitted';

    const purchase = option.itemId !== null && !ownsUnicartOption(save, option);
    const paid = purchase ? applyShimmerSpendToSave(save, option.price) : save;
    if (!paid) return 'insufficient';
    const next = purchase && option.itemId ? addShopItem(paid, option.itemId) : paid;
    const unicart = { paint: equipped.paint.id, accessory: equipped.accessory.id, [slot]: id };
    const result = this.saves.saveWithResult({ ...next, profile: { ...next.profile, unicart } });
    if (result.status !== 'saved') return 'unavailable';
    return purchase ? 'purchased' : 'fitted';
  }
}
