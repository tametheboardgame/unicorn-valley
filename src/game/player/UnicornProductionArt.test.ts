import { describe, expect, it } from 'vitest';
import { UNICORN_WORLD_TAIL_SAFE_INSET } from './UnicornAppearanceRenderer';
import {
  getUnicornProductionTextureKey,
  selectUnicornProductionPose,
  UNICORN_PRODUCTION_POSES,
  UnicornGaitClock,
} from './UnicornProductionArt';

describe('UnicornProductionArt', () => {
  it('keeps the idle frame on the caller-provided base texture key', () => {
    expect(getUnicornProductionTextureKey('player-starlight', 'idle')).toBe('player-starlight');
    expect(getUnicornProductionTextureKey('player-starlight', 'walk-a')).toBe(
      'player-starlight--walk-a',
    );
    expect(new Set(UNICORN_PRODUCTION_POSES).size).toBe(UNICORN_PRODUCTION_POSES.length);
  });

  it('uses a calm idle, readable walk cycle and faster gallop cycle', () => {
    expect(selectUnicornProductionPose('idle', 0, 200, false)).toBe('idle');
    expect(selectUnicornProductionPose('moving', 120, 0, false)).toBe('walk-a');
    expect(selectUnicornProductionPose('moving', 120, 170, false)).toBe('walk-b');
    expect(selectUnicornProductionPose('moving', 280, 0, false)).toBe('walk-a');
    expect(selectUnicornProductionPose('moving', 280, 170, false)).toBe('walk-b');
    expect(selectUnicornProductionPose('moving', 280, 0, true)).toBe('gallop-a');
    expect(selectUnicornProductionPose('idle', 0, 0, true)).toBe('idle');
    expect(selectUnicornProductionPose('moving', 150, 110, true)).toBe('gallop-b');
  });

  it('does not skip the second painted pose when a frame takes a whole stride', () => {
    const gait = new UnicornGaitClock();
    expect([210, 420, 630, 840].map((t) => gait.pose('moving', 360, t, true))).toEqual([
      'gallop-a',
      'gallop-b',
      'gallop-a',
      'gallop-b',
    ]);
    expect(gait.pose('moving', 200, 900, false)).toBe('walk-a');
    expect(gait.pose('moving', 200, 1230, false)).toBe('walk-b');
    expect(gait.pose('idle', 0, 1300, false)).toBe('idle');
    expect(gait.pose('moving', 200, 7000, false)).toBe('walk-a');
    expect(gait.pose('moving', 200, 7164, false)).toBe('walk-a');
    expect(gait.pose('moving', 200, 7165, false)).toBe('walk-b');
  });

  it('keeps wide world-tail silhouettes inside the generated texture safe edge', () => {
    // World textures draw around x=118. The widest plume/default tail, including its outline,
    // reaches roughly 126.5px left of its tail anchor. Keep a positive rendered margin.
    expect(118 + UNICORN_WORLD_TAIL_SAFE_INSET - 126.5).toBeGreaterThan(0);
  });
});
