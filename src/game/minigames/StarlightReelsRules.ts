export const REEL_SYMBOLS = ['Star', 'Moon', 'Shell', 'Lantern'] as const;
export const REEL_COUNT = 3;
export const MAX_REEL_SCORE = 6;
const REEL_STRIP = [0, 1, 3, 0, 2, 3] as const;
const REEL_OFFSETS = [0, 2, 4] as const;

export function reelFrame(elapsed: number, reel: number) {
  const step = elapsed / (560 - 55 * reel) + REEL_OFFSETS[reel];
  const centre = Math.round(step);
  const symbols = [-2, -1, 0, 1, 2].map(
    (offset) => REEL_STRIP[(centre + offset + REEL_STRIP.length) % REEL_STRIP.length],
  );
  return { symbols, offset: step - centre };
}

export function reelWindow(elapsed: number, reel: number): readonly number[] {
  return reelFrame(elapsed, reel).symbols.slice(1, 4);
}

export function matchingReelRows(windows: readonly (readonly number[])[]): number[] {
  if (windows.length !== REEL_COUNT) return [];
  return [0, 1, 2].filter((row) => windows.every((window) => window[row] === windows[0][row]));
}
