import type Phaser from 'phaser';

const SURFACES = {
  panel: [0x59416c, 0x30213f, 0xad83bf],
  plum: [0x775592, 0x39254f, 0xbb9bd9],
  pearl: [0xfcf4ff, 0xe2ccea, 0xeacdf4],
  gold: [0xffefa9, 0xd8a861, 0xffe9ae],
} as const;

export const ENAMEL_INK = '#fff6e4';
export const ENAMEL_SOFT_INK = '#decce8';
export type EnamelTone = keyof typeof SURFACES;

function blend(a: number, b: number, mix: number): number {
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - mix) + ((b >> shift) & 255) * mix);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** Rounded satin gradient rendered with solid bands so it also works in Phaser Canvas mode. */
export function drawEnamel(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  tone: EnamelTone,
  radius: number,
  focused = false,
): void {
  const [top, bottom, edge] = SURFACES[tone];
  const left = x - width / 2;
  const upper = y - height / 2;
  graphics.fillStyle(0x160e24, 0.34).fillRoundedRect(left, upper + 5, width, height, radius);
  graphics.fillStyle(bottom).fillRoundedRect(left, upper, width, height, radius);
  // Match the base at both ends so the gradient bands blend into the rounded edge.
  graphics.fillStyle(top).fillRoundedRect(left, upper, width, height / 2, {
    tl: radius,
    tr: radius,
    bl: 0,
    br: 0,
  });
  const slices = tone === 'panel' ? 56 : 28;
  const band = height / slices;
  for (let i = 0; i < slices; i += 1) {
    const corner = Math.max(0, radius - Math.min(i, slices - 1 - i) * band);
    const inset = radius - Math.sqrt(radius * radius - corner * corner) + 1;
    const colour = blend(top, bottom, i / (slices - 1));
    graphics.fillStyle(colour).fillRect(left + inset, upper + i * band, width - 2 * inset, band);
  }
  graphics
    .lineStyle(1, 0xffecff, 0.21)
    .strokeRoundedRect(left + 4, upper + 4, width - 8, height - 8, radius - 4);
  graphics
    .lineStyle(focused ? 3 : 2, focused ? 0xffe4a8 : edge, 1)
    .strokeRoundedRect(left, upper, width, height, radius);
}
