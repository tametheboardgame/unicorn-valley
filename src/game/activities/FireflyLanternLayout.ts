import { arcadeViewport } from '../minigames/ArcadeLayout';
const positions = [
  [250, 220],
  [580, 180],
  [930, 250],
  [760, 430],
  [360, 470],
  [1030, 500],
  [610, 330],
  [190, 520],
];
export function lanternLayout(viewWidth: number, viewHeight: number) {
  const view = arcadeViewport(viewWidth, viewHeight);
  const { width: w, height: h, unit, tall } = view;
  const button = Math.max(64, Math.ceil(48 * unit));
  const font = Math.max(21, Math.ceil(14 * unit));
  const cx = w / 2;
  const band = tall ? button * 2 + font * 3 + 48 : button + font * 2 + 24;
  const bottom = h - (tall ? button + font * 3 + 48 : button + 28);
  const minHit = Math.ceil(48 * unit);
  const field = (index: number, visit: number) => {
    // The first loop keeps the released route. Later loops reflect and reverse
    // it, so a child can learn the clearings without memorising every light.
    const loop = Math.floor(index / positions.length) + visit;
    const step = index % positions.length;
    const [x, y] = positions[loop % 4 > 1 ? (8 - step) % 8 : step];
    const px = loop % 2 ? 1280 - x : x;
    const py = loop % 4 > 1 ? 700 - y : y;
    return {
      x: tall ? cx + ((py - 350) * (w - 188)) / 340 : (px * w) / 1280,
      y: band + 92 + (bottom - band - 168) * (tall ? (px - 190) / 900 : (py - 180) / 340),
    };
  };
  const stacked = tall || w < 940 || w / unit < 640;
  return { ...view, cx, button, font, band, bottom, field, minHit, stacked };
}
export type LanternLayout = ReturnType<typeof lanternLayout>;
