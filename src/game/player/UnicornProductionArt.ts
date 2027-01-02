import type { PlayerMotionState } from './PlayerMovement';

export const UNICORN_PRODUCTION_POSES = [
  'idle',
  'walk-a',
  'walk-b',
  'gallop-a',
  'gallop-b',
  'celebrate',
] as const;

export type UnicornProductionPose = (typeof UNICORN_PRODUCTION_POSES)[number];

export function getUnicornProductionTextureKey(
  baseTextureKey: string,
  pose: UnicornProductionPose,
): string {
  return pose === 'idle' ? baseTextureKey : `${baseTextureKey}--${pose}`;
}

const WALK_FRAME_MS = 165;
const GALLOP_FRAME_MS = 105;

// A late frame can span a complete stride. Advance at most one pose per
// presentation so both sides are visible even when frames arrive a stride apart.
// Keep this clock local to the sprite and independent of physics and steering.
export class UnicornGaitClock {
  private previousTime: number | null = null;
  private galloping = false;
  private elapsed = 0;

  pose(motion: PlayerMotionState, speed: number, time: number, galloping: boolean) {
    const moving = motion === 'moving' || speed > 24;
    const period = galloping ? GALLOP_FRAME_MS : WALK_FRAME_MS;
    if (!moving || this.previousTime === null || this.galloping !== galloping) {
      this.elapsed = 0;
    } else {
      this.elapsed =
        (this.elapsed + Math.min(period, Math.max(0, time - this.previousTime))) % (2 * period);
    }
    this.previousTime = moving ? time : null;
    this.galloping = galloping;
    return selectUnicornProductionPose(motion, speed, this.elapsed, galloping);
  }
}

export function selectUnicornProductionPose(
  motionState: PlayerMotionState,
  speed: number,
  elapsedMs: number,
  galloping: boolean,
): UnicornProductionPose {
  if (motionState !== 'moving' && speed <= 24) {
    return 'idle';
  }

  if (galloping) {
    return Math.floor(elapsedMs / GALLOP_FRAME_MS) % 2 === 0 ? 'gallop-a' : 'gallop-b';
  }

  return Math.floor(elapsedMs / WALK_FRAME_MS) % 2 === 0 ? 'walk-a' : 'walk-b';
}
