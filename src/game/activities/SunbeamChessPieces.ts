import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import type { Color, PieceSymbol } from 'chess.js';
import type Phaser from 'phaser';

// Shared 48-unit silhouettes. Colour-font pawn substitution on tablets can
// otherwise turn a black pawn into a full-colour emoji with a different scale.
const silhouettes: Record<PieceSymbol, string> = {
  p: 'M13 37 Q19 32 19 24 A9 9 0 1 1 29 24 Q29 32 35 37 Z',
  r: 'M11 37 Q16 33 15 21 L10 17 V7 H16 V12 H21 V7 H27 V12 H32 V7 H38 V17 L33 21 Q32 33 37 37 Z',
  n: 'M11 37 Q11 32 20 25 L22 20 L13 24 L7 19 L15 10 L15 4 L22 8 Q33 7 37 19 L34 18 Q39 24 37 34 L39 37 Z',
  b: 'M11 37 Q20 33 18 26 Q9 20 24 5 Q39 20 30 26 Q28 33 37 37 Z',
  q: 'M13 37 Q18 33 14 26 L6 13 L17 20 L14 7 L22 18 L24 5 L27 18 L34 7 L31 20 L42 13 L34 26 Q30 33 35 37 Z',
  k: 'M13 37 Q18 32 15 27 C1 13 16 9 24 18 C32 9 47 13 33 27 Q30 32 35 37 Z',
};
const details: Record<PieceSymbol, string> = {
  p: 'M18 26 Q24 28 30 26',
  r: 'M15 21 H33 M19 24 V31',
  n: 'M19 14 h1 M27 16 Q30 21 22 28 Q19 31 19 34 M11 20 l1 -1',
  b: 'M29 13 L23 21 M17 26 Q24 28 31 26',
  q: 'M14 26 Q24 23 34 26 M16 30 H32',
  k: 'M15 27 Q24 24 33 27 M17 31 H31 M24 18 V22',
};
export function sunbeamPieceTexture(
  scene: Phaser.Scene,
  colour: Color,
  piece: PieceSymbol,
): string {
  const key = 'sunbeam-token-' + colour + '-' + piece;
  if (scene.textures.exists(key)) return key;
  const painted = createPaintedCanvasTexture(scene, key, 144, 144, (ctx) => {
    ctx.scale(3, 3);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const light = colour === 'w';
    const ink = light ? '#4c2e4b' : '#241934';
    const trim = light ? '#ffffff' : '#ffe9ba';
    const shade = ctx.createLinearGradient(10, 0, 38, 0);
    shade.addColorStop(0, light ? '#f4bb67' : '#49356e');
    shade.addColorStop(0.35, light ? '#ffffff' : '#72548a');
    shade.addColorStop(0.78, light ? '#fff2d4' : '#38224f');
    shade.addColorStop(1, light ? '#df9b58' : '#251737');
    const shape = new Path2D(silhouettes[piece]);
    if (piece === 'k')
      shape.addPath(new Path2D('M22 16 V11 H18 V7 H22 V3 H26 V7 H30 V11 H26 V16 Z'));
    const base = new Path2D('M10 37 Q24 34 38 37 L40 42 Q24 45 8 42 Z');
    for (const path of [shape, base]) {
      ctx.strokeStyle = trim;
      ctx.lineWidth = 4.5;
      ctx.stroke(path);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.stroke(path);
      ctx.fillStyle = shade;
      ctx.fill(path);
    }
    ctx.strokeStyle = light ? '#67435b' : '#f5d3a3';
    ctx.lineWidth = 1.9;
    ctx.stroke(new Path2D(details[piece]));
  });
  if (!painted) throw new Error('Unable to draw Sunbeam Chess piece');
  return key;
}
