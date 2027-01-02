import { trim, jewel, dark, silk } from './joinery.mjs';
const themes = {
  sunshine: ['#f4c95d', '#ffefad', '#f08a5d', '#fddd65'],
  moonflower: ['#808ae4', '#e4e5ff', '#9374db', '#9ce5fa'],
  rainbow: ['#ef85ac', '#ffd959', '#ad84e4', '#87d8ef', '#9cdc98'],
};
function blanket(b, colours) {
  const { c, box, grad, line, star, oval } = b;
  box(5, 5, 222, 104, 10, grad(6, 110, ...colours), dark, 2.4);
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < (i ? 7 : 15); k++) {
      c.fillStyle = '#fffbe581';
      c.fillRect(i ? 7 : 10 + k * 15, i ? 8 + k * 15 : 7, i ? 218 : 7, i ? 7 : 100);
    }
  c.setLineDash([4, 2]);
  box(10, 10, 212, 94, 7, null, silk, 1.6);
  c.setLineDash([]);
  for (const y of [6, 107])
    for (let k = 0; k < 37; k++)
      line(`M${10 + k * 5.9} ${y}v${y === 6 ? -4 : 4}`, colours[k % colours.length], 2.2);
  for (const x of [19, 213])
    for (const y of [19, 95]) {
      oval(x, y, 6, 6, colours[0], silk, 1);
      star(x, y, 5);
    }
}
function bunting(b, colours) {
  const { line, path, star, at } = b;
  for (const dx of [0, 112]) {
    at(dx + 3, 3, () => {
      line('M0 0Q56 18 112 0', dark, 2.5);
      for (let j = 0; j < 6; j++) {
        const x = ((j + 0.5) * 112) / 6,
          y = (x / 112) * (1 - x / 112) * 36;
        at(
          x,
          y,
          () => {
            path(
              'M-9 0H9L0 23Z',
              b.grad(0, 23, silk, colours[(j + (dx ? 1 : 0)) % colours.length]),
              dark,
              1.6,
            );
            star(0, 7, 3.7, 'white');
          },
          0.27 - x / 204,
        );
      }
    });
  }
}
function basket(b) {
  const { box, grad, line, oval, path } = b;
  oval(60, 82, 56, 12, '#502d5461');
  for (const [w, col] of [
    [13, dark],
    [7, '#ffbf74'],
  ])
    line('M19 59C14 -7 101 -7 99 59', col, w);
  b.at(
    78,
    47,
    () => {
      oval(0, -12, 12, 32, grad(-36, 4, silk, '#e88b42'), dark, 2.5);
      for (let j = -27; j < 8; j += 10) line(`M-7 ${j}l12 -4`, '#bb7949', 2);
    },
    0.64,
  );
  for (const x of [32, 49, 63]) {
    oval(x, 45, 12, 12, '#f65e73', dark, 2);
    b.leaf(x, 35, 13, -0.73);
  }
  box(13, 48, 94, 39, 13, grad(46, 86, '#ffd17c', '#ab5341'), dark, 3);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 6; i++)
      box(18 + 14 * i, 55 + j * 9, 11, 7, 3, j % 2 ? '#bc6f42' : '#efb768', dark, 1);
  box(8, 43, 104, 12, 6, '#ffce73', dark, 3);
  path('M28 47H64L54 71L41 66Z', '#e75884', dark, 2);
  b.star(46, 55, 7);
}
function bun(b) {
  b.oval(33, 40, 30, 9, '#51305a57');
  b.oval(33, 36, 29, 11, '#a4e4df', dark, 2);
  b.oval(33, 34, 25, 8, silk, '#468594', 2);
  b.oval(33, 27, 20, 13, b.grad(13, 40, '#fff0a5', '#e9a259', '#ab5134'), dark, 2);
  b.path(
    'M14 25C16 8 50 9 52 25Q49 31 43 25Q40 33 33 26Q26 32 24 25Q19 31 14 25Z',
    '#ffd7e2',
    '#b6496c',
    2,
  );
  b.oval(33, 13, 7, 7, '#f86389', dark, 2);
  b.oval(31, 11, 2, 2, silk);
  b.leaf(37, 13, 11, 0.94);
}
function treats(b) {
  b.oval(86, 49, 81, 16, '#51305a57');
  b.oval(80, 42, 74, 17, silk, dark, 2.5);
  for (const x of [26, 42, 58]) {
    b.oval(x, 35, 13, 18, b.grad(20, 53, '#fffab8', '#d98246'), dark, 2, -0.6);
    b.star(x - 3, 28, 5);
  }
  b.at(61, 5, () => bun(b));
  b.at(101, -3, () => bun(b));
}
function bouquet(b, colors) {
  for (let i = -2; i <= 2; i++) {
    const x = 39 + i * 13,
      y = 16 + i * i * 5;
    b.line(`M39 49L${x} ${y}`, '#346453', 3);
    b.leaf(x, y + 10, 15, i * 0.6);
    b.bloom(x, y, 12, colors[i + 2] || silk);
  }
  b.oval(39, 71, 29, 6, '#5c345867');
  b.box(19, 43, 40, 28, 10, b.grad(43, 71, '#fffde6', '#69d0d1', '#447f96'), dark, 3);
  b.box(16, 41, 46, 9, 4, '#ffca55', dark, 2);
  b.star(29, 55, 6);
}
export function picnicPlates() {
  return [
    ['bun', 66, 52, bun],
    ['basket', 120, 98, basket],
    ['treats', 172, 70, treats],
    [
      'card',
      74,
      58,
      (b) => {
        b.oval(37, 44, 34, 10, '#37574566');
        b.path(
          'M6 13L28 5L49 12L68 6V43L48 51L28 43L6 50Z',
          b.grad(6, 50, silk, '#ffc078'),
          dark,
          3,
        );
        b.line('M28 6V42M49 13V48', '#d8875a', 2);
        b.line('M14 34Q20 16 26 21T40 31Q47 39 59 21', '#b44967', 3);
        b.star(58, 21, 8, '#865188');
        b.star(58, 21, 5, silk);
        b.bloom(15, 34, 6, '#ff99bf');
      },
    ],
    [
      'trail-flag',
      60,
      68,
      (b) => {
        b.oval(22, 60, 19, 5, '#39475658');
        trim(b, 12, 10, 6, 50);
        jewel(b, 15, 10, 6);
        b.path(
          'M18 12Q29 9 42 16L56 16L47 25L54 36Q43 40 31 34Q22 30 18 32Z',
          b.grad(10, 38, '#ffde9a', '#ea5579'),
          dark,
          2,
        );
        b.star(32, 23, 8, silk);
        b.leaf(16, 61, 19, -0.56);
        b.leaf(18, 61, 17, 0.8);
      },
    ],
    [
      'compass',
      54,
      54,
      (b) => {
        b.oval(27, 27, 23, 23, '#265567', dark, 3);
        b.oval(27, 27, 19, 19, null, '#ffca6d', 3);
        b.star(27, 26, 16, silk);
        b.path('M27 26L37 13L32 29Z', '#ff8456', silk, 1.5);
        b.path('M27 26L17 39L23 23Z', '#fffce3', silk, 1.5);
        jewel(b, 27, 26, 5);
      },
    ],
    ...Object.entries(themes).flatMap(([key, colors]) => [
      [`blanket-${key}`, 232, 114, (b) => blanket(b, colors)],
      [`bunting-${key}`, 230, 40, (b) => bunting(b, colors)],
      [`bouquet-${key}`, 78, 80, (b) => bouquet(b, colors)],
      [
        `pillow-${key}`,
        92,
        58,
        (b) => {
          b.oval(46, 43, 45, 14, '#8844605e');
          b.box(4, 4, 84, 46, 19, b.grad(4, 50, silk, colors[1], colors[0]), dark, 3);
          b.box(10, 10, 72, 34, 15, null, silk, 1.7);
          b.star(46, 27, 13, colors[2]);
        },
      ],
    ]),
  ];
}
