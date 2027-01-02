import { trim, jewel, posy, roping, dark, silk } from './joinery.mjs';
import { bow } from './atelier.mjs';

const gold = '#ffd581',
  rose = '#d54880',
  wine = '#813861';
const heart =
  'M0 -44C-46 -110 -136 -56 -98 14C-86 41 -33 62 0 86C33 62 86 41 98 14C136 -56 46 -110 0 -44Z';

export function scissors(b, x, y, s = 1) {
  const { at, oval, path, line } = b;
  at(
    x,
    y,
    () => {
      for (const side of [-1, 1])
        at(
          0,
          0,
          () => {
            path('M-7 15L-3 0L21 -39Q26 -21 4 3L0 18Z', silk, dark, 2.5);
            line('M-12 15L0 0', gold, 5);
            oval(-12, 20, 10, 11, null, dark, 9);
            oval(-12, 20, 10, 11, null, gold, 5);
            line('M-18 19Q-18 14 -13 13', silk, 2);
          },
          0,
          side,
          1,
        );
      jewel(b, 0, 0, 6);
    },
    0,
    s,
  );
}

function bottle(b, x, y, c, s = 1) {
  const { box, grad, oval, at, across, line } = b;
  at(
    x,
    y,
    () => {
      oval(0, 0, 15, 3, '#47253a6b');
      box(-5, -30, 10, 12, 3, gold, dark, 2);
      box(
        -13,
        -23,
        26,
        23,
        9,
        across(-13, 13, '#722550', c, c, '#fff0c7', c, '#73336a'),
        dark,
        2.3,
      );
      box(-12, -15, 24, 10, 3, '#fff7ce', wine, 1.3);
      oval(0, -10, 4, 4, c, wine, 1);
      box(-7, -33, 14, 6, 3, grad(-33, -27, silk, gold, '#a86836'), dark, 2);
      line('M-9 -18L-8 -20', '#fff8df', 2);
    },
    0,
    s,
  );
}

function brushes(b, x, y) {
  const { box, oval, line, at, across } = b;
  at(x, y, () => {
    for (const angle of [-0.44, 0, 0.46])
      at(
        0,
        0,
        () => {
          line('M0 0V-46', dark, 6);
          line('M0 0V-46', gold, 3);
          oval(0, -45, 6, 10, '#f58996', dark, 2);
          for (let i = -1; i <= 1; i++) line(`M${i * 3} -49v8`, wine, 1.3);
        },
        angle,
      );
    box(
      -13,
      -27,
      26,
      27,
      7,
      across(-13, 13, '#382958', '#7c70b1', '#dfbfff', '#554177'),
      dark,
      2.5,
    );
    box(-15, -29, 30, 6, 3, gold, dark, 1.8);
    jewel(b, 0, -11, 5);
  });
}

function windowSeat(b) {
  const { at, grad, across, box, oval, line, path, clip, glow, star } = b;
  box(-79, 22, 158, 263, 64, grad(20, 290, '#fff8cf', '#c47753', gold), dark, 5);
  clip(box(-70, 34, 140, 244, 56, grad(34, 274, '#7674d1', '#96ebff', '#ffefd4')), () => {
    oval(-39, 156, 60, 9, '#fff4e6');
    oval(-23, 147, 19, 14, '#fff4e6');
    path('M-77 241Q24 118 97 175V290H-77Z', '#ab94cc');
    path('M-74 211Q9 151 87 258V285H-77Z', '#78bd98');
    for (let i = 0; i < 9; i++) {
      const x = i * 18 - 72;
      oval(x, 260, 25, 26, '#417c7b');
      oval(x, 248, 19, 21, '#7fcd99');
      star(x, 240, 5);
    }
    path('M-95 240L18 20H40L-77 265ZM62 68L-42 276H-20L90 58Z', '#ffffff50');
    for (const x of [-29, 29]) line(`M${x} 34V277`, silk, 6);
    line('M-75 163H75M-75 218H75', silk, 6);
  });
  trim(b, -87, 261, 174, 20);
  glow(0, 195, 125, '#fff4b185');
  for (const d of [-1, 1])
    at(
      0,
      0,
      () => {
        const cloth = 'M-96 -3H3Q8 99 -61 184Q-28 218 -42 306Q-75 344 -98 315Z';
        path(
          cloth,
          across(-96, -21, '#252958', '#53b8be', '#347492', '#7adcc9', '#385174'),
          dark,
          4,
        );
        line(
          'M-14 -8Q-12 97 -67 176M-45 -5Q-36 85 -73 169M-68 201Q-58 249 -62 301',
          '#ffecd268',
          4,
        );
        line('M-1 0Q7 95 -59 183Q-29 215 -42 300', gold, 4);
        box(-92, 176, 41, 14, 7, gold, dark, 2.5);
        jewel(b, -58, 184, 11);
        line('M-55 192Q-41 203 -45 223', gold, 3);
        star(-45, 223, 10);
      },
      0,
      d,
      1,
    );
  for (let i = 0; i < 3; i++) bottle(b, -29 + 30 * i, 263, [rose, '#b386d4', '#53d8b5'][i], 0.85);
  posy(b, 2, 303, 0.85);
}

function chair(b) {
  const { box, oval, grad, across, path, line } = b;
  oval(0, 43, 84, 16, '#51254045');
  oval(0, 38, 56, 11, grad(26, 49, silk, gold, '#a35044'), dark, 3);
  box(-12, -2, 24, 39, 8, across(-12, 12, '#854353', gold, silk, '#9f5841'), dark, 3);
  path(
    'M-55 -20Q-71 -71 -36 -73Q0 -106 36 -73Q71 -71 55 -20Z',
    grad(-88, -20, '#ffb6b1', '#df5287', '#802659'),
    dark,
    4,
  );
  line('M-50 -47Q-50 -69 -33 -68Q0 -99 33 -68Q50 -69 50 -47', '#ffd380', 3);
  for (let x = -32; x <= 32; x += 16) {
    line(`M${x} -66l16 28M${x} -66l-16 28`, '#7c1b5b67', 1.5);
    jewel(b, x, -52, 3.5);
  }
  box(-66, -31, 132, 36, 16, grad(-31, 5, '#ffd6be', '#ff7d9d', '#b4326a', '#822151'), dark, 4);
  line('M-61 -13Q0 -5 61 -13', gold, 2);
  for (const d of [-1, 1]) oval(63 * d, -24, 13, 19, grad(-43, -5, gold, rose, wine), dark, 3);
  jewel(b, 0, -10, 8);
}

function bay(b) {
  const { grad, path, line, clip, at, star, oval, glow, box } = b;
  oval(4, 8, 135, 101, '#76254935');
  at(
    0,
    0,
    () => path(heart, grad(-75, 87, '#ffeda4', '#eda34b', '#cc615d'), dark, 4),
    0,
    1.16,
    1.12,
  );
  const opening = path(heart);
  clip(opening, () => {
    b.c.clearRect(-112, -90, 224, 185);
    path(
      'M-123 15L-46 -95H-19L-118 41ZM-72 47L16 -82H23L-65 52ZM18 80L105 -48H128L43 85Z',
      '#ffffff38',
    );
    for (let i = 0; i < 18; i++)
      star(b.rand() * 188 - 94, b.rand() * 113 - 60, b.rand() * 2.7 + 1, '#fffdf1c0');
  });
  line(heart, dark, 4);
  line('M-91 -21Q-82 -70 -38 -56M88 -17Q83 -55 55 -56', silk, 3);
  for (const d of [-1, 1]) {
    for (const [x, y] of [
      [28, -71],
      [57, -77],
      [85, -68],
      [106, -48],
      [115, -20],
      [111, 8],
      [96, 32],
      [74, 51],
    ]) {
      oval(d * x, y, 5.8, 5.8, '#fffcdd', '#9c5238', 1.6);
      glow(d * x, y, 12, '#fff6abbd');
    }
  }
  bow(b, 0, -74, rose, 0.62);
  trim(b, -131, 80, 262, 17, '#ffc677');
  for (const d of [-1, 1]) {
    box(86 * d - 22, 97, 44, 44, 6, '#af4b67', dark, 3);
    box(86 * d - 17, 102, 34, 21, 5, '#f89190', gold, 2);
    jewel(b, 86 * d, 112, 4);
  }
  bottle(b, -107, 79, '#7ddbc7', 1.03);
  bottle(b, -80, 79, '#da76ca', 0.76);
  bottle(b, 73, 79, '#67c6ee', 0.77);
  brushes(b, 105, 79);
  at(0, 145, () => chair(b));
}

function floor(b) {
  const { box, grad, oval, at, line, path, glow, star, tau, rand } = b;
  box(0, 335, 1280, 385, 0, grad(335, 720, '#773f60', '#e4978b', '#dc8285', '#9e4c6e'));
  for (let y = 348; y < 720; y += 54) {
    for (let x = -(((y / 54) | 0) % 2) * 110; x < 1280; x += 220) {
      box(
        x,
        y,
        219,
        53,
        4,
        b.pick(['#ffdcac20', '#a95a7e27', '#ffebaf2c', '#c6616630']),
        '#80386266',
        2,
      );
      line(`M${x + 6} ${y + 3}h205`, '#fff1bb68', 2);
      for (let i = 0; i < 7; i++) {
        const sx = x + rand() * 166,
          sy = y + rand() * 39 + 9;
        line(`M${sx} ${sy} q15 -3 43 0`, '#ad32551d', 1.4);
      }
    }
  }
  for (const d of [1, -1])
    at(
      d === 1 ? 0 : 1280,
      0,
      () => {
        glow(132, 385, 260, '#fff2b761', 0.9);
        for (let i = 0; i < 3; i++) path(`M${66 + i * 34} 351l30 0 235 307h-60Z`, '#ffebac37');
      },
      0,
      d,
      1,
    );
  oval(640, 495, 442, 148, '#58254e50');
  for (const [rx, ry, fill, stroke, w] of [
    [434, 142, '#8a355f', dark, 4],
    [427, 137, '#c14875', gold, 3],
    [396, 112, '#ef98a5', '#ffd68d', 4],
    [385, 105, grad(365, 600, '#ffcba9', '#fff1ca', '#ffbfaf'), '#fffcca', 3],
  ]) {
    oval(640, 488, rx, ry, fill, stroke, w);
  }
  for (let i = 0; i < 52; i++) {
    const a = (i * tau) / 52,
      x = 640 + Math.sin(a) * 411,
      y = 488 + Math.cos(a) * 124;
    if (i % 2) star(x, y, 7.7);
    else at(x, y, () => path(heart, '#ffb685', gold, 9), 0, 0.12, 0.103);
  }
  at(640, 489, () => path(heart, '#ffede052', '#e2928c4b', 4), 0, 1.48, 0.82);
  for (const d of [-1, 1])
    at(
      640,
      488,
      () => {
        line(
          'M179 9C228 -74 332 65 332 -14C332 -44 273 -36 299 -2C314 12 314 -10 303 -12',
          '#e38c8570',
          4,
        );
        posy(b, 290, 24, 0.94);
      },
      0,
      d,
      1,
    );
  const shade = b.c.createRadialGradient(640, 440, 230, 640, 440, 740);
  shade.addColorStop(0, '#49113d00');
  shade.addColorStop(1, '#44204f98');
  box(0, 0, 1280, 720, 0, shade);
  box(558, 583, 164, 54, 22, grad(583, 637, '#eb9865', '#9d4958', '#5f2550'), dark, 4);
  box(565, 589, 150, 41, 17, grad(589, 630, '#8e3466', '#ba477a'), gold, 3);
  for (const d of [-1, 1]) star(640 + d * 49, 610, 7);
  line('M620 603L640 618L660 603', silk, 7);
}

function room(b) {
  const { at, grad, box, oval, glow, line, path } = b;
  box(0, 0, 1280, 365, 0, grad(0, 354, '#642652', '#e6838f', '#ffd6ad', '#d36177'));
  for (let x = 0; x <= 1280; x += 35) {
    box(x, 0, 14, 335, 0, '#fff7d521');
    for (let y = 34; y <= 286; y += 54)
      at(x, y + (x % 70 ? 21 : 0), () => path(heart, '#fff8df47'), 0, 0.06);
  }
  box(0, 289, 1280, 63, 0, grad(289, 350, '#79355b', '#ab4064', '#6e3159'), dark, 3);
  for (let i = 0; i < 22; i++) box(i * 60, 297, 55, 39, 7, '#903957', '#ea8982', 2);
  trim(b, -6, 276, 1292, 17);
  trim(b, -6, 334, 1292, 20);
  floor(b);
  for (const x of [107, 1173]) at(x, 0, () => windowSeat(b));
  for (const x of [330, 640, 950]) at(x, 189, () => bay(b));
  for (const x of [486, 794]) {
    line(`M${x} 0V155`, dark, 5);
    line(`M${x} 0V155`, gold, 2);
    glow(x, 171, 83, '#fff5bda6');
    oval(x, 169, 17, 29, grad(138, 198, gold, silk, '#ffa047'), dark, 3);
    oval(x, 166, 10, 17, '#fffbe2');
    for (const y of [142, 194]) trim(b, x - 15, y, 30, 8);
    jewel(b, x, 135, 8);
    b.star(x, 209, 10);
  }
  roping(b, 216, 68, 848, 32, 6);
}

function fitting(b) {
  const { grad, box, oval, star, line, at, glow } = b;
  box(5, 5, 450, 370, 45, grad(5, 375, '#a94c70', '#f1ac71', '#882a57'), dark, 5);
  box(12, 12, 436, 356, 40, grad(12, 368, '#f3b1bb', '#ffdca7', '#f6afae'), gold, 3);
  box(23, 20, 414, 338, 67, grad(20, 355, '#917aca', '#a7d5f0', '#ffeec8', '#e49aca'), dark, 5);
  box(28, 25, 404, 328, 62, null, silk, 3);
  glow(213, 203, 194, '#fff5e580');
  for (let i = 0; i < 49; i++)
    star(b.rand() * 360 + 50, b.rand() * 264 + 40, b.rand() * 3 + 1, '#ffffffbe');
  for (let i = 0; i < 6; i++)
    for (const x of [17, 443]) {
      oval(x, 69 + i * 43, 6, 6, silk, wine, 2);
      glow(x, 69 + i * 43, 14, '#fffdb4');
    }
  oval(230, 319, 148, 19, '#69305263');
  oval(230, 312, 142, 17, grad(295, 329, '#ffacaf', '#9c3156'), gold, 3);
  line('M144 41Q232 34 315 41', '#fff6dbac', 3);
  at(230, 22, () => bow(b, 0, 0, rose, 0.65));
  posy(b, 46, 344, 1.19);
  posy(b, 414, 344, 1.19);
}

export function plates() {
  return [
    ['salon', 1280, 720, room],
    ['styling-station', 460, 380, fitting],
    [
      'glass',
      240,
      180,
      ({ box, grad }) =>
        box(0, 0, 240, 180, 0, grad(0, 180, '#9870ae', '#80cbea', '#e2ecff', '#fff0c5', '#ffa1a0')),
    ],
    ['shadow', 200, 36, ({ glow }) => glow(100, 18, 99, '#57254892', 0.18)],
  ];
}
