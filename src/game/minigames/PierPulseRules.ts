export const PIER_PULSE_PHRASES = [
  [0, 2, 1],
  [3, 1, 0, 2],
  [2, 0, 3, 1, 3],
] as const;

export const PIER_PULSE_MAX_SCORE = PIER_PULSE_PHRASES.reduce(
  (total, phrase) => total + phrase.length,
  0,
);
export const PIER_PULSE_BEAT = 720;

export function pierPulseBeat(elapsed: number, beatMs: number, noteCount: number): number {
  return Math.max(0, Math.min(noteCount - 1, Math.floor(elapsed / beatMs)));
}
