import type { TablePoint } from './ArcadeTablePhysics';
import { PIER_PUCK_TABLE } from './PierPuckRules';

export interface PuckSurface {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Keep one unmodified physics table. Only the camera-facing artwork and input mapping scale. */
export function pierPuckLayout(viewWidth: number, viewHeight: number) {
  // Use the same pixel budget as the 16:9 game even when the tablet is nearly square.
  const unit = Math.min(
    1280 / Math.max(viewWidth, viewHeight),
    Math.sqrt((1280 * 720) / (viewWidth * viewHeight)),
  );
  const width = Math.floor(viewWidth * unit);
  const height = Math.floor(viewHeight * unit);
  const tall = height > width * 1.03;
  const compact = height < 660;
  const ratio = Math.max(width, height) / 1280;
  const touch = Math.max(Math.round(56 * ratio), Math.ceil(44 * unit));
  const header = tall
    ? Math.max(207 * ratio, touch * 2 + 48)
    : Math.max(84 * ratio, touch + 26 * ratio);
  const footer = tall ? Math.max(185 * ratio, touch + 105) : Math.max(92 * ratio, touch + 22);
  const gap = (tall ? 32 : compact ? 19 : 26) * ratio;
  const scale = Math.min(
    (width - 2 * gap) / PIER_PUCK_TABLE.width,
    (height - header - footer - 2 * gap) / PIER_PUCK_TABLE.height,
  );
  const rinkWidth = PIER_PUCK_TABLE.width * scale;
  const rinkHeight = PIER_PUCK_TABLE.height * scale;
  const spare = height - header - footer - rinkHeight - gap * 2;
  // The extra space on a tall tablet lets a second, optional drag surface keep fingers off the puck.
  const padHeight = tall && spare > 204 ? Math.min(spare - 85, width * 0.43) : 0;
  const rink = {
    x: (width - rinkWidth) / 2,
    y: header + gap + (spare - (padHeight ? padHeight + 70 : 0)) / 2,
    width: rinkWidth,
    height: rinkHeight,
  };
  const pad = padHeight
    ? { x: gap, y: rink.y + rinkHeight + 69, width: width - 2 * gap, height: padHeight }
    : null;
  return { width, height, scale, rink, pad, header, footer, tall, touch, unit, ratio };
}

export type PierPuckLayout = ReturnType<typeof pierPuckLayout>;

export function malletTarget(surface: PuckSurface, point: TablePoint, pad: boolean): TablePoint {
  const fraction = (point.y - surface.y) / surface.height;
  return {
    x: ((point.x - surface.x) / surface.width) * PIER_PUCK_TABLE.width,
    y: (pad ? (1 + fraction) / 2 : fraction) * PIER_PUCK_TABLE.height,
  };
}
