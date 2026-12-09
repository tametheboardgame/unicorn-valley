/** A continuous moving water surface. Both simulation and art sample this exact field. */
export interface SurfTerrainProfile {
  swellHeight: number;
  swellLength: number;
  chopHeight: number;
  chopLength: number;
  rollSpeed: number;
  phase: number;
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
  return {
    height:
      14 +
      (profile.swellHeight * (1 - Math.cos(a))) / 2 +
      (profile.chopHeight * (1 - Math.cos(b))) / 2,
    slope:
      (profile.swellHeight * k * Math.sin(a) + profile.chopHeight * q * Math.sin(b)) / 2,
    curvature:
      (profile.swellHeight * k * k * Math.cos(a) +
        profile.chopHeight * q * q * Math.cos(b)) /
      2,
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
    profile.rollSpeed <= 100
  );
}
