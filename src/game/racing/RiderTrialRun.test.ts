import { describe, expect, it } from 'vitest';
import {
  createRiderTrialRun,
  RIDER_TRAILS,
  stepRiderTrialRun,
  type RiderLane,
} from './RiderTrialRun';

describe('rider trail run', () => {
  it('rides forwards without an input and stops at the first collision', () => {
    let state = createRiderTrialRun('riding');
    for (let frame = 0; frame < 300; frame += 1) {
      state = stepRiderTrialRun(state, RIDER_TRAILS.meadow, 1 / 60, 0, false, false);
    }
    expect(state.outcome).toBe('hit');
    expect(state.distance).toBe(430);
    expect(state.hit?.action).toBe('dodge');
  });

  it.each(Object.values(RIDER_TRAILS))(
    'clears $title using steering, jumping and ducking',
    (trail) => {
      let state = createRiderTrialRun('riding');
      let jumpedAt = -1;
      for (let frame = 0; frame < 1200 && state.outcome === 'riding'; frame += 1) {
        const next = trail.obstacles.find((obstacle) => obstacle.distance > state.distance);
        const close = Boolean(next && next.distance - state.distance <= 85);
        const lane: RiderLane = next?.lane === 0 ? -1 : 0;
        const jump = close && next?.action === 'jump' && next.distance !== jumpedAt;
        if (jump && next) jumpedAt = next.distance;
        state = stepRiderTrialRun(
          state,
          trail,
          1 / 60,
          lane,
          jump,
          close && next?.action === 'duck',
        );
      }
      expect(state.outcome).toBe('clear');
      expect(state.distance).toBe(trail.distance);
    },
  );
});
