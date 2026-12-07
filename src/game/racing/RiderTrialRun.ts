import { RIDER_TRAIL_EVENTS } from '../../content/r65RaceExpansion';

export type RiderLane = -1 | 0 | 1;
export type RiderObstacleAction = 'jump' | 'duck' | 'dodge';
export type RiderTrialOutcome = 'ready' | 'riding' | 'hit' | 'clear';

export interface RiderObstacle {
  distance: number;
  lane: RiderLane | 'all';
  action: RiderObstacleAction;
}

export interface RiderSparkle {
  distance: number;
  lane: RiderLane;
}

export interface RiderTrail {
  title: string;
  distance: number;
  obstacles: readonly RiderObstacle[];
  sparkles: readonly RiderSparkle[];
}

export const RIDER_TRAILS = {
  meadow: {
    title: RIDER_TRAIL_EVENTS.meadow.title,
    distance: 1550,
    obstacles: [
      { distance: 430, lane: 0, action: 'dodge' },
      { distance: 730, lane: 'all', action: 'jump' },
      { distance: 1040, lane: 'all', action: 'duck' },
      { distance: 1300, lane: -1, action: 'dodge' },
    ],
    sparkles: [
      { distance: 210, lane: 0 },
      { distance: 510, lane: 1 },
      { distance: 910, lane: -1 },
      { distance: 1420, lane: 1 },
    ],
  },
  crystal: {
    title: RIDER_TRAIL_EVENTS.crystal.title,
    distance: 1870,
    obstacles: [
      { distance: 400, lane: 0, action: 'dodge' },
      { distance: 670, lane: 'all', action: 'duck' },
      { distance: 960, lane: 'all', action: 'jump' },
      { distance: 1190, lane: 1, action: 'dodge' },
      { distance: 1550, lane: 'all', action: 'duck' },
    ],
    sparkles: [
      { distance: 200, lane: 0 },
      { distance: 490, lane: -1 },
      { distance: 805, lane: 1 },
      { distance: 1310, lane: -1 },
      { distance: 1720, lane: 0 },
    ],
  },
  woods: {
    title: RIDER_TRAIL_EVENTS.woods.title,
    distance: 2070,
    obstacles: [
      { distance: 365, lane: 0, action: 'dodge' },
      { distance: 720, lane: 'all', action: 'jump' },
      { distance: 1060, lane: 'all', action: 'duck' },
      { distance: 1360, lane: 1, action: 'dodge' },
      { distance: 1720, lane: 'all', action: 'jump' },
    ],
    sparkles: [
      { distance: 175, lane: 0 },
      { distance: 500, lane: -1 },
      { distance: 890, lane: 1 },
      { distance: 1220, lane: 0 },
      { distance: 1515, lane: -1 },
      { distance: 1935, lane: 0 },
    ],
  },
} as const satisfies Record<string, RiderTrail>;

export type RiderTrailKey = keyof typeof RIDER_TRAILS;

export interface RiderTrialState {
  outcome: RiderTrialOutcome;
  distance: number;
  jumpRemaining: number;
  hit: RiderObstacle | null;
  collected: readonly number[];
}

export function createRiderTrialRun(outcome: 'ready' | 'riding' = 'ready'): RiderTrialState {
  return { outcome, distance: 0, jumpRemaining: 0, hit: null, collected: [] };
}

export function stepRiderTrialRun(
  state: RiderTrialState,
  trail: RiderTrail,
  seconds: number,
  lane: RiderLane,
  jump: boolean,
  duck: boolean,
): RiderTrialState {
  if (state.outcome !== 'riding') return state;

  const elapsed = Math.max(0, Math.min(seconds, 0.05));
  const distance = state.distance + elapsed * 155;
  const jumpRemaining = Math.max(
    0,
    (jump && !state.jumpRemaining && !duck ? 0.9 : state.jumpRemaining) - elapsed,
  );
  const hit = trail.obstacles.find(
    (obstacle) =>
      obstacle.distance > state.distance &&
      obstacle.distance <= distance &&
      (obstacle.lane === 'all' || obstacle.lane === lane) &&
      (obstacle.action === 'dodge' ||
        (obstacle.action === 'jump' && jumpRemaining <= 0.08) ||
        (obstacle.action === 'duck' && (!duck || jumpRemaining > 0))),
  );
  const reached = hit?.distance ?? Math.min(distance, trail.distance);
  const pickups = trail.sparkles.filter(
    (sparkle) =>
      sparkle.distance > state.distance &&
      sparkle.distance <= reached &&
      sparkle.distance !== hit?.distance &&
      sparkle.lane === lane,
  );
  return {
    outcome: hit ? 'hit' : reached === trail.distance ? 'clear' : 'riding',
    distance: reached,
    jumpRemaining,
    hit: hit ?? null,
    collected: pickups.length
      ? [...state.collected, ...pickups.map((sparkle) => sparkle.distance)]
      : state.collected,
  };
}
