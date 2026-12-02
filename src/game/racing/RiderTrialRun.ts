export type RiderLane = -1 | 0 | 1;
export type RiderObstacleAction = 'jump' | 'duck' | 'dodge';
export type RiderTrialOutcome = 'ready' | 'riding' | 'hit' | 'clear';

export interface RiderObstacle {
  distance: number;
  lane: RiderLane | 'all';
  action: RiderObstacleAction;
}

export interface RiderTrail {
  title: string;
  distance: number;
  obstacles: readonly RiderObstacle[];
}

export const RIDER_TRAILS = {
  meadow: {
    title: 'Meadow Ribbon Trail',
    distance: 1550,
    obstacles: [
      { distance: 430, lane: 0, action: 'dodge' },
      { distance: 730, lane: 'all', action: 'jump' },
      { distance: 1040, lane: 'all', action: 'duck' },
      { distance: 1300, lane: -1, action: 'dodge' },
    ],
  },
  crystal: {
    title: 'Crystal Lantern Trail',
    distance: 1870,
    obstacles: [
      { distance: 400, lane: 0, action: 'dodge' },
      { distance: 670, lane: 'all', action: 'duck' },
      { distance: 960, lane: 'all', action: 'jump' },
      { distance: 1190, lane: 1, action: 'dodge' },
      { distance: 1550, lane: 'all', action: 'duck' },
    ],
  },
} as const satisfies Record<string, RiderTrail>;

export type RiderTrailKey = keyof typeof RIDER_TRAILS;

export interface RiderTrialState {
  outcome: RiderTrialOutcome;
  distance: number;
  jumpRemaining: number;
  hit: RiderObstacle | null;
}

export function createRiderTrialRun(outcome: 'ready' | 'riding' = 'ready'): RiderTrialState {
  return { outcome, distance: 0, jumpRemaining: 0, hit: null };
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
  if (hit) return { outcome: 'hit', distance: hit.distance, jumpRemaining, hit };
  if (distance >= trail.distance)
    return { outcome: 'clear', distance: trail.distance, jumpRemaining, hit: null };
  return { outcome: 'riding', distance, jumpRemaining, hit: null };
}
