import { describe, expect, it } from 'vitest';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { createMiniGameSession } from '../minigames/MiniGameSession';
import { PEARL_RING_RADIUS, pearlRingX, scorePearlPitch } from '../minigames/PearlPitchRules';
import { createDefaultSave } from '../save/createDefaultSave';
import type { SaveRepository } from '../save/SaveRepository';
import { SaveService } from '../save/SaveService';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachMap';
import { getStarlightArcadeProgress, StarlightArcadeService } from './StarlightArcadeService';

const cabinet = createMiniGameSession({
  gameId: MINI_GAME_IDS.pearlPitch,
  source: 'arcade',
  returnTarget: { sceneKey: 'StarlightArcadeScene', mode: 'resume' },
});
const practice = createMiniGameSession({
  gameId: MINI_GAME_IDS.pearlPitch,
  source: 'just-games',
  returnTarget: { sceneKey: 'JustGamesScene', mode: 'resume' },
});
const prize = 'item:moon-shell-pin';

function setup() {
  let stored: string | null = null;
  let writable = true;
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
  service.save(initial);
  return {
    arcade: new StarlightArcadeService(service),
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

  it('starts older saves at zero and awards each cabinet round once across reloads', () => {
    const { arcade, read } = setup();
    const prior = read();
    expect(prior.activities.starlightArcade).toBeUndefined();
    expect(getStarlightArcadeProgress(prior).tickets).toBe(0);
    expect(arcade.award(cabinet, 1, 5)).toBe('saved');
    expect(arcade.award(cabinet, 1, 5)).toBe('already-saved');
    expect(arcade.award(cabinet, 2, 4)).toBe('saved');
    const reloaded = read();
    expect(getStarlightArcadeProgress(reloaded)).toEqual({ tickets: 9, settledPearlRounds: 2 });
    expect(reloaded.inventory).toEqual(prior.inventory);
    expect(reloaded.quests).toEqual(prior.quests);
    expect(reloaded.profile).toEqual(prior.profile);
  });

  it('keeps Just Games practice and invalid round claims free of save writes', () => {
    const { arcade, read } = setup();
    const prior = read();
    expect(arcade.award(practice, 1, 5)).toBe('retry');
    expect(arcade.award(cabinet, 2, 5)).toBe('retry');
    expect(arcade.award(cabinet, 1, 11)).toBe('retry');
    expect(read()).toEqual(prior);
  });

  it('redeems prizes once and persists a debit and the keepsake together', () => {
    const { arcade, read, setWritable } = setup();
    expect(arcade.redeem(prize)).toBe('insufficient');
    setWritable(false);
    expect(arcade.award(cabinet, 1, 5)).toBe('retry');
    expect(getStarlightArcadeProgress(read()).tickets).toBe(0);
    setWritable(true);
    expect(arcade.award(cabinet, 1, 5)).toBe('saved');
    setWritable(false);
    expect(arcade.redeem(prize)).toBe('retry');
    expect(read().inventory.itemQuantities[prize]).toBeUndefined();
    expect(getStarlightArcadeProgress(read()).tickets).toBe(5);
    setWritable(true);
    expect(arcade.redeem(prize)).toBe('redeemed');
    expect(arcade.redeem(prize)).toBe('owned');
    expect(read().inventory.itemQuantities[prize]).toBe(1);
    expect(getStarlightArcadeProgress(read()).tickets).toBe(2);
  });
});
