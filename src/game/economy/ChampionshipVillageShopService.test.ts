import { describe, expect, it } from 'vitest';
import { GRAND_FINAL_UNICART_ITEM_ID } from '../../content/r65RaceExpansion';
import { createDefaultSave } from '../save/createDefaultSave';
import type { SaveRepository } from '../save/SaveRepository';
import { SaveService } from '../save/SaveService';
import {
  ChampionshipVillageShopService,
  DEFAULT_UNICART_STYLE,
  getChampionUnicartStyle,
  getEquippedUnicart,
} from './ChampionshipVillageShopService';
import { applyShimmerEarnToSave, getShimmerBalanceFromSave } from './ShimmerEconomyService';

function setup(shimmer: number, champion = false) {
  let stored: string | null = null;
  let rejectWrites = false;
  const repository: SaveRepository = {
    read: () => stored,
    write: (value) => {
      if (rejectWrites) throw new Error('Storage unavailable');
      stored = value;
    },
    remove: () => {
      stored = null;
    },
  };
  const saves = new SaveService(repository);
  const save = applyShimmerEarnToSave(createDefaultSave(), shimmer);
  if (champion) save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] = 1;
  saves.save(save);
  return {
    shop: new ChampionshipVillageShopService(saves),
    read: () => new SaveService(repository).load()!,
    rejectWrites: () => {
      rejectWrites = true;
    },
  };
}

describe('Championship Village purchases', () => {
  it('buys café treats repeatedly, debits the shared balance and leaves Continue alone', () => {
    const { shop, read } = setup(4);
    const before = read();
    for (let count = 0; count < 2; count++)
      expect(shop.buyTreat('item:victory-star-biscuit')).toBe('purchased');
    expect(shop.buyTreat('item:berry-bun')).toBe('insufficient');
    expect(shop.buyTreat(GRAND_FINAL_UNICART_ITEM_ID)).toBe('unavailable');
    expect(read().profile).toEqual(before.profile);
    expect(read().inventory.itemQuantities['item:victory-star-biscuit']).toBe(2);
    expect(getShimmerBalanceFromSave(read())).toBe(0);
  });

  it('requires the earned kart even if the player has enough Shimmer', () => {
    const { shop, read } = setup(20);
    const before = read();
    expect(shop.fitUnicartOption('paint', 'crystal-blue')).toBe('locked');
    expect(getChampionUnicartStyle(read())).toBeUndefined();
    expect(read()).toEqual(before);
  });

  it('buys once, reloads both slots independently and fits owned styles for free', () => {
    const { shop, read } = setup(20, true);
    expect(getChampionUnicartStyle(read())).toEqual(DEFAULT_UNICART_STYLE);
    expect(shop.fitUnicartOption('paint', 'crystal-blue')).toBe('purchased');
    expect(shop.fitUnicartOption('accessory', 'star')).toBe('purchased');
    expect(getChampionUnicartStyle(read())).toMatchObject({ body: 0x4faedd, decal: 'star' });
    expect(shop.fitUnicartOption('accessory', 'star')).toBe('already-fitted');
    expect(shop.fitUnicartOption('paint', 'sunset-coral')).toBe('insufficient');
    expect(shop.fitUnicartOption('paint', 'royal-purple')).toBe('fitted');
    expect(shop.fitUnicartOption('paint', 'crystal-blue')).toBe('fitted');
    expect(getEquippedUnicart(read()).accessory.id).toBe('star');
    expect(read().inventory.itemQuantities['item:unicart-crystal-blue']).toBe(1);
    expect(getShimmerBalanceFromSave(read())).toBe(7);
  });

  it('retains the saved balance and inventory if storage rejects a purchase', () => {
    const { shop, read, rejectWrites } = setup(20, true);
    const before = read();
    rejectWrites();
    expect(shop.buyTreat('item:berry-bun')).toBe('unavailable');
    expect(shop.fitUnicartOption('paint', 'crystal-blue')).toBe('unavailable');
    expect(read()).toEqual(before);
  });
});
