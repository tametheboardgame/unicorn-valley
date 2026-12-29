import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import type Phaser from 'phaser';
import { CRYSTAL_CASCADE_RACE_ID, BROOK_BRIDGE_RUN_RACE_ID } from '../../content/r5RaceIds';
import { getRaceScenery } from './RaceScenery';
import { raceRise } from './RaceTerrain';

const hex = (value: number) => '#' + value.toString(16).padStart(6, '0');

// Paint the surface once per visit. The rough edge, two worn lanes and glints
// stay fixed in course space, including in reduced-motion mode.
export function paintStrip(ctx: CanvasRenderingContext2D, id: string, deck = false) {
  const palette = getRaceScenery(id);
  const cascade = id === CRYSTAL_CASCADE_RACE_ID;
  const shore = palette.landmark === 'dune';
  const grass = deck ? '#53b4c4' : cascade ? '#518c81' : hex(palette.verge);
  const rim = hex(palette.rim);
  const surface = cascade ? '#70d6dc' : deck ? '#d19867' : hex(palette.track);
  const fill = (top: number, depth: number, ...stops: string[]) => {
    const wash = ctx.createLinearGradient(0, top, 0, top + depth);
    stops.forEach((c, i) => {
      wash.addColorStop(i / (stops.length - 1), c);
    });
    ctx.fillStyle = wash;
    ctx.fillRect(0, top, 1024, depth);
  };
  fill(11, 309, grass, grass, shore ? '#bf9169' : cascade ? '#277b91' : '#275e56');
  fill(17, 138, grass, rim, surface, surface, rim, surface, surface, rim, grass);
  fill(17, 138, '#34144045', '#542e2700', '#ffffff12', '#41173532');
  fill(16, 9, grass, rim, rim, '#814d3944');
  fill(148, 14, rim, grass, '#2f193832');
  let seed = 83;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  if (deck) {
    for (let x = 0; x < 1024; x += 32) {
      ctx.fillStyle = '#783f39';
      ctx.fillRect(x, 21, 2, 130);
      ctx.fillStyle = '#ffe7aa';
      ctx.fillRect(x + 2, 21, 2, 130);
      ctx.fillStyle = '#674b45';
      for (const y of [31, 139]) ctx.fillRect(x + 15, y, 4, 4);
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = random() * 1024;
    const y = random() * 310;
    const road = y > 18 && y < 150;
    ctx.fillStyle = random() > 0.5 ? '#fff7c5' : '#462845';
    ctx.globalAlpha = road ? 0.05 + random() * 0.15 : 0.09 + random() * 0.14;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      (road && cascade ? 23 : 6) * random() + 1,
      random() * 1.9 + 0.4,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  if (deck) {
    fill(151, 16, '#fed492', '#9b6349', '#603f46');
    fill(167, 150, '#438ea9', '#87deda', '#4f9cb1');
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = '#fffde1';
      ctx.globalAlpha = random() * 0.55;
      ctx.fillRect(random() * 1024, 172 + random() * 96, 4 + random() * 41, 1 + random() * 3);
    }
  }
  for (let i = 0; !deck && i < 690; i++) {
    const x = random() * 1024;
    const y = i % 2 ? 16 : 161 + random() * 100;
    ctx.globalAlpha = 0.32 + random() * 0.47;
    ctx.fillStyle = i % 3 ? grass : shore ? rim : '#b9d374';
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.lineTo(x - 5 + random() * 13, y - 6 - random() * 10);
    ctx.lineTo(x + 4, y);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Brook Bridge Run crosses the water twice, with a bank between the decks.
export function isBridge(progress: number, id: string) {
  return (
    id === BROOK_BRIDGE_RUN_RACE_ID &&
    (Math.abs(progress - 820) < 260 || Math.abs(progress - 2760) < 305)
  );
}

export function paintTrack(
  scene: Phaser.Scene,
  id: string,
  start: number,
  base: number,
  width: number,
) {
  const source = document.createElement('canvas');
  source.width = 1024;
  source.height = 320;
  const ctx = source.getContext('2d');
  if (!ctx) return;
  paintStrip(ctx, id);
  const bridge = id === BROOK_BRIDGE_RUN_RACE_ID ? (source.cloneNode() as HTMLCanvasElement) : null;
  const deck = bridge?.getContext('2d');
  if (deck) paintStrip(deck, id, true);
  // Use small textures even on tablets with a 2048px texture limit.
  for (let x = 0; x < width; ) {
    const size = Math.min(width - x, x === 0 ? start + 160 : 960);
    const key = 'race-surface-' + x;
    const painted = createPaintedCanvasTexture(scene, key, size, 342, (brush) => {
      for (let i = 0; i < size; i++) {
        const y = 100 - raceRise(id, x + i - start);
        const strip = bridge && isBridge(x + i - start, id) ? bridge : source;
        brush.drawImage(strip, (x + i) % 1024, 0, 1, 320, i, y, 1, 320);
      }
    });
    if (!painted) throw new Error('Missing race surface');
    const tile = painted.texture;
    const top = base - 173;
    if (x === 0) {
      // Expose the actual flat 138px starting lane separately from its shoulders.
      for (const [offset, h, name] of [
        [100, 17, 'rear'],
        [117, 138, 'race-land-track'],
        [255, 87, 'front'],
      ] as const) {
        tile.add(name, 0, 0, offset, size, h);
        scene.add
          .image(size / 2, top + offset + h / 2, key, name)
          .setName(name)
          .setDepth(4);
      }
    } else scene.add.image(x, top, key).setOrigin(0).setDepth(4);
    scene.events.once('shutdown', () => scene.textures.remove(key));
    x += size;
  }
}
