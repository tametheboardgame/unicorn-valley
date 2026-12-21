export function arcadeViewport(viewWidth: number, viewHeight: number) {
  // Use the same pixel budget as the 16:9 game even when the tablet is nearly square.
  const unit = Math.min(
    1280 / Math.max(viewWidth, viewHeight),
    Math.sqrt((1280 * 720) / (viewWidth * viewHeight)),
  );
  const width = Math.floor(viewWidth * unit);
  const height = Math.floor(viewHeight * unit);
  const tall = height > width * 1.03;
  const ratio = Math.max(width, height) / 1280;
  const touch = Math.max(Math.round(56 * ratio), Math.ceil(44 * unit));
  return { width, height, unit, ratio, tall, touch };
}

export function arcadeLayout(viewWidth: number, viewHeight: number) {
  const view = arcadeViewport(viewWidth, viewHeight);
  const { width: w, height: h, tall, touch, unit, ratio } = view;
  const stacked = tall || w / unit < 625;
  const font = Math.max(18 * ratio, 14 * unit);
  const header = stacked
    ? Math.max(150 * ratio, touch + font * 3.25 + 29)
    : Math.max(98 * ratio, touch + font * 1.35 + 15);
  const footer = stacked ? touch + font * 1.55 + 45 : Math.max(88 * ratio, touch + 32);
  const margin = Math.max(17 * ratio, 9 * unit);
  const actionWidth = stacked
    ? Math.min(w * 0.82, Math.max(380 * ratio, 200 * unit))
    : Math.max(278 * ratio, 183 * unit);
  return {
    ...view,
    stacked,
    font,
    header,
    footer,
    margin,
    actionWidth,
    cx: w / 2,
    cy: (header + h - footer) / 2,
    bw: w - margin * 2,
    bh: h - header - footer,
  };
}
export type ArcadeLayout = ReturnType<typeof arcadeLayout>;

/** Cloth coordinates stay in the original physics space even on a vertical table. */
export function billiardLayout(view: ArcadeLayout) {
  const { cy, bw, bh, tall, touch, ratio } = view;
  // A side fader buys an extra row of cloth on wide phones, but costs space on 4:3 screens.
  const rail = Math.max(120 * ratio, touch * 2.15);
  const vertical = !tall && (bw - rail) / 840 > (bh - touch - 24 * ratio) / 408;
  const cx = view.cx - (vertical ? rail / 2 : 0);
  const controlHeight = vertical ? 0 : touch + 24 * ratio;
  const scale = Math.min(
    (bw - (vertical ? rail : 0)) / (tall ? 408 : 840),
    (bh - controlHeight) / (tall ? 840 : 408),
  );
  const middle = cy - controlHeight / 2;
  const map = (x: number, y: number) =>
    tall
      ? { x: cx + (y - 168) * scale, y: middle + (384 - x) * scale }
      : { x: cx + (x - 384) * scale, y: middle + (y - 168) * scale };
  const unmap = (x: number, y: number) =>
    tall
      ? { x: 384 - (y - middle) / scale, y: 168 + (x - cx) / scale }
      : { x: 384 + (x - cx) / scale, y: 168 + (y - middle) / scale };
  const gap = view.font * 2.9;
  const length = vertical ? bh - gap - 58 : Math.min(bw * 0.65, 690 * ratio);
  const x = vertical ? view.cx + (bw - rail) / 2 : cx + bw * 0.105;
  const y = vertical ? cy + gap / 2 : cy + bh / 2 - controlHeight / 2;
  const slider = {
    x,
    y,
    vertical,
    length,
    rail,
    width: vertical ? touch : length + 34,
    height: vertical ? length + 34 : touch,
    at: (power: number) => ({
      x: vertical ? x : x + (power - 0.5) * length,
      y: vertical ? y + (0.5 - power) * length : y,
    }),
    power: (px: number, py: number) => 0.5 + (vertical ? y - py : px - x) / length,
  };
  return { map, unmap, scale, middle, cx, slider };
}
