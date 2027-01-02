/** The Grand Prix shares the finale clock, not the flat-track running solver. */
export const GRAND_PRIX_LENGTH = 28_000;
export const KART_ROAD_EDGE = 1;
export const KART_MAX_LATERAL = 1.3;
export const KART_MAX_SPEED = 530;

export interface KartBoostStrip {
  id: number;
  start: number;
  end: number;
  lane: number;
  halfWidth: number;
}

export const GRAND_PRIX_BOOSTS: readonly KartBoostStrip[] = Array.from(
  { length: 11 },
  (_, index) => ({
    id: index,
    start: 1700 + index * 2350,
    end: 2070 + index * 2350,
    lane: [-0.55, 0.55, 0, 0.45, -0.45][index % 5],
    halfWidth: 0.24,
  }),
);

export const GRAND_PRIX_HAZARDS = [
  { id: 0, start: 3350, end: 3690, lane: -0.55, halfWidth: 0.28 },
  { id: 1, start: 6800, end: 7150, lane: 0.45, halfWidth: 0.27 },
  { id: 2, start: 10200, end: 10650, lane: 0, halfWidth: 0.29 },
  { id: 3, start: 15150, end: 15630, lane: -0.52, halfWidth: 0.28 },
  { id: 4, start: 19800, end: 20250, lane: 0.5, halfWidth: 0.28 },
  { id: 5, start: 24080, end: 24530, lane: 0, halfWidth: 0.25 },
] as const;

/** The irregular projected puddle edge is also its gameplay footprint. */
export function kartPuddleWidth(zone: KartBoostStrip, progress: number): number {
  const t = (progress - zone.start) / (zone.end - zone.start);
  if (t <= 0 || t >= 1) return 0;
  const edge = Math.sin(Math.PI * t) ** 0.48;
  return zone.halfWidth * edge * (0.84 + 0.14 * Math.sin(t * Math.PI * 4 + zone.id));
}

export function kartSurfaceAt(progress: number, lateral: number): boolean {
  return GRAND_PRIX_HAZARDS.some((zone) => {
    const width = kartPuddleWidth(zone, progress);
    return width > 0 && Math.abs(lateral - zone.lane) <= width;
  });
}

export interface KartMotion {
  progress: number;
  lateral: number;
  speed: number;
  boostSeconds: number;
  usedBoosts: readonly number[];
  offRoad: boolean;
  slippery?: boolean;
  finished: boolean;
}

export interface KartInput {
  steer: number;
  pace: number;
  crowded?: boolean;
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

export function createKartMotion(lateral = 0): KartMotion {
  return {
    progress: 0,
    lateral: clamp(lateral, -0.8, 0.8),
    speed: 0,
    boostSeconds: 0,
    usedBoosts: [],
    offRoad: false,
    finished: false,
  };
}

/** A continuous series of sweeping bends, flattening near the start and stadium. */
export function kartCurvature(progress: number, length = GRAND_PRIX_LENGTH): number {
  const p = clamp(progress, 0, length);
  const envelope = Math.min(1, p / 700, (length - p) / 1400);
  return envelope * (0.55 * Math.sin(p / 850) + 0.24 * Math.sin(p / 1710));
}

export function stepKart(
  previous: KartMotion,
  input: KartInput,
  deltaSeconds: number,
  length = GRAND_PRIX_LENGTH,
): KartMotion {
  if (previous.finished) return previous;
  const dt = clamp(deltaSeconds, 0, 0.05);
  const steer = clamp(input.steer, -1, 1);
  const pace = clamp(input.pace, 0.7, 1.15);
  let boostSeconds = Math.max(0, previous.boostSeconds - dt);
  const speedRatio = previous.speed / KART_MAX_SPEED;
  const drift = kartCurvature(previous.progress, length) * speedRatio * 0.62;
  const lateral = clamp(
    previous.lateral + (steer * (0.78 + speedRatio * 0.28) - drift) * dt,
    -KART_MAX_LATERAL,
    KART_MAX_LATERAL,
  );
  const offRoad = Math.abs(lateral) > KART_ROAD_EDGE;
  const slippery = kartSurfaceAt(previous.progress, lateral);
  const desiredSpeed =
    KART_MAX_SPEED *
    pace *
    (offRoad ? 0.48 : slippery ? 0.68 : input.crowded ? 0.84 : 1) *
    (boostSeconds > 0 ? 1.22 : 1);
  let speed = previous.speed + (desiredSpeed - previous.speed) * Math.min(1, dt * 2.7);
  const tentativeProgress = Math.min(length, previous.progress + speed * dt);
  const boost = GRAND_PRIX_BOOSTS.find(
    (strip) =>
      !previous.usedBoosts.includes(strip.id) &&
      previous.progress <= strip.end &&
      tentativeProgress >= strip.start &&
      Math.abs(lateral - strip.lane) <= strip.halfWidth &&
      !offRoad,
  );
  let usedBoosts = previous.usedBoosts;
  if (boost) {
    boostSeconds = 1.6;
    speed += 65;
    usedBoosts = [...usedBoosts, boost.id];
  }
  const progress = Math.min(length, previous.progress + speed * dt);
  return {
    progress,
    lateral,
    speed,
    boostSeconds,
    usedBoosts,
    offRoad,
    slippery,
    finished: progress >= length,
  };
}

/** AI drivers use the same steering, bends, pads and verge penalties as the player. */
export function kartOpponentSteering(
  motion: KartMotion,
  lane: number,
  length = GRAND_PRIX_LENGTH,
): number {
  const hazard = GRAND_PRIX_HAZARDS.find(
    (zone) =>
      zone.end >= motion.progress &&
      zone.start - motion.progress < 540 &&
      Math.abs(lane - zone.lane) < zone.halfWidth + 0.14,
  );
  const target =
    Math.abs(motion.lateral) > 0.92 ? 0 : hazard ? (hazard.lane >= 0 ? -0.55 : 0.55) : lane;
  const correction = (target - motion.lateral) * 2.9;
  const countersteer = kartCurvature(motion.progress, length) * 0.61;
  return clamp(correction + countersteer, -1, 1);
}

export interface KartProjection {
  x: number;
  y: number;
  halfWidth: number;
  scale: number;
}

export const KART_HORIZON_Y = 188;
export const KART_NEAR_Y = 631;
export const KART_VIEW_DISTANCE = 3100;
/** Keep the pad's sampled contour on the same world stations as the road. */
export const KART_ROAD_SEGMENT_LENGTH = 70;
const NEAR = 245;
const ROAD_HALF_WIDTH = 480;

/** Every road strip, pad, rival and prop uses this same camera projection. */
export function projectKartRoad(
  camera: KartMotion,
  progress: number,
  lateral = 0,
  length = GRAND_PRIX_LENGTH,
): KartProjection {
  const ahead = Math.max(0, progress - camera.progress);
  const scale = NEAR / (NEAR + ahead);
  const curve = kartCurvature(camera.progress + ahead * 0.54, length);
  const bend = 590 * curve * (1 - scale) ** 1.48;
  const halfWidth = ROAD_HALF_WIDTH * scale;
  return {
    x: 640 + bend + (lateral - camera.lateral) * halfWidth,
    y: KART_HORIZON_Y + (KART_NEAR_Y - KART_HORIZON_Y) * scale,
    halfWidth,
    scale,
  };
}

/** Render-only projection of the exact gameplay footprint; no movement or score writes.
 * Clip to the visible camera range and sample at the same world stations as pavement. */
export function projectKartBoostStrip(camera: KartMotion, strip: KartBoostStrip) {
  const near = Math.max(camera.progress, strip.start);
  const far = Math.min(camera.progress + KART_VIEW_DISTANCE, strip.end);
  if (near >= far) return null;
  const stations = [near];
  for (
    let p = Math.floor(near / KART_ROAD_SEGMENT_LENGTH + 1) * KART_ROAD_SEGMENT_LENGTH;
    p < far;
    p += KART_ROAD_SEGMENT_LENGTH
  ) {
    stations.push(p);
  }
  stations.push(far);
  const sections = stations.map((progress) => ({
    progress,
    left: projectKartRoad(camera, progress, strip.lane - strip.halfWidth),
    right: projectKartRoad(camera, progress, strip.lane + strip.halfWidth),
  }));
  const arrows = [];
  const halfArrow = Math.min(0.15, strip.halfWidth);
  for (let p = strip.start; p < far - 20; p += 72) {
    if (p < near) continue;
    const tipProgress = Math.min(p + 52, far);
    arrows.push({
      start: p,
      end: tipProgress,
      left: projectKartRoad(camera, p, strip.lane - halfArrow),
      right: projectKartRoad(camera, p, strip.lane + halfArrow),
      tip: projectKartRoad(camera, tipProgress, strip.lane),
    });
  }
  return { sections, arrows };
}
