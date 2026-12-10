import {
  GRAND_FINAL_EXPRESS_TICKET_ITEM_ID,
  GRAND_FINAL_INVITED_FLAG,
} from '../../content/r65RaceExpansion';
import type { MiniGameSideEffectPolicy } from '../minigames/MiniGameSession';
import type { SaveGame } from '../save/saveSchema';
import { getRiderTrailKey, RACE_HUB_CUPS, type RaceHubCup } from './RaceHubCups';
import { hasFinishedRegularRace } from './RainbowCup';
import { getCupTrailBestScore, getRainbowCupPoints } from './RainbowCupPoints';
import { RIDER_TRAILS } from './RiderTrialRun';

export const GRAND_FINAL_REQUIRED_EVENTS = 16;

export function getGrandFinalQualification(save: SaveGame) {
  const events = (Object.keys(RACE_HUB_CUPS) as RaceHubCup[]).flatMap((cup) => {
    const scored = getRainbowCupPoints(save, cup).scoredCourseIds;
    return RACE_HUB_CUPS[cup].courseIds.map((courseId) => {
      const trail = getRiderTrailKey(courseId);
      const trailScore = trail ? getCupTrailBestScore(save, trail) : null;
      const completed = trail
        ? trailScore !== null && trailScore <= RIDER_TRAILS[trail].sparkles.length
        : hasFinishedRegularRace(save, courseId) || scored.includes(courseId);
      return { cup, courseId, completed };
    });
  });
  const completedCount = events.filter(({ completed }) => completed).length;
  return {
    events,
    completedCount,
    requiredCount: GRAND_FINAL_REQUIRED_EVENTS,
    qualified:
      events.length === GRAND_FINAL_REQUIRED_EVENTS &&
      new Set(events.map(({ courseId }) => courseId)).size === GRAND_FINAL_REQUIRED_EVENTS &&
      completedCount === GRAND_FINAL_REQUIRED_EVENTS,
  };
}

/** Called within an Adventure save transaction, never as a side effect of practice. */
export function applyGrandFinalInvitation(save: SaveGame, policy: MiniGameSideEffectPolicy) {
  if (policy !== 'world' || !getGrandFinalQualification(save).qualified) {
    return { save, ticketIssuedNow: false };
  }
  const invited = save.world.flags[GRAND_FINAL_INVITED_FLAG] === true;
  const hasTicket = (save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID] ?? 0) > 0;
  if (invited && hasTicket) return { save, ticketIssuedNow: false };
  return {
    save: {
      ...save,
      world: { ...save.world, flags: { ...save.world.flags, [GRAND_FINAL_INVITED_FLAG]: true } },
      inventory: {
        ...save.inventory,
        itemQuantities: {
          ...save.inventory.itemQuantities,
          [GRAND_FINAL_EXPRESS_TICKET_ITEM_ID]: 1,
        },
      },
    },
    ticketIssuedNow: !invited && !hasTicket,
  };
}

export function canBoardGrandFinalExpress(save: SaveGame): boolean {
  return (
    getGrandFinalQualification(save).qualified &&
    save.world.flags[GRAND_FINAL_INVITED_FLAG] === true &&
    (save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID] ?? 0) > 0
  );
}
