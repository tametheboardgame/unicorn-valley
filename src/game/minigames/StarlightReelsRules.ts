export const REEL_SYMBOLS = ['Star', 'Moon', 'Shell', 'Lantern'] as const;
export const REEL_COUNT = 3;
export const MAX_REEL_SCORE = 6;
const REEL_STRIP = [0, 1, 3, 0, 2, 3] as const;
export const REEL_CABINETS = [
  { variantId: 'easy', id: 'starlight-reels', level: 'Easy', stepMs: 560, colour: 0x825d8a },
  {
    variantId: 'medium',
    id: 'starlight-reels-medium',
    level: 'Medium',
    stepMs: 385,
    colour: 0x467d88,
  },
  { variantId: 'hard', id: 'starlight-reels-hard', level: 'Hard', stepMs: 245, colour: 0xa45e79 },
] as const;

export function getReelCabinet(variantId?: string) {
  return REEL_CABINETS.find((cabinet) => cabinet.variantId === variantId) ?? REEL_CABINETS[0];
}

const REEL_OFFSETS = [0, 2, 4] as const;

export function reelFrame(elapsed: number, reel: number, stepMs: number = REEL_CABINETS[0].stepMs) {
  const step = elapsed / (stepMs - 55 * reel) + REEL_OFFSETS[reel];
  const centre = Math.round(step);
  const symbols = [-2, -1, 0, 1, 2].map(
    (offset) => REEL_STRIP[(centre + offset + REEL_STRIP.length) % REEL_STRIP.length],
  );
  return { symbols, offset: step - centre };
}

export function reelWindow(elapsed: number, reel: number, stepMs?: number): readonly number[] {
  return reelFrame(elapsed, reel, stepMs).symbols.slice(1, 4);
}

export function matchingReelRows(windows: readonly (readonly number[])[]): number[] {
  if (windows.length !== REEL_COUNT) return [];
  return [0, 1, 2].filter((row) => windows.every((window) => window[row] === windows[0][row]));
}

// Preview the same snapped positions Stop uses. A pair is never scored as a win.
export function practiceReelGuide(
  variant: string,
  locked: readonly (readonly number[])[],
  active: readonly number[],
) {
  if (!locked.length || locked.length >= REEL_COUNT || variant === 'hard') return [];
  const columns = variant === 'easy' ? [...locked, active] : locked;
  if (columns.length < 2) return [];
  return [0, 1, 2].filter((row) => columns.every((column) => column[row] === columns[0][row]));
}
