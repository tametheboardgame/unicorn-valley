export const PEARLS_PER_ROUND = 5;
export const PEARL_RING_RADIUS = 76;
const BULLSEYE_RADIUS = 26;

export function pearlRingX(elapsedMs: number): number {
  return 640 + 350 * Math.sin((elapsedMs * 2 * Math.PI) / 5500);
}

export function scorePearlPitch(aimX: number, ringX: number): 0 | 1 | 2 {
  const distance = Math.abs(aimX - ringX);
  if (distance <= BULLSEYE_RADIUS) return 2;
  return distance <= PEARL_RING_RADIUS ? 1 : 0;
}

export const PEARL_COURSES = ['Calm', 'Classic', 'Cross tide'] as const;
export type PearlCourse = (typeof PEARL_COURSES)[number];

// Practice reuses the real bull and rim. The first course teaches aiming before timing.
export function pitchTarget(course: PearlCourse, elapsed: number, pitch: number) {
  if (course === 'Classic') return pearlRingX(elapsed);
  if (course === 'Calm') {
    const centre = [640, 400, 880, 520, 760][pitch % PEARLS_PER_ROUND];
    return centre + (pitch < 3 ? 0 : 105 * Math.sin((elapsed * Math.PI) / 3400));
  }
  // Alternate the approach side and weave back across the main tide.
  const t = (elapsed * Math.PI) / 2850;
  return 640 + (pitch % 2 ? -1 : 1) * (240 * Math.cos(t) + 105 * Math.sin(3 * t + pitch));
}
