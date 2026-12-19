import { SaveService } from '../save/SaveService';
import {
  applyShimmerEarnToSave,
  getShimmerBalanceFromSave,
} from '../economy/ShimmerEconomyService';
import { describe, expect, it } from 'vitest';
import {
  GRAND_FINAL_EXPRESS_TICKET_ITEM_ID,
  GRAND_FINAL_RACE_ID,
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_TROPHY_ITEM_ID,
  GRAND_FINAL_UNICART_ITEM_ID,
  GRAND_FINAL_INVITED_FLAG,
  RAINBOW_CUP_PENNANT_ITEM_ID,
} from '../../content/r65RaceExpansion';
import { itemRegistry } from '../../content/registries';
import { createDefaultSave } from '../save/createDefaultSave';
import type { SaveGame } from '../save/saveSchema';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';
import {
  applyGrandFinalJourneyArrival,
  GRAND_FINAL_TRAIN_RIDDEN_FLAG,
} from '../world/GrandFinalRailTravel';
import { STARLIGHT_BEACH_LOCATION_ID } from '../world/StarlightBeachLocation';
import {
  applyGrandFinalInvitation,
  canBoardGrandFinalExpress,
  getGrandFinalQualification,
} from './GrandFinalProgression';
import { GRAND_PRIX_LENGTH, kartOpponentSteering } from './GrandFinalKart';
import { applyGrandFinalResult, isGrandFinalChampion } from './GrandFinalResult';
import {
  canGrandFinalCrestJump,
  createGrandFinalRun,
  getGrandFinalStandings,
  GRAND_FINAL_LAND,
  type GrandFinalRun,
  settleGrandFinalAtFinish,
  stepGrandFinal,
} from './GrandFinalRun';
import { nextDuckGate } from './GrandFinalTerrain';
import { RAINBOW_RUN_NPC_RACERS, type RaceStanding } from './RaceCompetition';
import { getRiderTrailKey, RACE_HUB_CUPS, type RaceHubCup } from './RaceHubCups';
import { recordCupRace, recordCupTrail } from './RainbowCupPoints';

const events = (Object.keys(RACE_HUB_CUPS) as RaceHubCup[]).flatMap((cup) =>
  RACE_HUB_CUPS[cup].courseIds.map((courseId) => ({ cup, courseId })),
);

function qualifiedSave(except?: string): SaveGame {
  let save = createDefaultSave();
  for (const { courseId } of events) {
    if (courseId === except) continue;
    const trail = getRiderTrailKey(courseId);
    if (trail) {
      save = recordCupTrail(save, trail, 0).save;
    } else {
      save.activities.racesById[courseId] = { bestTimeMs: 20_000, ribbonIds: [] };
    }
  }
  return save;
}

describe('Grand Final qualification and Express entitlement', () => {
  it('requires exactly sixteen distinct canonical finishes without requiring Cup wins', () => {
    expect(events).toHaveLength(16);
    expect(new Set(events.map(({ courseId }) => courseId)).size).toBe(16);
    const save = qualifiedSave();
    expect(getGrandFinalQualification(save)).toMatchObject({
      completedCount: 16,
      requiredCount: 16,
      qualified: true,
    });
    for (const cup of Object.values(RACE_HUB_CUPS)) {
      expect(save.inventory.itemQuantities[cup.trophyItemId]).toBeUndefined();
    }
  });

  it('rejects every possible missing event, including each zero-score rider trail', () => {
    for (const { courseId } of events) {
      const save = qualifiedSave(courseId);
      expect(getGrandFinalQualification(save)).toMatchObject({
        completedCount: 15,
        qualified: false,
      });
      expect(applyGrandFinalInvitation(save, 'world').save).toBe(save);
      expect(canBoardGrandFinalExpress(save)).toBe(false);
    }
  });

  it('recognises a persisted last-place Cup result without inventing a best time', () => {
    const courseId = RACE_HUB_CUPS.beach.courseIds[0];
    const save = qualifiedSave(courseId);
    const order: RaceStanding[] = [
      ...RAINBOW_RUN_NPC_RACERS.map(({ id, name }) => ({ id, name })),
      { id: 'player', name: 'You' },
    ].map(({ id, name }, index) => ({
      id,
      name,
      isPlayer: id === 'player',
      finished: true,
      progress: 3600,
      finishTimeSeconds: 20 + index,
      place: index + 1,
    }));
    const recorded = recordCupRace(save, 'beach', courseId, order).save;
    expect(getGrandFinalQualification(recorded).qualified).toBe(true);
    expect(recorded.activities.racesById[courseId]).toBeUndefined();
  });

  it('does not mistake old pennants, trophies or a ticket flag for qualification', () => {
    const save = createDefaultSave();
    save.inventory.itemQuantities[RAINBOW_CUP_PENNANT_ITEM_ID] = 1;
    save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID] = 1;
    save.world.flags[GRAND_FINAL_INVITED_FLAG] = true;
    for (const cup of Object.values(RACE_HUB_CUPS)) {
      save.inventory.itemQuantities[cup.trophyItemId] = 1;
    }
    expect(getGrandFinalQualification(save).completedCount).toBe(0);
    expect(canBoardGrandFinalExpress(save)).toBe(false);
  });

  it('issues one registered return ticket, preserving the original save and existing results', () => {
    const save = qualifiedSave();
    expect(itemRegistry.get(GRAND_FINAL_EXPRESS_TICKET_ITEM_ID).name).toBe(
      'Grand Final Express Ticket',
    );
    const result = applyGrandFinalInvitation(save, 'world');
    expect(result.ticketIssuedNow).toBe(true);
    expect(result.save.activities).toBe(save.activities);
    expect(save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID]).toBeUndefined();
    expect(result.save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID]).toBe(1);
    expect(canBoardGrandFinalExpress(result.save)).toBe(true);
    const reloaded: SaveGame = JSON.parse(JSON.stringify(result.save));
    expect(applyGrandFinalInvitation(reloaded, 'world')).toEqual({
      save: reloaded,
      ticketIssuedNow: false,
    });
    expect(applyGrandFinalInvitation(reloaded, 'world').save).toBe(reloaded);
  });

  it('never grants an invitation in Just Games practice', () => {
    const save = qualifiedSave();
    expect(applyGrandFinalInvitation(save, 'sandbox')).toEqual({
      save,
      ticketIssuedNow: false,
    });
    expect(canBoardGrandFinalExpress(save)).toBe(false);
  });
});

describe('Grand Final Express arrival', () => {
  it('requires the ticket and actual departure location in both directions', () => {
    const save = qualifiedSave();
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    expect(applyGrandFinalJourneyArrival(save, 'outbound')).toBeNull();
    const invited = applyGrandFinalInvitation(save, 'world').save;
    expect(applyGrandFinalJourneyArrival(invited, 'return')).toBeNull();
    const unqualified = qualifiedSave(events[0].courseId);
    unqualified.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    unqualified.world.flags[GRAND_FINAL_INVITED_FLAG] = true;
    unqualified.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID] = 1;
    expect(applyGrandFinalJourneyArrival(unqualified, 'outbound')).toBeNull();
  });

  it('preserves records and ticket across both journeys and reload', () => {
    const save = qualifiedSave();
    save.profile.currentLocationId = STARLIGHT_BEACH_LOCATION_ID;
    const invited = applyGrandFinalInvitation(save, 'world').save;
    const arrival = applyGrandFinalJourneyArrival(invited, 'outbound');
    expect(arrival?.profile.currentLocationId).toBe(GRAND_FINAL_VENUE_LOCATION_ID);
    expect(arrival?.world.flags[GRAND_FINAL_TRAIN_RIDDEN_FLAG]).toBe(true);
    expect(arrival?.activities).toBe(invited.activities);
    expect(invited.profile.currentLocationId).toBe(STARLIGHT_BEACH_LOCATION_ID);
    if (!arrival) throw new Error('Expected a valid arrival');
    expect(applyGrandFinalJourneyArrival(arrival, 'outbound')).toBeNull();
    const reloaded: SaveGame = JSON.parse(JSON.stringify(arrival));
    const returned = applyGrandFinalJourneyArrival(reloaded, 'return');
    expect(returned?.profile.currentLocationId).toBe(STARLIGHT_BEACH_LOCATION_ID);
    expect(returned?.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID]).toBe(1);
    expect(returned?.activities).toEqual(invited.activities);
    expect(reloaded.profile.currentLocationId).toBe(GRAND_FINAL_VENUE_LOCATION_ID);
  });
});

describe('Grand Final championship result', () => {
  function venueSave(): SaveGame {
    const save = applyGrandFinalInvitation(qualifiedSave(), 'world').save;
    return {
      ...save,
      profile: { ...save.profile, currentLocationId: GRAND_FINAL_VENUE_LOCATION_ID },
    };
  }

  function finishedRun(place: number, time = 210): GrandFinalRun {
    const run = createGrandFinalRun();
    return {
      ...run,
      elapsedSeconds: time,
      racers: run.racers.map((racer, index) => ({
        ...racer,
        discipline: 'kart',
        splitSeconds: [75, 145],
        finishTimeSeconds: index === 0 ? time : index < place ? time - index : null,
        kart: {
          ...racer.kart,
          progress: index < place ? GRAND_PRIX_LENGTH : GRAND_PRIX_LENGTH - 500,
          finished: index < place,
        },
      })),
    };
  }

  it('reserves the Valley championship ceremony for a completed full race won by the player', () => {
    expect(isGrandFinalChampion(finishedRun(1))).toBe(true);
    expect(isGrandFinalChampion(finishedRun(2))).toBe(false);
    expect(isGrandFinalChampion(createGrandFinalRun())).toBe(false);
    expect(isGrandFinalChampion({ ...finishedRun(1), practiceKartOnly: true })).toBe(false);
  });

  it('rejects an unfinished race, sandbox run, or unqualified save', () => {
    const save = venueSave();
    expect(applyGrandFinalResult(save, createGrandFinalRun(), 'world', 1)).toBeNull();
    expect(applyGrandFinalResult(save, finishedRun(1), 'sandbox', 1)).toBeNull();
    expect(applyGrandFinalResult(createDefaultSave(), finishedRun(1), 'world', 1)).toBeNull();
    expect(
      applyGrandFinalResult(save, { ...finishedRun(1), practiceKartOnly: true }, 'world', 1),
    ).toBeNull();
  });

  it.each([
    [1, 30],
    [2, 15],
    [3, 8],
    [4, 0],
  ])('pays place %i once, including after a reload and save retry', (place, amount) => {
    const save = applyShimmerEarnToSave(venueSave(), 7);
    const start = getShimmerBalanceFromSave(save);
    const run = finishedRun(place);
    const result = applyGrandFinalResult(save, run, 'world', 1);
    if (!result) throw new Error('Missing finish');
    expect(result.shimmers).toBe(amount);
    expect(getShimmerBalanceFromSave(save)).toBe(start);
    let data: string | null = null;
    const repository = {
      read: () => data,
      write: (value: string) => {
        data = value;
      },
      remove: () => {
        data = null;
      },
    };
    expect(new SaveService(repository).saveWithResult(result.save).status).toBe('saved');
    const restored = new SaveService(repository).load();
    if (!restored) throw new Error('Missing save');
    expect(getShimmerBalanceFromSave(restored)).toBe(start + amount);
    const retry = applyGrandFinalResult(restored, run, 'world', 1);
    expect(retry?.shimmers).toBe(0);
    expect(retry?.save).toBe(restored);
    const replay = applyGrandFinalResult(restored, finishedRun(place), 'world', 2);
    if (!replay) throw new Error('Missing replay');
    expect(getShimmerBalanceFromSave(replay.save)).toBe(start + amount * 2);
    expect(replay.awarded).toBe(false);
  });

  it.each([2, 3, 4])('records a %s-place finish without granting championship prizes', (place) => {
    const save = venueSave();
    const result = applyGrandFinalResult(save, finishedRun(place), 'world', 1);
    expect(result?.place).toBe(place);
    expect(result?.save.world.flags[GRAND_FINAL_COMPLETED_FLAG]).toBe(true);
    expect(result?.save.activities.racesById[GRAND_FINAL_RACE_ID].bestTimeMs).toBe(210_000);
    expect(result?.save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID]).toBeUndefined();
    expect(result?.save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID]).toBeUndefined();
  });

  it('persists the actual solver finish, freezes the player time and isolates sandbox play', () => {
    let run = createGrandFinalRun();
    for (let i = 0; i < 300 * 60 && run.racers[0].finishTimeSeconds === null; i++) {
      const player = run.racers[0];
      const progress = player.run.movement.progress;
      const gate = nextDuckGate(progress);
      const obstacle = GRAND_FINAL_LAND.obstacles.find((entry) => entry.progress > progress);
      const jump =
        player.discipline === 'gallop'
          ? !!obstacle && obstacle.progress - progress < 125 && player.run.movement.grounded
          : player.discipline === 'surf' &&
            !!player.run.surf &&
            canGrandFinalCrestJump(player.run.surf);
      run = stepGrandFinal(run, {
        throttle: 1,
        jump,
        trick: false,
        duck: player.discipline === 'gallop' && !!gate && gate.progress - progress < 180,
        steer: kartOpponentSteering(player.kart, 0),
      });
    }
    const player = run.racers[0];
    expect(player.finishTimeSeconds).not.toBeNull();
    expect(player.splitSeconds).toHaveLength(2);
    const settled = settleGrandFinalAtFinish(run);
    expect(settled.racers[0]).toBe(player);
    const place = getGrandFinalStandings(settled).find(({ racer }) => racer.id === 'player')?.place;
    const save = venueSave();
    expect(applyGrandFinalResult(save, settled, 'sandbox', 1)).toBeNull();
    const result = applyGrandFinalResult(save, settled, 'world', 1);
    expect(result?.place).toBe(place);
    expect(result?.awarded).toBe(place === 1);
    expect(isGrandFinalChampion(settled)).toBe(place === 1);
    expect(result?.save.activities.racesById[GRAND_FINAL_RACE_ID].bestTimeMs).toBe(
      Math.round((player.finishTimeSeconds ?? 0) * 1000),
    );
    expect(save.activities.racesById[GRAND_FINAL_RACE_ID]).toBeUndefined();
  });

  it('awards exactly one trophy and Unicart, preserves prior records and improves best time', () => {
    const save = venueSave();
    const won = applyGrandFinalResult(save, finishedRun(1), 'world', 1);
    expect(won?.awarded).toBe(true);
    if (!won) throw new Error('Expected champion result');
    const replay = applyGrandFinalResult(won.save, finishedRun(1, 200), 'world', 2);
    expect(replay?.awarded).toBe(false);
    expect(replay?.save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID]).toBe(1);
    expect(replay?.save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID]).toBe(1);
    expect(replay?.save.activities.racesById[GRAND_FINAL_RACE_ID].bestTimeMs).toBe(200_000);
    for (const [course, record] of Object.entries(save.activities.racesById)) {
      expect(replay?.save.activities.racesById[course]).toEqual(record);
    }
    expect(itemRegistry.get(GRAND_FINAL_UNICART_ITEM_ID).name).toBe('Champion Unicart');
  });
});
