import { hornWork, type UnicornAppearance } from './UnicornAppearance';

export const FINISHES = ['Natural', 'Rose', 'Lagoon', 'Amethyst', 'Sunset'];
export const BANDS = ['Bare', 'Gold', 'Silver', 'Rose gold'];
export const JEWELS = ['None', 'Ruby', 'Emerald', 'Sapphire', 'Opal'];
export const ENAMEL = ['#ffda78', '#ff619d', '#12d9cf', '#a966ff', '#ff883a'];
export const METAL = ['#000000', '#ffe381', '#e5faff', '#ff9c89'];
export const STONES = ['#000000', '#ff3266', '#0cd9a3', '#558aff', '#fff7ec'];

const cache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

export function ornateHorn(source: HTMLCanvasElement, look: UnicornAppearance): HTMLCanvasElement {
  const key = hornWork(look);
  if (key === '000') return source;
  const [finish, band, jewel] = key.split('').map(Number);
  const variants = cache.get(source) ?? new Map<string, HTMLCanvasElement>();
  const existing = variants.get(key);
  if (existing) return existing;
  const tile = document.createElement('canvas');
  tile.width = source.width;
  tile.height = source.height;
  const ctx = tile.getContext('2d');
  if (!ctx) return source;
  ctx.drawImage(source, 0, 0);
  ctx.scale(tile.width / 100, tile.height / 100);
  ctx.globalCompositeOperation = 'source-atop';
  if (finish) {
    const tint = ctx.createLinearGradient(0, 0, 0, 100);
    tint.addColorStop(0, '#fff5cf');
    tint.addColorStop(0.55, ENAMEL[finish]);
    tint.addColorStop(1, '#642e92');
    ctx.globalAlpha = 0.73;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 100, 100);
    ctx.globalAlpha = 1;
  }
  if (band) {
    for (const y of [49, 72]) {
      ctx.fillStyle = '#843f51';
      ctx.fillRect(0, y, 100, 10);
      ctx.fillStyle = METAL[band];
      ctx.fillRect(0, y, 100, 7);
      ctx.fillStyle = '#ffffed';
      ctx.fillRect(0, y, 100, 2);
    }
  }
  if (jewel) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.moveTo(40, 48);
    ctx.lineTo(59, 63);
    ctx.lineTo(40, 79);
    ctx.lineTo(21, 63);
    ctx.closePath();
    ctx.lineWidth = 5;
    ctx.strokeStyle = METAL[band || 1];
    ctx.stroke();
    ctx.fillStyle = STONES[jewel];
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.fillRect(35, 57, 7, 5);
  }
  if (variants.size >= 12) variants.clear();
  cache.set(source, variants);
  variants.set(key, tile);
  return tile;
}
