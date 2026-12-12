export const CLAW_TRIES = 3;
export const CLAW_TOYS = [
  { x: 352, y: 306, radius: 62, symbol: '☁', colour: 0xc9ddf2 },
  { x: 634, y: 273, radius: 47, symbol: '✦', colour: 0xfad48d },
  { x: 858, y: 335, radius: 54, symbol: '♥', colour: 0xefabc4 },
  { x: 480, y: 449, radius: 51, symbol: '☾', colour: 0xd8b9e8 },
  { x: 753, y: 468, radius: 58, symbol: '◈', colour: 0x9fdbca },
] as const;

export function findClawToy(x: number, y: number, caught: ReadonlySet<number>): number {
  let best = -1;
  let closest = Infinity;
  CLAW_TOYS.forEach((toy, index) => {
    if (caught.has(index)) return;
    const distance = Math.hypot(toy.x - x, toy.y - y);
    if (distance <= toy.radius && distance < closest) {
      best = index;
      closest = distance;
    }
  });
  return best;
}
