// TEMPORARY: isolated owner playtest branch only. Never merge this file or its callers.
import { NOVA_TUTORIAL_RACE_ID } from '../../content/r3RaceIds';
import { NOVA_FIRST_RACE_QUEST_ID, SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../content/r3Quests';
import { WHISPERING_WOODS_REGION_DISCOVERY_ID } from '../../content/r5WhisperingWoods';
import {
  GRAND_FINAL_EXPRESS_TICKET_ITEM_ID,
  MOONLIT_POINT_SURF_RACE_ID,
} from '../../content/r65RaceExpansion';
import {
  BEACH_RACE_ROUTE_READY_FLAG,
  SKIPPER_FOLLOW_THE_WIND_QUEST_ID,
  STARLIGHT_BEACH_REGION_DISCOVERY_ID,
} from '../../content/r65StarlightBeach';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createDefaultSave } from '../save/createDefaultSave';
import type { SaveGame } from '../save/saveSchema';
import {
  BEACH_CUP_HUB_LOCATION_ID,
  BEACH_CUP_LAYOUT,
  setBeachCupHubPlayerSpawn,
} from '../world/StarlightBeachLocation';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { getGrandFinalQualification } from './GrandFinalProgression';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from './RaceCompetition';
import { getRiderTrailKey, RACE_HUB_CUPS, type RaceHubCup } from './RaceHubCups';
import { applyRaceResultToSave } from './RaceResults';
import { getRainbowCupPoints, recordCupRace, recordCupTrail } from './RainbowCupPoints';
import { RIDER_TRAILS } from './RiderTrialRun';

export function createGrandFinalPlaytestSave(): SaveGame {
  let save = createDefaultSave();
  save.profile.name = 'Star Racer';
  save.profile.currentLocationId = BEACH_CUP_HUB_LOCATION_ID;
  save.world.flags[BEACH_RACE_ROUTE_READY_FLAG] = true;
  save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
  for (const id of [NOVA_FIRST_RACE_QUEST_ID, SKIPPER_FOLLOW_THE_WIND_QUEST_ID]) {
    save.quests.byQuestId[id] = {
      status: 'completed',
      currentStepId: null,
      completedAt: save.createdAt,
    };
  }
  save.collections.discoveryIds.push(
    WHISPERING_WOODS_REGION_DISCOVERY_ID,
    STARLIGHT_BEACH_REGION_DISCOVERY_ID,
  );
  const racers = [{ id: 'player', name: 'You' }, ...RAINBOW_RUN_NPC_RACERS];
  const order: RaceStanding[] = racers.map(({ id, name }, index) => ({
    id,
    name,
    isPlayer: id === 'player',
    finished: true,
    progress: 3600,
    finishTimeSeconds: 20 + index,
    place: index + 1,
  }));
  for (const cup of Object.keys(RACE_HUB_CUPS) as RaceHubCup[]) {
    for (const courseId of RACE_HUB_CUPS[cup].courseIds) {
      if (courseId === MOONLIT_POINT_SURF_RACE_ID) continue;
      const trail = getRiderTrailKey(courseId);
      if (trail) {
        save = recordCupTrail(save, trail, RIDER_TRAILS[trail].sparkles.length).save;
      } else {
        save = applyRaceResultToSave(save, {
          raceId: courseId,
          finishTimeMs: 20_000,
          place: 1,
          participantCount: courseId === NOVA_TUTORIAL_RACE_ID ? 2 : 4,
        }).save;
        save = recordCupRace(save, cup, courseId, order).save;
      }
    }
  }
  const progress = getGrandFinalQualification(save);
  if (
    progress.completedCount !== 15 ||
    progress.qualified ||
    progress.events.find(({ courseId }) => courseId === MOONLIT_POINT_SURF_RACE_ID)?.completed ||
    save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID] ||
    save.inventory.itemQuantities[RACE_HUB_CUPS.beach.trophyItemId] ||
    getRainbowCupPoints(save, 'beach').stageCount !== 3 ||
    (['meadow', 'crystal', 'woods'] as const).some(
      (cup) =>
        !getRainbowCupPoints(save, cup).complete ||
        (save.inventory.itemQuantities[RACE_HUB_CUPS[cup].trophyItemId] ?? 0) !== 1,
    )
  ) {
    throw new Error('Grand Final playtest fixture failed its qualification invariants');
  }
  return save;
}

export function prepareGrandFinalPlaytest(reset: boolean): 'BeachCupEntryScene' | 'TitleScene' {
  const service = getBrowserSaveService();
  const existing = service.loadWithResult({ repairStorage: false });
  if (
    existing.status === 'storage-failed' ||
    existing.status === 'blocked-newer-version'
  ) {
    return 'TitleScene';
  }
  if (!reset && existing.status === 'loaded' && existing.save.profile.name) {
    return 'TitleScene';
  }
  const write = service.saveWithResult(createGrandFinalPlaytestSave());
  if (write.status !== 'saved') return 'TitleScene';
  const gate = BEACH_CUP_LAYOUT.moonlit;
  setBeachCupHubPlayerSpawn({ x: gate.x, y: gate.y + 95 });
  setWorldArrivalFacing('BeachCupEntryScene', 'up');
  return 'BeachCupEntryScene';
}
