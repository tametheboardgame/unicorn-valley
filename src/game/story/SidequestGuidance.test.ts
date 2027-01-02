import { describe, expect, it } from 'vitest';
import {
  PEBBLE_COLLECTION_QUEST_ID,
  PEBBLE_CHARACTER_ID,
  PEBBLE_DISPLAY_REWARD_ITEM_ID,
  PEBBLE_FOUNTAIN_REPAIRED_FLAG,
  PEBBLE_PIECE_ITEM_IDS,
} from '../../content/r4PebbleStory';
import { SINGING_SHELL_ITEM_ID } from '../../content/r5CrystalBrook';
import {
  TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID,
  TANSY_CHARACTER_ID,
  TANSY_MAP_QUEST_ID,
  TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID,
  TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID,
} from '../../content/r6VillageContent';
import {
  BEACH_RACE_ROUTE_READY_FLAG,
  DUNE_WIND_MARKER_DISCOVERY_ID,
  MOONLIT_BREEZE_DISCOVERY_ID,
  SKIPPER_CHARACTER_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
  STAR_KITE_ROUTE_CARD_ITEM_ID,
} from '../../content/r65StarlightBeach';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { type GameEventMap, TypedEventBus } from '../events/GameEventBus';
import { InventoryService } from '../inventory/InventoryService';
import { QuestEngine } from '../quests/QuestEngine';
import type { SaveRepository } from '../save/SaveRepository';
import { SaveService } from '../save/SaveService';
import { createDefaultSave } from '../save/createDefaultSave';
import {
  getPebbleCollectionGuidance,
  getRippleShellGuidance,
  getTansyMapGuidance,
  PEBBLE_COLLECTION_HINTS,
  RIPPLE_SHELL_HINTS,
  TANSY_MAP_HINTS,
} from './SidequestGuidance';
import { SKIPPER_WIND_LINES, talkToSkipperWind } from './SkipperWindStory';

class MemorySaveRepository implements SaveRepository {
  public value: string | null = null;
  public read(): string | null {
    return this.value;
  }
  public write(value: string): void {
    this.value = value;
  }
  public remove(): void {
    this.value = null;
  }
}

function harness() {
  const repository = new MemorySaveRepository();
  const saveService = new SaveService(repository);
  saveService.save(createDefaultSave());
  const events = new TypedEventBus<GameEventMap>();
  return {
    saveService,
    repository,
    quests: new QuestEngine(saveService, events),
    discoveries: new DiscoveryService(saveService, events),
    inventory: new InventoryService(saveService, events),
  };
}

function saved(service: SaveService) {
  const save = service.load();
  if (!save) throw new Error('Missing save');
  return save;
}

describe('playthrough sidequest repair guidance', () => {
  it('offers the next missing Pebble piece and repairs the fountain only on hand-in', () => {
    const { saveService, repository, quests, inventory } = harness();
    quests.startQuest(PEBBLE_COLLECTION_QUEST_ID);
    for (const [index, line] of [
      PEBBLE_COLLECTION_HINTS.washer,
      PEBBLE_COLLECTION_HINTS.screw,
      PEBBLE_COLLECTION_HINTS.spring,
    ].entries()) {
      expect(getPebbleCollectionGuidance(saved(saveService))).toBe(line);
      inventory.addItem(PEBBLE_PIECE_ITEM_IDS[index]);
    }
    expect(getPebbleCollectionGuidance(saved(saveService))).toBe(PEBBLE_COLLECTION_HINTS.ready);
    expect(saveService.load()?.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG]).not.toBe(true);
    quests.notifyCharacterTalked(PEBBLE_CHARACTER_ID);
    expect(new SaveService(repository).load()?.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG]).toBe(
      true,
    );
    expect(inventory.getQuantity(PEBBLE_DISPLAY_REWARD_ITEM_ID)).toBe(1);
    quests.notifyCharacterTalked(PEBBLE_CHARACTER_ID);
    expect(inventory.getQuantity(PEBBLE_DISPLAY_REWARD_ITEM_ID)).toBe(1);
    quests.destroy();
  });

  it("uses each shell's distinct pickup state, including pre-owned inventory", () => {
    const save = createDefaultSave();
    expect(getRippleShellGuidance(save)).toBe(RIPPLE_SHELL_HINTS.both);
    save.world.flags['flag:r5-brook-shell-reed-bank'] = true;
    save.inventory.itemQuantities[SINGING_SHELL_ITEM_ID] = 1;
    expect(getRippleShellGuidance(save)).toBe(RIPPLE_SHELL_HINTS.lowerPool);
    save.world.flags['flag:r5-brook-shell-reed-bank'] = false;
    save.world.flags['flag:r5-brook-shell-lower-pool'] = true;
    expect(getRippleShellGuidance(save)).toBe(RIPPLE_SHELL_HINTS.reedBank);
    save.inventory.itemQuantities[SINGING_SHELL_ITEM_ID] = 2;
    expect(getRippleShellGuidance(save)).toBe(RIPPLE_SHELL_HINTS.ready);
  });

  it('tracks the three actual Tansy discoveries in order and retains the completed map', () => {
    const { saveService, repository, quests, discoveries } = harness();
    expect(getTansyMapGuidance(saved(saveService))).toBe(TANSY_MAP_HINTS.start);
    quests.startQuest(TANSY_MAP_QUEST_ID);
    quests.notifyCharacterTalked(TANSY_CHARACTER_ID);
    for (const [id, guidance] of [
      [TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID, TANSY_MAP_HINTS.notice],
      [TANSY_BAKERY_MAP_CORNER_DISCOVERY_ID, TANSY_MAP_HINTS.bakery],
      [TANSY_SUNDIAL_MAP_CORNER_DISCOVERY_ID, TANSY_MAP_HINTS.sundial],
    ] as const) {
      expect(getTansyMapGuidance(saved(saveService))).toBe(guidance);
      discoveries.unlockDiscovery(id);
    }
    expect(getTansyMapGuidance(saved(saveService))).toBe(TANSY_MAP_HINTS.return);
    quests.notifyCharacterTalked(TANSY_CHARACTER_ID);
    expect(getTansyMapGuidance(saved(new SaveService(repository)))).toBe(TANSY_MAP_HINTS.complete);
    quests.destroy();
  });

  it('starts and finishes Skipper only through the shared resident/sketch conversation, preserving a single reward', () => {
    const { saveService, repository, quests, discoveries, inventory } = harness();
    expect(talkToSkipperWind(saveService, quests)).toBe(SKIPPER_WIND_LINES.intro);
    expect(talkToSkipperWind(saveService, quests)).toBe(SKIPPER_WIND_LINES.first);
    discoveries.unlockDiscovery(DUNE_WIND_MARKER_DISCOVERY_ID);
    expect(talkToSkipperWind(saveService, quests)).toBe(SKIPPER_WIND_LINES.second);
    discoveries.unlockDiscovery(MOONLIT_BREEZE_DISCOVERY_ID);
    expect(saveService.load()?.world.flags[BEACH_RACE_ROUTE_READY_FLAG]).not.toBe(true);
    expect(talkToSkipperWind(saveService, quests)).toBe(SKIPPER_WIND_LINES.complete);
    expect(
      new SaveService(repository).load()?.quests.byQuestId[SKIPPER_FOLLOW_THE_WIND_QUEST_ID]
        ?.status,
    ).toBe('completed');
    expect(saveService.load()?.world.flags[BEACH_RACE_ROUTE_READY_FLAG]).toBe(true);
    expect(talkToSkipperWind(saveService, quests)).toBe(SKIPPER_WIND_LINES.followup);
    expect(inventory.getQuantity(STAR_KITE_ROUTE_CARD_ITEM_ID)).toBe(1);
    expect(
      saveService.load()?.relationships.byCharacterId[SKIPPER_CHARACTER_ID]?.friendshipPoints,
    ).toBe(12);
    quests.destroy();
  });
});
