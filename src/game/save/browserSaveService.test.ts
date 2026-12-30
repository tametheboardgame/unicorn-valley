import { afterEach, expect, it, vi } from 'vitest';
import { CRYSTAL_GROTTO_OPEN_FLAG } from '../../content/r6CrystalBrookDepthContent';
import { HORNSMITH_COST } from '../economy/ServicePrices';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import { saveUnicornTreatment, WORKSHOP_LOCKED } from '../economy/UnicornTreatment';
import { canUseWorkshop } from '../story/CrystalSongProgress';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('offers a named Grotto visitor without granting the song or opening real storage', async () => {
  vi.stubEnv('DEV', false);
  vi.stubGlobal(
    'location',
    new URL('https://review.everhorn.pages.dev/?diagnostics=1&visit=grotto'),
  );
  const storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() };
  vi.stubGlobal('localStorage', storage);
  const { getBrowserSaveService } = await import('./browserSaveService');
  const store = getBrowserSaveService();
  const save = store.load();
  if (!save) throw new Error('Missing guest');
  expect(save.profile.name).toBe('Starlight');
  expect(getShimmerBalanceFromSave(save)).toBeGreaterThanOrEqual(HORNSMITH_COST);
  expect(save.world.flags[CRYSTAL_GROTTO_OPEN_FLAG]).toBe(true);
  expect(canUseWorkshop(save)).toBe(false);
  expect(
    saveUnicornTreatment(store, save, { service: 'hornsmith', hornStyle: 'moon', hornWork: '111' }),
  ).toEqual({ error: WORKSHOP_LOCKED });
  expect(store.saveWithResult(save).status).toBe('saved');
  for (const operation of Object.values(storage)) expect(operation).not.toHaveBeenCalled();
});
