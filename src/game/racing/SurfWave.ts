/** A wave crest rises and falls continuously on the shared simulation clock. */
export interface SurfWaveProfile {
  minHeight: number;
  maxHeight: number;
  periodSeconds: number;
  phaseSeconds: number;
}

/** The same height must drive clearance and rendered crest position. */
export function sampleSurfWaveHeight(profile: SurfWaveProfile, elapsedSeconds: number): number {
  const phase = ((elapsedSeconds + profile.phaseSeconds) / profile.periodSeconds) * 2 * Math.PI;
  const fraction = (1 - Math.cos(phase)) / 2;
  return profile.minHeight + (profile.maxHeight - profile.minHeight) * fraction;
}

