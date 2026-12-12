import { describe, expect, it } from 'vitest';
import { getDailyArcadePrizes, STARLIGHT_ARCADE_PRIZES } from '../../content/starlightArcadePrizes';
import {
  CLAW_RAIL,
  CLAW_TOYS,
  clawGripX,
  driveClaw,
  findClawToy,
} from '../minigames/CloudClawRules';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { createMiniGameSession } from '../minigames/MiniGameSession';
import { PEARL_RING_RADIUS, pearlRingX, scorePearlPitch } from '../minigames/PearlPitchRules';
import { matchingReelRows, reelFrame, reelWindow } from '../minigames/StarlightReelsRules';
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

  it('grabs the nearest uncaught plush only inside its capture radius', () => {
    const toy = CLAW_TOYS[0];
    expect(findClawToy(toy.x + toy.radius, new Set())).toBe(0);
    expect(findClawToy(toy.x + toy.radius + 1, new Set())).toBe(-1);
    expect(findClawToy(toy.x, new Set([0]))).toBe(-1);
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
