import { arcadeViewport } from '../minigames/ArcadeLayout';
import type { PondLeapCourseDefinition } from './PondLeapRules';

export function pondLayout(w: number, h: number, course: PondLeapCourseDefinition) {
  const view = arcadeViewport(w, h);
  const { width, height, tall, unit } = view;
  const cx = width / 2;
  const button = Math.max(58, Math.ceil(48 * unit));
  const font = Math.max(21, Math.round(14 * unit));
  const header = tall ? button * 2 + 38 : button + 30;
  const footer = height - (tall ? button + 220 : button + 112);
  const centre = (footer + header) / 2;
  const span = footer - header;
  const vertical = tall && span > width * 0.75;
  const size = vertical
    ? Math.min(1.25, width / 475, span / 620)
    : Math.min(1.08, width / 1190, span / 330);
  const points = course.pads.map(({ x, y }) =>
    vertical
      ? {
          x: cx + ((y - 340) * width) / 540,
          y: footer - 51 - ((x - 190) / 890) * (span - 144),
        }
      : {
          x: (x * width) / 1280,
          y: centre + span * (0.09 + (y - 340) / 440),
        },
  );
  const reserved = Math.max(132, Math.ceil(128 * unit));
  const side = Math.min(tall ? (width - reserved - 32) / 2 : width * 0.19, 208);
  const optionsX = tall ? 26 + 1.5 * side : width - side / 2 - reserved;
  const titleX = tall ? cx : cx - (reserved - 14) / 2;
  const titleWidth = Math.min(tall ? width - 32 : width - 2 * side - reserved - 50, 522);
  const meterY = tall ? footer + 100 : footer + button / 2 + 57;
  const meterWidth = width * (tall ? 0.83 : 0.54);
  return {
    ...view,
    button,
    cx,
    font,
    header,
    footer,
    centre,
    points,
    size,
    meterY,
    meterWidth,
    vertical,
    side,
    optionsX,
    titleWidth,
    titleX,
  };
}
export type PondLayout = ReturnType<typeof pondLayout>;
