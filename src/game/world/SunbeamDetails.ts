import type Phaser from 'phaser';
import type { InteriorBrush } from './InteriorPainting';
import { scenery } from './WorldScenery';

// These are static illustrations. Keep real lettering, hit areas and layer
// ordering on the original scene objects. Paint small symbols at double size.
function detail(
  scene: Phaser.Scene,
  key: string,
  x: number,
  y: number,
  w: number,
  h: number,
  paint: (p: InteriorBrush) => void,
) {
  return scenery(scene, 'sunbeam-art')(
    key,
    x,
    y,
    w * 2,
    h * 2,
    (p) => {
      p.c.scale(2, 2);
      p.c.translate(w / 2, h / 2);
      paint(p);
    },
    0,
  ).setDisplaySize(w, h);
}

const ivory = '#fff5d9';
const cocoa = '#513648';
const pieces = {
  rook: 'M-3 -4H-1.5V-3H-.5V-4H.5V-3H1.5V-4H3V-1L2 0V2H-2V0L-3 -1Z',
  knight: 'M-3 2Q-3 -2 0 -4L1 -4V-3L3.4 -.6L2.2 .5L.5 0L2 2Z',
  bishop: 'M-1.9 2L-1 0Q-3 -1 0 -4L.7 -3L-.3 -1.5L1.3 -2.3Q2.6 -.6 1 0L2 2Z',
  queen: 'M-2 2L-3 -3L-1 -1L0 -4L1 -1L3 -3L2 2Z',
  king: 'M-2 2L-3 -1H-.6V-2H-2V-3H-.6V-4.4H.6V-3H2V-2H.6V-1H3L2 2Z',
  pawn: 'M-2 2L-1 -.2A1.8 1.8 0 1 1 1 -.2L2 2Z',
};

// All 64 squares and 32 pieces share one upload. The players sit to the
// left and right of the board, so the back ranks run down the outer files.
export function chessInlay(scene: Phaser.Scene) {
  return detail(scene, 'chess-inlay', 0, -11, 108, 76, (p) => {
    const rank = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'] as const;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const x = (col - 3.5) * 13,
          y = (row - 3.5) * 9;
        p.c.fillStyle = (row + col) % 2 === 0 ? '#ffedc9' : '#80604d';
        p.c.fillRect(x - 6.5, y - 4.5, 13, 9);
        if (col > 1 && col < 6) continue;
        const face = col < 2 ? ivory : cocoa,
          edge = col < 2 ? cocoa : ivory;
        p.c.save();
        p.c.translate(x, y);
        if (col > 5) p.c.scale(-1, 1);
        p.oval(0, 3, 4, 1.3, '#40243275');
        const kind = col === 0 || col === 7 ? rank[row] : 'pawn';
        p.path(pieces[kind], face, edge, 0.7);
        p.box(-3, 1.6, 6, 1.6, 0.7, face, edge, 0.65);
        p.c.restore();
      }
    }
  });
}

export function chessSign(scene: Phaser.Scene, width: number) {
  return detail(scene, 'chess-sign', 0, 14, width + 12, 106, (p) => {
    const edge = width / 2;
    for (const x of [-58, 58]) {
      p.box(x - 6, 0, 12, 48, 2, '#ab6a43', '#673f37', 2);
      p.line('#e5ab69', 2, x - 2, 6, x - 2, 44);
    }
    p.box(-edge, -48, width, 58, 12, p.gradient(-48, 10, '#ebac62', '#9d5433'), '#633c39', 4);
    p.box(
      -edge + 6,
      -42,
      width - 12,
      46,
      8,
      p.gradient(-42, 4, '#fffae4', '#ffdfa1'),
      '#864837',
      2,
    );
    p.c.save();
    p.c.translate(21 - edge, -19);
    p.c.scale(2.65, 2.65);
    p.path(pieces.pawn, cocoa, cocoa, 0.5);
    p.box(-3, 2, 6, 1.4, 0.5, cocoa);
    p.c.restore();
    for (const x of [-58, 58]) p.oval(x, 6, 1.8, 1.8, '#ffdb87');
  });
}

export function sparkle(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  colour = 0xfff5c7,
) {
  return scene.add.star(x, y, 4, size * 0.13, size * 0.48, colour);
}

export function sunMedallion(scene: Phaser.Scene) {
  return detail(scene, 'medallion', 0, 0, 48, 48, (p) => {
    for (let i = 0; i < 12; i++) {
      p.c.rotate(Math.PI / 6);
      p.path('M-2 14L0 22L2 14Z', ivory);
    }
    p.oval(0, 0, 11, 11, p.gradient(-11, 11, '#fffbdc', '#ffad46'), ivory, 2);
    p.star(-4, -4, 4, '#ffffff');
  });
}

export function candyPin(scene: Phaser.Scene, x: number, y: number, wrapped: boolean) {
  return detail(scene, wrapped ? 'sweet' : 'pop', x, y, 36, 36, (p) => {
    p.c.rotate(wrapped ? -0.4 : 0.51);
    if (wrapped) {
      for (const side of [1, -1]) {
        p.c.save();
        p.c.scale(side, 1);
        p.path('M4 0L15 -7L14 -2L16 1L14 6Z', '#77dae0', '#67476d', 1.5);
        p.line('#cdffea', 1.3, 8, 0, 13, -2);
        p.c.restore();
      }
    } else {
      p.line('#875465', 5, 0, 0, 0, 15);
      p.line(ivory, 2, 0, 0, 0, 15);
      p.c.translate(0, -5);
    }
    p.oval(0, 0, 9, 9, '#ed679e', '#694165', 1.5);
    p.path('M0 0C4 -1 2 -5 -2 -4C-9 -2 -5 7 1 7C4 7 6 6 8 3', 'transparent', ivory, 2.3);
    p.star(-5, -5, 3, '#fff');
  });
}

export function noticePins(scene: Phaser.Scene) {
  return detail(scene, 'pins', 0, -4, 94, 52, (p) => {
    for (const side of [-1, 1]) {
      p.c.save();
      p.c.translate(side * 23, 0);
      p.c.rotate(side * 0.12);
      p.box(-15, -16, 32, 38, 2, '#92582c3d');
      p.box(-16, -19, 32, 38, 2, ivory, '#ba8051', 1.4);
      if (side === 1) {
        p.star(0, 0, 11, '#e79635');
      } else {
        for (const y of [-6, 0, 6]) p.line('#a06a4b', 2, -9, y, y === 6 ? 4 : 9, y);
      }
      p.oval(0, -16, 4, 4, side === 1 ? '#68c8cf' : '#ef7b95', '#9f5746', 1);
      p.oval(-1, -17, 1.3, 1.3, ivory);
      p.c.restore();
    }
  });
}

export function villageFlowers(
  scene: Phaser.Scene,
  bed: { id: string; width: number; height: number; palette: readonly number[] },
) {
  const { width, height, palette } = bed;
  const flowers = [
    [-0.34, 0.08],
    [-0.16, -0.13],
    [0.02, 0.1],
    [0.2, -0.12],
    [0.36, 0.07],
  ];
  return scenery(scene, 'sunbeam-art')(
    'flowers-' + bed.id,
    0,
    0,
    width + 10,
    height + 18,
    (p) => {
      p.c.translate(width / 2 + 5, height / 2 + 9);
      p.oval(
        0,
        4,
        width / 2,
        height / 2,
        p.gradient(0, height / 2, '#ecc794', '#b97450'),
        '#885340',
        3.5,
      );
      p.oval(0, 0, width / 2 - 5, height / 2 - 5, '#ffdd9c');
      p.oval(0, 1, width / 2 - 7, height / 2 - 7, '#77503e');
      for (const [i, [a, b]] of flowers.entries()) {
        const x = a * width,
          y = b * height;
        const colour = '#' + palette[i % palette.length].toString(16).padStart(6, '0');
        p.line('#83b569', 3, x, y, x, y + 15);
        for (const side of [-1, 1]) {
          p.oval(x + side * 9, y + 9, 11, 5, '#66a361', '#345f48', 1.8, -side * 0.45);
          p.line('#bdda82', 1.6, x + side * 5, y + 10, x + side * 13, y + 7);
        }
        p.flower(x, y - 2, 14, '#963f5c');
        p.flower(x, y - 3, 12, colour, '#ffe597');
        p.star(x - 3, y - 7, 3);
      }
    },
    0,
  );
}
