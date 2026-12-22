import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { createMiniGameSession } from '../minigames/MiniGameSession';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { StarlightArcadeService } from '../economy/StarlightArcadeService';
import { bakeryOffers } from '../economy/BakeryResale';
import {
  getNextBeachcombingTrail,
  nextPictureIndex,
  getNextSandboxBeachcombingTrail,
  recordCoralBeachcombingTrail,
} from './CoralBeachcombingActivity';
import { SaveService } from '../save/SaveService';
import { createDefaultSave } from '../save/createDefaultSave';
import { EconomyRewardService } from '../economy/EconomyRewardService';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import { describe, expect, it } from 'vitest';

describe('Coral Beachcombing sandbox rotation', () => {
  it('cycles through trails without needing adventure-save progress', () => {
    const first = getNextSandboxBeachcombingTrail();
    const second = getNextSandboxBeachcombingTrail(first);
    const third = getNextSandboxBeachcombingTrail(second);
    const wrapped = getNextSandboxBeachcombingTrail(third);

    expect([first, second, third]).toEqual(['crab-tracks', 'tidepool-star', 'moon-shell']);
    expect(wrapped).toBe('crab-tracks');
  });
});

function notebook() {
  let raw = JSON.stringify(createDefaultSave());
  let full = false;
  const service = new SaveService({
    read: () => raw,
    write: (value) => {
      if (full) throw Error('Storage full');
      raw = value;
    },
    remove: () => {
      raw = '';
    },
  });
  return {
    service,
    raw: () => raw,
    block: (value: boolean) => {
      full = value;
    },
  };
}

describe('Coral’s Adventure notebook', () => {
  it('separates the first bonus from repeats, cycles trails and never pays for reading a page', () => {
    const { service, raw } = notebook();
    const rewards = new EconomyRewardService(service);
    const before = raw();
    let trail = getNextBeachcombingTrail(service);
    expect(raw()).toBe(before);
    for (const [i, name] of [
      'crab-tracks',
      'tidepool-star',
      'moon-shell',
      'crab-tracks',
      'tidepool-star',
    ].entries()) {
      expect(trail).toBe(name);
      const result = recordCoralBeachcombingTrail(service, trail);
      expect(result.firstCompletion).toBe(i === 0);
      expect(result.newOutcome).toBe(i < 3);
      expect(result.bestProgress).toBe(Math.min(3, i + 1));
      expect(rewards.reconcile().totalAwarded).toBe(0);
      expect(getShimmerBalanceFromSave(service.load()!)).toBe(2 * (i + 1));
      const after = raw();
      trail = getNextBeachcombingTrail(service, trail);
      expect(raw()).toBe(after);
    }
    expect(
      service
        .load()!
        .collections.memoryIds.filter((id) => id.includes('coral-beachcombing:first-complete')),
    ).toHaveLength(1);
  });
  it('keeps the page and wallet together on a failed first save and failed repeat', () => {
    const { service, raw, block } = notebook();
    for (const [i, trail] of (['crab-tracks', 'tidepool-star'] as const).entries()) {
      const before = raw();
      block(true);
      expect(() => recordCoralBeachcombingTrail(service, trail)).toThrow();
      expect(raw()).toBe(before);
      block(false);
      recordCoralBeachcombingTrail(service, trail);
      expect(getShimmerBalanceFromSave(service.load()!)).toBe((i + 1) * 2);
    }
  });
});

it('funds two paid Arcade rounds from zero without converting ticket purchases back into Shimmers', () => {
  const { service } = notebook();
  const save = service.load()!;
  save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
  service.save(save);
  const arcade = new StarlightArcadeService(service);
  const session = createMiniGameSession({
    gameId: MINI_GAME_IDS.pearlPitch,
    source: 'world',
    worldContext: { locationId: STARLIGHT_BEACH_LOCATION_ID },
    returnTarget: { sceneKey: 'StarlightArcadeScene', mode: 'resume' },
  });
  expect(arcade.start(session)).toBe('insufficient');
  recordCoralBeachcombingTrail(service, 'crab-tracks');
  for (const round of [1, 2]) {
    expect(arcade.start(session)).toBe(round);
    expect(arcade.award(session, round, 3)).toBe('saved');
  }
  expect(arcade.start(session)).toBe('insufficient');
  expect(arcade.buyVending('moon-munchies', 'item:cloud-biscuit')).toBe('purchased');
  const offers = bakeryOffers(service)!;
  expect(offers.items.every((item) => item.owned === 0)).toBe(true);
  expect(offers.balance).toBe(0);
  recordCoralBeachcombingTrail(service, 'tidepool-star');
  const after = service.load()!;
  expect(getShimmerBalanceFromSave(after)).toBe(2);
  expect(after.activities.starlightArcade?.tickets).toBe(3);
  expect(after.inventory.itemQuantities['item:cloud-biscuit']).toBe(1);
  expect(after.quests).toEqual(save.quests);
});

it('does not create a new Adventure when the active save disappears', () => {
  let written = false;
  const service = new SaveService({
    read: () => null,
    write: () => {
      written = true;
    },
    remove: () => {},
  });
  expect(() => recordCoralBeachcombingTrail(service, 'moon-shell')).toThrow(/Adventure save/);
  expect(written).toBe(false);
});

it('resumes each picture from the saved level and cycles after the festival', () => {
  const { service, block } = notebook();
  for (let i = 0; i < 10; i++) {
    expect(nextPictureIndex(service)).toBe(i);
    const trail = getNextBeachcombingTrail(service);
    block(true);
    expect(() => recordCoralBeachcombingTrail(service, trail, i)).toThrow();
    expect(nextPictureIndex(service)).toBe(i);
    block(false);
    recordCoralBeachcombingTrail(service, trail, i);
  }
  expect(nextPictureIndex(service)).toBe(0);
  expect(getShimmerBalanceFromSave(service.load()!)).toBe(20);
});
