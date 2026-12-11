import { describe, expect, it } from 'vitest';
import {
  LUMA_COMPANION_HATCHED_FLAG,
  PIP_EGG_HATCH_READY_FLAG,
  PIP_STRANGE_EGG_FOUND_FLAG,
  PIP_STRANGE_EGG_QUEST_ID,
} from '../../content/r4EggArc';
import {
  CRYSTAL_GROTTO_GLOWING_FLAG,
  CRYSTAL_GROTTO_OPEN_FLAG,
  ECHO_CRYSTAL_SONG_QUEST_ID,
} from '../../content/r6CrystalBrookDepthContent';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../content/r6GladeHomeContent';
import { getQuestStepId } from '../quests/QuestEngine';
import type { SaveRepository } from '../save/SaveRepository';
import { SaveService } from '../save/SaveService';
import {
  getActivePipEggClue,
  getPipEggDialogueId,
  getPipEggStage,
  getValleyLightsEggClue,
  LUMA_COMPANION_MEMORY,
  PIP_EGG_PENDING_GROWTH_MEMORY,
  PipEggArcService,
  shouldAdvancePipEggQuestAfterConversation,
} from './PipEggArc';

import { getHollowTreeReturnClue } from './ValleyLightsProgress';

class MemorySaveRepository implements SaveRepository {
  public value: string | null = null;

  public read(): string | null {
    return this.value;
  }

  public write(serialisedSave: string): void {
    this.value = serialisedSave;
  }

  public remove(): void {
    this.value = null;
  }
}

function createEggSave(service: SaveService) {
  const save = service.createNewGame();
  return service.save({
    ...save,
    world: {
      ...save.world,
      flags: {
        ...save.world.flags,
        [PIP_STRANGE_EGG_FOUND_FLAG]: true,
      },
    },
  });
}

describe("Pip's Mysterious Trail and Strange Egg arc", () => {
  it('remembers the Grotto song found early and hatches on the next nest visit after the Nook', () => {
    const repository = new MemorySaveRepository();
    const service = new SaveService(repository);
    const save = createEggSave(service);
    const learnedSong = service.save({
      ...save,
      world: { ...save.world, flags: { ...save.world.flags, [CRYSTAL_GROTTO_GLOWING_FLAG]: true } },
    });
    const arc = new PipEggArcService(service);
    expect(arc.inspectEgg()).toBe('found');

    service.save({
      ...learnedSong,
      world: { ...learnedSong.world, uniqueDiscoveryIds: [HOLLOW_TREE_HEART_DISCOVERY_ID] },
    });
    const reloadedArc = new PipEggArcService(new SaveService(repository));
    expect(reloadedArc.inspectEgg()).toBe('hatch-ready');
    expect(reloadedArc.completeHatch()).toBe(true);
    expect(reloadedArc.inspectEgg()).toBe('hatched');
    expect(reloadedArc.completeHatch()).toBe(false);
  });

  it('uses current progress when returning to the Nook after the Sunbeam hand-off', () => {
    const service = new SaveService(new MemorySaveRepository());
    const save = createEggSave(service);
    save.collections.discoveryIds.push(HOLLOW_TREE_HEART_DISCOVERY_ID);

    expect(getHollowTreeReturnClue(save)).toContain('Pip is waiting');
    save.world.flags[CRYSTAL_GROTTO_OPEN_FLAG] = true;
    expect(getHollowTreeReturnClue(save)).toContain('open Crystal Grotto arch');
    save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = true;
    expect(getHollowTreeReturnClue(save)).toContain('check the egg');
    save.world.flags[LUMA_COMPANION_HATCHED_FLAG] = true;
    expect(getHollowTreeReturnClue(save)).toContain('Fern');
  });

  it('maps each trail step to one visible physical clue and then stops at return-to-Pip', () => {
    for (let index = 1; index <= 4; index += 1) {
      const clue = getActivePipEggClue({
        status: 'active',
        currentStepId: getQuestStepId(PIP_STRANGE_EGG_QUEST_ID, index),
        completedAt: null,
      });
      expect(clue).not.toBeNull();
    }

    expect(
      getActivePipEggClue({
        status: 'active',
        currentStepId: getQuestStepId(PIP_STRANGE_EGG_QUEST_ID, 5),
        completedAt: null,
      }),
    ).toBeNull();
  });

  it('gives Pip clue-specific guidance throughout the trail', () => {
    const expected = [
      'dialogue:pip-strange-egg-feather',
      'dialogue:pip-strange-egg-moss',
      'dialogue:pip-strange-egg-tracks',
      'dialogue:pip-strange-egg-egg',
      'dialogue:pip-strange-egg-return',
    ] as const;

    expected.forEach((dialogueId, offset) => {
      expect(
        getPipEggDialogueId(null, {
          status: 'active',
          currentStepId: getQuestStepId(PIP_STRANGE_EGG_QUEST_ID, offset + 1),
          completedAt: null,
        }),
      ).toBe(dialogueId);
    });
  });

  it('points to the next light when a returning player already found the Nook light', () => {
    const saveService = new SaveService(new MemorySaveRepository());
    createEggSave(saveService);
    const save = saveService.load();
    if (!save) throw new Error('Expected the egg save.');
    const progress = {
      status: 'completed' as const,
      currentStepId: null,
      completedAt: '2026-09-15T10:00:00.000Z',
    };
    expect(getPipEggDialogueId(save, progress)).toBe('dialogue:pip-strange-egg-found');
    save.world.uniqueDiscoveryIds.push(HOLLOW_TREE_HEART_DISCOVERY_ID);
    expect(getPipEggDialogueId(save, progress)).toBe('dialogue:pip-nook-light-found');
  });

  it('advances talk-to-Pip quest steps only after the intro and return conversations', () => {
    const progressAt = (index: number) => ({
      status: 'active' as const,
      currentStepId: getQuestStepId(PIP_STRANGE_EGG_QUEST_ID, index),
      completedAt: null,
    });

    expect(shouldAdvancePipEggQuestAfterConversation(progressAt(0))).toBe(true);
    expect(shouldAdvancePipEggQuestAfterConversation(progressAt(1))).toBe(false);
    expect(shouldAdvancePipEggQuestAfterConversation(progressAt(4))).toBe(false);
    expect(shouldAdvancePipEggQuestAfterConversation(progressAt(5))).toBe(true);
    expect(
      shouldAdvancePipEggQuestAfterConversation({
        status: 'completed',
        currentStepId: null,
        completedAt: '2026-09-15T10:00:00.000Z',
      }),
    ).toBe(false);
  });

  it('gives only the current story cue, including when an old save has an earlier prompt queued', () => {
    const service = new SaveService(new MemorySaveRepository());
    const save = createEggSave(service);
    save.collections.memoryIds.push(PIP_EGG_PENDING_GROWTH_MEMORY);
    service.save(save);
    const arc = new PipEggArcService(service);
    expect(arc.inspectEgg()).toBe('found');
    expect(getValleyLightsEggClue(service.load())).toContain('carved spirals');

    save.world.uniqueDiscoveryIds.push(HOLLOW_TREE_HEART_DISCOVERY_ID);
    service.save(save);
    expect(arc.inspectEgg()).toBe('warm');
    expect(getValleyLightsEggClue(service.load())).toContain('Find Echo');

    save.quests.byQuestId[ECHO_CRYSTAL_SONG_QUEST_ID] = {
      status: 'active',
      currentStepId: getQuestStepId(ECHO_CRYSTAL_SONG_QUEST_ID, 1),
      completedAt: null,
    };
    service.save(save);
    expect(arc.inspectEgg()).toBe('glowing');
    expect(getValleyLightsEggClue(service.load())).toContain('first Crystalarium offering');

    save.world.flags[CRYSTAL_GROTTO_OPEN_FLAG] = true;
    service.save(save);
    expect(getValleyLightsEggClue(service.load())).toContain('crystals inside');
    expect(arc.inspectEgg()).toBe('glowing');

    save.world.flags[CRYSTAL_GROTTO_GLOWING_FLAG] = true;
    service.save(save);
    expect(getPipEggStage(service.load())).toBe('cracking');
    expect(arc.inspectEgg()).toBe('hatch-ready');
    expect(service.load()?.collections.memoryIds).not.toContain(PIP_EGG_PENDING_GROWTH_MEMORY);
    expect(arc.completeHatch()).toBe(true);
    expect(service.load()?.collections.memoryIds).toContain(LUMA_COMPANION_MEMORY);
  });

  it('keeps a legacy hatch-ready save playable without replaying story milestones', () => {
    const service = new SaveService(new MemorySaveRepository());
    const save = createEggSave(service);
    save.world.flags[PIP_EGG_HATCH_READY_FLAG] = true;
    service.save(save);
    const arc = new PipEggArcService(service);
    expect(arc.inspectEgg()).toBe('hatch-ready');
    expect(arc.completeHatch()).toBe(true);
    expect(arc.getStage()).toBe('hatched');
  });
});
