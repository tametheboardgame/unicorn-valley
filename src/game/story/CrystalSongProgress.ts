import {
  CRYSTAL_GROTTO_GLOWING_FLAG,
  CRYSTAL_GROTTO_SONG_DISCOVERY_ID,
  ECHO_CRYSTAL_SONG_COMPLETE_FLAG,
} from '../../content/r6CrystalBrookDepthContent';
import type { SaveGame } from '../save/saveSchema';

export const HORNSMITH_DOOR_FLAG = 'flag:hornsmith-door';

// The discovery was recorded in either collection in older adventures.
export function hasPlayedCrystalSong(save: SaveGame | null): boolean {
  return Boolean(
    save &&
      (save.collections.discoveryIds.includes(CRYSTAL_GROTTO_SONG_DISCOVERY_ID) ||
        save.world.uniqueDiscoveryIds.includes(CRYSTAL_GROTTO_SONG_DISCOVERY_ID) ||
        save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] === true ||
        save.world.flags[ECHO_CRYSTAL_SONG_COMPLETE_FLAG] === true),
  );
}

export function canUseWorkshop(save: SaveGame): boolean {
  return save.world.flags[HORNSMITH_DOOR_FLAG] === true && hasPlayedCrystalSong(save);
}
