import { LUMA_COMPANION_HATCHED_FLAG } from '../../content/r4EggArc';
import type { SaveGame } from '../save/saveSchema';

export const LUMA_STAYS_HOME_FLAG = 'flag:luma-stays-home';

export type LumaCompanionMode = 'unhatched' | 'following' | 'home';

export function getLumaCompanionMode(save: SaveGame | null): LumaCompanionMode {
  if (!save?.world.flags[LUMA_COMPANION_HATCHED_FLAG]) return 'unhatched';
  return save.world.flags[LUMA_STAYS_HOME_FLAG] ? 'home' : 'following';
}
