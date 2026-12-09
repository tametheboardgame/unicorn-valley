/** A continuous moving water surface. Both simulation and art sample this exact field. */
export interface SurfTerrainProfile {
  swellHeight: number;
  swellLength: number;
  chopHeight: number;
  chopLength: number;
  rollSpeed: number;
  phase: number;
  /** Optional amplitude envelope for longer courses; regional profiles are unchanged. */
  variation?: number;
}

export interface SurfSurfaceSample {
  height: number;
  slope: number;
  curvature: number;
}

export function sampleSurfSurface(
  profile: SurfTerrainProfile,
  progress: number,
  elapsedSeconds: number,
): SurfSurfaceSample {
  // Two differently spaced travelling swells create alternating small and large hills.
  const u = progress + profile.rollSpeed * elapsedSeconds;
  const k = (2 * Math.PI) / profile.swellLength;
  const q = (2 * Math.PI) / profile.chopLength;
  const a = k * u + profile.phase;
  const b = q * u + profile.phase * 1.7;
  if (!profile.variation) {
    return {
      height:
        14 +
        (profile.swellHeight * (1 - Math.cos(a))) / 2 +
        (profile.chopHeight * (1 - Math.cos(b))) / 2,
      slope: (profile.swellHeight * k * Math.sin(a) + profile.chopHeight * q * Math.sin(b)) / 2,
      curvature:
        (profile.swellHeight * k * k * Math.cos(a) + profile.chopHeight * q * q * Math.cos(b)) / 2,
    };
  }
  const height =
    (profile.swellHeight * (1 - Math.cos(a)) + profile.chopHeight * (1 - Math.cos(b))) / 2;
  const slope = (profile.swellHeight * k * Math.sin(a) + profile.chopHeight * q * Math.sin(b)) / 2;
  const curvature =
    (profile.swellHeight * k * k * Math.cos(a) + profile.chopHeight * q * q * Math.cos(b)) / 2;
  const variation = profile.variation ?? 0;
  const w = (2 * Math.PI) / 4600;
  const envelope = 1 - (variation * (1 + Math.cos(w * u))) / 2;
  const derivative = (variation * w * Math.sin(w * u)) / 2;
  const secondDerivative = (variation * w * w * Math.cos(w * u)) / 2;
  return {
    height: 14 + envelope * height,
    slope: envelope * slope + derivative * height,
    curvature: envelope * curvature + 2 * derivative * slope + secondDerivative * height,
  };
}

export function isValidSurfTerrain(profile: SurfTerrainProfile): boolean {
  return (
    Object.values(profile).every(Number.isFinite) &&
    profile.swellHeight > 0 &&
    profile.chopHeight > 0 &&
    profile.swellHeight + profile.chopHeight <= 230 &&
    profile.swellLength >= 400 &&
    profile.chopLength >= 240 &&
    profile.swellLength !== profile.chopLength &&
    profile.rollSpeed > 0 &&
    profile.rollSpeed <= 100 &&
    (profile.variation === undefined || (profile.variation >= 0 && profile.variation <= 0.65))
  );
}
