import { trim, jewel, dark, silk } from './joinery.mjs';
const flowers = ['#ff9bab', '#fff3af', '#fba6ce', '#c1b4ff', '#ffcf60'];
const rainbow = ['#ff81aa', '#ffad64', '#ffe279', '#89e1a3', '#73dcff', '#cda0ff'];
function spray(b, x, y, w, h, n) {
  const { rand, pick, oval, leaf, bloom, glow } = b;
  glow(x, y, w * 0.62, '#20584670', 0.23);
  for (let i = 0; i < n; i++) {
    const u = rand() * 2 - 1,
      k = 1 - u * u,
      xx = x + u * w * 0.5,
      yy = y + k * (rand() - 0.5) * h;
    oval(xx, yy + 3, 10, 4, '#22695745');
    const len = 9 + 14 * k * rand();
    leaf(xx, yy, len, rand() * 2 - 1, '#d6fc99', '#418668');
    if (i % 2 === 0) bloom(xx, yy - len * 0.7, 4 + rand() * 5, pick(flowers));
  }
}

// Paint the little roadside gardens onto the terrain, outside the route.
export function verges(b, { bounds, structuralPaths }) {
  const { rand, oval, bloom, glow, at } = b;
  for (const { points, outerWidth } of structuralPaths) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        dx = points[i].x - a.x,
        dy = points[i].y - a.y,
        len = Math.hypot(dx, dy);
      for (let s = 82; s < len - 80; s += 98 + rand() * 127) {
        const d = (rand() > 0.5 ? -1 : 1) * (outerWidth / 2 + 25 + rand() * 16);
        const x = a.x + (dx * s - dy * d) / len,
          y = a.y + (dy * s + dx * d) / len;
        if (x > bounds.width - 780 && y > 890) continue;
        at(
          x,
          y,
          () => spray(b, 0, 0, 43 + rand() * 26, 17, 10),
          Math.atan2(dy, dx) + (dx < 0 ? Math.PI : 0),
        );
      }
    }
  }
  for (const [x, y, w] of [
    [1800, 880, 125],
    [1850, 747, 82],
    [2220, 410, 225],
    [2320, 706, 159],
    [2510, 815, 149],
    [2965, 532, 122],
    [3175, 640, 160],
    [2150, 856, 105],
    [2540, 1535, 175],
    [2240, 1400, 95],
    [2470, 1820, 160],
    [777, 1874, 90],
    [1710, 1320, 97],
    [1355, 1220, 124],
    [452, 1350, 86],
    [1510, 390, 115],
    [252, 731, 78],
    [1510, 1860, 120],
  ]) {
    glow(x, y, 124, '#fff29b66', 0.7);
    spray(b, x, y, w, 43, Math.round(w / 3.8));
    for (let i = 0; i < 10; i++)
      bloom(x + (rand() - 0.5) * w * 1.7, y + rand() * 55, 4 + rand() * 2, '#fffbd5');
  }
  for (const [x, y, r] of [
    [970, 975, 20],
    [1002, 971, 13],
    [994, 991, 17],
    [967, 1000, 12],
  ]) {
    oval(x, y + 3, r + 2, 8, '#25534a60');
    oval(x, y, r, 7, '#ffe2ae', '#aa7862', 2);
  }
  for (const x of [898, 1071]) spray(b, x, 951, 72, 33, 28);
}

function turf(b, w, h, bank = false) {
  const { c, glow, grad, oval, box, rand, clip, leaf, bloom, pick } = b;
  const field = bank
    ? oval(
        w / 2,
        h / 2,
        w * 0.46,
        h * 0.448,
        grad(10, h, '#faffae', '#cce88c', '#70bb77', '#3e9974'),
      )
    : box(
        10,
        10,
        w - 20,
        h - 20,
        38,
        grad(10, h, '#419e7b', '#9cd989', '#8dca7f', '#479e78'),
        '#d1ef9877',
        4,
      );
  clip(field, () => {
    if (!bank)
      for (let k = 0; k < 10; k += 2) {
        c.fillStyle = '#ebfbaf30';
        c.fillRect(10 + 44 * k, 0, 44, h);
      }
    glow(w * 0.44, h * 0.45, w * 0.5, '#fff29c79', 0.48);
    for (let i = 0; i < 970; i++) {
      const x = rand() * w,
        y = rand() * h;
      oval(x, y, rand() * 4 + 1, rand() * 1.5 + 0.3, i % 2 ? '#edffc844' : '#23856926');
      if (i % 6 === 0) leaf(x, y, 3 + rand() * 3, rand() * 2 - 1);
    }
  });
  if (bank)
    for (let i = 0; i < 188; i++) {
      const a = (i / 188) * Math.PI * 2,
        x = 200 + 181 * Math.cos(a),
        y = 103 + 90 * Math.sin(a);
      oval(x, y + 3, 9, 4, '#27535360');
      leaf(x, y, 10 + rand() * 5, rand() * 2 - 1);
      if (i % 3 !== 1) bloom(x, y - 5, 4 + rand() * 3, pick(flowers));
    }
}
function chalk(b) {
  const { line, box, oval, c, star } = b,
    s = '#fff9cbaa';
  box(3, 3, 400, 164, 24, null, s, 2.6);
  line('M203 3V167M101 4V166M305 4V166M3 57Q57 85 3 113M403 57Q349 85 403 113', s, 2);
  oval(203, 85, 58, 42, null, s, 2);
  c.globalAlpha = 0.81;
  rainbow.forEach((color, i) => {
    line(`M${163 + i * 2} 98 Q203 ${22 + i * 7} ${243 - i * 2} 98`, color, 3.6);
  });
  for (const x of [164, 243]) {
    oval(x, 98, 12, 5, silk);
    oval(x, 95, 6, 6, silk);
    star(x, 81, 6, silk);
  }
}
function board(b) {
  const { box, grad, star, oval } = b;
  box(3, 4, 206, 79, 18, grad(5, 83, '#dd8652', '#7e4049'), dark, 4);
  box(9, 10, 194, 65, 14, grad(10, 78, '#fff2b4', '#ffb95a'), dark, 2);
  box(14, 15, 184, 55, 11, grad(15, 70, '#734667', '#432443'), dark, 2);
  for (const d of [-1, 1]) {
    oval(106 + d * 98, 43, 6, 7, '#fcd278', dark, 1.5);
    star(106 + d * 98, 43, 4, silk);
  }
}
function ring(b) {
  const { c, oval, star } = b;
  oval(50, 50, 45, 45, null, dark, 4);
  oval(50, 50, 34, 34, null, dark, 4);
  c.lineCap = 'butt';
  rainbow.forEach((v, i) => {
    c.beginPath();
    c.arc(50, 50, 39.5, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3 + 0.015);
    c.strokeStyle = v;
    c.lineWidth = 10;
    c.stroke();
  });
  jewel(b, 50, 50, 13);
  star(22, 22, 7, silk);
}
function fence(b, w) {
  const count = w === 548 ? 5 : 2;
  const span = (w - 28) / count;
  trim(b, 8, 32, w - 16, 12);
  trim(b, 8, 57, w - 16, 11);
  for (let j = 0; j <= count; j++) {
    const x = 14 + j * span;
    if (j < count) {
      for (let k = 0; k < 4; k++)
        b.at(x + (span * (k + 0.5)) / 4, 35, () =>
          b.path('M-10 0H10L0 22Z', rainbow[(j + k) % 6], dark, 1.5),
        );
    }
    trim(b, x - 8, 16, 16, 64);
    jewel(b, x, 16, 10);
    b.oval(x, 81, 14, 5, '#36474458');
  }
}
export function fairwayPlates() {
  return [
    ['disc-lawn', 460, 220, turf],
    ['chalk', 406, 170, chalk],
    ['hill', 400, 205, (b, w, h) => turf(b, w, h, true)],
    ['bed', 188, 64, (b) => spray(b, 94, 40, 156, 23, 56)],
    ['spray', 78, 48, (b) => spray(b, 39, 35, 48, 10, 17)],
    [
      'grass',
      42,
      34,
      (b) => {
        for (let i = -2; i <= 2; i++) b.leaf(21, 30, 22 - i * i, i * 0.47);
      },
    ],
    ['shadow', 108, 38, (b) => b.glow(54, 19, 54, '#2148478f', 0.35)],
    ['signboard', 212, 87, board],
    ['ring', 100, 100, ring],
    [
      'upright',
      34,
      130,
      (b) => {
        trim(b, 10, 4, 14, 115);
        jewel(b, 17, 94, 8);
        b.oval(17, 122, 16, 5, '#3c27445c');
        b.leaf(15, 121, 16, -0.7);
        b.leaf(19, 121, 16, 0.7);
        b.bloom(17, 115, 7, '#ffc4d4');
      },
    ],
    [
      'staff',
      24,
      84,
      (b) => {
        trim(b, 8, 14, 8, 67);
        jewel(b, 12, 12, 8);
      },
    ],
    ...['#ff84a7', '#80ddff'].map((colour, i) => [
      `pennant-${i}`,
      56,
      40,
      (b) => {
        b.path(
          'M4 4Q20 1 32 9L53 10L43 19L52 30Q38 34 22 25L4 27Z',
          b.grad(2, 32, silk, colour, '#ae5688'),
          dark,
          2.5,
        );
        b.star(19, 15, 9, silk);
      },
    ]),
    ...[548, 228].map((w) => [`rail-${w}`, w, 92, fence]),
    [
      'range',
      204,
      106,
      (b) => {
        b.line('M5 10v79q0 9 10 9h180', '#fffed5d4', 3);
        for (let i = 0; i < 4; i++) b.star(5, 15 + 23 * i, 6, silk);
      },
    ],
    [
      'ribbon',
      66,
      42,
      (b) => {
        b.path(
          'M3 6L15 9H51L63 6L58 20L63 35L49 32H17L3 35L8 20Z',
          b.grad(6, 34, '#94587a', '#572b54'),
          dark,
          2,
        );
        b.star(13, 20, 4, '#fcd278');
        b.star(53, 20, 4, '#fcd278');
      },
    ],
  ];
}
