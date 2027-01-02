import { afterEach, expect, it, vi } from 'vitest';
import { CRYSTAL_GROTTO_OPEN_FLAG } from '../../content/r6CrystalBrookDepthContent';
import { HORNSMITH_COST } from '../economy/ServicePrices';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import { saveUnicornTreatment, WORKSHOP_LOCKED } from '../economy/UnicornTreatment';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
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

it('keeps the salon tour and any hairstyle purchases in memory', async () => {
  vi.stubEnv('DEV', false);
  vi.stubGlobal(
    'location',
    new URL('https://review.everhorn.pages.dev/?diagnostics=1&visit=salon&tour=salon'),
  );
  const storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() };
  vi.stubGlobal('localStorage', storage);
  const { getBrowserSaveService } = await import('./browserSaveService');
  const store = getBrowserSaveService();
  const save = store.load();
  if (!save) throw new Error('Missing salon guest');
  expect(save.profile.name).toEqual('Starlight');
  expect(getShimmerBalanceFromSave(save)).toBe(6);
  const result = saveUnicornTreatment(store, save, {
    service: 'salon',
    draft: { ...parseUnicornAppearance(save.profile.appearance), maneColour: '#693246' },
  });
  expect(result).toHaveProperty('save');
  const styled = store.load();
  if (!styled) throw new Error('Missing styled guest');
  expect(styled.profile.appearance.maneColour).toEqual('#693246');
  expect(getShimmerBalanceFromSave(styled)).toBe(4);
  for (const operation of Object.values(storage)) expect(operation).not.toHaveBeenCalled();
});

it('only lets a diagnostic Meadow visit seed a page-local picnic', async () => {
  vi.stubEnv('DEV', false);
  vi.stubGlobal(
    'location',
    new URL('https://review.everhorn.pages.dev/?diagnostics=1&visit=meadow'),
  );
  const storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() };
  vi.stubGlobal('localStorage', storage);
  const { getBrowserSaveService, getMeadowPreviewService } = await import('./browserSaveService');
  const service = getBrowserSaveService();
  expect(getMeadowPreviewService()).toBe(service);
  const save = service.load();
  if (!save) throw new Error('Missing Meadow guest');
  expect(save.world.flags['flag:marigold-picnic-ready']).toBeFalsy();
  save.world.flags['flag:marigold-picnic-ready'] = true;
  service.save(save);
  expect(service.load()?.world.flags['flag:marigold-picnic-ready']).toBe(true);
  for (const fn of Object.values(storage)) expect(fn).not.toHaveBeenCalled();
});

it.each([
  'https://everhorn.pages.dev/?diagnostics=1&visit=meadow',
  'https://review.everhorn.pages.dev/?visit=meadow',
  'https://review.everhorn.pages.dev/?diagnostics=1&visit=meadow&scene=meadow',
])('keeps the Meadow fixture unavailable at %s', async (url) => {
  vi.stubEnv('DEV', false);
  vi.stubGlobal('location', new URL(url));
  const { getBrowserSaveService, getMeadowPreviewService } = await import('./browserSaveService');
  getBrowserSaveService();
  expect(getMeadowPreviewService()).toBeNull();
});

it('lets a Beach visitor record progress without reading or writing the family save', async () => {
  vi.stubEnv('DEV', false);
  vi.stubGlobal(
    'location',
    new URL('https://review.everhorn.pages.dev/?diagnostics=1&visit=beach'),
  );
  const storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() };
  vi.stubGlobal('localStorage', storage);
  const { getBrowserSaveService } = await import('./browserSaveService');
  const service = getBrowserSaveService();
  const save = service.load();
  if (!save) throw new Error('Missing Beach guest');
  expect(save.world.flags['flag:beachcombing-ready']).toBeFalsy();
  save.world.flags['flag:beachcombing-ready'] = true;
  service.save(save);
  expect(service.load()?.world.flags['flag:beachcombing-ready']).toBe(true);
  for (const fn of Object.values(storage)) expect(fn).not.toHaveBeenCalled();
});
