import { describe, expect, it } from 'vitest';
import type { QuestId } from '../../content/contentTypes';
import {
  TANSY_MAP_HUNT_ACTIVE_FLAG,
  TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID,
} from '../../content/r6VillageContent';
import { questRegistry, itemRegistry } from '../../content/registries';
import { createDefaultSave } from '../save/createDefaultSave';
import type { SaveGame } from '../save/saveSchema';
import {
  PEBBLE_COLLECTION_HINTS,
  RIPPLE_SHELL_HINTS,
  TANSY_MAP_HINTS,
} from '../story/SidequestGuidance';
import { SKIPPER_WIND_LINES } from '../story/SkipperWindStory';
import {
  getValleyLightsProgress,
  VALLEY_LIGHTS_FINISHED_FLAG,
} from '../story/ValleyLightsProgress';
import { getNoFinishLineHint } from '../story/ExistingValleyQuestPackService';
import { getNovaRaceClue } from '../racing/RaceProgression';
import { groupBagItems } from '../inventory/BagInventoryModel';
import { buildQuestTracker, getActiveQuestItemIds, getQuestItemPurpose } from './QuestTrackerModel';
import { getQuestStepId } from './QuestEngine';

function active(save: SaveGame, id: QuestId, index: number): void {
  save.quests.byQuestId[id] = {
    status: 'active',
    currentStepId: getQuestStepId(id, index),
    completedAt: null,
  };
}

describe('PT54 quest tracker projection', () => {
  it('only exposes main story and started quests, separately celebrates saved completions; never mutates save', () => {
    const save = createDefaultSave();
    expect(buildQuestTracker(save)).toHaveLength(1);
    expect(buildQuestTracker(save)[0]).toMatchObject({
      id: 'story:valley-lights',
      status: 'active',
      hint: getValleyLightsProgress(save).hint,
    });
    active(save, 'quest:engine-demo', 0);
    save.quests.byQuestId['quest:willows-moonflowers'] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2027-01-02',
    };
    save.world.flags[VALLEY_LIGHTS_FINISHED_FLAG] = true;
    const before = JSON.stringify(save);
    const entries = buildQuestTracker(save);
    expect(entries.map((e) => e.id)).toEqual(['story:valley-lights', 'quest:willows-moonflowers']);
    expect(entries.every((e) => e.status === 'completed')).toBe(true);
    expect(JSON.stringify(save)).toBe(before);
  });

  it('uses real player action counts not reward/flag steps, and shows the next missing piece', () => {
    const save = createDefaultSave();
    active(save, 'quest:pebble-curious-pieces', 0);
    save.inventory.itemQuantities['item:pebble-moon-glass-washer'] = 1;
    const pebble = buildQuestTracker(save).find((e) => e.id === 'quest:pebble-curious-pieces');
    expect(pebble).toMatchObject({
      objective: 'Find Star-headed Screw',
      hint: PEBBLE_COLLECTION_HINTS.screw,
      location: 'Sunbeam Village, east of Bluebell Cottage',
      progress: '0 of 2 tasks complete · 1 of 3 collected',
    });
    active(save, 'quest:pebble-curious-pieces', 1);
    save.inventory.itemQuantities['item:pebble-rainbow-spring'] = 1;
    save.inventory.itemQuantities['item:pebble-star-headed-screw'] = 1;
    expect(
      buildQuestTracker(save).find((e) => e.id === 'quest:pebble-curious-pieces'),
    ).toMatchObject({
      objective: 'Talk to Pebble',
      hint: PEBBLE_COLLECTION_HINTS.ready,
      progress: '1 of 2 tasks complete',
    });
  });

  it('follows canonical integrated Ripple, Tansy, Skipper, Nova/Clover, and Valley Lights guidance', () => {
    const save = createDefaultSave();
    active(save, 'quest:ripple-brook-song', 1);
    save.inventory.itemQuantities['item:brook-singing-shell'] = 1;
    save.world.flags['flag:r5-brook-shell-reed-bank'] = true;
    active(save, 'quest:tansy-lost-map-corners', 3);
    save.world.flags[TANSY_MAP_HUNT_ACTIVE_FLAG] = true;
    save.collections.discoveryIds.push(TANSY_NOTICE_MAP_CORNER_DISCOVERY_ID);
    active(save, 'quest:skipper-follow-the-wind', 3);
    save.collections.discoveryIds.push('discovery:beach-dune-wind-marker');
    active(save, 'quest:nova-first-race', 1);
    active(save, 'quest:nova-race-with-no-finish-line', 3);
    const entries = buildQuestTracker(save);
    const get = (id: string) => entries.find((entry) => entry.id === id);
    expect(get('quest:ripple-brook-song')?.hint).toBe(RIPPLE_SHELL_HINTS.lowerPool);
    expect(get('quest:tansy-lost-map-corners')?.hint).toBe(TANSY_MAP_HINTS.bakery);
    expect(get('quest:skipper-follow-the-wind')?.hint).toBe(SKIPPER_WIND_LINES.second);
    expect(get('quest:nova-first-race')?.hint).toBe(getNovaRaceClue(save));
    expect(get('quest:nova-race-with-no-finish-line')?.hint).toBe(
      getNoFinishLineHint(save.quests.byQuestId['quest:nova-race-with-no-finish-line']),
    );
    expect(get('story:valley-lights')?.hint).toBe(getValleyLightsProgress(save).hint);
  });

  it('projects every live registered quest and every actionable step with a real objective, region and hint', () => {
    const technical = new Set(['quest:engine-demo', 'quest:first-sparkle']);
    for (const quest of questRegistry.values()) {
      if (technical.has(quest.id)) continue;
      for (const [index, step] of quest.steps.entries()) {
        if (
          ![
            'talk-to-character',
            'collect-item',
            'collect-items',
            'unlock-discovery',
            'finish-race',
          ].includes(step.type)
        )
          continue;
        const save = createDefaultSave();
        active(save, quest.id, index);
        const entry = buildQuestTracker(save).find((e) => e.id === quest.id);
        expect(entry, quest.id).toBeDefined();
        expect(entry?.objective, quest.id).not.toBe('Continue this adventure');
        expect(entry?.location, quest.id).not.toBe('Quest area');
        expect(entry?.hint, quest.id).toBeTruthy();
        expect(entry?.progress, quest.id).toContain('tasks complete');
      }
    }
  });

  it('uses the actual persisted current step if a legacy clue mirror is absent', () => {
    const save = createDefaultSave();
    active(save, 'quest:tansy-lost-map-corners', 4);
    active(save, 'quest:skipper-follow-the-wind', 4);
    active(save, 'quest:pebble-curious-pieces', 1);
    const entries = buildQuestTracker(save);
    expect(entries.find((entry) => entry.id === 'quest:tansy-lost-map-corners')?.hint).toBe(
      TANSY_MAP_HINTS.sundial,
    );
    expect(entries.find((entry) => entry.id === 'quest:skipper-follow-the-wind')?.hint).toBe(
      SKIPPER_WIND_LINES.return,
    );
    expect(entries.find((entry) => entry.id === 'quest:pebble-curious-pieces')?.hint).toContain(
      'Return to Pebble',
    );
  });

  it('does not mark obsolete step identifiers completed', () => {
    const save = createDefaultSave();
    active(save, 'quest:ripple-brook-song', 99);
    expect(buildQuestTracker(save).find((e) => e.id === 'quest:ripple-brook-song')).toMatchObject({
      status: 'active',
      progress: 'Progress waiting to update',
    });
  });

  it('classifies active quest collectables in one pocket and preserves unidentified future or completed items', () => {
    const save = createDefaultSave(),
      shell = itemRegistry.get('item:brook-singing-shell'),
      coral = itemRegistry.get('item:starlight-shell-sunrise-spiral');
    expect(getQuestItemPurpose(save, shell)).toBeNull();
    expect(getQuestItemPurpose(save, itemRegistry.get('item:pebble-moon-glass-washer'))).toBe(
      'Keep safe for a future adventure.',
    );
    active(save, 'quest:ripple-brook-song', 1);
    active(save, 'quest:coral-shells-with-stories', 2);
    const groups = groupBagItems(
      [
        { definition: shell, quantity: 2 },
        { definition: coral, quantity: 1 },
      ],
      getActiveQuestItemIds(save),
    );
    expect(groups.quest).toHaveLength(2);
    expect(groups.keepsakes).toHaveLength(0);
    expect(getQuestItemPurpose(save, shell)).toContain('Ripple');
    expect(getQuestItemPurpose(save, coral)).toContain('Coral');
    save.quests.byQuestId['quest:ripple-brook-song'] = {
      status: 'completed',
      currentStepId: null,
      completedAt: '2027-01-02',
    };
    expect(getActiveQuestItemIds(save).has(shell.id)).toBe(false);
    expect(getQuestItemPurpose(save, shell)).toContain('Ripple');
    expect(getQuestItemPurpose(save, shell)).toContain('(completed)');
    expect(
      groupBagItems([{ definition: shell, quantity: 2 }], getActiveQuestItemIds(save)).keepsakes,
    ).toHaveLength(1);
  });
});
