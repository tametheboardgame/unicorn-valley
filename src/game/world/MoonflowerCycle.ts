export const varieties = ['lilac', 'rose', 'frost'] as const;
export type Variety = (typeof varieties)[number];
export const stages = ['A', 'B', 'C'] as const;

// Eleanor's west-to-east sweep. Stable local offsets keep the whole grove within 35 seconds.
export function bloomDelay(x: number, id: number): number {
  const across = Math.min(1, Math.max(0, (x - 1950) / 570));
  const noise = (Math.imul(id + 1, 0x9e3779b1) >>> 0) / 4294967296;
  return 32 * (across - 0.5) + 3 * (noise - 0.5);
}

export function bloomAt(seconds: number, delay: number) {
  const t = (seconds - delay + 90) % 90;
  const phase = Math.floor(t / 30);
  const u = Math.max(0, ((t % 30) - 24) / 6);
  return { from: stages[phase], to: stages[(phase + 1) % 3], blend: u * u * (3 - 2 * u) };
}

// Permanent plants and their detachable pickups share one set of quest coordinates.
export const seedPlants = [
  { id: 'west', x: 2020, y: 1190, variety: 'rose' },
  { id: 'middle', x: 2240, y: 1335, variety: 'frost' },
  { id: 'east', x: 2440, y: 1450, variety: 'lilac' },
] as const;
