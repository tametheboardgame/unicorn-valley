const WIDTH = 244;
const HEIGHT = 202;
const PIVOT_X = 137;
const PIVOT_Y = 92;
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

// Backwards coordinate mapping on the composed, actual painted player frame.
// A smooth neck-to-body transition keeps the complete hair silhouette connected;
// pixels below the shoulders are unchanged and no mask edge can split the mane.
export function bagLookSourcePoint(x: number, y: number, bow: number): { x: number; y: number } {
  const weight = smooth((x - 65) / 65) * smooth((156 - y) / 58);
  const angle = -Math.max(0, Math.min(1, bow)) * 0.78;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const dx = x - PIVOT_X,
    dy = y - PIVOT_Y;
  const ox = PIVOT_X + cos * dx - sin * dy;
  const oy = PIVOT_Y + sin * dx + cos * dy;
  return { x: x + (ox - x) * weight, y: y + (oy - y) * weight };
}

function samplePixel(
  source: Uint8ClampedArray,
  dest: Uint8ClampedArray,
  index: number,
  x: number,
  y: number,
): void {
  const left = Math.floor(x),
    top = Math.floor(y);
  const u = x - left,
    v = y - top;
  let a = 0,
    r = 0,
    g = 0,
    b = 0;
  for (let row = 0; row <= 1; row++) {
    for (let column = 0; column <= 1; column++) {
      const sx = left + column,
        sy = top + row;
      if (sx < 0 || sx >= WIDTH || sy < 0 || sy >= HEIGHT) continue;
      const p = (sy * WIDTH + sx) * 4;
      const weight = (column ? u : 1 - u) * (row ? v : 1 - v) * source[p + 3];
      a += weight;
      r += weight * source[p];
      g += weight * source[p + 1];
      b += weight * source[p + 2];
    }
  }
  dest[index] = a ? r / a : 0;
  dest[index + 1] = a ? g / a : 0;
  dest[index + 2] = a ? b / a : 0;
  dest[index + 3] = a;
}

export function deformBagLookPixels(
  source: Uint8ClampedArray,
  dest: Uint8ClampedArray,
  bow: number,
): void {
  dest.set(source);
  if (bow <= 0) return;
  // Small, fixed 244x202 region; only pixels that may move are resampled.
  for (let y = 0; y < 156; y++) {
    for (let x = 65; x < WIDTH; x++) {
      const point = bagLookSourcePoint(x, y, bow);
      samplePixel(source, dest, (y * WIDTH + x) * 4, point.x, point.y);
    }
  }
}

export function createBagLookPainter(source: HTMLCanvasElement) {
  const sourceContext = source.getContext('2d');
  if (!sourceContext) return null;
  const pixels = sourceContext.getImageData(0, 0, WIDTH, HEIGHT);
  // Reuse the same bounded raster frames through the animation. The temporary
  // cache is released with the bag summon on shutdown.
  const frames = new Map<number, ImageData>();
  return (ctx: CanvasRenderingContext2D, bow: number) => {
    const step = Math.round(Math.max(0, Math.min(1, bow)) * 16);
    if (!step) {
      ctx.putImageData(pixels, 0, 0);
      return;
    }
    let frame = frames.get(step);
    if (!frame) {
      frame = ctx.createImageData(WIDTH, HEIGHT);
      deformBagLookPixels(pixels.data, frame.data, step / 16);
      frames.set(step, frame);
    }
    ctx.putImageData(frame, 0, 0);
  };
}
