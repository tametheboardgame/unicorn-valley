import { bow } from './atelier.mjs';
import { ring, loaf, bun, cake } from './patisserie.mjs';
import { dark, rim, silk, jewel, posy } from './joinery.mjs';

function cloud(b, cushion) {
  const p = 'M21 65C-5 60 6 29 23 32C23 7 56 5 59 28C82 23 87 63 63 65Q44 72 21 65Z';
  b.path(p, b.grad(15, 66, silk, cushion ? '#c3c6ff' : '#f3b751'), dark, 4);
  b.star(40, 42, 18, cushion ? '#9254ac' : '#d07a39');
  b.star(40, 42, 11, silk);
}

function rainbow(b, rug) {
  const colours = ['#d84b75', '#ffb03c', '#ffed9b', '#6ac188', '#6ecbda', '#996aca'];
  b.at(42, 43, () => {
    if (rug) {
      b.oval(0, 0, 39, 28, silk, dark, 4);
      for (const [i, c] of colours.entries()) b.oval(0, 0, 34 - i * 5, 24 - i * 3.6, c);
    } else {
      b.line('M-29 -20Q0 36 29 -20', dark, 29);
      for (const [i, c] of colours.entries())
        b.line(`M-29 ${-30 + i * 4}Q0 ${26 + i * 4} 29 ${-30 + i * 4}`, c, 4.5);
      jewel(b, 0, 15, 13);
    }
  });
}
function bunSpiral(b, berry) {
  b.oval(42, 44, 37, 29, b.grad(12, 76, silk, rim, '#b95532'), dark, 4);
  b.line(
    'M42 41c-8 8 13 11 13 0c0 -12 -29 -12 -29 2c0 14 38 21 41 0c3 -24 -39 -30 -52 -10',
    '#a7443a',
    5,
  );
  if (berry) {
    for (const x of [33, 48, 61]) b.oval(x, 28 + Math.sin(x) * 6, 10, 11, '#fb5269', dark, 2.2);
    b.leaf(54, 23, 21, 1);
    b.leaf(45, 23, 18, -0.8);
  }
  b.star(58, 29, 9);
}
function basket(b) {
  b.oval(42, 33, 24, 24, null, dark, 10);
  b.oval(42, 33, 24, 24, null, rim, 4);
  b.path('M7 34h70l-8 37H15Z', b.grad(34, 72, rim, '#b8653c'), dark, 4);
  for (const x of [23, 35, 48, 60]) b.line(`M${x} 38v30`, silk, 2);
  b.line('M17 57h50 M16 65h53', '#944232', 2);
  b.box(6, 30, 72, 16, 6, '#e95769', dark, 3);
  b.star(40, 38, 12);
}
function lamp(b) {
  b.box(36, 30, 11, 40, 4, rim, dark, 3);
  b.oval(42, 68, 24, 6, rim, dark, 3);
  b.path('M21 10H63L76 48H8Z', b.grad(6, 49, '#7a459f', '#fa8cb8'), dark, 4);
  b.star(42, 28, 17, silk);
  b.glow(44, 46, 32, '#ffba5890');
}
const stock = {
  'berry-bun': (b) => bunSpiral(b, true),
  'cloud-biscuit': (b) => cloud(b, false),
  'sunbeam-swirl': (b) => bunSpiral(b, false),
  'sunbeam-picnic-basket': basket,
  'wobbly-cake-slice': (b) => b.at(0, 6, () => cake(b), 0, 0.33),
  'honey-oat-loaf': (b) => loaf(b, 45, 57, -0.16, 1.04),
  'moonrise-baguette': (b) => b.at(55, 50, () => loaf(b, 0, 0), -0.77, 1.23, 0.74),
  'starseed-rolls': (b) => {
    loaf(b, 41, 43, 0, 0.75);
    loaf(b, 28, 63, 0, 0.63);
    loaf(b, 59, 65, -0.2, 0.64);
    b.star(44, 34, 11);
  },
  'strawberry-star-doughnut': (b) => {
    ring(b, 0, 42, 41, 1.49);
    b.star(55, 22, 10);
  },
  'moon-sugar-ring': (b) => {
    ring(b, 1, 42, 41, 1.49);
    b.moon(58, 23, 11);
  },
  'rainbow-glaze-doughnut': (b) => {
    ring(b, 2, 42, 41, 1.48);
    b.line('M12 41Q38 -21 75 40', '#f67499', 7);
    b.line('M17 44Q39 -10 69 41', rim, 5);
  },
  'berry-cloud-cupcake': (b) => bun(b, 0, 43, 74, 1.37),
  'lemon-sparkle-cupcake': (b) => {
    bun(b, 3, 43, 74, 1.37);
    b.star(60, 21, 12);
  },
  'moonflower-cupcake': (b) => {
    bun(b, 1, 43, 74, 1.37);
    b.bloom(52, 23, 14);
  },
  'starlight-bow': (b) => bow(b, 42, 35, '#9958c4', 0.8),
  'moonflower-hair-clip': (b) => {
    b.leaf(44, 42, 38, 2.3);
    b.bloom(36, 39, 31, '#c579d1');
    b.star(36, 37, 12);
  },
  'rainbow-neck-ribbon': (b) => rainbow(b, false),
  'starlight-shell-ribbon': (b) => {
    bow(b, 42, 35, '#41bfe2', 0.8);
    for (let i = -2; i <= 2; i++)
      b.at(42, 45, () => b.oval(0, -9, 5, 13, silk, '#9d4a44', 1.6), i * 0.47);
    jewel(b, 42, 45, 6);
  },
  'cloud-cushion': (b) => cloud(b, true),
  'starlight-lamp': lamp,
  'rainbow-rug': (b) => rainbow(b, true),
};

function flourish(b) {
  b.line('M10 48Q78 -17 184 55M47 31Q55 61 93 64', rim, 3);
  posy(b, 46, 43, 1.28);
  posy(b, 111, 32, 0.93);
  jewel(b, 88, 64, 7);
  for (let i = 0; i < 6; i++) b.star(137 + i * 8, 28 + i * i, 4);
}
export function stockPlates() {
  return [
    ['coin', 84, 84, (b) => jewel(b, 42, 42, 36)],
    ['flourish', 192, 82, flourish],
    ...Object.entries(stock).map(([name, fn]) => [`item:${name}`, 84, 84, fn]),
  ];
}
