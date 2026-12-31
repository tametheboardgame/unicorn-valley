import { trinkets } from './trinkets.mjs';
import {
  bed,
  cover,
  tea,
  chair,
  sofa,
  fire,
  jewel,
  trim,
  posy,
  roping,
  silk,
  rim,
  dark,
  nut,
} from './joinery.mjs';

// The style service supplies the underlying colours and patterns. Lattice, varnish,
// bounced light and shadows sit on clear texels so all four walls remain customisable.
function floor(b) {
  const { grad, box, at, clip, oval, glow, line, star, rand, pick, grain, bloom, moon } = b;
  box(
    0,
    0,
    1340,
    630,
    0,
    grad(0, 630, '#6632469c', '#ca743442', '#c56e3440', '#bc64354d', '#56314d88'),
  );
  for (let y = 0; y < 630; y += 68) {
    const piece = box(
      0,
      y,
      1340,
      68,
      0,
      grad(
        y,
        y + 68,
        '#67323555',
        '#ffe4a326',
        pick(['#d9815433', '#e190492f', '#bc684523']),
        '#a9573340',
        '#642b4120',
      ),
    );
    clip(piece, () => {
      for (let i = 0; i < 34; i++) {
        const x = rand() * 1310,
          v = y + 8 + rand() * 52;
        line(
          'M' +
            x +
            ' ' +
            v +
            'q' +
            (35 + rand() * 58) +
            ' ' +
            (rand() * 12 - 6) +
            ' ' +
            (65 + rand() * 94) +
            ' 0',
          pick(['#863a352b', '#fff3c868', '#60394818']),
          0.6 + rand() * 1.6,
        );
      }
      for (let i = 0; i < 3; i++) {
        const x = rand() * 1220 + 60,
          v = y + 14 + rand() * 39;
        oval(x, v, 9, 2, '#70304436');
        oval(x, v, 22, 5, null, '#91394129', 1.8);
      }
    });
    line(`M0 ${y + 4}h1340`, '#fff7cb71', 2);
  }
  grain(0, 0, 1340, 620, 4000, '#69324418');
  for (const x of [70, 1270]) glow(x, 320, 110, '#5b354877', 5);
  for (const [x, y, w, h] of [
    [194, 39, 149, 40],
    [235, 408, 185, 66],
    [680, 242, 186, 56],
    [995, 411, 172, 48],
    [1200, 34, 124, 29],
    [1180, 555, 80, 23],
  ]) {
    glow(x, y, w * 1.32, '#692e47ae', h / w);
    oval(x, y, w * 0.88, h * 0.63, '#44213c37');
  }
  glow(190, 88, 237, '#ffc54dd7', 0.59);
  glow(190, 99, 95, '#fff1a697', 0.46);
  // Narrow woven path from the door, leaving the centre rug slot clear.
  for (let j = 0; j < 2; j++)
    at(j ? 1218 : 122, 305, () => {
      line('M0 -267V262', '#75384161', 7);
      line('M0 -267V262', '#f8cf897d', 3);
      for (let y = -248; y < 265; y += 70) star(0, y, 8, '#fff3b7b8');
    });
  box(567, 504, 206, 130, 24, '#62314b50');
  box(570, 499, 200, 123, 21, grad(499, 622, '#703d66', '#a25467', '#5f3459'), dark, 3);
  box(578, 506, 184, 109, 16, null, rim, 2);
  for (let i = 0; i < 18; i++) line(`M${586 + i * 10} 497v-6`, '#ebbf82', 4);
  for (const i of [-1, 1]) {
    for (let j = 0; j < 4; j++) star(670 + i * 77, 524 + j * 24, 5);
    bloom(670 + i * 55, 557, 11);
  }
  oval(670, 553, 39, 32, dark, rim, 2);
  moon(670, 553, 20);
}
function carving(b) {
  const { grad, box, line, star, pendant, glow, grain } = b;
  box(
    0,
    0,
    1340,
    320,
    0,
    grad(0, 320, '#46243fce', '#522b498c', '#a3453b37', '#fff1b632', '#8741345b'),
  );
  for (let x = 12; x < 1340; x += 33) line(`M${x} 52V292`, '#91394419', 1.6);
  for (const x of [0, 650, 1340]) glow(x, 180, 164, '#6930424b', 1.6);
  trim(b, 1, 4, 1338, 35);
  trim(b, 2, 37, 1336, 16);
  trim(b, 2, 288, 1336, 27);
  for (let x = 26; x < 1340; x += 92) jewel(b, x, 23, 6);
  for (const x of [36, 337, 750, 1082, 1304]) {
    box(x - 13, 39, 26, 256, 6, grad(38, 295, nut, '#b05e46', nut), dark, 3);
    line(`M${x - 7} 45V280`, '#ffbb6f', 2);
    trim(b, x - 20, 46, 40, 15);
    trim(b, x - 19, 272, 38, 16);
  }
  for (const x of [35, 750, 1305]) {
    line(`M${x} 48V121`, dark, 5);
    pendant(x, 142, 1.36);
  }
  for (const x of [47, 351, 768, 1095]) {
    roping(b, x, 54, x === 47 ? 274 : x === 1095 ? 190 : 359, 27, 3);
    for (let j = 0; j < 3; j++) posy(b, x + j * 30, 62, 0.8);
  }
  for (let i = 0; i < 8; i++) {
    const x = 44 + 173 * i;
    star(x, 205 + 11 * (i % 2), 6, '#fffbe092');
  }
  grain(10, 50, 1310, 239, 1000, '#78313d19');
}
function edge(b) {
  const { box, at, leaf, pendant } = b;
  box(
    0,
    0,
    126,
    920,
    0,
    b.across(0, 126, '#251932', '#452438', '#692f42', '#391d39ad', '#723b3722', '#ffde9700'),
  );
  for (const x of [64, 116]) {
    box(x - 8, 4, 17, 910, 6, b.across(x - 9, x + 9, '#87413c', '#df8552', '#632942'), dark, 3);
    for (let i = 0; i < 13; i++) jewel(b, x, i * 72 + 22, 5);
  }
  for (let i = 0; i < 8; i++)
    at(40, 26 + 119 * i, () => {
      posy(b, 2, 28, 1.25);
      b.sprig(0, 40, 20);
      leaf(0, 8, 36, -0.9);
      b.vine('M0 31Q8 60 0 103', 0, 31, 72, 5);
      if (i % 2) pendant(-5, 81, 0.87);
    });
}
function sill(b) {
  const { box, grad } = b;
  box(0, 11, 558, 109, 0, grad(11, 120, '#4f253f32', '#75314439', '#412039b0', '#361c35'));
  trim(b, 2, 5, 554, 16);
  trim(b, 1, 65, 556, 29);
  for (const x of [15, 173, 334, 532]) {
    jewel(b, x, 78, 9);
    posy(b, x, 82, 0.84);
  }
  roping(b, 34, 85, 490, 17, 6);
}
function window(b, time) {
  const { oval, at, box, line, path, clip, grad, star, glow, moon, across } = b;
  const day = time === 'day',
    night = time === 'night';
  const p = path('M40 178V93 C40 -9 234 -9 234 93V178Z', nut, dark, 5);
  clip(p, () => {
    box(
      32,
      2,
      215,
      180,
      0,
      grad(
        19,
        160,
        ...(day
          ? ['#4594cc', '#94eaff', '#fff8c9']
          : night
            ? ['#161a54', '#563c88', '#ef9bb0']
            : ['#7c60bc', '#ff9886', '#ffe075']),
      ),
    );
    if (night) {
      moon(170, 66, 16);
      for (let i = 0; i < 24; i++) star(44 + b.rand() * 182, 25 + b.rand() * 98, b.rand() * 5);
    } else {
      glow(177, 84, 65, '#fff997');
      oval(177, 84, 18, 18, '#fffddd');
      for (const x of [64, 88, 201]) oval(x, 77 + (x % 7) * 4, 23, 6, '#fff8eb92');
    }
    path('M28 145L74 86L97 104L121 84L180 136L213 98L258 133V190H28Z', day ? '#7db8c8' : '#825580');
    path('M31 108 Q95 107 145 137Q203 94 249 122V190H31Z', day ? '#75b369' : '#485081');
    path('M20 131Q155 117 257 158V204H20Z', day ? '#abd974' : '#496c83');
    path(
      'M132 124 Q230 144 152 151 T192 179 H132 Q101 161 156 149T132 124Z',
      day ? '#a2f7ff' : '#92acd9',
    );
    for (const x of [72, 90, 191, 215])
      for (let j = 0; j < 3; j++)
        oval(x, 145 - j * 10, 17 - j * 4, 17 - j * 2, day ? '#468a71' : '#334263');
    for (const x of [92, 137, 182]) line(`M${x} 20V183`, nut, 6);
    line('M30 101H242 M65 41Q138 111 208 41', nut, 6);
    line('M31 99H240 M138 11V184', rim, 2.4);
    path('M137 5L29 133V154L164 4Z M165 4L47 176H69L189 5Z', '#fff6ca29');
  });
  line('M44 176V92 C44 -3 230 -3 230 92V176', rim, 5);
  trim(b, 24, 168, 226, 25);
  for (const i of [-1, 1])
    at(
      137,
      0,
      () => {
        path(
          'M14 32Q68 31 109 15Q131 70 97 127Q114 157 123 186L86 189L76 126Q101 65 14 32Z',
          across(62, 121, '#733852', '#e6818b', '#ffa6a0', '#833957'),
          dark,
          3,
        );
        line('M87 128Q124 51 61 33 M90 135L104 185', '#ffcc9eae', 3);
        jewel(b, 90, 128, 10);
        posy(b, 90, 180, 0.83);
        posy(b, 92, 32, 1);
      },
      0,
      i,
      1,
    );
  jewel(b, 137, 21, 13);
  star(137, 98, 10);
}
function sunbeam(b) {
  b.path('M110 2H262L206 251H2Z', b.grad(0, 251, '#fff4bc8c', '#fff0ae00'));
  for (let i = 0; i < 30; i++)
    b.star(96 + b.rand() * 114, b.rand() * 188, 1 + b.rand() * 4, '#fff5d6bb');
}
function cabinet(b) {
  const { box, path, grad, oval, moon, star } = b;
  path(
    'M8 219V51 Q8 29 72 30 Q116 -9 160 30 Q224 29 224 51V219Z',
    grad(7, 219, '#cb774c', '#924946', '#53253a'),
    dark,
    4,
  );
  box(23, 46, 186, 144, 5, grad(46, 191, '#43233d', '#884350', '#41213a'), rim, 2);
  for (const y of [91, 138, 187]) trim(b, 16, y, 200, 10);
  for (const x of [14, 218]) {
    trim(b, x - 8, 49, 16, 162);
    jewel(b, x, 48, 9);
    posy(b, x, 53, 0.73);
  }
  trim(b, 6, 199, 220, 27);
  for (const x of [57, 175]) jewel(b, x, 212, 5);
  oval(116, 31, 30, 18, dark, rim, 2);
  moon(116, 30, 14);
  star(99, 31, 4);
  star(133, 31, 4);
}
function threshold(b) {
  const { box, grad, line, glow } = b;
  box(42, 61, 216, 79, 4, grad(61, 140, '#fbc580', '#bb6945', '#3c243c'), dark, 3);
  for (const y of [70, 91, 111]) trim(b, 39, y, 222, 19);
  for (const i of [-1, 1]) {
    const x = 150 + i * 112;
    box(x - 17, 43, 34, 83, 8, grad(43, 126, rim, nut, dark), dark, 4);
    jewel(b, x, 40, 18);
    b.pendant(x, 40, 0.88);
    posy(b, x, 101, 1.12);
  }
  glow(150, 79, 113, '#ffd35b83', 0.4);
  for (const x of [122, 150, 178]) {
    line(`M${x - 9} 80l9 8l9 -8`, dark, 7);
    line(`M${x - 9} 80l9 8l9 -8`, silk, 4);
  }
}
function book(b) {
  const { box, line, grad, oval, moon, at, star, path, glow } = b;
  oval(75, 108, 58, 14, '#44223b57');
  trim(b, 31, 92, 88, 21);
  box(54, 52, 42, 47, 8, grad(52, 100, nut, rim, nut), dark, 3);
  trim(b, 13, 65, 124, 20);
  glow(75, 49, 70, '#fff09190');
  at(
    75,
    46,
    () => {
      box(-45, -30, 90, 62, 7, dark, dark, 3);
      box(-42, -28, 85, 55, 6, silk, nut, 2);
      box(-45, -33, 90, 53, 6, grad(-33, 20, '#9e6eaf', '#44265d'), dark, 3);
      box(-40, -29, 80, 44, 5, null, rim, 2);
      line('M-31 -30v48', rim, 3);
      moon(2, -6, 15);
      star(17, -10, 7);
      box(31, -12, 16, 13, 3, rim, nut, 2);
      path('M-20 24H-10V42L-15 37L-20 42Z', '#ec778d', dark, 1.7);
    },
    -0.13,
  );
  posy(b, 19, 86, 0.7);
  posy(b, 128, 85, 0.7);
  star(101, 10, 10);
}
function bay(b) {
  const { oval, grad, path, line } = b;
  // A quiet inlaid alcove. No portal handle, marker or moving glint.
  oval(101, 167, 91, 27, '#723d4728');
  path(
    'M15 162V90C15 -13 187 -13 187 90V162Q100 203 15 162Z',
    grad(6, 172, '#7d364546', '#ffdd9970', '#b248452e'),
    '#85404978',
    5,
  );
  line('M24 158V90C24 1 178 1 178 90V158', '#ffeea9b5', 3);
  for (const i of [-1, 1])
    for (let j = 0; j < 4; j++)
      b.leaf(101 + i * (66 - j * 3), 148 - j * 10, 19, -i * 1.07, '#e6b78599', '#985d4d8f');
  oval(101, 160, 63, 15, null, '#70405079', 3);
  oval(101, 160, 56, 11, null, '#ffe59ba3', 2);
}
function pedestal(b) {
  b.oval(60, 54, 55, 14, nut, dark, 3);
  b.box(40, 1, 40, 56, 12, b.across(40, 80, nut, rim, nut), dark, 3);
  trim(b, 28, 42, 64, 14);
}
function marker(b) {
  b.glow(27, 27, 26, '#fffed8');
  b.oval(27, 27, 19, 19, '#276f88', dark, 3);
  b.oval(27, 27, 16, 16, null, rim, 2);
  b.star(27, 27, 13, silk);
}
export function plates(palettes, decorations) {
  const pieces = [
    ['varnish', 1340, 630, floor],
    ['beams', 1340, 320, carving],
    ['jamb', 126, 920, edge],
    ['sill', 558, 120, sill],
    ...['day', 'sunset', 'night'].map((t) => [`view-${t}`, 274, 205, (b) => window(b, t)]),
    ['sunbeam', 274, 254, sunbeam],
    ['shelf', 232, 235, cabinet],
    ['threshold', 300, 144, threshold],
    ['book', 150, 129, book],
    ['bay', 202, 202, bay],
    ['pedestal', 120, 72, pedestal],
    ['marker', 54, 54, marker],
    ['ember', 160, 160, (b) => b.glow(80, 80, 78, '#ffdc6baa')],
    [
      'spark',
      32,
      36,
      (b) => {
        b.glow(16, 18, 16, '#fff875cc');
        b.star(16, 18, 14, '#fffada');
      },
    ],
  ];
  const frames = {
    bed: [
      ['bed', 328, 276, bed],
      ['quilt', 328, 108, cover],
    ],
    sofa: [['sofa', 328, 204, sofa]],
    teaSet: [
      ['chair', 95, 132, chair],
      ['table', 236, 166, tea],
      ['clear', 236, 166, (b, p, s) => tea(b, p, s, false)],
    ],
    fireplace: [['fire', 306, 253, fire]],
  };
  for (const [key, options] of Object.entries(palettes))
    for (const [token, colors] of Object.entries(options)) {
      const [primary, secondary] = colors.map((x) => `#${x.toString(16).padStart(6, '0')}`);
      for (const [name, w, h, paint] of frames[key])
        pieces.push([`${name}-${token}`, w, h, (b) => paint(b, primary, secondary)]);
    }
  return [...pieces, ...trinkets(decorations)];
}
