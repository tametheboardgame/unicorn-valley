export type Point = { x: number; y: number };
export type Pin = Point & { r: number; spring?: boolean; travel?: number };
export interface Green {
  par: number;
  hint: string;
  tee: Point;
  cup: Point;
  pins: Pin[];
  bridges?: { x: number; y: number }[];
  portal?: [Point, Point];
  slope?: number;
}
const tee = { x: 90, y: 220 },
  cup = { x: 810, y: 220 };
export const greens: Green[] = [
  {
    par: 2,
    hint: 'Drag towards the flag and release. The dots show your path.',
    tee,
    cup,
    pins: [],
  },
  {
    par: 3,
    hint: 'Bank off the top rail to curl around the shell.',
    tee: { x: 90, y: 280 },
    cup: { x: 810, y: 280 },
    pins: [{ x: 450, y: 285, r: 115 }],
  },
  {
    par: 3,
    hint: 'Wait for the pearl to swing away, then shoot through.',
    tee,
    cup,
    pins: [{ x: 450, y: 220, r: 68, travel: 128 }],
  },
  {
    par: 4,
    hint: 'Pinball! Bounce off the glowing drums for extra speed.',
    tee,
    cup,
    pins: [
      [250, 164],
      [445, 259],
      [640, 160],
      [625, 360],
      [290, 360],
    ].map(([x, y]) => ({ x, y, r: 64, spring: true })),
  },
  {
    par: 4,
    hint: 'Cross both star bridges. A splash returns you to your last shot.',
    tee: { x: 90, y: 130 },
    cup: { x: 810, y: 310 },
    pins: [
      { x: 450, y: 60, r: 48, spring: true },
      { x: 450, y: 380, r: 48, spring: true },
    ],
    bridges: [
      { x: 290, y: 95 },
      { x: 610, y: 345 },
    ],
    slope: 22,
  },
  {
    par: 4,
    hint: 'Aim into the violet vortex to skip the moon, or bank around it.',
    tee,
    cup,
    pins: [
      ...Array.from({ length: 11 }, (_, i) => {
        const a = (i - 5) * 0.34;
        return {
          x: 530 - 155 * Math.cos(a),
          y: 220 + 141 * Math.sin(a),
          r: 34,
        };
      }),
      { x: 655, y: 96, r: 46, spring: true },
      { x: 655, y: 344, r: 46, spring: true },
    ],
    portal: [
      { x: 227, y: 103 },
      { x: 548, y: 220 },
    ],
  },
];
