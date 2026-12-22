import { describe, expect, it } from 'vitest';
import { SaveService } from '../save/SaveService';
import { createDefaultSave } from '../save/createDefaultSave';
import { BakeryService } from './BakeryService';
import { bakeryOffers, RESALE_BREADS } from './BakeryResale';
import { SHIMMER_ITEM_ID } from './ShimmerEconomyService';

function setup() {
  let record = JSON.stringify(createDefaultSave());
  let blocked = false;
  const service = new SaveService({
    read: () => record,
    write: (value) => {
      if (blocked) throw new Error('full');
      record = value;
    },
    remove: () => {
      record = '';
    },
  });
  const save = service.load()!;
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 10;
  save.inventory.itemQuantities[RESALE_BREADS[0]] = 3;
  service.save(save);
  return {
    service,
    block: () => {
      blocked = true;
    },
    raw: () => record,
  };
}

describe('Sunbeam Bakery resale', () => {
  it.each(RESALE_BREADS)('buys and sells %s without refilling the counter', (id) => {
    const { service } = setup();
    const shop = new BakeryService(service);
    expect(shop.purchase(id).type).toBe('purchased');
    const stock = service.load()!.shops;
    const offer = bakeryOffers(service)!.find((o) => o.id === id)!;
    expect(offer.confirm(1)).toBe('sold');
    expect(offer.confirm(1)).toBe('invalid');
    const after = service.load()!;
    expect(after.shops).toEqual(stock);
    expect(after.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(9);
    expect(after.inventory.itemQuantities[id]).toBe(
      offer.owned === 1 ? undefined : offer.owned - 1,
    );
  });
  it('removes the last loaf and rejects stale offers', () => {
    const { service } = setup();
    const [first] = bakeryOffers(service)!;
    const [stale] = bakeryOffers(service)!;
    expect(first.confirm(2)).toBe('sold');
    expect(stale.confirm(1)).toBe('stale');
    expect(bakeryOffers(service)![0].confirm(1)).toBe('sold');
    const bag = service.load()!.inventory.itemQuantities;
    expect(bag[first.id]).toBeUndefined();
    expect(bag[SHIMMER_ITEM_ID]).toBe(13);
  });
  it('does not change the save on cancellation, invalid input or storage failure', () => {
    const { service, raw, block } = setup();
    const before = raw();
    const [offer] = bakeryOffers(service)!;
    for (const n of [-1, 0, 0.5, NaN, Infinity, 4]) expect(offer.confirm(n)).toBe('invalid');
    expect(raw()).toBe(before);
    block();
    expect(offer.confirm(1)).toBe('failed');
    expect(raw()).toBe(before);
  });
  it('limits offers to ordinary bread and rechecks protection and wallet changes', () => {
    const { service } = setup();
    const [offer] = bakeryOffers(service)!;
    const save = service.load()!;
    save.inventory.itemQuantities['item:berry-bun'] = 5;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 11;
    service.save(save);
    expect(offer.confirm(1)).toBe('stale');
    save.inventory.specialItemIds.push(offer.id);
    service.save(save);
    const offers = bakeryOffers(service)!;
    expect(offers.map((o) => o.id)).toEqual([
      'item:honey-oat-loaf',
      'item:moonrise-baguette',
      'item:starseed-rolls',
    ]);
    expect(offers[0].confirm(1)).toBe('invalid');
  });
});
