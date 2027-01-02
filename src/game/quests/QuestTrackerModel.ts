import type {
  CharacterId,
  ItemDefinition,
  ItemId,
  QuestDefinition,
  QuestStep,
} from '../../content/contentTypes';
import {
  characterRegistry,
  discoveryRegistry,
  itemRegistry,
  questRegistry,
} from '../../content/registries';
import { critters } from '../../content/valleyCritters';
import { CORAL_STORY_SHELL_ITEM_IDS } from '../../content/r65StarlightBeach';
import { getNovaRaceClue } from '../racing/RaceProgression';
import type { QuestProgress, SaveGame } from '../save/saveSchema';
import { getNoFinishLineHint } from '../story/ExistingValleyQuestPackService';
import { getHollowTreeClue } from '../story/PipEggArc';
import {
  getPebbleCollectionGuidance,
  getRippleShellGuidance,
  PEBBLE_COLLECTION_HINTS,
  TANSY_MAP_HINTS,
} from '../story/SidequestGuidance';
import { SKIPPER_WIND_LINES } from '../story/SkipperWindStory';
import {
  getFernNextHint,
  getShoreClue,
  getValleyLightsProgress,
} from '../story/ValleyLightsProgress';
import {
  resolveMarigoldPresence,
  resolveNovaPresence,
  resolvePipPresence,
} from '../world/CoreNpcPresenceService';
import { critterStage } from './CritterQuest';
import { getQuestStepId } from './QuestEngine';

export interface QuestTrackerEntry {
  id: string;
  title: string;
  kind: 'main-story' | 'quest';
  status: 'active' | 'completed';
  objective: string;
  location: string;
  hint: string;
  progress: string;
}

const TECHNICAL = new Set(['quest:first-sparkle', 'quest:engine-demo']);
// Region only, not a duplicate itinerary. Exact action and progress are derived
// from the registered current step; explicit overrides use the world owner's clues.
const AREA: Readonly<Record<string, string>> = {
  'quest:pips-strange-egg': 'Moonflower Glade',
  'quest:willows-moonflowers': 'Sunbeam Village / Moonflower Glade',
  'quest:willow-moonflowers-after-dark': 'Moonflower Glade / Sunbeam Village',
  'quest:pip-hollow-tree-whispers': 'Moonflower Glade / Hollow Tree Nook',
  'quest:maple-wobbly-cake-plan': 'Sunbeam Village / Bakery',
  'quest:marigold-picnic': 'Sunbeam Village / Picnic Hill',
  'quest:maple-perfect-picnic-spot': 'Picnic Hill, Rainbow Meadow',
  'quest:tansy-lost-map-corners': 'Sunbeam Village / Rainbow Meadow',
  'quest:pebble-curious-pieces': 'Moonflower Glade / Sunbeam Village / Rainbow Meadow',
  'quest:pebble-stone-that-doesnt-match': 'Crystal Brook / Sunbeam Village',
  'quest:juniper-butterfly-count': 'Rainbow Meadow',
  'quest:breeze-windmill-view': 'Rainbow Meadow / Windmill Lookout',
  'quest:nova-first-race': 'Rainbow Meadow / Rainbow Run Race Hub',
  'quest:nova-race-with-no-finish-line': 'Rainbow Meadow / Rainbow Run Race Hub',
  'quest:ripple-brook-song': 'Crystal Brook',
  'quest:echo-crystal-song': 'Crystal Brook / Crystal Grotto',
  'quest:fern-fireflies-know-the-way': 'Whispering Woods / Firefly Grove',
  'quest:woods-tiny-tracks': 'Whispering Woods',
  'quest:coral-shells-with-stories': 'Shell Cove, Starlight Beach',
  'quest:skipper-follow-the-wind': 'Star Dunes / Moonlit Point, Starlight Beach',
  'quest:lumi-coral-light-found-sea': 'Starlight Beach / Whispering Woods',
};

function areaTitle(area: string): string {
  return (
    (
      {
        'moonflower-glade': 'Moonflower Glade',
        'sunbeam-village': 'Sunbeam Village',
        'moonflower-cottage': 'Moonflower Cottage',
        'picnic-hill': 'Picnic Hill, Rainbow Meadow',
        'rainbow-run-hub': 'Rainbow Run Race Hub',
      } as Record<string, string>
    )[area] ?? area
  );
}

function personLocation(save: SaveGame, characterId: CharacterId): string | null {
  if (characterId === 'character:pip') return areaTitle(resolvePipPresence(save).area);
  if (characterId === 'character:nova') return areaTitle(resolveNovaPresence(save, null).area);
  if (characterId === 'character:marigold') return areaTitle(resolveMarigoldPresence(save).area);
  return (
    (
      {
        'character:willow': 'Willow’s garden, Sunbeam Village',
        'character:pebble': 'Sunbeam Fountain, Sunbeam Village',
        'character:ripple': 'Ripple’s overlook, Crystal Brook',
        'character:tansy': 'Village square by day / Rainbow Meadow in the evening',
        'character:maple': 'Sunbeam Village (near the Bakery)',
        'character:coral': 'Shell Cove, Starlight Beach',
        'character:skipper': 'Star Dunes, Starlight Beach',
        'character:lumi': 'Starwell, Whispering Woods',
      } as Record<string, string>
    )[characterId] ?? null
  );
}

function actionable(step: QuestStep): boolean {
  return (
    step.type === 'talk-to-character' ||
    step.type === 'collect-item' ||
    step.type === 'collect-items' ||
    step.type === 'unlock-discovery' ||
    step.type === 'finish-race'
  );
}

function owned(save: SaveGame, id: ItemId): number {
  return Math.max(0, save.inventory.itemQuantities[id] ?? 0);
}

function stepObjective(step: QuestStep, save: SaveGame): { objective: string; progress?: string } {
  switch (step.type) {
    case 'talk-to-character':
      return {
        objective: `Talk to ${characterRegistry.get(step.characterId).name}`,
      };
    case 'collect-item':
      return {
        objective: `Collect ${step.quantity} × ${itemRegistry.get(step.itemId).name}`,
        progress: `${Math.min(owned(save, step.itemId), step.quantity)} of ${step.quantity} collected`,
      };
    case 'collect-items': {
      const missing = step.itemIds.filter((id) => !owned(save, id));
      return {
        objective: missing.length
          ? `Find ${itemRegistry.get(missing[0]).name}`
          : 'Bring your finds back',
        progress: `${step.itemIds.length - missing.length} of ${step.itemIds.length} collected`,
      };
    }
    case 'unlock-discovery':
      return {
        objective: `Find ${discoveryRegistry.get(step.discoveryId).name}`,
      };
    case 'finish-race':
      return { objective: step.label };
    default:
      return { objective: 'Continue your adventure' };
  }
}

function canonicalHint(
  quest: QuestDefinition,
  p: QuestProgress,
  step: QuestStep,
  index: number,
  save: SaveGame,
): string {
  switch (quest.id) {
    case 'quest:nova-first-race':
      return getNovaRaceClue(save);
    case 'quest:nova-race-with-no-finish-line':
      return getNoFinishLineHint(p);
    case 'quest:pebble-curious-pieces': {
      const hint = getPebbleCollectionGuidance(save);
      // A recovered legacy save may retain the return step but be missing a
      // former inventory mirror. Point at its actual saved action, not a past clue.
      return step.type === 'talk-to-character' && hint !== PEBBLE_COLLECTION_HINTS.ready
        ? 'Return to Pebble by Sunbeam Fountain and finish the conversation.'
        : hint;
    }
    case 'quest:ripple-brook-song':
      return step.type === 'talk-to-character' && index === 2
        ? 'Bring both Singing Shells to Ripple by the overlook in Crystal Brook.'
        : getRippleShellGuidance(save);
    case 'quest:tansy-lost-map-corners':
      // Use the same authored clue copy as Tansy; saved current step is the
      // authority even if an imported save lost an old flag/discovery mirror.
      return index === 2
        ? TANSY_MAP_HINTS.notice
        : index === 3
          ? TANSY_MAP_HINTS.bakery
          : index === 4
            ? TANSY_MAP_HINTS.sundial
            : index === 5
              ? TANSY_MAP_HINTS.return
              : TANSY_MAP_HINTS.start;
    case 'quest:skipper-follow-the-wind':
      return index === 2
        ? SKIPPER_WIND_LINES.first
        : index === 3
          ? SKIPPER_WIND_LINES.second
          : index === 4
            ? SKIPPER_WIND_LINES.return
            : SKIPPER_WIND_LINES.intro;
    case 'quest:pip-hollow-tree-whispers':
      return getHollowTreeClue(save);
    case 'quest:fern-fireflies-know-the-way':
      return getFernNextHint(save);
    case 'quest:lumi-coral-light-found-sea':
      return getShoreClue(save);
    case 'quest:pips-strange-egg':
      if (index === 0 || index === 5)
        return 'Finish the conversation with Pip to advance the trail.';
      break;
    case 'quest:willows-moonflowers':
      if (step.type === 'collect-item')
        return 'Look for three glowing crescent Moonflower seeds in Moonflower Field, then take them to Willow.';
      if (index === 2) return 'Bring the three Moonflower seeds to Willow to plant the garden.';
      break;
    case 'quest:maple-wobbly-cake-plan':
      if (index === 1)
        return 'Go inside the Bakery and use the cake table to make Maple’s Wobbly Cake.';
      if (index === 4) return 'Tell Maple about the cake to finish the story.';
      break;
    case 'quest:marigold-picnic':
      return 'Speak to Marigold about the picnic and choose a theme.';
    case 'quest:breeze-windmill-view':
      if (index === 2) return 'Ring the gold bell beside the windmill to open the Lookout.';
      if (index === 4) return 'Enter Windmill Lookout and inspect the sky glint.';
      break;
    case 'quest:echo-crystal-song':
      // Guidance about the offering deliberately follows the live interaction
      // rather than pinning it to the outdoor play-point due to planned relocation.
      if (
        step.type === 'unlock-discovery' &&
        step.discoveryId === 'discovery:crystalarium-opening-resonance'
      )
        return 'Speak with Echo and make your first Crystalarium offering to progress.';
      if (index === 3) return 'Tap crystal 1, the broad blue crystal by the Grotto pool.';
      if (index === 4) return 'Tap crystal 2, the tall aqua crystal.';
      if (index === 5) return 'Tap crystal 3, the little lavender crystal.';
      break;
    case 'quest:coral-shells-with-stories':
      if (index === 2) {
        const missing = CORAL_STORY_SHELL_ITEM_IDS.filter((id) => !owned(save, id));
        return missing.length
          ? `Find ${itemRegistry.get(missing[0]).name} along Starlight Beach; then arrange the three shells at Coral’s circle in Shell Cove.`
          : 'You have the three shells. Arrange them at the shell story circle in Shell Cove.';
      }
      if (index === 3) return 'Talk to Coral at Shell Cove to finish the shell story.';
      break;
    case 'quest:pebble-stone-that-doesnt-match':
      if (index === 2) return 'Inspect the stone rubbing in the Story House.';
      if (index === 3) return 'Match the curling marks at Crystal Brook’s Reflection Pool.';
      break;
  }
  const critter = critters.find((c) => c.quest === quest.id);
  if (critter) {
    const stage = critterStage(critter, p);
    if (stage === 'searching' || stage === 'following') return critter[stage];
  }
  if (step.type === 'unlock-discovery') {
    const discovery = discoveryRegistry.get(step.discoveryId);
    return discovery.undiscoveredHint ?? discovery.description;
  }
  if (step.type === 'collect-item')
    return (
      itemRegistry.get(step.itemId).description ??
      'Look around the quest area for the missing item.'
    );
  if (step.type === 'talk-to-character')
    return `Visit ${characterRegistry.get(step.characterId).name} and finish the conversation.`;
  if (step.type === 'finish-race') return step.label;
  return 'Keep exploring this area to finish the current task.';
}

function mainStory(save: SaveGame): QuestTrackerEntry {
  const state = getValleyLightsProgress(save);
  const complete = state.chapter === 5;
  const locations = [
    'Moonflower Glade',
    'Moonflower Glade / Hollow Tree Nook',
    'Crystal Brook / Crystal Grotto / Cottage',
    'Whispering Woods / Firefly Grove',
    'Starlight Beach / Whispering Woods / Cottage',
    'Moonflower Cottage',
  ] as const;
  return {
    id: 'story:valley-lights',
    title: 'The Valley Lights',
    kind: 'main-story',
    status: complete ? 'completed' : 'active',
    objective: complete ? 'The lantern is home' : `Main story · chapter ${state.chapter + 1}`,
    location: state.homeReady ? 'Moonflower Cottage' : locations[Math.min(state.chapter, 5)],
    hint: state.hint,
    progress: `${state.chapter} of 5 chapters complete`,
  };
}

/** Read-only projection of one saved quest ledger; no hint unlocks, rewards or
 * extra progress flags. Unstarted stories stay hidden (apart from the main story). */
export function buildQuestTracker(save: SaveGame): readonly QuestTrackerEntry[] {
  const entries: QuestTrackerEntry[] = [mainStory(save)];
  for (const quest of questRegistry.values()) {
    if (TECHNICAL.has(quest.id)) continue;
    const p = save.quests.byQuestId[quest.id];
    if (!p || p.status === 'not-started') continue;
    const critter = critters.find((c) => c.quest === quest.id);
    const region = critter?.area ?? AREA[quest.id] ?? 'Quest area';
    const total = quest.steps.filter(actionable).length;
    if (p.status === 'completed') {
      entries.push({
        id: quest.id,
        title: quest.name,
        kind: 'quest',
        status: 'completed',
        objective: 'Finished!',
        location: region,
        hint: 'This adventure is complete. Your progress is remembered.',
        progress: `${total} of ${total} tasks complete`,
      });
      continue;
    }
    const index = quest.steps.findIndex((_, i) => getQuestStepId(quest.id, i) === p.currentStepId);
    // Do not claim a future step occurred just because an old save contains an obsolete identifier.
    if (index < 0 || !actionable(quest.steps[index])) {
      entries.push({
        id: quest.id,
        title: quest.name,
        kind: 'quest',
        status: 'active',
        objective: 'Continue this adventure',
        location: region,
        hint: 'The next task has not been recorded yet. Revisit the quest area.',
        progress: 'Progress waiting to update',
      });
      continue;
    }
    const step = quest.steps[index];
    const previous = quest.steps.slice(0, index).filter(actionable).length;
    let { objective, progress } = stepObjective(step, save);
    let location =
      step.type === 'talk-to-character'
        ? (personLocation(save, step.characterId) ?? region)
        : region;
    if (quest.id === 'quest:coral-shells-with-stories' && index === 2) {
      const found = CORAL_STORY_SHELL_ITEM_IDS.filter((id) => owned(save, id) > 0).length;
      objective =
        found < 3 ? 'Collect the three Starlight Shells' : 'Arrange the shell story circle';
      progress = `${found} of 3 shells collected`;
    }
    if (quest.id === 'quest:tansy-lost-map-corners' && index >= 2 && index <= 5)
      progress = `${Math.min(3, index - 2)} of 3 corners found`;
    if (quest.id === 'quest:skipper-follow-the-wind' && index >= 2 && index <= 4)
      progress = `${index - 2} of 2 wind clues found`;
    if (quest.id === 'quest:pebble-curious-pieces' && index === 0) {
      const first =
        step.type === 'collect-items' ? step.itemIds.find((id) => !owned(save, id)) : null;
      location =
        first === 'item:pebble-moon-glass-washer'
          ? 'Moonflower Glade'
          : first === 'item:pebble-star-headed-screw'
            ? 'Sunbeam Village, east of Bluebell Cottage'
            : first === 'item:pebble-rainbow-spring'
              ? 'Picnic Hill, Rainbow Meadow'
              : 'Sunbeam Fountain';
    }
    entries.push({
      id: quest.id,
      title: quest.name,
      kind: 'quest',
      status: 'active',
      objective,
      location,
      hint: canonicalHint(quest, p, step, index, save),
      progress: [`${previous} of ${total} tasks complete`, progress].filter(Boolean).join(' · '),
    });
  }
  return entries;
}

function questUsesItem(quest: QuestDefinition, id: ItemId): boolean {
  if (
    quest.id === 'quest:coral-shells-with-stories' &&
    CORAL_STORY_SHELL_ITEM_IDS.some((shell) => shell === id)
  )
    return true;
  return quest.steps.some((step) =>
    step.type === 'collect-item' || step.type === 'consume-item'
      ? step.itemId === id
      : (step.type === 'collect-items' || step.type === 'consume-items') &&
        step.itemIds.includes(id),
  );
}

export function getActiveQuestItemIds(save: SaveGame): ReadonlySet<ItemId> {
  const active = questRegistry
    .values()
    .filter((q) => !TECHNICAL.has(q.id) && save.quests.byQuestId[q.id]?.status === 'active');
  return new Set(
    itemRegistry
      .values()
      .filter((item) => active.some((q) => questUsesItem(q, item.id)))
      .map((item) => item.id),
  );
}

export function getQuestItemPurpose(save: SaveGame, item: ItemDefinition): string | null {
  const used = questRegistry
    .values()
    .filter((q) => !TECHNICAL.has(q.id) && questUsesItem(q, item.id));
  const active = used.filter((q) => save.quests.byQuestId[q.id]?.status === 'active');
  if (active.length)
    return `For: ${active.map((q) => q.name).join(' / ')}. Keep safe until the quest is finished.`;
  const completed = used.filter((q) => save.quests.byQuestId[q.id]?.status === 'completed');
  if (completed.length)
    return `Keepsake from: ${completed.map((q) => q.name).join(' / ')} (completed).`;
  if (item.questCritical || item.category === 'quest') return 'Keep safe for a future adventure.';
  return null;
}
