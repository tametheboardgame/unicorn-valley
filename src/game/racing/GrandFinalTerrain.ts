/** Authored finale terrain, sampled by the physics and art at the same progress. */
export const LAND_HILLS = [
  { start: 650, end: 3000, height: 74 },
  { start: 3600, end: 6250, height: -46 },
  { start: 6900, end: 8700, height: 56 },
  { start: 9650, end: 12500, height: 95 },
  { start: 13200, end: 15500, height: -55 },
  { start: 16100, end: 18100, height: 68 },
  { start: 18700, end: 21300, height: 88 },
  { start: 22100, end: 24600, height: -46 },
  { start: 25000, end: 26400, height: -32 },
] as const;

export const LAND_DUCK_GATES = [
  { id: 'branch-1', progress: 3300, width: 120 },
  { id: 'branch-2', progress: 7850, width: 135 },
  { id: 'crystal-arch', progress: 12880, width: 150 },
  { id: 'cave-arch', progress: 17380, width: 165 },
  { id: 'woods-branch', progress: 21600, width: 135 },
  { id: 'woods-vines', progress: 24400, width: 155 },
] as const;

export function sampleGrandFinalLand(progress: number): { height: number; slope: number } {
  const hill = LAND_HILLS.find(({ start, end }) => progress > start && progress < end);
  if (!hill) return { height: 0, slope: 0 };
  const phase = (2 * Math.PI * (progress - hill.start)) / (hill.end - hill.start);
  return {
    height: (hill.height * (1 - Math.cos(phase))) / 2,
    slope: (hill.height * Math.PI * Math.sin(phase)) / (hill.end - hill.start),
  };
}

export function grandFinalLandPace(progress: number): number {
  return Math.max(0.78, Math.min(1.22, 1 - 1.65 * sampleGrandFinalLand(progress).slope));
}

export function nextDuckGate(progress: number) {
  return LAND_DUCK_GATES.find(({ progress: centre, width }) => progress <= centre + width / 2);
}

/** Leave a clear recovery/approach between consecutive obstacle types. */
export const LAND_JUMP_POINTS = [
  920, 1940, 4500, 5850, 6900, 9250, 10600, 11740, 14300, 15360, 16220, 18920, 20150, 22900, 25300,
] as const;

/** Cross-fade the colours and regional props over a generous approach to each boundary. */
export function grandFinalThemeBlend(
  progress: number,
  sectionLength: number,
  sectionCount: number,
) {
  const phase = Math.max(0, Math.min(sectionCount - 1, progress / sectionLength - 0.5));
  const from = Math.floor(phase);
  const to = Math.min(sectionCount - 1, from + 1);
  const t = phase - from;
  return { from, to, mix: t * t * (3 - 2 * t) };
}

export function blendRaceColour(a: number, b: number, mix: number): number {
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - mix) + ((b >> shift) & 255) * mix);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
