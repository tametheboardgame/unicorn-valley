import { critters } from '../../content/valleyCritters';
import { critterStage } from '../quests/CritterQuest';
import type { DiscoveryDefinition } from '../../content/contentTypes';
import { NOVA_FIRST_RACE_QUEST_ID } from '../../content/r3Quests';
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { R5_CRYSTAL_BROOK_DISCOVERIES } from '../../content/r5CrystalBrook';
import { R5_CRYSTAL_BROOK_STORY_DISCOVERIES } from '../../content/r5CrystalBrookStory';
import { R5_FIREFLY_LANTERN_DISCOVERIES } from '../../content/r5FireflyLantern';
import { R5_LUMI_DISCOVERIES } from '../../content/r5LumiWoodsStory';
import { R5_WHISPERING_WOODS_DISCOVERIES } from '../../content/r5WhisperingWoods';
import { R6_CRYSTAL_BROOK_DEPTH_DISCOVERIES } from '../../content/r6CrystalBrookDepthContent';
import { R6_GLADE_HOME_DISCOVERIES } from '../../content/r6GladeHomeContent';
import { R6_MEADOW_RUN_DISCOVERIES } from '../../content/r6MeadowRunContent';
import { R6_VILLAGE_DISCOVERIES } from '../../content/r6VillageContent';
import { R6_WHISPERING_WOODS_DEPTH_DISCOVERIES } from '../../content/r6WhisperingWoodsDepthContent';
import { R65_CROSS_REGION_FOLLOW_UP_DISCOVERIES } from '../../content/r65CrossRegionFollowUp';
import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_TROPHY_ITEM_ID,
  RAINBOW_CUP_COMPLETE_FLAG,
  RAINBOW_CUP_PENNANT_ITEM_ID,
  MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID,
  PETAL_PARADE_RIBBONS_DISCOVERY_ID,
  SHORELINE_SURGE_RIBBONS_DISCOVERY_ID,
} from '../../content/r65RaceExpansion';
import {
  BAKERY_OUTCOMES,
  BEACHCOMBING_OUTCOMES,
  CORAL_BEACHCOMBING_ACTIVITY_ID,
  MAPLE_BAKING_ACTIVITY_ID,
} from '../../content/r65RepeatableActivities';
import { R65_STARLIGHT_BEACH_DISCOVERIES } from '../../content/r65StarlightBeach';
import {
  FIREFLY_LANTERN_ACTIVITY_ID,
  FIREFLY_LANTERN_ENDLESS_ACTIVITY_ID,
  FIREFLY_LANTERN_MULTICOLOUR_ACTIVITY_ID,
} from '../activities/FireflyLanternActivity';
import {
  canBoardGrandFinalExpress,
  getGrandFinalQualification,
} from '../racing/GrandFinalProgression';
import {
  getBeachCupUnlockState,
  getRiderTrailKey,
  getRiderTrailUnlockState,
  RACE_HUB_CUPS,
  type RaceHubCup,
} from '../racing/RaceHubCups';
import { getNovaRaceClue } from '../racing/RaceProgression';
import {
  getRainbowCupEventStates,
  VALLEY_RACING_PENNANT_EVENTS,
  hasFinishedRegularRace,
} from '../racing/RainbowCup';
import { getCupRaceBestPlace, getCupTrailBestScore, trailPlace } from '../racing/RainbowCupPoints';
import { RIDER_TRAILS } from '../racing/RiderTrialRun';
import { getNovaFirstRacePhase, NOVA_FIRST_RACE_WON_FLAG } from '../story/NovaFirstRaceStory';
import type { SaveGame } from '../save/saveSchema';
import { getValleyLightsProgress } from '../story/ValleyLightsProgress';

export const WONDERBOOK_PROGRESS_ENTRIES_PER_PAGE = 2;

export interface WonderbookRegionEntry {
  id: string;
  name: string;
  hiddenName: string;
  icon: string;
  description: string;
  hint: string;
  revealed: boolean;
  discoveredCount: number;
  collectionLine?: string;
}

export interface WonderbookRaceEntry {
  id: string;
  name: string;
  icon: string;
  cup: RaceHubCup | 'grand-final';
  groupTitle: string;
  finished: boolean;
  /** A Cup event that counts towards the Grand Final; never a Just Games result. */
  qualifies: boolean;
  unlocked: boolean;
  ribbonCount: number;
  badge: string;
  progressText: string;
  hint: string;
}

export interface WonderbookGoalEntry {
  id: string;
  name: string;
  icon: string;
  description: string;
  current: number;
  target: number;
  complete: boolean;
  progressText: string;
  hint: string;
}

export interface WonderbookProgressSpread<T> {
  index: number;
  leftPageNumber: number;
  rightPageNumber: number;
  left: readonly T[];
  right: readonly T[];
}

interface RegionDefinition {
  id: string;
  name: string;
  hiddenName: string;
  icon: string;
  description: string;
  hint: string;
  discoveryIds: readonly string[];
  alwaysRevealed?: boolean;
  collectionLine?: (save: SaveGame) => string | undefined;
}

function discoveryIds(definitions: readonly DiscoveryDefinition[]): readonly string[] {
  return definitions.map(({ id }) => id);
}

function uniqueIds(...groups: readonly (readonly string[])[]): readonly string[] {
  return [...new Set(groups.flat())];
}

function boundedRecord(save: SaveGame, recordId: string, maximum: number): number {
  const value = save.activities.miniGameRecords[recordId] ?? 0;
  return Math.max(0, Math.min(maximum, Math.floor(value)));
}

function hasPlayedFireflyLantern(save: SaveGame): boolean {
  return [
    FIREFLY_LANTERN_ACTIVITY_ID,
    FIREFLY_LANTERN_MULTICOLOUR_ACTIVITY_ID,
    FIREFLY_LANTERN_ENDLESS_ACTIVITY_ID,
  ].some((recordId) => (save.activities.miniGameRecords[recordId] ?? 0) > 0);
}

const REGION_DEFINITIONS: readonly RegionDefinition[] = [
  {
    id: 'region:moonflower-glade',
    name: 'Moonflower Glade & Cottage',
    hiddenName: 'Moonflower Glade & Cottage',
    icon: '🌙',
    description:
      'Home, Moonflower Bridge and the little secrets that make the Glade feel lived in.',
    hint: 'There is always another small thing worth noticing near home.',
    discoveryIds: discoveryIds(R6_GLADE_HOME_DISCOVERIES),
    alwaysRevealed: true,
  },
  {
    id: 'region:sunbeam-village',
    name: 'Sunbeam Village',
    hiddenName: 'A sunny village...',
    icon: '☀️',
    description: 'Busy shops, resident stories and Maple’s colourful baking table.',
    hint: 'A bright village is waiting beyond the Glade.',
    discoveryIds: uniqueIds(
      discoveryIds(R6_VILLAGE_DISCOVERIES),
      BAKERY_OUTCOMES.map(({ discoveryId }) => discoveryId),
    ),
    collectionLine: (save) =>
      `Cake styles ${boundedRecord(save, MAPLE_BAKING_ACTIVITY_ID, BAKERY_OUTCOMES.length)} of ${BAKERY_OUTCOMES.length}`,
  },
  {
    id: 'region:rainbow-meadow',
    name: 'Rainbow Meadow & Run',
    hiddenName: 'A rainbow-bright place...',
    icon: '🌈',
    description: 'Picnic hills, a windmill lookout and playful races with room to wander.',
    hint: 'Follow the colour beyond the village and see what is happening away from the race gate.',
    discoveryIds: uniqueIds(discoveryIds(R6_MEADOW_RUN_DISCOVERIES), [
      PETAL_PARADE_RIBBONS_DISCOVERY_ID,
    ]),
  },
  {
    id: 'region:crystal-brook',
    name: 'Crystal Brook & Grotto',
    hiddenName: 'A sparkling stream...',
    icon: '💎',
    description: 'Reactive crystals, water reflections, a hidden grotto and Crystal Cascade.',
    hint: 'Somewhere in the valley, water and crystals answer curiosity with light and sound.',
    discoveryIds: uniqueIds(
      discoveryIds(R5_CRYSTAL_BROOK_DISCOVERIES),
      discoveryIds(R5_CRYSTAL_BROOK_STORY_DISCOVERIES),
      discoveryIds(R6_CRYSTAL_BROOK_DEPTH_DISCOVERIES),
    ),
  },
  {
    id: 'region:whispering-woods',
    name: 'Whispering Woods',
    hiddenName: 'A whispering path...',
    icon: '🍄',
    description: 'Friendly mystery, glowing mushrooms, Lumi’s clues and the Firefly Lantern grove.',
    hint: 'A leafy path hides gentle mysteries for unicorns who like looking closely.',
    discoveryIds: uniqueIds(
      discoveryIds(R5_WHISPERING_WOODS_DISCOVERIES),
      discoveryIds(R5_LUMI_DISCOVERIES),
      discoveryIds(R5_FIREFLY_LANTERN_DISCOVERIES),
      discoveryIds(R6_WHISPERING_WOODS_DEPTH_DISCOVERIES),
      [MOONCAP_TRAIL_RIBBONS_DISCOVERY_ID],
    ),
    collectionLine: (save) =>
      hasPlayedFireflyLantern(save)
        ? 'Firefly Lantern played ✨'
        : 'A lantern activity is still waiting',
  },
  {
    id: 'region:starlight-beach',
    name: 'Starlight Beach',
    hiddenName: 'A moonlit shore...',
    icon: '🐚',
    description:
      'Shell Cove, Moonlit Point, Coral’s notebook, Skipper’s course and a light linked to the Starwell.',
    hint: 'One valley path eventually reaches a shore where moonlight meets the sea.',
    discoveryIds: uniqueIds(
      discoveryIds(R65_STARLIGHT_BEACH_DISCOVERIES),
      discoveryIds(R65_CROSS_REGION_FOLLOW_UP_DISCOVERIES),
      BEACHCOMBING_OUTCOMES.map(({ discoveryId }) => discoveryId),
      [SHORELINE_SURGE_RIBBONS_DISCOVERY_ID],
    ),
    collectionLine: (save) =>
      `Beach notebook ${boundedRecord(save, CORAL_BEACHCOMBING_ACTIVITY_ID, BEACHCOMBING_OUTCOMES.length)} of ${BEACHCOMBING_OUTCOMES.length}`,
  },
];

const CUP_LOCATIONS: Record<RaceHubCup, string> = {
  meadow: 'Rainbow Run Race Hub',
  crystal: 'Crystal Cup Raceway',
  woods: 'Mooncap Grove',
  beach: 'Starlight Beach Race Hub',
};

function racePlaceText(place: number | null): string | null {
  if (place === 1) return 'Best place: 1st';
  if (place === 2) return 'Best place: 2nd';
  if (place === 3) return 'Best place: 3rd';
  return place === 4 ? 'Best place: 4th' : null;
}

function bestTimeText(save: SaveGame, id: string): string | null {
  return hasFinishedRegularRace(save, id)
    ? `Best time ${((save.activities.racesById[id].bestTimeMs ?? 0) / 1000).toFixed(1)}s`
    : null;
}

function ribbonText(ribbonCount: number): string | null {
  return ribbonCount > 0 ? `${ribbonCount} ribbon${ribbonCount === 1 ? '' : 's'} remembered` : null;
}

// Preserve the old Wonderbook’s ribbon-only memory display, but do not use it
// to authorise Cup qualification (which requires a real finish or valid score).
function hasLegacyRaceMemory(save: SaveGame, id: string): boolean {
  const record = save.activities.racesById[id];
  return record?.bestTimeMs != null || (record?.ribbonIds.length ?? 0) > 0;
}

export function buildWonderbookRegionEntries(save: SaveGame): readonly WonderbookRegionEntry[] {
  const found = new Set(save.collections.discoveryIds);

  return REGION_DEFINITIONS.map((region) => {
    const discoveredCount = region.discoveryIds.filter((id) => found.has(id)).length;
    return {
      id: region.id,
      name: region.name,
      hiddenName: region.hiddenName,
      icon: region.icon,
      description: region.description,
      hint: region.hint,
      revealed: region.alwaysRevealed === true || discoveredCount > 0,
      discoveredCount,
      collectionLine: region.collectionLine?.(save),
    };
  });
}

export function buildWonderbookRaceEntries(save: SaveGame): readonly WonderbookRaceEntry[] {
  const finale = getGrandFinalQualification(save);
  const regular = getRainbowCupEventStates(save);
  const entries: WonderbookRaceEntry[] = finale.events.map(({ cup, courseId: id, completed }) => {
    const groupTitle = RACE_HUB_CUPS[cup].title;
    const ribbonCount = save.activities.racesById[id]?.ribbonIds.length ?? 0;
    const trail = getRiderTrailKey(id);
    const tutorial = id === NOVA_TUTORIAL_RACE_ID;
    const event = regular.find(({ courseId }) => courseId === id);
    const tutorialPhase = getNovaFirstRacePhase(save.quests.byQuestId[NOVA_FIRST_RACE_QUEST_ID]);
    const unlock = tutorial
      ? {
          unlocked: !completed && tutorialPhase === 'ready-to-race',
          clue: getNovaRaceClue(save),
        }
      : trail
        ? getRiderTrailUnlockState(save, trail)
        : cup === 'beach' && !getBeachCupUnlockState(save).unlocked
          ? getBeachCupUnlockState(save)
          : (event ?? { unlocked: false, clue: 'This course is not available yet.' });

    const finished = completed || (!trail && ribbonCount > 0);
    const score = trail && completed ? getCupTrailBestScore(save, trail) : null;
    const tutorialWin = save.world.flags[NOVA_FIRST_RACE_WON_FLAG];
    const place = tutorial
      ? completed && typeof tutorialWin === 'boolean'
        ? tutorialWin
          ? 1
          : 2
        : null
      : trail
        ? score !== null
          ? trailPlace(trail, score)
          : null
        : getCupRaceBestPlace(save, cup, id);
    const progressText = [
      !completed && finished ? 'Earlier finish remembered — finish for Cup credit.' : null,
      bestTimeText(save, id),
      trail && score !== null
        ? `Best: ${score}/${RIDER_TRAILS[trail].sparkles.length} sparkles`
        : null,
      racePlaceText(place),
      ribbonText(ribbonCount),
      completed && tutorial && tutorialPhase === 'result-ready' ? 'Tell Nova how it went.' : null,
    ]
      .filter(Boolean)
      .join(' · ');
    const hint = unlock.unlocked && !tutorial ? `Ready at ${CUP_LOCATIONS[cup]}.` : unlock.clue;
    return {
      id,
      name: tutorial ? 'Nova’s First Run' : trail ? RIDER_TRAILS[trail].title : (event?.name ?? id),
      icon: tutorial ? '🌈' : trail ? '✦' : (event?.icon ?? '🎀'),
      cup,
      groupTitle,
      finished,
      qualifies: completed,
      unlocked: unlock.unlocked,
      ribbonCount,
      progressText: progressText || (finished ? 'Finished — every finish counts.' : ''),
      hint,
      badge: completed
        ? tutorial
          ? tutorialPhase === 'result-ready'
            ? 'Race finished · talk to Nova'
            : 'Tutorial finished ✨'
          : unlock.unlocked
            ? 'Course finished ✨'
            : 'Finished · currently locked'
        : finished
          ? 'Earlier finish · Cup credit missing'
          : tutorial && unlock.unlocked
            ? 'Ready · story tutorial'
            : unlock.unlocked
              ? 'Ready · not finished yet'
              : tutorial
                ? 'Locked · story tutorial'
                : 'Locked · not finished yet',
    };
  });

  const finalFinished =
    hasFinishedRegularRace(save, GRAND_FINAL_RACE_ID) ||
    save.world.flags[GRAND_FINAL_COMPLETED_FLAG] === true;
  const finalUnlocked = canBoardGrandFinalExpress(save);
  const finalPlace = save.activities.miniGameRecords['record:grand-final-best-place'];
  const finalTrophy = (save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] ?? 0) > 0;
  entries.push({
    id: GRAND_FINAL_RACE_ID,
    name: 'Valley Grand Final',
    icon: '🏆',
    cup: 'grand-final',
    groupTitle: 'Valley Grand Final',
    finished: finalFinished,
    qualifies: false,
    unlocked: finalUnlocked,
    ribbonCount: 0,
    progressText:
      [
        bestTimeText(save, GRAND_FINAL_RACE_ID),
        racePlaceText(finalPlace ?? null),
        finalTrophy ? 'Champion trophy earned!' : null,
      ]
        .filter(Boolean)
        .join(' · ') || (finalFinished ? 'Finished — every finish counts.' : ''),
    hint: finalUnlocked
      ? 'Take the Express from Starlight Station, Platform 1.'
      : finale.qualified
        ? 'All Cups finished! Visit Starlight Beach for your Express ticket.'
        : `Finish all ${finale.requiredCount} Cup events to qualify (${finale.completedCount}/${finale.requiredCount} finished).`,
    badge: finalFinished
      ? 'Grand Final finished ✨'
      : finalUnlocked
        ? 'Ready · not finished yet'
        : finale.qualified
          ? 'Qualified · ticket awaits'
          : 'Locked · not finished yet',
  });
  return entries;
}

export function buildWonderbookGoalEntries(
  save: SaveGame,
  options: {
    knownFriends: number;
    totalFriends: number;
    regions?: readonly WonderbookRegionEntry[];
  },
): readonly WonderbookGoalEntry[] {
  const regions = options.regions ?? buildWonderbookRegionEntries(save);
  const exploredRegions = regions.filter(({ revealed }) => revealed).length;
  // Legacy goal and reward remain the five original races, not the 16-event display.
  const legacyTarget = VALLEY_RACING_PENNANT_EVENTS.length;
  const pennantEarned =
    save.world.flags[RAINBOW_CUP_COMPLETE_FLAG] === true ||
    (save.inventory.itemQuantities[RAINBOW_CUP_PENNANT_ITEM_ID] ?? 0) > 0;
  const finishedRaces = pennantEarned
    ? legacyTarget
    : VALLEY_RACING_PENNANT_EVENTS.filter(({ courseId }) => hasLegacyRaceMemory(save, courseId))
        .length;
  const friendshipTarget = Math.max(1, Math.min(6, options.totalFriends));
  const curiosityTarget = 12;
  const curiosityCount = Math.min(curiosityTarget, save.collections.discoveryIds.length);
  const finale = getGrandFinalQualification(save);
  const valleyLights = getValleyLightsProgress(save);
  const cupProgress = (['meadow', 'crystal', 'woods', 'beach'] as const)
    .map((cup) => {
      const events = finale.events.filter((event) => event.cup === cup);
      const name = cup[0].toUpperCase() + cup.slice(1);
      return `${name} ${events.filter(({ completed }) => completed).length}/${events.length}`;
    })
    .join(' · ');

  const rescues: WonderbookGoalEntry[] = [];
  const total = critters.filter(
    (c) => save.quests.byQuestId[c.quest]?.status === 'completed',
  ).length;
  for (const c of critters) {
    const stage = critterStage(c, save.quests.byQuestId[c.quest]);
    if (stage === 'unseen') continue;
    const home = stage === 'home';
    rescues.push({
      id: 'goal:' + c.id + '-home',
      name: c.title,
      icon: c.icon,
      description: c.area + ' · ' + total + ' of ' + critters.length + ' home.',
      hint:
        total === critters.length
          ? 'Critter Crossing is open at Starlight Arcade!'
          : home
            ? 'Visit ' + c.name + ' at the den to play again!'
            : c[stage],
      current: home ? 1 : 0,
      target: 1,
      complete: home,
      progressText: home
        ? c.name + ' is home'
        : stage === 'following'
          ? c.name + ' is with you'
          : 'Find ' + c.name,
    });
  }
  return [
    ...rescues,
    {
      id: 'goal:valley-explorer',
      name: 'Valley Explorer',
      icon: '🗺️',
      description:
        'Fill the map in your head by finding something memorable in each big part of the valley.',
      current: exploredRegions,
      target: regions.length,
      complete: exploredRegions >= regions.length,
      progressText: `${exploredRegions} of ${regions.length} places remembered`,
      hint: 'No rush. A new place counts as soon as it gives you one real memory.',
    },
    {
      id: 'goal:friendship-garden',
      name: 'Friendship Garden',
      icon: '💛',
      description:
        'Meet valley residents and let friendships grow naturally through stories and return visits.',
      current: Math.min(friendshipTarget, options.knownFriends),
      target: friendshipTarget,
      complete: options.knownFriends >= friendshipTarget,
      progressText: `${options.knownFriends} friend${options.knownFriends === 1 ? '' : 's'} met`,
      hint: 'Friends appear through ordinary play. You never need to chase everyone at once.',
    },
    {
      id: 'goal:ribbon-journey',
      name: 'Ribbon Journey',
      icon: '🎀',
      description:
        'Try the five original valley race courses. Finishing matters; first place does not.',
      current: finishedRaces,
      target: legacyTarget,
      complete: finishedRaces >= legacyTarget,
      progressText: `${finishedRaces} of ${legacyTarget} original courses finished`,
      hint: 'Finish the five original races to earn the Valley Racing Pennant.',
    },
    {
      id: 'goal:curiosity-cabinet',
      name: 'Curiosity Cabinet',
      icon: '✨',
      description: `Your book already holds ${save.collections.discoveryIds.length} discoveries and ${save.collections.memoryIds.length} saved memories.`,
      current: curiosityCount,
      target: curiosityTarget,
      complete: save.collections.discoveryIds.length >= curiosityTarget,
      progressText: `${save.collections.discoveryIds.length} wonders noticed`,
      hint: 'Tap, inspect, revisit and try activities when something looks interesting.',
    },
    {
      id: 'goal:grand-final-express',
      name: 'Grand Final Express',
      icon: '🎟️',
      description: finale.qualified ? 'All four Cups completed!' : cupProgress,
      current: finale.completedCount,
      target: finale.requiredCount,
      complete: finale.qualified,
      progressText: `${finale.completedCount} of ${finale.requiredCount} events finished`,
      hint: finale.qualified
        ? 'Take the Express from Starlight Station, Platform 1.'
        : 'Finish all the events. Any place counts.',
    },
    {
      id: 'goal:valley-lights',
      name: 'The Valley Lights',
      icon: '🏮',
      description: 'Follow Pip and bring the Valley’s answering lights home.',
      current: valleyLights.chapter,
      target: 5,
      complete: valleyLights.chapter === 5,
      progressText:
        valleyLights.chapter === 5
          ? 'The lantern is home'
          : `${valleyLights.chapter} of 5 chapters`,
      hint: valleyLights.hint,
    },
  ];
}

export function paginateWonderbookProgress<T>(
  entries: readonly T[],
  entriesPerPage = WONDERBOOK_PROGRESS_ENTRIES_PER_PAGE,
): readonly WonderbookProgressSpread<T>[] {
  const safeEntriesPerPage = Math.max(1, Math.floor(entriesPerPage));
  const entriesPerSpread = safeEntriesPerPage * 2;
  const spreads: WonderbookProgressSpread<T>[] = [];

  for (let offset = 0; offset < entries.length; offset += entriesPerSpread) {
    const index = spreads.length;
    const spreadEntries = entries.slice(offset, offset + entriesPerSpread);
    spreads.push({
      index,
      leftPageNumber: index * 2 + 1,
      rightPageNumber: index * 2 + 2,
      left: spreadEntries.slice(0, safeEntriesPerPage),
      right: spreadEntries.slice(safeEntriesPerPage),
    });
  }

  if (spreads.length === 0) {
    spreads.push({
      index: 0,
      leftPageNumber: 1,
      rightPageNumber: 2,
      left: [],
      right: [],
    });
  }

  return spreads;
}
