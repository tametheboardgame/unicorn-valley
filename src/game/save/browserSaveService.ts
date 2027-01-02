import { isPagesPreviewHost } from '../config/pagesPreviewHost';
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

// This reference is set only inside the page-local repository branch below.
let meadowPreview: SaveService | null = null;
export function getMeadowPreviewService() {
  return meadowPreview;
}
let flowerPreview: SaveService | null = null;
export function getFlowerPreviewService() {
  return flowerPreview;
}

let racePreview: number | null = null;
export function takeRacePreviewPlace() {
  const place = racePreview;
  racePreview = null;
  return place;
}

// Preview fixtures live only for this page load, separate from the real save.
function createService(): SaveService {
  const location = globalThis.location;
  if (location && (import.meta.env.DEV || isPagesPreviewHost(location.hostname))) {
    const query = new URLSearchParams(location.search);
    const meadow = query.get('visit') === 'meadow' && !query.has('scene');
    const tour =
      (query.get('visit') === 'homes' ||
        query.get('visit') === 'woods' ||
        query.get('visit') === 'beach' ||
        query.get('visit') === 'brook') &&
      !query.has('scene');
    const coral = query.get('visit') === 'coral' && !query.has('scene');
    const bakery = query.get('visit') === 'bakery' && !query.has('scene');
    const salon =
      query.get('visit') === 'salon' && query.get('tour') === 'salon' && !query.has('scene');
    const earnings = query.get('visit') === 'earnings' && query.get('scene') === 'race';
    const flowers = query.get('visit') === 'moonflowers' && query.get('scene') === 'glade';
    const cove = query.get('visit') === 'shell-cove' && query.get('scene') === 'beach';
    const garden = query.get('visit') === 'willow-garden' && query.get('scene') === 'village';
    const grotto = query.get('visit') === 'grotto' && !query.has('scene');
    const bag =
      query.get('visit') === 'bag' && (!query.has('scene') || query.get('scene') === 'meadow');
    if (
      query.get('diagnostics') === '1' &&
      (tour ||
        meadow ||
        coral ||
        bakery ||
        salon ||
        earnings ||
        grotto ||
        bag ||
        flowers ||
        garden ||
        cove)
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
      if (meadow) meadowPreview = service;
      if (flowers) flowerPreview = service;
      const save = service.createNewGame();
      if (earnings) {
        const place = Number(query.get('place'));
        if ([1, 2, 3, 4].includes(place)) racePreview = place;
        if (query.get('won') === '1')
          save.world.flags['flag:race-win:race-course:rainbow-run-sunrise-sprint'] = true;
      }
      if (coral) {
        delete save.inventory.itemQuantities['item:rainbow-run-sparkle'];
        save.world.flags['flag:beachcombing-ready'] = true;
        save.world.flags['flag:coral-shell-stories-complete'] = true;
        save.quests.byQuestId['quest:coral-shells-with-stories'] = {
          status: 'completed',
          currentStepId: null,
          completedAt: save.createdAt,
        };
        save.collections.memoryIds.push(
          'memory:economy-reward:completed:quest:coral-shells-with-stories',
        );
      }
      if (salon || meadow) save.inventory.itemQuantities['item:rainbow-run-sparkle'] = 6;
      if (bakery) {
        save.inventory.itemQuantities['item:honey-oat-loaf'] = 3;
        save.inventory.itemQuantities['item:moonrise-baguette'] = 1;
        save.inventory.itemQuantities['item:sunbeam-swirl'] = 2;
        save.inventory.itemQuantities['item:strawberry-star-doughnut'] = 4;
        save.inventory.itemQuantities['item:lemon-sparkle-cupcake'] = 2;
        save.inventory.itemQuantities['item:moonflower-cupcake'] = 1;
        save.inventory.itemQuantities['item:berry-bun'] = 3;
        save.inventory.itemQuantities['item:rainbow-run-sparkle'] = 6;
      }
      if (bag) {
        save.profile.name = 'Starlight';
        save.profile.appearance = { accessory: 'crown', marking: 'star', bodyColour: 'peach' };
        save.inventory.ownedCosmeticIds = [
          'item:starlight-bow',
          'item:moonflower-hair-clip',
          'item:rainbow-neck-ribbon',
          'item:starlight-shell-ribbon',
        ];
        save.inventory.itemQuantities['item:berry-bun'] = 2;
        data = JSON.stringify(save);
        return service;
      }
      if (grotto) {
        // Fund a fitting for the temporary named player. Keep Echo's song and
        // the workshop door locked until the player earns them.
        save.inventory.itemQuantities['item:rainbow-run-sparkle'] = 12;
        save.world.flags[CRYSTAL_GROTTO_OPEN_FLAG] = true;
      }
      if (garden) {
        if (query.has('prepared')) save.inventory.itemQuantities['item:willow-moonflower'] = 3;
        else save.world.flags['flag:willow-garden-planted'] = true;
      }
      save.world.flags['flag:pip-intro-appeared'] = true;
      save.world.flags['flag:pip-welcome-complete'] = true;
      save.profile.name = 'Starlight';
      data = JSON.stringify(save);
      return service;
    }
  }
  return new BrowserSaveService(createBrowserSaveRepository());
}

export function getBrowserSaveService(): SaveService {
  browserSaveService ??= createService();
  return browserSaveService;
}
