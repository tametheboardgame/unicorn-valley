import type { MapleCakeScoreBreakdown } from './MapleBakingActivity';

export const BAKING_LEVELS = ['Guided', 'Classic', 'Expert'] as const;
export type BakingLevel = (typeof BAKING_LEVELS)[number];

// All styles keep the established scoring weights, prices and outcome thresholds.
// Guidance shortens a gesture, never credits an unplayed station.
export const BAKING_CHALLENGES = {
  Guided: {
    pour: 0.00032,
    turns: 1,
    waves: 3,
    tolerance: 85,
    dropX: 150,
    dropY: 82,
    hint: 'Slower pours, one stir and gentle waves.',
  },
  Classic: {
    pour: 0.00046,
    turns: 2,
    waves: 5,
    tolerance: 65,
    dropX: 132,
    dropY: 68,
    hint: 'Two stirs, a wobbly stack and five icing bends.',
  },
  Expert: {
    pour: 0.00046,
    turns: 3,
    waves: 7,
    tolerance: 42,
    dropX: 60,
    dropY: 36,
    hint: 'Three stirs, precise stacking and seven icing bends.',
  },
} as const;

export function advanceIcing(current: number, point: number, yError: number, level: BakingLevel) {
  // A tap at the finish used to award an entire wave. Allow small steps on
  // either side of the current bead so lifting a finger is harmless.
  if (point < current || point > current + 0.16 || point > 1 || !Number.isFinite(point + yError))
    return null;
  if (point === current) return null;
  return {
    progress: point,
    quality: Math.max(0, 1 - Math.abs(yError) / BAKING_CHALLENGES[level].tolerance),
  };
}

const COACH = {
  ingredients: 'Let go as the mixture reaches the line.',
  mixing: 'Follow the ring in one direction.',
  stacking: 'Match the centre of each layer to its outline.',
  icing: 'Start on the bead and follow each bend.',
} as const;
export function bakingTip(scores: MapleCakeScoreBreakdown) {
  const names = Object.keys(COACH) as (keyof typeof COACH)[];
  const weakest = names.reduce((a, b) => (scores[a] <= scores[b] ? a : b));
  return scores[weakest] >= 95 ? 'Beautiful technique! Try a new cake style.' : COACH[weakest];
}
