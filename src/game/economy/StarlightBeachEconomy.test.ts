import { describe, expect, it } from 'vitest';
import {
  CORAL_SHELL_STORIES_COMPLETE_FLAG,
  CORAL_SHELL_STORIES_QUEST_ID,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
  STARLIGHT_FERRY_ADVANCE_FARE,
  STARLIGHT_FERRY_ADVANCE_TICKET_ITEM_ID,
  STARLIGHT_FERRY_ADVANCE_TICKET_PURCHASED_FLAG,
  STARLIGHT_FERRY_STANDARD_FARE,
  STARLIGHT_SHELL_RIBBON_ITEM_ID,
} from '../../content/r65StarlightBeach';
import { InventoryService } from '../inventory/InventoryService';
import type { SaveRepository } from '../save/SaveRepository';
import { SaveService } from '../save/SaveService';
import { createDefaultSave } from '../save/createDefaultSave';
import { EconomyRewardService } from './EconomyRewardService';
import { ShopService } from './ShopService';
import { ShimmerEconomyService } from './ShimmerEconomyService';
import { StarlightFerryTicketService } from './StarlightFerryTicketService';

class MemorySaveRepository implements SaveRepository {
  public value: string | null = null;
  public failWrites = false;
  public read(): string | null {
    return this.value;
  }
  public write(serialisedSave: string): void {
    if (this.failWrites) throw new Error('Storage unavailable');
    this.value = serialisedSave;
  }
  public remove(): void {
    this.value = null;
  }
}

function createServices() {
  const repository = new MemorySaveRepository();
  const saveService = new SaveService(repository);
  saveService.save(createDefaultSave());
  return {
    repository,
    saveService,
    ferry: new StarlightFerryTicketService(saveService),
    rewards: new EconomyRewardService(saveService),
    economy: new ShimmerEconomyService(saveService),
    shop: new ShopService(saveService),
  };
}

describe('R6.5 Starlight Beach economy integration', () => {
  it('awards Shimmer once for each completed substantive Beach story', () => {
    const { saveService, rewards, economy } = createServices();
    const save = saveService.load();
    expect(save).not.toBeNull();
    if (!save) {
      return;
    }
    save.quests.byQuestId[CORAL_SHELL_STORIES_QUEST_ID] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2026-09-03T12:00:00.000Z',
    };
    save.quests.byQuestId[SKIPPER_FOLLOW_THE_WIND_QUEST_ID] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2026-09-03T12:05:00.000Z',
    };
    saveService.save(save);

    const first = rewards.reconcile();
    expect(first.claimed).toHaveLength(2);
    expect(first.totalAwarded).toBe(4);
    expect(economy.getBalance()).toBe(4);
    expect(rewards.reconcile().claimed).toHaveLength(0);
    expect(economy.getBalance()).toBe(4);
  });

  it('keeps the Starlight Shell Ribbon locked until Coral’s persistent story state is complete', () => {
    const { saveService, economy, shop } = createServices();
    const locked = shop
      .listStock()
      .find(({ definition }) => definition.id === STARLIGHT_SHELL_RIBBON_ITEM_ID);
    expect(locked).toMatchObject({ isUnlocked: false, price: 4 });
    expect(locked?.unlockHint).toContain('Coral');

    const save = saveService.load();
    expect(save).not.toBeNull();
    if (!save) {
      return;
    }
    save.world.flags[CORAL_SHELL_STORIES_COMPLETE_FLAG] = true;
    saveService.save(save);
    economy.earn(4);

    const unlocked = shop
      .listStock()
      .find(({ definition }) => definition.id === STARLIGHT_SHELL_RIBBON_ITEM_ID);
    expect(unlocked?.isUnlocked).toBe(true);
    expect(shop.purchase(STARLIGHT_SHELL_RIBBON_ITEM_ID).type).toBe('purchased');
    expect(saveService.load()?.inventory.ownedCosmeticIds).toContain(
      STARLIGHT_SHELL_RIBBON_ITEM_ID,
    );
  });
});

describe('Starlight Ferry advance ticket', () => {
  it('charges exactly five sparkles and persists one ticket through reload and repeat purchase', () => {
    const { repository, saveService, economy, ferry } = createServices();
    expect(STARLIGHT_FERRY_ADVANCE_FARE).toBe(5);
    expect(STARLIGHT_FERRY_STANDARD_FARE).toBe(50);
    economy.earn(12);
    expect(ferry.getStatus()).toBe('available');
    expect(ferry.purchase()).toBe('purchased');
    expect(economy.getBalance()).toBe(7);
    expect(saveService.load()?.world.flags[STARLIGHT_FERRY_ADVANCE_TICKET_PURCHASED_FLAG]).toBe(
      true,
    );
    const reloaded = new SaveService(repository);
    const inventory = new InventoryService(reloaded);
    expect(inventory.listOwnedItems()).toContainEqual({
      definition: expect.objectContaining({ id: STARLIGHT_FERRY_ADVANCE_TICKET_ITEM_ID }),
      quantity: 1,
    });
    const reloadedFerry = new StarlightFerryTicketService(reloaded);
    expect(reloadedFerry.getStatus()).toBe('already-owned');
    expect(reloadedFerry.purchase()).toBe('already-owned');
    expect(new ShimmerEconomyService(reloaded).getBalance()).toBe(7);
  });

  it('does not charge or issue a ticket when the player has too few sparkles', () => {
    const { saveService, economy, ferry } = createServices();
    economy.earn(4);
    const before = saveService.load();
    expect(ferry.purchase()).toBe('insufficient-funds');
    expect(saveService.load()).toEqual(before);
  });

  it('does not charge or grant ownership when persistence fails, and permits a safe retry', () => {
    const { repository, saveService, economy, ferry } = createServices();
    economy.earn(5);
    const before = saveService.load();
    repository.failWrites = true;
    expect(ferry.purchase()).toBe('persistence-failed');
    expect(saveService.load()).toEqual(before);
    repository.failWrites = false;
    expect(ferry.purchase()).toBe('purchased');
    expect(economy.getBalance()).toBe(0);
  });
});
