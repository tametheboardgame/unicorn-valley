import { createBrowserSaveRepository } from './SaveRepository';
import { SaveService } from './SaveService';
import type { SaveGame } from './saveSchema';

class BrowserSaveService extends SaveService {
  public override load(): SaveGame | null {
    const result = this.loadWithResult();
    return result.status === 'loaded' ? result.save : null;
  }
}

const query = new URLSearchParams(globalThis.location?.search);
export const arcadePierPreview =
  query.get('scene') === 'beach' &&
  query.get('diagnostics') === '1' &&
  query.get('golf') === 'pier';

let browserSaveService: SaveService | null = null;

export function getBrowserSaveService(): SaveService {
  // Keep the pier playtest in memory from boot, including all location checkpoints.
  if (!browserSaveService && arcadePierPreview) {
    let data: string | null = null;
    browserSaveService = new BrowserSaveService({
      read: () => data,
      write: (value) => {
        data = value;
      },
      remove: () => {
        data = null;
      },
    });
  }
  browserSaveService ??= new BrowserSaveService(createBrowserSaveRepository());
  return browserSaveService;
}
