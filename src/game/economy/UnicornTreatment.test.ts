import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { applyRaceResultToSave } from '../racing/RaceResults';
import { describe, expect, it } from 'vitest';
import {
  CRYSTAL_GROTTO_GLOWING_FLAG,
  CRYSTAL_GROTTO_SONG_DISCOVERY_ID,
  ECHO_CRYSTAL_SONG_COMPLETE_FLAG,
} from '../../content/r6CrystalBrookDepthContent';
import { getShimmerBalanceFromSave, SHIMMER_ITEM_ID } from './ShimmerEconomyService';
import { ShopService } from './ShopService';
import { bagWardrobe, saveBagProfile } from '../inventory/BagProfile';
import { DEFAULT_UNICORN_APPEARANCE, parseUnicornAppearance } from '../player/UnicornAppearance';
import { HORNSMITH_DOOR_FLAG } from '../story/CrystalSongProgress';
import { createUnicornProfile } from '../save/profileRedesign';
import { SaveService } from '../save/SaveService';
import { saveUnicornTreatment, WORKSHOP_LOCKED } from './UnicornTreatment';

function adventure(balance = 12) {
  let stored: string | null = null;
  let writable = true;
  const repository = {
    read: () => stored,
    write: (value: string) => {
      if (!writable) throw new Error('Storage unavailable');
      stored = value;
    },
    remove: () => {
      stored = null;
    },
  };
  const store = new SaveService(repository);
  const save = createUnicornProfile(store.createNewGame(), 'Starlight', {
    ...DEFAULT_UNICORN_APPEARANCE,
    accessory: 'crown',
    bodyColour: 'mint',
    eyeColour: 'green',
    tailColour: 'plum',
    marking: 'moon',
    markingColour: '#000000',
  });
  save.inventory.itemQuantities[SHIMMER_ITEM_ID] = balance;
  store.save(save);
  const reload = () => {
    const latest = new SaveService(repository).load();
    if (!latest) throw new Error('Lost adventure');
    return latest;
  };
  return {
    store,
    reload,
    block: () => {
      writable = false;
    },
  };
}

const forge = { service: 'hornsmith', hornStyle: 'crystal', hornWork: '234' } as const;
const salon = {
  service: 'salon',
  draft: { ...DEFAULT_UNICORN_APPEARANCE, maneColour: '#000000', maneStyle: 'braid' },
} as const;

describe('An adventure across unicorn services', () => {
  it('keeps one identity, wardrobe and wallet across purchases, treatments and reloads', () => {
    const { store, reload } = adventure();
    const original = reload();
    const bow = 'item:starlight-bow';
    expect(new ShopService(store).purchase(bow).type).toBe('purchased');
    expect(getShimmerBalanceFromSave(reload())).toBe(10);
    expect(saveBagProfile(store, 'Moonbeam', bow, () => true, original.createdAt)).toMatchObject({
      name: 'Moonbeam',
    });
    const dressed = reload();
    const haircut = {
      ...salon,
      draft: {
        ...parseUnicornAppearance(dressed.profile.appearance),
        maneStyle: 'braid',
        maneColour: '#000000',
        tailStyle: 'curl',
        tailColour: '#110044',
      },
    } as const;
    expect(saveUnicornTreatment(store, dressed, haircut)).toHaveProperty('save');
    expect(getShimmerBalanceFromSave(reload())).toBe(8);
    expect(saveUnicornTreatment(store, dressed, haircut)).toHaveProperty('error');
    const grotto = reload();
    grotto.world.flags[ECHO_CRYSTAL_SONG_COMPLETE_FLAG] = true;
    grotto.world.flags[HORNSMITH_DOOR_FLAG] = true;
    store.save(grotto);
    expect(saveUnicornTreatment(store, grotto, forge)).toHaveProperty('save');
    expect(saveUnicornTreatment(store, grotto, forge)).toHaveProperty('error');
    const after = reload();
    expect(after.profile.name).toBe('Moonbeam');
    expect(after.profile.appearance).toMatchObject({
      bodyColour: 'mint',
      eyeColour: 'green',
      marking: 'moon',
      markingColour: '#000000',
      maneStyle: 'braid',
      maneColour: '#000000',
      tailStyle: 'curl',
      tailColour: '#110044',
      hornStyle: 'crystal',
      hornWork: '234',
      accessory: 'bow',
      shopAccessoryItemId: bow,
    });
    expect(after.world.flags).toEqual(grotto.world.flags);
    expect(after.inventory.ownedCosmeticIds).toEqual([bow]);
    expect(getShimmerBalanceFromSave(after)).toBe(3);
    expect(saveBagProfile(store, 'Moonbeam', 'crown', () => true, after.createdAt)).toHaveProperty(
      'name',
    );
    const restored = reload();
    expect(bagWardrobe(restored).equipped).toBe('crown');
    expect(restored.profile.appearance.hornWork).toBe('234');
    expect(restored.inventory).toEqual(after.inventory);
  });

  it('carries a returning unicorn through a haircut, Sunrise Sprint, purchase and reload', () => {
    const { store, reload } = adventure(2);
    const returning = reload();
    expect(saveUnicornTreatment(store, returning, salon)).toHaveProperty('save');
    expect(getShimmerBalanceFromSave(reload())).toBe(0);

    const finish = {
      raceId: SUNRISE_SPRINT_RACE_ID,
      finishTimeMs: 25100,
      place: 1,
      participantCount: 4,
    };
    store.save(applyRaceResultToSave(reload(), finish).save);
    expect(getShimmerBalanceFromSave(reload())).toBe(12);
    const bow = 'item:starlight-bow';
    expect(new ShopService(store).purchase(bow).type).toBe('purchased');
    expect(saveBagProfile(store, 'Dawn', bow, () => true, returning.createdAt)).toHaveProperty(
      'name',
    );
    const after = reload();
    expect(getShimmerBalanceFromSave(after)).toBe(10);
    expect(after.profile.appearance).toMatchObject({
      bodyColour: 'mint',
      marking: 'moon',
      markingColour: '#000000',
      maneColour: '#000000',
      shopAccessoryItemId: bow,
    });
    expect(after.activities.racesById[SUNRISE_SPRINT_RACE_ID].bestTimeMs).toBe(finish.finishTimeMs);
    expect(applyRaceResultToSave(after, finish).summary.shimmersEarned).toBe(8);
  });

  it('does not change an adventure when its save becomes unreadable during a preview', () => {
    const { reload } = adventure();
    const before = reload();
    let writes = 0;
    const offline = new SaveService({
      read: () => {
        throw new Error('Storage unavailable');
      },
      write: () => {
        writes++;
      },
      remove: () => {},
    });
    expect(saveUnicornTreatment(offline, before, salon)).toMatchObject({
      error: expect.stringContaining('Could not read'),
    });
    expect(saveBagProfile(offline, 'Sky', 'none', () => true, before.createdAt)).toMatchObject({
      error: expect.stringContaining('Could not read'),
    });
    expect(writes).toBe(0);
  });

  it('checks both the song and the conversation again before taking payment', () => {
    const { store, reload } = adventure();
    const initial = reload();
    for (const song of [false, true]) {
      const save = reload();
      save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = song;
      save.world.flags[HORNSMITH_DOOR_FLAG] = !song;
      store.save(save);
      const before = reload();
      expect(saveUnicornTreatment(store, initial, forge)).toEqual({ error: WORKSHOP_LOCKED });
      expect(reload()).toEqual(before);
    }
  });

  it.each(['discovery', 'legacy discovery', 'glow', 'complete'])(
    'recognises a saved song from %s',
    (source) => {
      const { store, reload } = adventure(5);
      const save = reload();
      if (source === 'discovery')
        save.collections.discoveryIds.push(CRYSTAL_GROTTO_SONG_DISCOVERY_ID);
      if (source === 'legacy discovery')
        save.world.uniqueDiscoveryIds.push(CRYSTAL_GROTTO_SONG_DISCOVERY_ID);
      if (source === 'glow') save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = true;
      if (source === 'complete') save.world.flags[ECHO_CRYSTAL_SONG_COMPLETE_FLAG] = true;
      save.world.flags[HORNSMITH_DOOR_FLAG] = true;
      store.save(save);
      expect(saveUnicornTreatment(store, reload(), forge)).toHaveProperty('save');
      expect(getShimmerBalanceFromSave(reload())).toBe(0);
      expect(reload().profile.appearance.hornWork).toBe('234');
    },
  );

  for (const request of [salon, forge]) {
    it(`rejects a stale ${request.service} preview, insufficient funds or a failed write without charging`, () => {
      const { store, reload, block } = adventure();
      const unlocked = reload();
      unlocked.world.flags[HORNSMITH_DOOR_FLAG] = true;
      unlocked.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = true;
      store.save(unlocked);
      const before = reload();
      const old = { ...before, createdAt: '2025-01-01T12:00:00.000Z' };
      expect(saveUnicornTreatment(store, old, request)).toHaveProperty('error');
      expect(reload()).toEqual(before);
      const spent = reload();
      spent.inventory.itemQuantities[SHIMMER_ITEM_ID] = 1;
      store.save(spent);
      const low = reload();
      expect(saveUnicornTreatment(store, before, request)).toMatchObject({
        error: 'You need more Shimmers.',
      });
      expect(reload()).toEqual(low);
      store.save(before);
      const snapshot = reload();
      block();
      expect(saveUnicornTreatment(store, snapshot, request)).toMatchObject({
        error: expect.stringContaining('Could not save'),
      });
      expect(reload()).toEqual(snapshot);
    });
  }
});
