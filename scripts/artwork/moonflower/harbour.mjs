import { shell, tuft } from './strand.mjs';
import { buildings } from './seafront.mjs';

function railing(b, r, teal = false) {
  const { at, line, box, oval, grad } = b;
  const v = r.height > r.width,
    L = Math.max(r.width, r.height),
    n = Math.ceil(L / 85);
  const x = r.x - (v ? 0 : L / 2),
    y = r.y - (v ? L / 2 : 0);
  at(x, y, () => {
    line(v ? `M0 0V${L}` : `M0 0H${L}`, '#4e344d89', 16);
    for (let i = 0; i < n; i++) {
      const a = (L * i) / n,
        len = L / n;
      at(v ? 0 : a, v ? a : 0, () => {
        const cord = v ? `M0 0q10 ${len / 2} 0 ${len}` : `M0 -26q${len / 2} 16 ${len} 0`;
        line(cord, '#643854', 9);
        line(cord, teal ? '#429196' : '#ffa15a', 6);
        line(cord, '#ffeca4', 2);
        if (!v) line(`M0 -8q${len / 2} 9 ${len} 0`, '#fff1bb', 3);
      });
    }
    for (let i = 0; i <= n; i++) {
      const a = (L * i) / n;
      at(v ? 0 : a, v ? a : 0, () => {
        oval(1, 4, 16, 6, '#6f385d55');
        box(
          -10,
          -34,
          20,
          39,
          5,
          b.across(
            -10,
            10,
            ...(teal ? ['#306476', '#83d6bf', '#30717f'] : ['#a24d46', '#efa458', '#88454c']),
          ),
          '#56324a',
          3,
        );
        for (const h of [-16, -10]) box(-12, h, 24, 6, 2, '#ffe8a5', '#865252', 1.5);
        oval(0, -32, 13, 7, grad(-40, -28, '#ffe7a2', '#d58b4b'), '#663b49', 3);
        oval(0, -35, 8, 3, '#fff1b2');
      });
    }
  });
}
function deck(b, { coast: c, rails }) {
  const { at, box, line, grad, rand, pick, oval, clip } = b;
  at(
    -300,
    -880,
    () => {
      const parts = [
        [c.pierLeft, c.deckStart, c.pierRight, c.deckJoin],
        [c.deckLeft, c.deckJoin, c.deckRight, c.deckEnd],
        [c.deckRight, c.jettyTop, c.jettyRight, c.jettyBottom],
      ];
      for (const [l, y, r, t] of parts) {
        box(l - 5, y + 29, r - l + 24, t - y + 10, 13, '#213e6980');
        box(l - 6, y + 7, r - l + 12, t - y + 16, 9, '#773c42', '#382645', 6);
      }
      for (const [l, y, r, t] of parts) {
        clip(box(l, y, r - l, t - y + 2, 2, '#de945c'), () => {
          for (let j = y; j < t; j += 32) {
            for (let i = l - (j % 7) * 51; i < r; i += 318) {
              box(
                i,
                j,
                318,
                32,
                4,
                grad(
                  j,
                  j + 32,
                  '#ffcd82',
                  pick(['#f1ab6d', '#e79765', '#edac7d', '#e7a471']),
                  '#cd765a',
                ),
                '#874747',
                2,
              );
              line(`M${i + 5} ${j + 4}h308`, '#ffe3a7', 2);
              for (const a of [9, 308]) oval(i + a, j + 14, 2.7, 3, '#8e4c48');
              const X = rand() * 190 + i + 52;
              at(X, j + 16, () => {
                line('M-34 -2Q-17 4 -4 -2T60 1 M-40 7L20 6', '#aa574975', 1.6);
                if (rand() > 0.67) oval(3, -1, 9, 3, '#b6594677', '#ffdda781', 1.3);
              });
            }
          }
        });
      }
      // Brass compass rose on the wider public deck.
      at(
        1645,
        2356,
        () => {
          oval(0, 0, 105, 87, '#bc644d59', '#93484a', 4);
          oval(0, 0, 99, 81, null, '#ffdc94', 4);
          for (let i = 0; i < 8; i++)
            at(
              0,
              0,
              () => {
                b.path('M-11 -20L0 -90L11 -20L0 -8Z', '#f5c978', '#a05b51', 3);
                b.path('M0 -90L11 -20L0 -8Z', '#994349bb');
              },
              (i * Math.PI) / 4,
              i % 2 ? 0.73 : 1,
            );
          oval(0, 0, 18, 18, '#ffd680', '#953c4d', 4);
        },
        0,
        1,
        0.83,
      );
      for (const r of rails) railing(b, r);
    },
    0,
    0.5,
  );
}

function station(b, map) {
  const { at, box, line, grad, oval, rand } = b;
  const s = map.station;
  at(
    -555,
    -90,
    () => {
      box(
        s.left,
        s.back,
        800,
        228,
        9,
        grad(250, 478, '#976878', '#efd2a4', '#dfab84'),
        '#664557',
        5,
      );
      for (let y = 262; y < 464; y += 42) {
        for (let x = 1192; x < 1950; x += 60)
          box(
            x,
            y,
            57,
            39,
            4,
            grad(y, y + 39, '#fff0c2', rand() > 0.35 ? '#e9c29a' : '#d1ab97'),
            '#af7d70',
            1.7,
          );
      }
      box(1188, 277, 784, 10, 3, '#ffd35f', '#985552', 2);
      for (let x = 1200; x < 1960; x += 21) oval(x, 282, 3, 3, '#fffeac');
      box(s.doorLeft, 466, 200, 221, 4, grad(466, 687, '#69425d', '#a26059', '#e6a577'));
      for (let y = 468; y < 682; y += 23) line(`M1481 ${y}h198`, '#5b344753', 3);
      box(1280, 666, 600, 62, 18, grad(665, 729, '#d4977c', '#fce3b4', '#bb7962'), '#94504e', 4);
      for (const y of [680, 697, 712]) line(`M1300 ${y}H1860`, '#fff2bd', 5);
      for (const r of map.colliders)
        if (r.id.startsWith('collision:station-fence')) railing(b, r, true);
    },
    0,
    0.5,
  );
}

function ferry(b) {
  const { at, grad, path, box, line, oval, glow, star, ink } = b;
  oval(255, 257, 232, 38, '#13356588');
  for (let i = 0; i < 4; i++)
    line(`M46 ${243 + i * 8}q169 65 382 11`, i % 2 ? '#affce0' : '#65d1d5', 4);
  path(
    'M23 171H469Q427 266 334 266H82Q41 249 23 171Z',
    grad(170, 260, '#347e97', '#255079', '#352954'),
    ink,
    6,
  );
  line('M39 216Q292 230 443 210', '#ffc163', 8);
  line('M70 247Q261 269 409 236', '#e96a5a', 9);
  box(39, 146, 399, 46, 21, grad(145, 190, '#fffbdc', '#ffba7e'), ink, 5);
  box(108, 76, 267, 91, 14, grad(72, 162, '#fff6dc', '#ffca80'), ink, 5);
  box(170, 21, 66, 66, 10, '#943949', ink, 5);
  box(167, 39, 72, 20, 2, '#fff0b7', ink, 3);
  box(159, 12, 87, 18, 8, '#363552', ink, 4);
  line('M328 75V14', ink, 5);
  path('M330 13Q362 5 384 30L331 42Z', '#f36279', ink, 3);
  star(348, 24, 8);
  box(90, 65, 307, 24, 11, grad(66, 89, '#63d7cc', '#28768a'), ink, 5);
  for (let x = 124; x < 358; x += 48) {
    box(x, 98, 36, 43, 13, grad(98, 142, '#30578a', '#80ece7'), ink, 4);
    line(`M${x + 5} 121l17 -17`, '#d0fffaaf', 5);
  }
  for (const x of [72, 412]) {
    oval(x, 166, 23, 23, '#fa775a', ink, 4);
    for (let j = 0; j < 4; j++) at(x, 166, () => box(-5, -23, 10, 15, 2, '#fff7d4'), j * 1.57);
    oval(x, 166, 10, 10, '#385376', ink, 3);
  }
  for (const x of [34, 450]) {
    glow(x, 162, 33, '#ffc663a1');
    oval(x, 162, 7, 7, '#fff8a2', ink, 2);
  }
  for (const x of [96, 387]) oval(x, 214, 13, 13, '#76cbdb', '#ffdc8c', 4);
}
export function harbour(map) {
  return [
    ['deck', 830, 531, (b) => deck(b, map)],
    ['station', 470, 288, (b) => station(b, map)],
    [
      'railway',
      306,
      90,
      (b) => {
        b.box(0, 0, 306, 90, 0, b.grad(0, 90, '#644655', '#b8836e', '#855262'));
        for (let x = 17; x < 306; x += 34) {
          b.box(x - 9, 5, 18, 81, 3, '#985b48', '#66354a', 3);
          b.line(`M${x - 4} 9v72`, '#ca8661', 2);
          for (const y of [29, 59]) b.box(x - 11, y - 8, 22, 18, 3, '#534060');
        }
        for (const y of [29, 59]) {
          b.box(0, y - 5, 306, 12, 0, '#4a4155');
          b.box(0, y - 4, 306, 6, 0, '#e0d0b3');
        }
      },
    ],
    ['ferry', 500, 304, ferry],
    [
      'chart',
      154,
      90,
      (b) => {
        b.box(4, 12, 146, 73, 10, '#b97450', b.ink, 4);
        b.box(8, 6, 137, 67, 7, '#ffe5ab', b.ink, 4);
        b.box(15, 12, 123, 54, 5, '#76cfd6', '#af6d51', 2);
        b.oval(43, 31, 20, 11, '#addf76', '#517565', 2);
        b.oval(106, 49, 14, 8, '#7cb466', '#517565', 2);
        b.line('M48 31Q108 9 106 45', '#fffacd', 3);
        b.star(106, 46, 12, '#ffde4c');
      },
    ],
    [
      'gate',
      64,
      242,
      (b) => {
        for (let i = 0; i < 10; i++) {
          b.box(
            7,
            12 + i * 22,
            50,
            20,
            4,
            b.grad(12 + i * 22, 34 + i * 22, '#ffda91', '#c37047'),
            b.ink,
            2,
          );
          b.oval(19, 21 + i * 22, 3, 3, b.ink);
        }
        for (const x of [8, 44]) b.box(x, 4, 12, 234, 4, '#985750', b.ink, 3);
        b.oval(33, 120, 26, 26, '#c04e4a', '#fff0ae', 5);
        b.box(16, 115, 34, 10, 4, '#fff6d9');
      },
    ],
    [
      'lamp',
      182,
      192,
      (b) => {
        b.c.translate(45, 48);
        b.oval(48, 130, 21, 9, '#34315855');
        b.box(38, 35, 16, 95, 6, b.across(38, 54, '#456070', '#579ba1', '#294a55'), b.ink, 3);
        for (const y of [60, 114]) b.box(32, y, 28, 11, 4, '#ffbf64', b.ink, 3);
        b.pendant(46, 42, 1.3);
        b.path('M22 25L45 9L70 25Z', '#487f89', b.ink, 3);
      },
    ],
    ...buildings({ shell, tuft }),
  ];
}
