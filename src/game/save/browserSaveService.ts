import { CRYSTAL_GROTTO_OPEN_FLAG } from '../../content/r6CrystalBrookDepthContent';
import { createBrowserSaveRepository } from './SaveRepository';
import { SaveService } from './SaveService';
import type { SaveGame } from './saveSchema';

class BrowserSaveService extends SaveService {
  public override load(): SaveGame | null {
    const result = this.loadWithResult();
    return result.status === 'loaded' ? result.save : null;
  }
}

let browserSaveService: SaveService | null = null;

// The direct grotto playtest lives only for this page load. It can exercise
// the real quest, rewards and door without reading or writing a player's save.
function createService(): SaveService {
  const location = globalThis.location;
  if (
    location &&
    (import.meta.env.DEV || location.hostname.endsWith('.unicorn-valley.pages.dev'))
  ) {
    const query = new URLSearchParams(location.search);
    if (
      query.get('diagnostics') === '1' &&
      query.get('visit') === 'grotto' &&
      !query.has('scene')
    ) {
      let data: string | null = null;
      const service = new BrowserSaveService({
        read: () => data,
        write: (save) => {
          data = save;
        },
        remove: () => {
          data = null;
        },
      });
      const save = service.createNewGame();
      data = JSON.stringify({
        ...save,
        world: { ...save.world, flags: { ...save.world.flags, [CRYSTAL_GROTTO_OPEN_FLAG]: true } },
      });
      return service;
    }
  }
  return new BrowserSaveService(createBrowserSaveRepository());
}

export function getBrowserSaveService(): SaveService {
  browserSaveService ??= createService();
  return browserSaveService;
}
