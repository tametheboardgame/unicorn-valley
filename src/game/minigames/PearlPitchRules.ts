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
