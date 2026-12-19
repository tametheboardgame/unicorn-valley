import { describe, expect, it } from 'vitest';
import { SHIMMER_ITEM_ID } from '../economy/ShimmerEconomyService';
import { TwinkleWardrobeService } from '../economy/TwinkleWardrobeService';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { applySalonStyle } from '../save/profileRedesign';
import { SaveService } from '../save/SaveService';
import { bagWardrobe, saveBagProfile } from './BagProfile';

const rainbow = 'item:rainbow-neck-ribbon';
const shell = 'item:starlight-shell-ribbon';
const exploring = () => true;

function openBag(owned: string[] = []) {
  let data: string | null = null;
  let writes = 0;
  let blocked = false;
  const repository = {
    read: () => data,
    write: (value: string) => {
      if (blocked) throw new Error('Storage unavailable');
      data = value;
      writes++;
    },
    remove: () => {
      data = null;
    },
  };
  const store = new SaveService(repository);
  const save = store.createNewGame();
  save.profile.name = 'Starlight';
  save.profile.appearance = {
    accessory: 'crown',
    marking: 'heart',
    maneColour: '#000000',
    hornStyle: 'star',
  };
  save.inventory.ownedCosmeticIds = owned;
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = 14;
  store.save(save);
  function reload() {
    const saved = new SaveService(repository).load();
    if (!saved) throw new Error('Missing adventure');
    return saved;
  }
  return {
    store,
    reload,
    writes: () => writes,
    block: () => {
      blocked = true;
    },
  };
}

describe('Bag profile', () => {
  it('keeps the starting accessory through a shop visit, hair change, swap and removal', () => {
    const { store, reload } = openBag([rainbow, shell]);
    const inventory = reload().inventory;
    const shop = new TwinkleWardrobeService(store);
    expect(shop.equip(rainbow).status).toBe('equipped');
    const saved = reload();
    store.save(
      applySalonStyle(saved, {
        ...parseUnicornAppearance(saved.profile.appearance),
        maneStyle: 'braid',
      }),
    );
    expect(bagWardrobe(reload()).equipped).toBe(rainbow);
    expect(bagWardrobe(reload()).choices.map(({ key }) => key)).toEqual([
      'crown',
      rainbow,
      shell,
      'none',
    ]);
    saveBagProfile(store, '  Bright   Star ', shell, exploring, reload().createdAt);
    expect(reload().profile).toMatchObject({
      name: 'Bright Star',
      appearance: {
        accessory: 'ribbon',
        shopAccessoryItemId: shell,
        marking: 'heart',
        maneStyle: 'braid',
        maneColour: '#000000',
        hornStyle: 'star',
      },
    });
    expect(
      shop
        .listOwnedWearables()
        .filter(({ isEquipped }) => isEquipped)
        .map(({ itemId }) => itemId),
    ).toEqual([shell]);
    saveBagProfile(store, 'Bright Star', 'none', exploring, reload().createdAt);
    expect(reload().profile.appearance.shopAccessoryItemId).toBeUndefined();
    expect(parseUnicornAppearance(reload().profile.appearance).accessory).toBe('none');
    saveBagProfile(store, 'Bright Star', 'crown', exploring, reload().createdAt);
    expect(bagWardrobe(reload()).equipped).toBe('crown');
    expect(reload().inventory).toEqual(inventory);
  });

  it('keeps the default flower on older named saves, without granting a shop item', () => {
    const { store, reload } = openBag();
    const save = reload();
    save.profile.appearance = {};
    store.save(save);
    expect(bagWardrobe(reload()).equipped).toBe('flower');
    saveBagProfile(store, 'Starlight', 'none', exploring, reload().createdAt);
    expect(bagWardrobe(reload()).choices.map(({ key }) => key)).toEqual(['flower', 'none']);
    expect(reload().inventory.ownedCosmeticIds).toEqual([]);
  });

  it('rechecks ownership and context, and rejects blank names and unknown items', () => {
    const { store, reload, writes } = openBag([rainbow]);
    expect(bagWardrobe(reload()).choices.map(({ key }) => key)).toContain(rainbow);
    const save = reload();
    save.inventory.ownedCosmeticIds = [];
    store.save(save);
    const before = writes();
    for (const id of [rainbow, shell, 'ribbon', 'item:berry-bun']) {
      expect(saveBagProfile(store, 'Moon', id, exploring, reload().createdAt)).toHaveProperty(
        'error',
      );
    }
    expect(saveBagProfile(store, 'Moon', 'none', () => false, reload().createdAt)).toHaveProperty(
      'error',
    );
    expect(saveBagProfile(store, '   ', 'none', exploring, reload().createdAt)).toHaveProperty(
      'error',
    );
    expect(
      saveBagProfile(store, 'Moon', 'none', exploring, '2025-12-01T12:00:00.000Z'),
    ).toHaveProperty('error');
    expect(writes()).toBe(before);
  });

  it('only renames once and preserves unrelated appearance data and balances', () => {
    const { store, writes, reload } = openBag();
    const original = reload();
    const before = writes();
    for (let i = 0; i < 2; i++)
      saveBagProfile(store, 'abcdefghijklmnopq', 'crown', exploring, reload().createdAt);
    expect(writes()).toBe(before + 1);
    expect(reload().profile).toEqual({ ...original.profile, name: 'abcdefghijklmnop' });
    expect(reload().inventory).toEqual(original.inventory);
  });

  it('reports a failed write without changing either field', () => {
    const { store, block, reload } = openBag([rainbow]);
    const before = reload();
    block();
    expect(saveBagProfile(store, 'Moon', rainbow, exploring, reload().createdAt)).toHaveProperty(
      'error',
    );
    expect(reload()).toEqual(before);
  });
});
