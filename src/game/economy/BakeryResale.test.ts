import { MAPLE_CAKE_QUEST_ID } from '../../content/r6VillageContent';
import { STARLIGHT_VENDING_STOCK } from '../../content/starlightArcadeVendingStock';
import { describe, expect, it } from 'vitest';
import { SaveService } from '../save/SaveService';
import { CURRENT_SAVE_SCHEMA_VERSION } from '../save/saveSchema';
import { createDefaultSave } from '../save/createDefaultSave';
import { BakeryService } from './BakeryService';
import { bakeryOffers, RESALE_ITEMS } from './BakeryResale';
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
  save.inventory.itemQuantities[RESALE_ITEMS[0]] = 3;
  service.save(save);
  return {
    service,
    block: () => {
      blocked = true;
    },
    raw: () => record,
  };
}

const amounts = (first = 0, second = 0) =>
  RESALE_ITEMS.map((_, i) => (i === 0 ? first : i === 1 ? second : 0));
describe('Sunbeam Bakery resale', () => {
  it.each(RESALE_ITEMS)(
    'buying and selling %s costs more than it pays and never refills stock',
    (id) => {
      const { service } = setup();
      const save = service.load()!;
      save.quests.byQuestId[MAPLE_CAKE_QUEST_ID] = {
        status: 'completed',
        currentStepId: null,
        completedAt: '2026-12-22T08:00:00.000Z',
      };
      service.save(save);
      const shop = new BakeryService(service);
      expect(shop.purchase(id).type).toBe('purchased');
      const before = service.load()!;
      const offers = bakeryOffers(service)!;
      const quote = offers.quote(offers.items.map((item) => (item.id === id ? 1 : 0)))!;
      expect(quote.proceeds).toBe(1);
      expect(quote.confirm()).toBe('sold');
      expect(quote.confirm()).toBe('invalid');
      const after = service.load()!;
      expect(after.shops).toEqual(before.shops);
      expect(after.quests).toEqual(before.quests);
      expect(after.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBeLessThan(10);
      expect(after.inventory.itemQuantities[id]).toBe(save.inventory.itemQuantities[id]);
    },
  );
  it('sells a mixed basket once across a new morning and preserves unrelated progress', () => {
    const { service } = setup();
    const save = service.load()!;
    save.inventory.itemQuantities[RESALE_ITEMS[1]] = 2;
    service.save(save);
    const offers = bakeryOffers(service)!;
    const input = amounts(2, 2);
    const quote = offers.quote(input)!;
    const second = offers.quote(amounts(1))!;
    input[0] = 99;
    expect(quote.after).toBe(14);
    save.shops.morningSerial++;
    save.inventory.itemQuantities['item:berry-bun'] = 5;
    service.save(save);
    expect(quote.confirm()).toBe('sold');
    expect(second.confirm()).toBe('invalid');
    const after = service.load()!;
    expect(after.inventory.itemQuantities).toMatchObject({
      [RESALE_ITEMS[0]]: 1,
      [SHIMMER_ITEM_ID]: 14,
      'item:berry-bun': 5,
    });
    expect(after.inventory.itemQuantities[RESALE_ITEMS[1]]).toBeUndefined();
    expect(after.shops).toEqual(save.shops);
  });
  it.each(['stack', 'wallet', 'protected', 'profile'])(
    'rejects every line when the %s changes',
    (change) => {
      const { service, raw } = setup();
      const save = service.load()!;
      save.inventory.itemQuantities[RESALE_ITEMS[1]] = 2;
      service.save(save);
      const quote = bakeryOffers(service)!.quote(amounts(2, 1))!;
      if (change === 'stack') save.inventory.itemQuantities[RESALE_ITEMS[1]] = 1;
      if (change === 'protected') save.inventory.specialItemIds.push(RESALE_ITEMS[1]);
      if (change === 'wallet') save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 11;
      if (change === 'profile') save.profile.name = 'Another player';
      service.save(save);
      const before = raw();
      expect(quote.confirm()).toBe('stale');
      expect(raw()).toBe(before);
    },
  );
  it('rejects empty, malformed and excessive baskets and handles storage failure without a partial payment', () => {
    const { service, raw, block } = setup();
    const before = raw();
    const offers = bakeryOffers(service)!;
    for (const n of [-1, 0, 0.5, NaN, Infinity, 4]) expect(offers.quote(amounts(n))).toBeNull();
    expect(offers.quote([1])).toBeNull();
    expect(offers.quote([...amounts(1), 1])).toBeNull();
    expect(raw()).toBe(before);
    block();
    expect(offers.quote(amounts(1))!.confirm()).toBe('failed');
    expect(raw()).toBe(before);
  });
  it('keeps quest, ticket, unknown, special and locked stock off the counter', () => {
    const { service } = setup();
    const save = service.load()!;
    const excluded = [
      'item:unknown',
      'item:wobbly-cake',
      'item:sunbeam-picnic-basket',
      SHIMMER_ITEM_ID,
      ...Object.values(STARLIGHT_VENDING_STOCK)
        .flat()
        .map((item) => item.id),
    ];
    for (const id of [...excluded, ...RESALE_ITEMS]) save.inventory.itemQuantities[id] = 3;
    save.inventory.specialItemIds.push(RESALE_ITEMS[0]);
    service.save(save);
    const offers = bakeryOffers(service)!;
    expect(offers.items.filter((item) => excluded.includes(item.id))).toEqual([]);
    expect(offers.items[0].owned).toBe(0);
    expect(offers.items.find((item) => item.id === 'item:wobbly-cake-slice')?.owned).toBe(0);
    expect(offers.quote(amounts(1))).toBeNull();
  });

  it('opens an older Bag without changing it until the sale succeeds', () => {
    const save = createDefaultSave();
    save.inventory.itemQuantities[RESALE_ITEMS[0]] = 1;
    save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 0;
    const original = JSON.stringify({ ...save, schemaVersion: 12 });
    let raw = original;
    let writes = 0;
    const service = new SaveService({
      read: () => raw,
      write: (value) => {
        raw = value;
        writes++;
      },
      remove: () => {
        raw = '';
      },
    });
    const quote = bakeryOffers(service)!.quote(amounts(1))!;
    expect(raw).toBe(original);
    expect(quote.confirm()).toBe('sold');
    expect(writes).toBe(1);
    expect(service.load()!.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(service.load()!.inventory.itemQuantities[SHIMMER_ITEM_ID]).toBe(1);
  });
});
