export const REEL_SYMBOLS = ['Star', 'Moon', 'Shell', 'Lantern'] as const;
export const REEL_COUNT = 3;
export const MAX_REEL_SCORE = 6;
const REEL_STRIP = [0, 1, 3, 0, 2, 3] as const;
const REEL_OFFSETS = [0, 2, 4] as const;

export function reelWindow(elapsed: number, reel: number): readonly [number, number, number] {
  const step = Math.floor(elapsed / (820 - 60 * reel)) + REEL_OFFSETS[reel];
  const symbolAt = (offset: number) =>
    REEL_STRIP[(step + offset + REEL_STRIP.length) % REEL_STRIP.length];
  return [symbolAt(-1), symbolAt(0), symbolAt(1)];
}

export function matchingReelRows(windows: readonly (readonly number[])[]): number[] {
  if (windows.length !== REEL_COUNT) return [];
  return [0, 1, 2].filter((row) => windows.every((window) => window[row] === windows[0][row]));
}
