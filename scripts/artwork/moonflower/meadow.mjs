import { fairwayPlates, verges } from './fairways.mjs';
import { picnicPlates } from './picnic.mjs';
import { gorgePlates } from './gorge.mjs';
import { avenues } from './sunpaths.mjs';
import { bow } from './atelier.mjs';
import { scissors } from './salon.mjs';
import { trim, jewel, posy, roping, dark, silk } from './joinery.mjs';
import { brookPlates } from './lilies.mjs';

const gold = '#ffd779',
  ink = '#522d4c';
function garden(b, x, y, r) {
  const { oval, leaf, rand, bloom, pick } = b;
  oval(x, y + 3, r + 8, 9, '#29555b74');
  for (let i = 0; i < r / 2; i++) {
    const a = x + (2 * rand() - 1) * r;
    leaf(a, y, 13 + rand() * 18, rand() * 2 - 1);
    if (i % 2 === 0)
      bloom(a, y - 5 - rand() * 14, 5 + rand() * 5, pick(['#ff9dcc', '#fff7b0', '#b4acff']));
  }
}

function salon(b) {
  const { oval, path, at, box, line, grad, glow, star, clip } = b;
  at(184, 284, () => {
    oval(0, 6, 165, 24, '#1a505530');
    oval(0, 5, 142, 17, '#1b42594b');
    box(
      -124,
      -147,
      248,
      148,
      18,
      grad(-144, 0, '#803650', '#ffbc99', '#fff5cd', '#f6968c'),
      ink,
      5,
    );
    for (let j = -103; j < -10; j += 18) line(`M-120 ${j}h240`, '#b75b6945', 2);
    trim(b, -124, -13, 248, 18);
    for (const side of [-1, 1])
      at(
        0,
        0,
        () => {
          trim(b, 107, -107, 16, 105, '#ffcc93', '#b44676');
          const window = box(
            46,
            -92,
            53,
            72,
            23,
            grad(-92, -20, '#2b547d', '#a3dcdb', '#fdffb8'),
            ink,
            5,
          );
          clip(window, () => {
            path('M40 -78L87 -109L96 -101L41 -44ZM45 -30L98 -80V-67Z', '#ffffff63');
            line('M73 -96V-31M41 -60H104', silk, 4);
          });
          glow(78, -42, 45, '#ffe9868d');
          trim(b, 41, -22, 66, 18);
          garden(b, 74, -19, 28);
          garden(b, 139, 7, 18);
        },
        0,
        side,
        1,
      );
    for (let i = 2; i >= 0; i--)
      trim(b, -45 - i * 4, 3 + i * 9, 90 + i * 8, 15, '#ffe0ac', '#b36756');
    box(-34, -94, 68, 96, 30, grad(-94, 4, '#be3d69', '#fa86a4', '#963458'), ink, 5);
    line('M-26 -5V-60 A26 26 0 0 1 26 -60V-5Z', gold, 2);
    path('M0 -65 C-20 -86 -29 -55 0 -41C29 -55 20 -86 0 -65Z', '#9ee6ef', ink, 3);
    line('M-11 -59l7 -5', silk, 3);
    jewel(b, 19, -27, 5);
    // Draped shingle roof, with a coiled lock on either end of the eave.
    const roof =
      'M-154 -136Q-95 -157 -61 -215Q-40 -246 0 -254Q40 -246 61 -215Q95 -157 154 -136Q0 -94 -154 -136Z';
    clip(path(roof, grad(-254, -116, '#ffab91', '#de4481', '#822451'), dark, 6), () => {
      for (let j = 0; j < 5; j++) {
        const y = -245 + j * 24;
        for (let i = -6; i <= 6; i++) {
          const x = i * 33 + (j % 2) * 16;
          box(
            x - 18,
            y - 20,
            36,
            49,
            16,
            grad(y - 16, y + 29, '#8c2a5f', '#df4580', '#ff8c9a'),
            '#852752',
            2,
          );
          line(`M${x - 10} ${y + 20}q11 10 19 0`, '#ffe7bd7a', 2.6);
        }
      }
    });
    for (const d of [-1, 1])
      at(
        0,
        0,
        () => {
          const curl =
            'M0 -245 C66 -244 68 -147 145 -150C184 -152 170 -100 140 -117C126 -124 136 -141 146 -134';
          line(curl, ink, 24);
          line(curl, '#cf4277', 17);
          line(curl, '#ffa3ac', 8);
          line(curl, '#ffe0bb', 2);
          path('M116 -113l14 0 0 43 -14 0Z', '#a04263', ink, 3);
          jewel(b, 124, -75, 10);
          glow(124, -75, 31, '#fff094ac');
        },
        0,
        d,
        1,
      );
    for (let i = -5; i <= 5; i++) {
      const x = i * 23;
      path(`M${x - 10} -128h20l3 28q-13 18 -26 0Z`, i % 2 ? '#fff3cc' : '#ed679a', ink, 2);
    }
    oval(0, -188, 47, 46, grad(-237, -142, '#ffec9a', '#ec9764', '#cd685e'), dark, 5);
    oval(0, -188, 39, 39, grad(-228, -147, '#542046', '#89396b'), gold, 2);
    scissors(b, 0, -186, 0.86);
    star(-28, -204, 7);
    box(-126, -150, 252, 42, 19, grad(-150, -108, '#95436c', '#46234c'), ink, 6);
    box(-125, -149, 250, 40, 18, null, gold, 3);
    for (const d of [-1, 1]) posy(b, d * 123, -125, 0.73);
  });
}
function tower(b) {
  const { at, grad, across, oval, box, path, line, clip, glow, star } = b;
  at(113, 160, () => {
    const wall = 'M-84 122L-57 -92H57L84 122Q0 146 -84 122Z';
    clip(
      path(wall, across(-82, 82, '#ba6c4b', '#ffe7a4', '#fff3c6', '#efc27f', '#ac5444'), dark, 6),
      () => {
        for (let j = 0; j < 11; j++) {
          const y = -66 + j * 19;
          line(`M-92 ${y}q92 18 184 0`, '#ae6e524d', 2);
          for (let k = 0; k < 4; k++)
            box(k * 42 - 86 + (j % 2) * 18, y + 4, 29, 13, 4, '#a24a3827');
        }
        for (const d of [-1, 1]) line(`M${d * 44} -83L${d * 67} 113`, '#ac613c', 7);
      },
    );
    trim(b, -84, 103, 168, 25);
    for (const d of [-1, 1]) {
      box(d * 51 - 10, 35, 21, 43, 10, grad(35, 78, '#406798', '#9fdfeb', silk), dark, 3);
      line(`M${d * 51} 39v33m-10 -20h20`, gold, 2);
      glow(d * 51, 55, 27, '#ffce6a5c');
    }
    box(-33, 43, 66, 86, 25, grad(44, 130, '#773338', '#cf673b', '#763e38'), dark, 5);
    for (let x = -21; x <= 21; x += 10.5) line(`M${x} 65V123`, '#602b3780', 2);
    line('M-27 121V76 A27 27 0 0 1 27 76V121Z', gold, 2);
    oval(0, 71, 13, 13, '#5a3949', gold, 2);
    star(0, 71, 10);
    jewel(b, 17, 99, 5);
    trim(b, -66, -84, 132, 14);
    path(
      'M-78 -81Q-49 -132 0 -141Q49 -132 78 -81Z',
      grad(-135, -82, '#ffb571', '#dc6440', '#873341'),
      dark,
      5,
    );
    for (let i = -2; i <= 2; i++) line(`M0 -141Q${i * 20} -127 ${i * 29} -82`, '#8d3549', 3);
    jewel(b, 0, -141, 10);
    line('M-73 -80h146', gold, 3);
    roping(b, -61, -72, 122, 23, 5);
    for (let i = -3; i <= 3; i++) trim(b, i * 21 - 4, -3, 8, 27);
    trim(b, -75, 17, 150, 12);
    trim(b, -73, -7, 146, 9);
  });
}
function sails(b) {
  const { at, grad, line, path, oval, star } = b;
  for (let i = 0; i < 4; i++)
    at(
      124,
      124,
      () => {
        path(
          'M-7 -10L-21 -111Q-2 -118 18 -111L6 -11Z',
          grad(-114, -8, silk, '#ffdfa0', '#dd865a'),
          dark,
          4,
        );
        for (let j = 0; j < 5; j++) {
          const w = 7 + j * 2;
          line(`M${-w} ${-30 - j * 17}h${w * 2}`, '#b76647', 2.2);
        }
        line('M-3 -9L-6 -111', dark, 5);
        line('M-3 -9L-6 -111', gold, 2.6);
        line('M-17 -106L15 -106', '#ff9473', 6);
      },
      (i * Math.PI) / 2,
    );
  oval(124, 124, 21, 21, '#a65339', dark, 4);
  jewel(b, 124, 124, 17);
  star(122, 120, 10);
}
function millBase(b) {
  const { oval, grad, at } = b;
  at(130, 0, () => {
    for (const d of [-1, 1]) garden(b, d * 87, 41, 34);
    for (const [x, y, r] of [
      [-48, 40, 14],
      [39, 43, 16],
      [4, 49, 20],
      [-19, 64, 18],
      [17, 69, 15],
    ]) {
      oval(x, y + 3, r + 1, 9, '#315b5460');
      oval(x, y, r, 8, grad(y - 8, y + 8, '#ffe3a5', '#bd895f'), '#8e594c', 2);
    }
  });
}
function waymark(b) {
  const { box, grad, line, at } = b;
  at(148, 65, () => {
    for (const d of [-1, 1]) {
      trim(b, d * 58 - 9, 0, 18, 114);
      garden(b, d * 58, 115, 31);
    }
    box(-126, -43, 252, 85, 19, grad(-43, 42, '#c26d41', '#793241', '#602c3c'), ink, 5);
    box(-120, -37, 240, 73, 14, grad(-37, 36, '#ffefa8', '#ffce7d'), gold, 3);
    box(-114, -31, 228, 61, 10, grad(-31, 30, '#743956', '#48284f'), dark, 3);
    for (const d of [-1, 1]) jewel(b, d * 121, 0, 9);
    line('M-58 13h-46l12 -9m-12 9l12 9', gold, 5);
    posy(b, 99, 26, 0.84);
  });
}
function fence(b) {
  const { at, line } = b;
  at(80, 62, () => {
    for (const x of [-54, 42]) {
      trim(b, x - 7, -40, 14, 72);
      jewel(b, x, -39, 10);
      garden(b, x, 31, 19);
    }
    for (const y of [-16, 9]) trim(b, -59, y, 107, 11);
    line('M-53 -20Q-5 26 42 -20', '#ffdf96', 2);
  });
}
function bell(b) {
  const { line, path, grad, oval } = b;
  line('M5 60V7H58V31', dark, 10);
  line('M5 60V7H58V31', gold, 4);
  line('M5 38L39 7', dark, 5);
  oval(58, 66, 6, 6, gold, dark, 2);
  path(
    'M36 58Q42 55 43 42Q46 19 58 22Q72 22 73 42Q73 55 80 58Q61 66 36 58Z',
    grad(22, 61, '#fffaba', '#ed952c', '#ffdf72'),
    dark,
    3,
  );
  jewel(b, 58, 22, 6);
  b.star(52, 40, 8, silk);
}
function step({ box, grad, line }) {
  box(2, 4, 48, 12, 5, grad(4, 16, '#ffde98', '#95604b'), dark, 2);
  box(2, 2, 48, 10, 5, grad(2, 12, '#fff8d7', '#eab47c'), '#995943', 1.5);
  line('M10 5h14', '#fffbdc', 2);
}
function pillar(b) {
  const { box, grad, oval } = b;
  oval(46, 108, 42, 10, '#34545854');
  trim(b, 26, 44, 40, 64);
  trim(b, 20, 96, 52, 12);
  box(17, 32, 58, 17, 7, grad(32, 49, '#ffefd2', '#e48948'), dark, 3);
  jewel(b, 46, 67, 14);
  posy(b, 46, 33, 1.1);
  posy(b, 24, 107, 0.62);
}
function topiary(b) {
  const { oval, grad, bloom, leaf, rand } = b;
  oval(46, 87, 44, 12, '#2456454e');
  oval(46, 52, 36, 42, grad(12, 94, '#c1ed91', '#64b966', '#296951'), '#296559', 3);
  for (let i = 0; i < 27; i++) {
    const a = (6.283 * i) / 27,
      x = 46 + 32 * Math.cos(a),
      y = 52 + 38 * Math.sin(a);
    leaf(x, y, 11 + rand() * 9, a + 1.5, '#b3e086', '#37764c');
    if (i % 4 === 0) bloom(x, y, 6, '#ffb6bf');
  }
  posy(b, 46, 49, 0.68);
}
function butterfly(b, c) {
  const { at, oval, grad, line } = b;
  at(20, 19, () => {
    for (const side of [-1, 1])
      at(
        0,
        0,
        () => {
          oval(7, 4, 6, 7, grad(-3, 11, c, '#ffecac'), ink, 1.8, -0.5);
          oval(9, -5, 7, 10, grad(-15, 5, '#fffac4', c, '#9453ad'), ink, 1.8, 0.68);
          oval(12, -8, 2.5, 2.5, silk);
          oval(8, 5, 1.65, 1.65, silk);
          line('M0 -4Q1 -12 5 -13', ink, 1.6);
        },
        0,
        side,
        1,
      );
    oval(0, 0, 2, 8, ink);
  });
}

export function plates(_, __, layout) {
  return [
    ...fairwayPlates(),
    ...picnicPlates(),
    ...gorgePlates(layout.gorge),
    [
      'paths',
      1700,
      1050,
      (b) => {
        avenues(b, { map: layout.bounds, districts: [], structuralPaths: layout.structuralPaths });
        verges(b, layout);
      },
    ],
    ['district', 160, 160, (b) => b.glow(80, 80, 80, '#fff6ac78')],
    ['salon-front', 368, 332, salon],
    ['tower', 226, 300, tower],
    ['sails', 248, 248, sails],
    ['mill-base', 260, 88, millBase],
    ['step', 52, 18, step],
    ['pillar', 92, 124, pillar],
    ['topiary', 92, 104, topiary],
    [
      'glint',
      32,
      32,
      (b) => {
        b.glow(16, 16, 16, '#fff172');
        b.star(16, 16, 12);
      },
    ],
    ...['#ed87be', '#ffc352', '#b093fe', '#6ad9eb', '#fff09b'].flatMap((colour, i) => [
      [
        `blossom-${i}`,
        40,
        40,
        (b) => {
          b.oval(20, 29, 18, 7, '#2b635549');
          for (const d of [-1, 1]) b.leaf(20, 32, 19, d * 1.05);
          b.bloom(20, 17, 14, colour);
        },
      ],
      [`butterfly-${i}`, 40, 36, (b) => butterfly(b, colour)],
    ]),
    ['waymark', 296, 200, waymark],
    ['fence', 160, 112, fence],
    ['bell', 86, 78, bell],
    [
      'lookout',
      112,
      48,
      (b) => {
        b.box(2, 2, 108, 44, 13, ink, dark, 4);
        b.box(6, 6, 100, 36, 10, null, gold, 2);
      },
    ],
    ...['#65b3ff', '#ffcc5e', '#d494ff'].map((c, i) => [
      `knot-${i}`,
      40,
      46,
      (b) => bow(b, 20, 19, c, 0.37),
    ]),
    ...brookPlates(layout.pond),
  ];
}
