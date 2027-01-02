import {
  PEBBLE_MOON_GLASS_WASHER_ITEM_ID,
  PEBBLE_RAINBOW_SPRING_ITEM_ID,
  PEBBLE_STAR_HEADED_SCREW_ITEM_ID,
} from '../../content/r4PebbleStory';
import { SINGING_SHELL_ITEM_ID } from '../../content/r5CrystalBrook';
import {
  TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID,
  TANSY_MAP_HUNT_ACTIVE_FLAG,
  TANSY_MAP_RESTORED_FLAG,
  TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID,
  TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID,
} from '../../content/r6VillageContent';
import type { SaveGame } from '../save/saveSchema';

/** New exact authored captions are deliberately unvoiced until the integrated
 * script is recorded. Do not bind these to the older, misleading recordings. */
export const PEBBLE_COLLECTION_INTRO =
  'The fountain needs three odd parts! Look south-west of Little Bridge in the Glade, just east of Bluebell Cottage in Sunbeam, and on the south-east edge of Picnic Hill in the Meadow. Bring all three to me.';

export const PEBBLE_COLLECTION_HINTS = {
  washer:
    'Still looking for the Moon-glass Washer? Follow the west bank of the Glade stream south from Little Bridge. Look for a little round glint in the grass.',
  screw:
    'The Star-headed Screw is just east of Bluebell Cottage, well south of the Story House. Look between the cottages and the playground.',
  spring:
    'The Rainbow Spring is on the south-east edge of Picnic Hill in Rainbow Meadow, just below the picnic spot.',
  ready: 'You have all three peculiar pieces! Bring them to me by the Sunbeam Fountain.',
} as const;

export function getPebbleCollectionGuidance(save: SaveGame): string {
  const items = save.inventory.itemQuantities;
  if (!items[PEBBLE_MOON_GLASS_WASHER_ITEM_ID]) return PEBBLE_COLLECTION_HINTS.washer;
  if (!items[PEBBLE_STAR_HEADED_SCREW_ITEM_ID]) return PEBBLE_COLLECTION_HINTS.screw;
  if (!items[PEBBLE_RAINBOW_SPRING_ITEM_ID]) return PEBBLE_COLLECTION_HINTS.spring;
  return PEBBLE_COLLECTION_HINTS.ready;
}

export const RIPPLE_SHELL_INTRO =
  'Hello! I am Ripple. The Brook has lost part of its song. Find two Singing Shells: one above and to the right of my overlook, and one on the grass south of the lower pool. Walk right up to each shell to collect it, then come back to me.';

export const RIPPLE_SHELL_HINTS = {
  reedBank:
    'Look above and to the right of my overlook for the Singing Shell by the reeds. Walk right up to the little pearly shell.',
  lowerPool:
    'Look on the grassy bank south and a little east of the lower pool, not in the water. Walk right up to the Singing Shell.',
  ready:
    'You already have both Singing Shells in your bag! Talk to me so we can restore the Brook song.',
  both: RIPPLE_SHELL_INTRO,
} as const;

export function getRippleShellGuidance(save: SaveGame): string {
  if ((save.inventory.itemQuantities[SINGING_SHELL_ITEM_ID] ?? 0) >= 2)
    return RIPPLE_SHELL_HINTS.ready;
  const reedTaken = save.world.flags['flag:r5-brook-shell-reed-bank'] === true;
  const poolTaken = save.world.flags['flag:r5-brook-shell-lower-pool'] === true;
  if (!reedTaken && poolTaken) return RIPPLE_SHELL_HINTS.reedBank;
  if (reedTaken && !poolTaken) return RIPPLE_SHELL_HINTS.lowerPool;
  return RIPPLE_SHELL_HINTS.both;
}

export const TANSY_MAP_HINTS = {
  start: 'Tansy’s map is missing three corners. Talk to Tansy to begin the hunt.',
  notice:
    '0 of 3 corners found. First clue: read the Village notice board, where the notices are pinned in the square.',
  bakery:
    '1 of 3 corners found. Next: go inside Sunbeam Bakery and search the recipe shelf for a papery bookmark.',
  sundial:
    '2 of 3 corners found. Last clue: inspect the sunny little sundial in the Village square.',
  return:
    'All three corners are found! Talk to Tansy by the Village square or, in the evening, in Rainbow Meadow.',
  complete: 'The repaired map is pinned down with four bookmarks now. I am taking no chances.',
} as const;

function hasDiscovery(save: SaveGame, id: string): boolean {
  return save.collections.discoveryIds.includes(id) || save.world.uniqueDiscoveryIds.includes(id);
}

export function getTansyMapGuidance(save: SaveGame): string {
  if (save.world.flags[TANSY_MAP_RESTORED_FLAG]) return TANSY_MAP_HINTS.complete;
  if (!save.world.flags[TANSY_MAP_HUNT_ACTIVE_FLAG]) return TANSY_MAP_HINTS.start;
  if (!hasDiscovery(save, TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID)) return TANSY_MAP_HINTS.notice;
  if (!hasDiscovery(save, TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID)) return TANSY_MAP_HINTS.bakery;
  if (!hasDiscovery(save, TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID)) return TANSY_MAP_HINTS.sundial;
  return TANSY_MAP_HINTS.return;
}
