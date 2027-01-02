// Coastal scenery is painted once, off-line. Keep water, routes and timber in world coordinates.
import { harbour } from './harbour.mjs';
import { stories } from './shellstories.mjs';
import { shell, rocks, tuft, details, starfish } from './strand.mjs';

function pool(b, { x, y, width, height }, banks) {
  const { at, path, grad, glow, clip, oval, line, rand, pick, star } = b;
  at(
    x,
    y,
    () => {
      const shape =
        'M-300 -20 C-280 -107 -206 -126 -133 -121 C-93 -120 -62 -162 39 -154 C124 -148 132 -96 213 -92 C295 -89 326 9 266 64 C203 123 162 86 111 123 C22 180 -65 132 -112 129 C-223 124 -321 70 -300 -20Z';
      if (banks) {
        path(shape, '#ffd899', '#fff0bc', 39);
        path(shape, '#72dfdd', '#b77958', 15);
        path(shape, '#72dfdd', '#fff9d6', 6);
        return;
      }
      const water = path(shape, grad(-150, 146, '#267da4', '#43c6ce', '#81ecdf', '#d3f5cc'));
      clip(water, () => {
        glow(-38, -22, 260, '#1263aecc', 0.53);
        const deep =
          'M-205 -20 Q-185 -82 -105 -79 T20 -102 Q65 -98 99 -70 T187 -41 C239 -6 191 57 121 53 Q35 108 -29 69 C-74 53 -211 94 -205 -20Z';
        path(deep, grad(-107, 84, '#276492', '#32acc2', '#59d6d0'), '#8bece483', 6);
        for (let i = 0; i < 68; i++) {
          const X = rand() * 560 - 280,
            Y = rand() * 260 - 130;
          at(
            X,
            Y,
            () =>
              line(
                'M-16 0 Q-7 3 2 0 T16 0',
                pick(['#e4fff782', '#afffe973', '#168aa849']),
                rand() * 3 + 1,
              ),
            -0.08,
            0.25 + rand(),
          );
          if (i % 5 === 1) star(X + 9, Y - 3, 3 + rand() * 6, '#fffbe3');
        }
        for (let i = 0; i < 16; i++) {
          const X = rand() * 500 - 250,
            Y = rand() * 170 - 85;
          oval(X, Y, 5, 6, '#b4f9ed50', '#ddffffae', 1.6);
          oval(X - 1, Y - 3, 1.7, 1.5, '#fff');
        }
        line(
          'M-250 -60 Q-216 -103 -156 -101 M-17 -129 Q63 -151 123 -97 M-223 68 Q-165 109 -90 107 M180 87 Q260 78 278 12',
          '#ffffdfb0',
          5,
        );
      });
      for (let i = 0; i < 27; i++) {
        const t = rand() * 6.28,
          px = 316 * Math.cos(t),
          py = 165 * Math.sin(t),
          s = rand() * 6 + 4;
        oval(
          px,
          py,
          s,
          s * 0.63,
          pick(['#ffc897', '#b59188', '#fff3c3', '#eaa481']),
          '#976462',
          1.4,
        );
        oval(px - 2, py - 2, s * 0.48, s * 0.23, '#fff5ca');
      }
    },
    0,
    width / 620,
    height / 325,
  );
}

function boardwalk(b, { walks, seams }) {
  const { c, rand, pick, at, oval, line } = b;
  // A single joined outline. The game's seam builder clips cross sections against earlier routes.
  for (const [extra, offset, colour] of [
    [22, 11, '#a0695891'],
    [19, 3, '#845052'],
    [12, 0, '#b27455'],
    [6, 0, '#ffdf96'],
    [0, 0, '#995958'],
    [-7, 0, '#df995f'],
    [-19, 0, '#edaf70'],
    [-38, 0, '#f1b77d'],
  ]) {
    for (const { points, width } of walks) {
      c.beginPath();
      for (const p of points) c.lineTo(p.x, p.y + offset);
      c.strokeStyle = colour;
      c.lineWidth = width + extra;
      c.stroke();
    }
  }
  for (const { from, to, direction } of seams) {
    const dx = to.x - from.x,
      dy = to.y - from.y,
      l = Math.hypot(dx, dy);
    if (l < 18) continue;
    const n = Math.sign(dx * direction.y - dy * direction.x);
    at(
      from.x,
      from.y,
      () => {
        line(`M0 0H${l}`, '#794341d9', 3.3);
        line(`M1 3H${l - 1}`, '#ffe6a8', 2.6);
        if (l < 42) return;
        const tint = pick(['#a9553d44', '#fff5b740', '#d6784639', '#ffe8a234']);
        line(`M5 13 Q${l * 0.5} 11 ${l - 5} 14`, tint, 10);
        for (const x of [7, l - 7]) {
          oval(x, 12, 2.6, 2.8, '#845051');
          oval(x, 11, 1.7, 1.4, '#fff0ae');
        }
        const mid = l * (0.3 + rand() * 0.38);
        at(
          mid,
          13,
          () => {
            line('M-23 -2Q-9 1 0 -1T20 0', '#99553467', 1.8);
            line('M-15 2Q-2 4 14 2', '#fff5bd91', 1.8);
            if (rand() < 0.28) oval(2, 0, 5, 2, '#ab684d7d');
          },
          0,
          Math.min(l / 96, 1),
        );
      },
      Math.atan2(dy, dx),
      1,
      n,
    );
  }
}

function beach(b, map) {
  const { c, grad, at, oval, path, line, rand, pick, glow, star, box } = b;
  c.scale(0.5, 0.5);
  box(
    0,
    0,
    map.width,
    2000,
    0,
    grad(0, 1970, '#dd9664', '#ffcf90', '#ffe2a5', '#ffe8ac', '#ffdaa2', '#edb486'),
  );
  for (let i = 0; i < 168; i++) {
    const x = rand() * 3600,
      y = rand() * 1920;
    glow(
      x,
      y,
      135 + rand() * 300,
      pick(['#fffccb7c', '#ffc28374', '#ffae832e', '#fff8cc78']),
      0.45,
    );
  }
  for (let i = 0; i < 410; i++) {
    const x = rand() * 3590,
      y = rand() * 1900;
    at(
      x,
      y,
      () => {
        line('M-34 1Q-6 9 19 0T54 -2', '#cf754538', 3);
        line('M-33 4Q-6 12 19 3T54 1', '#fffacf85', 3);
      },
      rand() * 0.21 - 0.09,
      0.25 + rand() * 0.76,
    );
  }
  for (let i = 0; i < 2800; i++) {
    const x = rand() * 3600,
      y = rand() * 1940;
    oval(
      x,
      y,
      1 + rand() * 4,
      1 + rand() * 2,
      pick(['#af573e59', '#ffe9a9', '#fff7d0', '#ba623e42']),
    );
  }
  for (let i = 0; i < 285; i++) {
    const x = rand() * 3510 + 45,
      y = rand() * 1550 + 320;
    at(
      x,
      y,
      () => {
        for (let j = 0; j < 3; j++) {
          const px = j * 9 + rand() * 5,
            py = rand() * 13;
          oval(px, py, 5 - j, 3, '#dba06a');
          oval(px, py - 2, 5 - j, 2, '#fff3b8');
        }
        if (i % 7 === 0) shell(b, -6, -5, 0.34, !!(i % 2));
      },
      rand() * 1.2 - 0.6,
      0.66 + rand() * 0.65,
    );
  }
  for (const [x, y, k] of [
    [2180, 601, 1.6],
    [2470, 475, 1.3],
    [2750, 720, 1.2],
    [2340, 812, 0.72],
    [200, 528, 1.3],
    [380, 1490, 1.5],
    [3110, 1580, 1.25],
  ]) {
    at(
      x,
      y,
      () => {
        path(
          'M-190 38 Q-145 17 -66 -45 C28 -113 127 20 237 24 Q61 136 -190 38Z',
          grad(-84, 92, '#ffe797', '#e89d53', '#efac60', '#ffc57400'),
        );
        path(
          'M-177 35 Q-104 -8 -65 -46 C27 -116 137 32 237 24 Q175 56 67 6 Q-24 -44 -95 13Z',
          grad(-70, 48, '#fff4ba', '#ffd275', '#ffc97811'),
        );
        line('M-176 36 Q-118 5 -66 -42 C27 -109 109 16 218 24', '#fff3bc', 6);
        line('M-50 -27C30 -60 85 45 167 31 M-70 30 Q-33 -12 66 45', '#fff6be89', 3);
      },
      0,
      k,
    );
  }
  // Paint all banks first so the shallows can meet without a rim across the water.
  for (const banks of [true, false]) for (const p of map.pools) pool(b, p, banks);
  const [, west, middle] = map.pools;
  at((west.x + middle.x) / 2, (west.y + middle.y) / 2, () => {
    glow(0, 0, 57, '#62e0dfff', 0.56);
    line('M-42 -13 q15 10 31 7 t35 12 M-8 8 q9 8 28 6 t19 4', '#ddfff6bd', 2.4);
    star(-19, -1, 6, '#fffbd8');
    star(7, 10, 3.5, '#fffbd8');
  });
  starfish(b, 1717, 1588, 18, '#ff9952');
  at(2210, 1502, () => {
    for (const side of [-1, 1])
      at(
        0,
        0,
        () => {
          line('M3 7L17 2L23 9M7 2L18 -6L23 -2M9 -1L22 -14', '#963450', 3);
          oval(23, -15, 7, 6, '#ff7454', '#9d3751', 2);
        },
        0,
        side,
        1,
      );
    oval(0, 1, 15, 11, '#fc6c54', '#9e364a', 2);
    for (const x of [-6, 6]) {
      oval(x, -7, 5, 6, '#fff4c6', '#92304b');
      oval(x, -6, 2, 3, '#572247');
    }
    line('M-4 3Q0 7 4 3', '#963450', 1.6);
  });
  for (const [x, y, k] of [
    [431, 887, 1],
    [617, 970, 0.69],
    [1106, 665, 0.8],
    [1586, 1597, 0.77],
    [2133, 1728, 0.68],
    [2304, 1580, 0.7],
    [3044, 1665, 0.93],
    [2210, 633, 0.79],
    [2590, 628, 1.1],
    [2816, 878, 0.85],
    [2747, 999, 0.72],
    [1004, 1391, 0.89],
    [875, 1422, 0.47],
    [1852, 1039, 0.97],
    [545, 1630, 0.87],
    [352, 1022, 0.72],
    [533, 1320, 0.7],
    [2476, 1450, 0.77],
    [2536, 1478, 0.53],
    [1515, 912, 0.82],
    [1684, 915, 0.66],
    [2677, 1754, 0.58],
    [1879, 739, 1],
    [1229, 735, 0.86],
  ])
    tuft(b, x, y, k);
  for (const [x, y, r] of [
    [290, 1706, 23],
    [1105, 882, 16],
    [783, 1715, 16],
    [2567, 936, 15],
    [3216, 1544, 22],
    [3211, 1762, 15],
    [1498, 1685, 14],
    [570, 659, 14],
    [1930, 1422, 13],
    [2105, 810, 19],
  ])
    starfish(b, x, y, r, '#ff9775');
  for (let i = 0; i < 30; i++) tuft(b, 95 + i * 118, 264 + rand() * 44, 1.05 + rand() * 0.67);
  for (let y = 370; y < 1950; y += 97) {
    at(
      3540 + rand() * 54,
      y,
      () => rocks(b, 0, 0, 1.45 + rand() * 0.65, true),
      rand() * 0.45 - 0.2,
      rand() > 0.5 ? -1 : 1,
      1,
    );
    if (rand() > 0.32) tuft(b, 3475 + rand() * 31, y + 38, 0.69 + rand() * 0.6);
    if (rand() > 0.47) rocks(b, 3464, y + 42, 0.55 + rand() * 0.4, true);
    if (y < 930 || y > 1300) {
      at(
        42 + rand() * 34,
        y,
        () => rocks(b, 0, 0, 1.36 + rand() * 0.54, false),
        rand() * 0.45 - 0.22,
      );
      tuft(b, 151, y + 34, 0.73 + rand() * 0.55);
    }
  }
  for (let i = 0; i < 5; i++)
    at(
      2060 + i * 165,
      565 + (i % 2) * 211,
      () => {
        star(b, 0, 0, 24, '#df8845');
        star(b, 0, -4, 20, '#fff1a1');
        star(b, 1, -5, 10, '#fffad5');
      },
      0.3,
    );
  for (const [x, y, a] of [
    [1206, 954, -0.14],
    [1900, 1150, 0.27],
    [628, 1262, 0.14],
    [2640, 1111, 0.21],
  ]) {
    at(
      x,
      y,
      () => {
        path(
          'M-74 2L-22 -6L-5 -35L0 -32L-3 -9L14 -11L35 -29L43 -25L34 -9L74 -6L68 9L-64 18Z',
          grad(-25, 13, '#fff2bc', '#cb8760', '#b06149'),
          '#8c524a',
          3,
        );
        line('M-54 5Q-9 -4 31 -2L63 -4', '#fff4bb', 3);
        tuft(b, -63, 14, 0.6);
        shell(b, 40, 13, 0.5, true);
      },
      a,
    );
  }
  for (let i = 0; i < 88; i++) {
    const x = rand() * 3580 + 10,
      y = 1840 - Math.sin(x / 48) * 22 - rand() * 28,
      r = 2 + rand() * 9;
    oval(x, y, r, r * 0.47, pick(['#ae7160', '#bb7887', '#8c7178', '#c98868']), '#966460', 1.2);
    oval(x - 1, y - 2, r * 0.77, r * 0.28, '#ffe1ac');
    if (i % 7 === 0) shell(b, x + 16, y - 14, 0.52, !!(i % 3));
  }
  at(3108, 1610, () => {
    glow(0, 0, 160, '#fff5baed', 0.49);
    for (let i = 0; i < 26; i++) {
      const a = (i * 6.283) / 26,
        xx = Math.cos(a) * 128,
        yy = Math.sin(a) * 66;
      oval(xx, yy, 10, 6, i % 2 ? '#ac9ac1' : '#e1c6ae', '#935e71', 1.7);
      oval(xx - 2, yy - 2, 6, 2, '#fff6cb');
    }
    path(
      'M31 -35 C-58 -65 -86 45 0 45 Q46 46 63 9 Q-19 43 -16 -9 Q-13 -33 31 -35Z',
      grad(-43, 45, '#fffcdf', '#f7c56b'),
      '#ab7058',
      3,
    );
    star(18, -6, 22, '#fffce6');
    star(47, -13, 12, '#fff7cd');
  });
  boardwalk(b, map);
  const water = map.coast.waterY;
  for (let j = 0; j < 4; j++) {
    const y = water - 108 + j * 31;
    let d = `M0 ${y}`;
    for (let i = 0; i < 12; i++) d += `q74 ${i % 2 ? -56 : -29} 150 0 t150 0`;
    path(`${d}V2000H0Z`, ['#f5cc9cb9', '#feebba', '#a5ebd7', '#55cfd0'][j]);
    line(d, ['#ffedc36b', '#fffee1', '#e9fff1', '#adf7e0'][j], j === 1 ? 10 : 4);
  }
  for (let i = 0; i < 275; i++)
    oval(rand() * 3600, water - 12 + rand() * 36, rand() * 7 + 1, 2, '#b8fedd97');
}
function sea(b) {
  const { box, grad, glow, at, rand, pick, line, star, oval } = b;
  box(0, 0, 600, 450, 0, grad(0, 450, '#55cfd0', '#219fc5', '#206da6', '#314f92'));
  for (let i = 0; i < 120; i++) glow(rand() * 580 + 10, 20 + rand() * 430, 64, '#3ad8e54a', 0.24);
  for (let i = 0; i < 400; i++) {
    const x = rand() * 600,
      y = rand() * 439 + 10;
    at(
      x,
      y,
      () => {
        line(
          'M-18 0 Q-9 4 0 0 T20 0',
          pick(['#b7fff39e', '#37599063', '#6ee9e481', '#65c4f475']),
          0.7 + rand() * 1.7,
        );
        if (i % 13 === 0) star(1, -1, 3 + rand() * 4, '#fff6cf');
        if (i % 6 === 1) oval(-10, 4, 2, 2, '#bdfff496');
      },
      0,
      0.25 + rand() * 0.99,
    );
  }
}
export function plates(_p, _d, map) {
  return [
    ['strand', map.width / 2, 1000, (b) => beach(b, map)],
    ['sea', 600, 450, sea],
    ...details(),
    ...stories(),
    ...harbour(map),
  ];
}
