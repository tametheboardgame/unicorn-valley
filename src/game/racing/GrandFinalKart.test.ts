import { describe, expect, it } from 'vitest';
import {
  createKartMotion,
  GRAND_PRIX_BOOSTS,
  GRAND_PRIX_HAZARDS,
  GRAND_PRIX_LENGTH,
  KART_MAX_LATERAL,
  KART_ROAD_SEGMENT_LENGTH,
  KART_VIEW_DISTANCE,
  kartCurvature,
  kartOpponentSteering,
  kartPuddleWidth,
  kartSurfaceAt,
  projectKartBoostStrip,
  projectKartRoad,
  stepKart,
} from './GrandFinalKart';

describe('Grand Final kart discipline', () => {
  it('accelerates automatically and moves in the requested steering direction', () => {
    const initial = createKartMotion();
    let moving = initial;
    for (let i = 0; i < 60; i++) moving = stepKart(moving, { steer: 0, pace: 1 }, 1 / 60);
    expect(moving.progress).toBeGreaterThan(0);
    expect(moving.speed).toBeGreaterThan(400);
    expect(stepKart(moving, { steer: -1, pace: 1 }, 0.05).lateral).toBeLessThan(moving.lateral);
    expect(stepKart(moving, { steer: 1, pace: 1 }, 0.05).lateral).toBeGreaterThan(moving.lateral);
    expect(initial.progress).toBe(0);
  });

  it('slows gently on the verge and can recover without a reset', () => {
    let state = { ...createKartMotion(), speed: 500 };
    for (let i = 0; i < 160; i++) state = stepKart(state, { steer: 1, pace: 1 }, 1 / 60);
    expect(state.offRoad).toBe(true);
    expect(state.lateral).toBeLessThanOrEqual(KART_MAX_LATERAL);
    expect(state.speed).toBeLessThan(400);
    const distance = state.progress;
    for (let i = 0; i < 160; i++) {
      state = stepKart(state, { steer: kartOpponentSteering(state, 0), pace: 1 }, 1 / 60);
    }
    expect(state.offRoad).toBe(false);
    expect(state.speed).toBeGreaterThan(450);
    expect(state.progress).toBeGreaterThan(distance);
  });

  it('awards a boost only once when the actual kart crosses its lane', () => {
    const strip = GRAND_PRIX_BOOSTS[0];
    const state = { ...createKartMotion(strip.lane), progress: strip.start, speed: 440 };
    const hit = stepKart(state, { steer: 0, pace: 1 }, 1 / 60);
    expect(hit.usedBoosts).toEqual([strip.id]);
    expect(hit.boostSeconds).toBeGreaterThan(1);
    const second = stepKart(hit, { steer: 0, pace: 1 }, 1 / 60);
    expect(second.usedBoosts).toEqual(hit.usedBoosts);
    expect(second.boostSeconds).toBeLessThan(hit.boostSeconds);
    const miss = stepKart({ ...state, lateral: 0.75 }, { steer: 0, pace: 1 }, 1 / 60);
    expect(miss.usedBoosts).toHaveLength(0);
  });

  it('projects distant rivals and road edges towards the same curved horizon', () => {
    const camera = { ...createKartMotion(0.25), progress: 1800 };
    const near = projectKartRoad(camera, camera.progress);
    const far = projectKartRoad(camera, camera.progress + 1500);
    expect(far.y).toBeLessThan(near.y);
    expect(far.halfWidth).toBeLessThan(near.halfWidth);
    expect(projectKartRoad(camera, 3300, 1).x - far.x).toBeCloseTo(far.halfWidth);
    expect(kartCurvature(0)).toBe(0);
    expect(kartCurvature(GRAND_PRIX_LENGTH)).toBe(0);
  });

  it('uses a tapered water footprint rather than a rectangular hazard', () => {
    const zone = GRAND_PRIX_HAZARDS[0];
    const middle = (zone.start + zone.end) / 2;
    expect(kartPuddleWidth(zone, zone.start)).toBe(0);
    expect(kartPuddleWidth(zone, zone.end)).toBe(0);
    expect(kartPuddleWidth(zone, middle)).toBeGreaterThan(kartPuddleWidth(zone, zone.start + 20));
    expect(kartSurfaceAt(middle, zone.lane)).toBe(true);
    expect(kartSurfaceAt(middle, zone.lane + zone.halfWidth)).toBe(false);
    expect(kartSurfaceAt(zone.end, zone.lane)).toBe(false);
  });

  it('slows in a marked puddle while the clear lane stays fast', () => {
    const hazard = GRAND_PRIX_HAZARDS[0];
    const start = { ...createKartMotion(hazard.lane), progress: hazard.start + 20, speed: 500 };
    const wet = stepKart(start, { steer: 0, pace: 1 }, 0.05);
    const dry = stepKart({ ...start, lateral: -hazard.lane }, { steer: 0, pace: 1 }, 0.05);
    expect(wet.slippery).toBe(true);
    expect(wet.speed).toBeLessThan(dry.speed);
  });

  it('finishes without overshooting and freezes completed motion', () => {
    const state = { ...createKartMotion(), speed: 510, progress: GRAND_PRIX_LENGTH - 2 };
    const finished = stepKart(state, { steer: 0, pace: 1 }, 0.05);
    expect(finished.finished).toBe(true);
    expect(finished.progress).toBe(GRAND_PRIX_LENGTH);
    expect(stepKart(finished, { steer: 1, pace: 1 }, 0.05)).toBe(finished);
  });
});

describe('PT-50 curved boost rendering matches the existing hitbox', () => {
  it.each(GRAND_PRIX_BOOSTS.map((strip) => [strip.id, strip] as const))(
    'follows actual terrain stations, lanes and arrow limits for strip %i',
    (_id, strip) => {
      const camera = { ...createKartMotion(), progress: strip.start - 240 };
      const projected = projectKartBoostStrip(camera, strip)!;
      expect(projected.sections.length).toBeGreaterThan(4);
      expect(projected.sections[0].progress).toBe(strip.start);
      expect(projected.sections.at(-1)?.progress).toBe(strip.end);
      for (const [i, section] of projected.sections.entries()) {
        expect(section.left).toEqual(
          projectKartRoad(camera, section.progress, strip.lane - strip.halfWidth),
        );
        expect(section.right).toEqual(
          projectKartRoad(camera, section.progress, strip.lane + strip.halfWidth),
        );
        if (i > 0 && i < projected.sections.length - 1)
          expect(section.progress % KART_ROAD_SEGMENT_LENGTH).toBe(0);
        if (i > 0)
          expect(section.progress - projected.sections[i - 1].progress).toBeLessThanOrEqual(
            KART_ROAD_SEGMENT_LENGTH,
          );
      }
      for (const arrow of projected.arrows) {
        expect(arrow.start).toBeGreaterThanOrEqual(strip.start);
        expect(arrow.end).toBeLessThanOrEqual(strip.end);
        expect(arrow.tip).toEqual(projectKartRoad(camera, arrow.end, strip.lane));
        expect(arrow.left.x).toBeGreaterThan(
          projectKartRoad(camera, arrow.start, strip.lane - strip.halfWidth).x,
        );
        expect(arrow.right.x).toBeLessThan(
          projectKartRoad(camera, arrow.start, strip.lane + strip.halfWidth).x,
        );
      }
      const lane = { ...createKartMotion(strip.lane), progress: strip.start, speed: 440 };
      expect(stepKart(lane, { pace: 1, steer: 0 }, 0.001).usedBoosts).toContain(strip.id);
      expect(
        stepKart(
          { ...lane, lateral: strip.lane + strip.halfWidth + 0.04 },
          { pace: 1, steer: 0 },
          0.001,
        ).usedBoosts,
      ).not.toContain(strip.id);
    },
  );
  it('clips pad paint exactly to the live near plane and visible horizon without arrows on unseen track', () => {
    const strip = GRAND_PRIX_BOOSTS[1];
    const camera = { ...createKartMotion(), progress: strip.start + 123 };
    const near = projectKartBoostStrip(camera, strip)!;
    expect(near.sections[0].progress).toBe(camera.progress);
    expect(near.sections.every((s) => s.progress >= camera.progress)).toBe(true);
    expect(near.arrows.every((a) => a.start >= camera.progress && a.end <= strip.end)).toBe(true);
    const farCamera = { ...camera, progress: strip.end - KART_VIEW_DISTANCE - 100 };
    const far = projectKartBoostStrip(farCamera, strip)!;
    expect(far.sections.at(-1)?.progress).toBe(farCamera.progress + KART_VIEW_DISTANCE);
    expect(far.arrows.every((a) => a.end <= farCamera.progress + KART_VIEW_DISTANCE)).toBe(true);
    expect(projectKartBoostStrip({ ...camera, progress: strip.end + 1 }, strip)).toBeNull();
  });
  it('a curved pad actually deviates from the old straight endpoint chord', () => {
    const strip = GRAND_PRIX_BOOSTS[0];
    const camera = { ...createKartMotion(), progress: strip.start - 240 };
    const sections = projectKartBoostStrip(camera, strip)!.sections;
    const start = sections[0].left,
      end = sections.at(-1)!.left;
    const deviations = sections.slice(1, -1).map(({ left }) => {
      const fraction = (left.y - start.y) / (end.y - start.y);
      return Math.abs(left.x - (start.x + (end.x - start.x) * fraction));
    });
    expect(Math.max(...deviations)).toBeGreaterThan(1);
  });
});
