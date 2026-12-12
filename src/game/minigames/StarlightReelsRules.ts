export const REEL_SYMBOLS = ['Star', 'Moon', 'Shell', 'Lantern'] as const;
export const REEL_COUNT = 3;
export const MAX_REEL_SCORE = 6;
const REEL_CYCLE = [0, 0, 1, 2, 3] as const;
const REEL_OFFSETS = [0, 2, 3] as const;

export function reelSymbolIndex(elapsed: number, reel: number): number {
  const step = Math.floor(elapsed / (600 - 65 * reel));
  return REEL_CYCLE[(step + REEL_OFFSETS[reel]) % REEL_CYCLE.length];
}

export function scoreStarlightReels(stopped: readonly number[]): number {
  const stars = stopped.filter((symbol) => symbol === 0).length;
  return stars === REEL_COUNT ? MAX_REEL_SCORE : stars;
}
