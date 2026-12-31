import { gameEventBus } from '../events/GameEventBus';
import { LUMA_COMPANION_HATCHED_FLAG } from '../home/CottageStoryFlags';
import { getFlowerPreviewService } from '../save/browserSaveService';

// Only the existing one-page flower visit can supply this service. Never
// initialise, seed or checkpoint a profile from browser storage here.
export const cottageStops = [
  ['Come inside', 750, 945, '#983d5e'],
  ['Try decorating', 636, 782, '#21685c'],
  ['The strange egg', 530, 880, '#216879'],
  ['Luma at home', 550, 865, '#505491'],
  ['Willow visits', 435, 518, '#854077'],
  ['Nova visits', 1105, 603, '#925020'],
] as const;

export function prepareCottageVisit(stop: string) {
  const service = getFlowerPreviewService();
  const save = service?.load();
  if (!service || !save) return false;
  const flags = save.world.flags;
  if (stop === 'The strange egg' || stop === 'Luma at home')
    flags['flag:pip-strange-egg-found'] = true;
  if (stop === 'Luma at home') {
    flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    flags['flag:luma-stays-home'] = true;
  }
  if (stop === 'Willow visits' || stop === 'Nova visits') {
    const willow = stop === 'Willow visits';
    save.relationships.byCharacterId[willow ? 'character:willow' : 'character:nova'] = {
      friendshipPoints: 5,
      flags: [],
    };
    save.quests.byQuestId[willow ? 'quest:willows-moonflowers' : 'quest:nova-first-race'] = {
      status: 'completed',
      currentStepId: null,
      completedAt: save.createdAt,
    };
    flags[willow ? 'flag:willow-garden-planted' : 'flag:sunrise-sprint-unlocked'] = true;
  }
  if (stop !== 'Come inside') {
    for (const item of [
      'item:starter-moonflower-hoop',
      'item:starter-star-bunting',
      'item:starter-meadow-rug',
      'item:starter-daisy-vase',
      'item:hollow-tree-star-jar',
      'item:rainbow-run-finisher-ribbon',
      'item:moonflower-lantern',
      'item:rainbow-run-podium-rosette',
      'item:brook-prism-mobile',
      'item:butterfly-window-charm',
      'item:echo-crystal-chime',
      'item:windmill-sky-pennant',
      'item:cloud-cushion',
      'item:sunbeam-picnic-basket',
    ]) {
      save.inventory.itemQuantities[item] = 1;
    }
    save.home.furnitureBySlot = {
      'cottage-slot:centre-rug': 'item:starter-meadow-rug',
      'cottage-slot:left-wall': 'item:starter-moonflower-hoop',
      'cottage-slot:ribbon-display': 'item:rainbow-run-finisher-ribbon',
      'cottage-slot:tea-table': 'item:starter-daisy-vase',
      'cottage-slot:window-nook': 'item:moonflower-lantern',
    };
  }
  service.save(save);
  if (stop === 'Luma at home') {
    // The manager is already running in the Glade. Notify it as a normal hatch does.
    gameEventBus.emit('WORLD_FLAG_CHANGED', { flagId: LUMA_COMPANION_HATCHED_FLAG, value: true });
  }
  return true;
}
