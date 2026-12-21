import { MoonbeamRoundService } from './MoonbeamRoundService';
import { describe, expect, it } from 'vitest';
import { getDailyArcadePrizes, STARLIGHT_ARCADE_PRIZES } from '../../content/starlightArcadePrizes';
import {
  CLAW_RAIL,
  CLAW_TOYS,
  clawGripX,
  clawSlipChance,
  driveClaw,
  findClawToy,
} from '../minigames/CloudClawRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { createMiniGameSession } from '../minigames/MiniGameSession';
import { PEARL_RING_RADIUS, pearlRingX, scorePearlPitch } from '../minigames/PearlPitchRules';
import {
  getReelCabinet,
  matchingReelRows,
  REEL_CABINETS,
  reelFrame,
  reelWindow,
} from '../minigames/StarlightReelsRules';
import { createDefaultSave } from '../save/createDefaultSave';
import type { SaveRepository } from '../save/SaveRepository';
import { SaveService } from '../save/SaveService';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { applyShimmerEarnToSave, getShimmerBalanceFromSave } from './ShimmerEconomyService';
import { getStarlightArcadeProgress, StarlightArcadeService } from './StarlightArcadeService';

const cabinet = createMiniGameSession({
  gameId: MINI_GAME_IDS.pearlPitch,
  source: 'world',
  worldContext: { locationId: STARLIGHT_BEACH_LOCATION_ID },
  returnTarget: { sceneKey: 'StarlightArcadeScene', mode: 'resume' },
});
const practice = createMiniGameSession({
  gameId: MINI_GAME_IDS.pearlPitch,
  source: 'just-games',
  returnTarget: { sceneKey: 'JustGamesScene', mode: 'resume' },
});
const testDay = new Date(2026, 11, 12, 12);
const reels = createMiniGameSession({
  gameId: MINI_GAME_IDS.starlightReels,
  source: 'world',
  worldContext: { locationId: STARLIGHT_BEACH_LOCATION_ID },
  returnTarget: { sceneKey: 'StarlightArcadeScene', mode: 'resume' },
});

function setup(sparkles = 4, previousArcade?: object) {
  let stored: string | null = null;
  let writable = true;
  let now = testDay;
  const repository: SaveRepository = {
    read: () => stored,
    write: (value) => {
      if (!writable) throw new Error('Storage is offline');
      stored = value;
    },
    remove: () => {
      stored = null;
    },
  };
  const service = new SaveService(repository);
  const initial = createDefaultSave();
  initial.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
  if (previousArcade) Object.assign(initial.activities, { starlightArcade: previousArcade });
  service.save(sparkles ? applyShimmerEarnToSave(initial, sparkles) : initial);
  return {
    service,
    golf: new MoonbeamRoundService(service),
    reloadGolf: () => new MoonbeamRoundService(new SaveService(repository)),
    arcade: new StarlightArcadeService(service, () => now),
    setDate: (date: Date) => {
      now = date;
    },
    read: () => new SaveService(repository).load()!,
    setWritable: (value: boolean) => {
      writable = value;
    },
  };
}

describe('Pearl Pitch and Starlight Arcade prizes', () => {
  it('awards two for the centre, one for the visible ring and zero outside it', () => {
    expect(pearlRingX(0)).toBe(640);
    expect(pearlRingX(1375)).toBe(990);
    expect(scorePearlPitch(640, 640)).toBe(2);
    expect(scorePearlPitch(640 + PEARL_RING_RADIUS, 640)).toBe(1);
    expect(scorePearlPitch(641 + PEARL_RING_RADIUS, 640)).toBe(0);
  });

  it('scores only three matching symbols on the same horizontal row', () => {
    expect(reelWindow(0, 0)).toEqual([3, 0, 1]);
    expect(reelWindow(560, 0)).toEqual([0, 1, 3]);
    expect(reelFrame(140, 0).offset).toBe(0.25);
    expect(reelFrame(420, 0).offset).toBe(-0.25);
    expect(
      matchingReelRows([
        [1, 0, 3],
        [2, 0, 3],
        [1, 0, 3],
      ]),
    ).toEqual([1, 2]);
    expect(
      matchingReelRows([
        [0, 1, 2],
        [1, 2, 0],
        [2, 0, 1],
      ]),
    ).toEqual([]);
    expect(
      matchingReelRows([
        [1, 0, 3],
        [1, 0, 3],
        [1, 0, 3],
      ]),
    ).toEqual([0, 1, 2]);
  });

  it('makes the harder reel cabinets cycle faster and retains the visible stop window', () => {
    const speeds = REEL_CABINETS.map(({ stepMs }) => stepMs);
    expect(speeds[0]).toBeGreaterThan(speeds[1]);
    expect(speeds[1]).toBeGreaterThan(speeds[2]);
    for (const stepMs of speeds) {
      expect(reelWindow(stepMs, 0, stepMs)).toEqual([0, 1, 3]);
      expect(reelFrame(stepMs / 4, 0, stepMs).offset).toBeCloseTo(0.25);
    }
  });

  it('tracks separate reel receipts and resumes a pre-existing easy round', () => {
    const { arcade, read } = setup(2, {
      tickets: 3,
      rounds: { 'starlight-reels': { id: 8, settled: false } },
    });
    const medium = { ...reels, variantId: 'medium' };
    const hard = { ...reels, variantId: 'hard' };
    expect(arcade.getEntry(reels)?.resume).toBe(true);
    expect(arcade.start(reels)).toBe(8);
    expect(arcade.start(medium)).toBe(1);
    expect(arcade.start(hard)).toBe(1);
    expect(arcade.start(hard)).toBe(1);
    expect(arcade.award(medium, 8, 2)).toBe('retry');
    expect(arcade.award(medium, 1, 2)).toBe('saved');
    expect(arcade.award(medium, 1, 2)).toBe('already-saved');
    expect(arcade.getEntry(hard)?.resume).toBe(true);
    expect(arcade.getEntry(reels)?.balance).toBe(0);
    expect(getStarlightArcadeProgress(read())).toMatchObject({
      tickets: 5,
      rounds: { [getReelCabinet('medium').id]: { id: 1, settled: true } },
    });
  });

  it('grabs the nearest uncaught plush inside its capture radius', () => {
    const toys = [
      { x: 100, radius: 19 },
      { x: 123, radius: 19 },
    ];
    expect(findClawToy(116, new Set(), toys)).toBe(1);
    expect(findClawToy(116, new Set([1]), toys)).toBe(0);
    expect(findClawToy(81, new Set(), toys)).toBe(0);
    expect(findClawToy(80, new Set(), toys)).toBe(-1);
  });

  it('makes a centred still grip the strongest and leaves a real chance of slipping', () => {
    const toy = CLAW_TOYS[0];
    expect(clawSlipChance(toy.x, 0, toy)).toBeCloseTo(0.45);
    expect(clawSlipChance(toy.x + toy.radius, 0, toy)).toBeCloseTo(0.7);
    expect(clawSlipChance(toy.x - toy.radius, -420, toy)).toBeCloseTo(0.82);
  });

  it('drives and brakes the claw and keeps the trolley on the rail', () => {
    const push = driveClaw({ x: 650, velocity: 0 }, -0.5, 20);
    expect(push.x).toBeLessThan(650);
    expect(clawGripX(push)).toBeLessThan(push.x);
    expect(Math.abs(driveClaw(push, 0, 20).velocity)).toBeLessThan(Math.abs(push.velocity));
    expect(driveClaw({ x: CLAW_RAIL.right - 1, velocity: 420 }, 1, 16)).toEqual({
      x: CLAW_RAIL.right,
      velocity: 0,
    });
  });

  it('sells repeatable treats from the vending machine and applies both changes in one write', () => {
    const { arcade, read, setWritable } = setup(4, { tickets: 10 });
    const opening = read();
    expect(arcade.buyVending('moon-munchies', 'item:pier-fizz')).toBe('off-shelf');
    expect(read()).toEqual(opening);
    setWritable(false);
    expect(arcade.buyVending('pier-fizz', 'item:pier-fizz')).toBe('retry');
    expect(read()).toEqual(opening);
    setWritable(true);
    expect(arcade.buyVending('pier-fizz', 'item:pier-fizz')).toBe('purchased');
    expect(arcade.buyVending('pier-fizz', 'item:pier-fizz')).toBe('purchased');
    expect(arcade.buyVending('moon-munchies', 'item:berry-bun')).toBe('purchased');
    const spent = read();
    expect(spent.inventory.itemQuantities['item:pier-fizz']).toBe(2);
    expect(spent.inventory.itemQuantities['item:berry-bun']).toBe(1);
    expect(getStarlightArcadeProgress(spent).tickets).toBe(0);
    expect(getShimmerBalanceFromSave(spent)).toBe(4);
    expect(arcade.buyVending('moon-munchies', 'item:cloud-biscuit')).toBe('insufficient');
    expect(read()).toEqual(spent);
  });

  it('selects all 300 prizes across 75 days, one per tier and stable within a day', () => {
    const ids = new Set(STARLIGHT_ARCADE_PRIZES.map(({ id }) => id));
    expect(ids.size).toBe(300);
    expect(ids.has('item:moon-shell-pin')).toBe(true);
    expect(ids.has('item:pier-lantern-charm')).toBe(true);
    for (let day = 1; day <= 75; day++) {
      const open = getDailyArcadePrizes(new Date(2026, 11, day, 0, 1));
      expect(open.map(({ tickets }) => tickets)).toEqual([25, 100, 350, 1000]);
      expect(getDailyArcadePrizes(new Date(2026, 11, day, 23, 59))).toEqual(open);
      for (const prize of open) expect(ids.delete(prize.id)).toBe(true);
    }
    expect(ids.size).toBe(0);
  });

  it('rejects yesterday’s selection after midnight without changing the save', () => {
    const { arcade, read, setDate } = setup(1, { tickets: 30 });
    const prize = arcade.stock()[0];
    const prior = read();
    setDate(new Date(2026, 11, 13, 0, 1));
    expect(arcade.redeem(prize.id)).toBe('off-shelf');
    expect(read()).toEqual(prior);
    expect(arcade.redeem(arcade.stock()[0].id)).toBe('redeemed');
    expect(getStarlightArcadeProgress(read()).tickets).toBe(5);
  });

  it('charges one sparkle per start and awards each paid round once across reloads', () => {
    const { arcade, read } = setup();
    const prior = read();
    expect(prior.activities.starlightArcade).toBeUndefined();
    expect(getStarlightArcadeProgress(prior).tickets).toBe(0);
    expect(arcade.start(cabinet)).toBe(1);
    expect(getShimmerBalanceFromSave(read())).toBe(3);
    expect(arcade.start(cabinet)).toBe(1);
    expect(getShimmerBalanceFromSave(read())).toBe(3);
    expect(arcade.award(cabinet, 1, 5)).toBe('saved');
    expect(arcade.award(cabinet, 1, 5)).toBe('already-saved');
    expect(arcade.start(cabinet)).toBe(2);
    expect(arcade.award(cabinet, 2, 4)).toBe('saved');
    const reloaded = read();
    expect(getStarlightArcadeProgress(reloaded)).toEqual({
      tickets: 9,
      rounds: { 'pearl-pitch': { id: 2, settled: true } },
    });
    expect(getShimmerBalanceFromSave(reloaded)).toBe(2);
    expect(reloaded.quests).toEqual(prior.quests);
    expect(reloaded.profile).toEqual(prior.profile);
  });

  it('keeps Just Games practice and invalid round claims free of save writes', () => {
    const { arcade, read } = setup();
    const prior = read();
    expect(arcade.start(practice)).toBe('retry');
    expect(arcade.award(practice, 1, 5)).toBe('retry');
    expect(arcade.award(cabinet, 1, 5)).toBe('retry');
    expect(arcade.award(cabinet, 1, 11)).toBe('retry');
    expect(read()).toEqual(prior);
  });

  it('starts and settles Pier Puck receipts without duplicating charges or tickets', () => {
    const { arcade, read } = setup(1, { tickets: 25 });
    const hockey = createMiniGameSession({
      gameId: MINI_GAME_IDS.pierPuck,
      source: 'world',
      worldContext: { locationId: STARLIGHT_BEACH_LOCATION_ID },
      returnTarget: { sceneKey: 'StarlightArcadeScene', mode: 'resume' },
    });
    expect(arcade.start(hockey)).toBe(1);
    expect(arcade.start(hockey)).toBe(1);
    expect(getShimmerBalanceFromSave(read())).toBe(0);
    expect(arcade.award(hockey, 1, 7)).toBe('retry');
    expect(arcade.award(hockey, 1, 6)).toBe('saved');
    expect(arcade.award(hockey, 1, 6)).toBe('already-saved');
    expect(getStarlightArcadeProgress(read()).tickets).toBe(31);
  });

  it('preserves legacy tickets and allows a paid round to resume at zero balance', () => {
    const { arcade, read } = setup(1, { tickets: 4, settledPearlRounds: 3 });
    expect(getStarlightArcadeProgress(read()).tickets).toBe(4);
    expect(arcade.start(reels)).toBe(1);
    expect(arcade.start(cabinet)).toBe('insufficient');
    expect(arcade.getEntry(reels)).toEqual({ balance: 0, resume: true });
    expect(arcade.start(reels)).toBe(1);
    expect(arcade.award(reels, 1, 7)).toBe('retry');
    expect(arcade.award(reels, 1, 0)).toBe('saved');
    expect(arcade.start(reels)).toBe('insufficient');
    expect(getStarlightArcadeProgress(read()).tickets).toBe(4);
  });

  it('charges exactly 1,000 tickets for the Showcase prize', () => {
    const short = setup(0, { tickets: 999 });
    expect(short.arcade.redeem(short.arcade.stock()[3].id)).toBe('insufficient');
    expect(getStarlightArcadeProgress(short.read()).tickets).toBe(999);
    const enough = setup(0, { tickets: 1_000 });
    expect(enough.arcade.redeem(enough.arcade.stock()[3].id)).toBe('redeemed');
    expect(getStarlightArcadeProgress(enough.read()).tickets).toBe(0);
  });

  it('redeems prizes once and persists a debit and the keepsake together', () => {
    const { arcade, read, setWritable } = setup(4, { tickets: 24 });
    const { id: prize } = arcade.stock()[0];
    expect(arcade.redeem(prize)).toBe('insufficient');
    setWritable(false);
    expect(arcade.start(cabinet)).toBe('retry');
    expect(getShimmerBalanceFromSave(read())).toBe(4);
    setWritable(true);
    expect(arcade.start(cabinet)).toBe(1);
    setWritable(false);
    expect(arcade.award(cabinet, 1, 5)).toBe('retry');
    expect(getStarlightArcadeProgress(read()).tickets).toBe(24);
    setWritable(true);
    expect(arcade.start(cabinet)).toBe(1);
    expect(getShimmerBalanceFromSave(read())).toBe(3);
    expect(arcade.award(cabinet, 1, 5)).toBe('saved');
    setWritable(false);
    expect(arcade.redeem(prize)).toBe('retry');
    expect(read().inventory.itemQuantities[prize]).toBeUndefined();
    expect(getStarlightArcadeProgress(read()).tickets).toBe(29);
    setWritable(true);
    expect(arcade.redeem(prize)).toBe('redeemed');
    expect(arcade.redeem(prize)).toBe('owned');
    expect(read().inventory.itemQuantities[prize]).toBe(1);
    expect(getStarlightArcadeProgress(read()).tickets).toBe(4);
  });
});

describe('Moonbeam admission', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])(
    'charges one sparkle for %i players and resumes each completed turn',
    (players) => {
      const { golf, read, reloadGolf } = setup(2, { tickets: 25 });
      const paid = golf.start(players)!;
      expect(paid.players).toBe(players);
      expect(golf.start(players)).toBeNull();
      expect(golf.entry()?.balance).toBe(1);
      let turn = paid;
      for (let i = 0; i < players * 6; i++) {
        expect(reloadGolf().entry()?.resume).toEqual(turn);
        const next = golf.advance(turn, 3)!;
        expect(golf.advance(turn, 3)).toBeNull();
        turn = next;
      }
      expect(golf.entry()).toEqual({ balance: 1, resume: null });
      expect(read().activities.starlightArcade?.tickets).toBe(25);
      expect(golf.start(players)?.id).toBe(2);
      expect(golf.entry()?.balance).toBe(0);
      expect(golf.advance(paid, 1)).toBeNull();
    },
  );
  it.each([
    { players: 3, results: [2], closed: false },
    { players: 2, results: [4], closed: false },
    { players: 2, results: [2], closed: true },
  ])('rejects a conflicting scorecard even at the same round and turn: %j', (conflict) => {
    const { golf, read } = setup(1);
    const current = golf.advance(golf.start(2)!, 2)!;
    const before = read();
    const stale = { ...current, ...conflict };
    expect(golf.advance(stale, 3)).toBeNull();
    expect(golf.advance(stale, null)).toBeNull();
    expect(read()).toEqual(before);
    expect(golf.advance(current, 3)?.results).toEqual([2, 3]);
  });

  it('recovers the last turn after a failed save and keeps intervening cabinet and prize receipts', () => {
    const { golf, arcade, setWritable, reloadGolf, read } = setup(2, { tickets: 24 });
    let turn = golf.start(1)!;
    for (let i = 0; i < 5; i++) turn = golf.advance(turn, 2)!;
    setWritable(false);
    expect(golf.advance(turn, 1)).toBeNull();
    expect(reloadGolf().entry()?.resume).toEqual(turn);
    setWritable(true);
    expect(arcade.start(cabinet)).toBe(1);
    expect(arcade.award(cabinet, 1, 5)).toBe('saved');
    const prize = arcade.stock()[0].id;
    expect(arcade.redeem(prize)).toBe('redeemed');
    const resumed = reloadGolf();
    expect(resumed.entry()).toEqual({ balance: 0, resume: turn });
    expect(resumed.advance(turn, 1)).toMatchObject({ closed: true, results: [2, 2, 2, 2, 2, 1] });
    expect(golf.advance(turn, 1)).toBeNull();
    expect(arcade.award(cabinet, 1, 5)).toBe('already-saved');
    expect(arcade.redeem(prize)).toBe('owned');
    expect(read().inventory.itemQuantities[prize]).toBe(1);
    expect(getStarlightArcadeProgress(read()).tickets).toBe(4);
    expect(reloadGolf().entry()).toEqual({ balance: 0, resume: null });
  });

  it('protects the wallet and unfinished round on failed writes', () => {
    expect(setup(0).golf.start(1)).toBeNull();
    const { golf, setWritable } = setup(1);
    setWritable(false);
    expect(golf.start(10)).toBeNull();
    expect(golf.entry()?.balance).toBe(1);
    setWritable(true);
    const round = golf.start(2)!;
    setWritable(false);
    expect(golf.advance(round, 1)).toBeNull();
    expect(golf.entry()?.resume).toEqual(round);
    setWritable(true);
    expect(golf.advance(round, null)?.closed).toBe(true);
    expect(golf.entry()).toEqual({ balance: 0, resume: null });
  });
});

import { critters } from '../../content/valleyCritters';
it('protects the rescue cabinet on existing saves and settles a resumed game once', () => {
  const { service, arcade, read } = setup(4);
  const crossing = { ...cabinet, gameId: MINI_GAME_IDS.critterCrossing };
  const before = read();
  expect(arcade.getEntry(cabinet)?.balance).toBe(4);
  for (const c of critters) {
    expect(arcade.getEntry(crossing)).toBeNull();
    expect(arcade.start(crossing)).toBe('retry');
    expect(getShimmerBalanceFromSave(read())).toBe(4);
    const save = read();
    save.quests.byQuestId[c.quest] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2026-12-21T12:00:00.000Z',
    };
    service.save(save);
  }
  expect(arcade.start(crossing)).toBe(1);
  const resumed = new StarlightArcadeService(service);
  expect(resumed.start(crossing)).toBe(1);
  expect(resumed.award(crossing, 1, 13)).toBe('retry');
  expect(resumed.award(crossing, 1, 12)).toBe('saved');
  expect(resumed.award(crossing, 1, 12)).toBe('already-saved');
  expect(getStarlightArcadeProgress(read()).tickets).toBe(12);
  expect(getShimmerBalanceFromSave(read())).toBe(getShimmerBalanceFromSave(before) - 1);
});
it('keeps the paid level across reloads, retries and replays without skipping ahead', () => {
  const { service, arcade, read, setWritable } = setup(15);
  const crossing = { ...cabinet, gameId: MINI_GAME_IDS.critterCrossing };
  const save = read();
  for (const c of critters)
    save.quests.byQuestId[c.quest] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2026-12-21T12:00:00.000Z',
    };
  service.save(save);
  for (let level = 1; level <= 10; level++) {
    expect(arcade.start(crossing, level + 1)).toBe('retry');
    expect(arcade.start(crossing, level)).toBe(level);
    const reloaded = new StarlightArcadeService(service);
    expect(reloaded.crossingSelection()).toEqual({ cleared: level - 1, resume: level });
    if (level > 1) expect(reloaded.start(crossing, 1)).toBe('retry');
    expect(reloaded.start(crossing, level)).toBe(level);
    setWritable(false);
    expect(reloaded.award(crossing, level, 9)).toBe('retry');
    expect(reloaded.crossingSelection().cleared).toBe(level - 1);
    setWritable(true);
    expect(reloaded.award(crossing, level, 9)).toBe('saved');
    expect(arcade.crossingSelection()).toEqual({ cleared: level, resume: null });
  }
  expect(arcade.start(crossing, 1)).toBe(11);
  expect(arcade.award(crossing, 11, 11)).toBe('saved');
  expect(arcade.crossingSelection().cleared).toBe(10);
  expect(getShimmerBalanceFromSave(read())).toBe(4);
  expect(getStarlightArcadeProgress(read()).tickets).toBe(101);
});

it('recognises a finished or unfinished original six-trip receipt without new fields', () => {
  for (const settled of [true, false]) {
    const { arcade } = setup(2, { tickets: 6, rounds: { 'critter-crossing': { id: 1, settled } } });
    expect(arcade.crossingSelection()).toEqual(
      settled ? { cleared: 1, resume: null } : { cleared: 0, resume: 1 },
    );
  }
});
