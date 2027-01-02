// The same shell profile appears in the sand, on Coral's table and on the Cup towers.
export function shell(b, x, y, s, blue = false) {
  const { at, path, grad, line, oval, star } = b;
  at(
    x,
    y,
    () => {
      oval(1, 11, 21, 6, '#6d435445');
      path(
        'M0 14 C-14 16 -28 1 -22 -7 Q-21 -14 -15 -13 Q-12 -20 -6 -17 Q0 -26 6 -17 Q14 -20 15 -12 Q25 -12 22 -3 Q20 10 0 14Z',
        grad(-19, 14, '#fffce4', blue ? '#8ee4eb' : '#ffac8c', blue ? '#7657a3' : '#cb4873'),
        '#643a58',
        2.6,
      );
      for (let i = -2; i <= 2; i++)
        at(
          0,
          12,
          () => {
            line('M0 -1Q-4 -17 0 -27', '#883d7659', 3);
            line('M1 -2 Q-1 -16 2 -25', '#fff4be', 2);
          },
          i * 0.34,
        );
      oval(0, 11, 6, 5, '#fff8ba', '#824763', 1.5);
      star(-8, -12, 6);
    },
    -0.15,
    s,
  );
}
export function starfish(b, x, y, s, fill) {
  const { at, path, grad, oval, line } = b;
  at(
    x,
    y,
    () => {
      oval(0, 9, 22, 10, '#93476742');
      path(
        'M-6 -8 Q0 -39 6 -8 Q36 -11 12 6 Q25 33 0 14 Q-25 33 -12 6 Q-36 -11 -6 -8Z',
        grad(-21, 20, '#ffed99', fill, '#c4425d'),
        '#873453',
        2.6,
      );
      for (let i = 0; i < 5; i++)
        at(
          0,
          0,
          () => {
            oval(0, -8, 2.3, 2.3, '#fffac1');
            line('M0 -13L0 -17', '#fff0c7', 2);
          },
          i * 1.257,
        );
      oval(-1, -1, 4, 4, '#ffe9a9');
    },
    0.32,
    s / 22,
  );
}

export function tuft(b, x, y, k) {
  const { at, oval, leaf, rand, pick, bloom, line } = b;
  at(
    x,
    y,
    () => {
      oval(3, 0, 66, 11, '#a262513e');
      for (let i = 0; i < 5; i++) {
        const px = i * 19 - 37,
          dy = rand() * 12;
        line(`M${px} 0 q${px * 0.31} -17 ${px * 0.54} ${-59 + dy}`, '#597956', 2.8);
        oval(px * 1.54, -59 + dy, 4.7, 12, '#ffcf77', '#ad6948', 1.7, -px * 0.009);
        for (const dir of [-1, 0, 1])
          leaf(
            px,
            0,
            22 + rand() * 27,
            dir * 0.77 + px * 0.01,
            pick(['#f3e582', '#92d388', '#93edbd']),
            '#347065',
          );
        if (i % 2 === 0) bloom(px, -10 - rand() * 13, 11, pick(['#fa7485', '#ffb170', '#fff9dd']));
      }
    },
    0,
    k,
  );
}
export function rocks(b, x, y, k, cool) {
  const { at, oval, path, line, grad, clip, rand, leaf, bloom } = b;
  at(
    x,
    y,
    () => {
      oval(5, 9, 84, 29, '#90515f5e');
      const outline =
        'M-78 -8L-62 -42Q-48 -54 -17 -52L16 -65L50 -52L73 -23L79 5L58 25L14 32L-46 26L-72 12Z';
      clip(
        path(
          outline,
          grad(
            -55,
            32,
            ...(cool ? ['#aeaecf', '#766b9f', '#484667'] : ['#ffc496', '#d67867', '#904958']),
          ),
        ),
        () => {
          path(
            'M-79 -12L-30 -32L-12 -13L30 -39L56 -29L68 -66L-2 -76L-85 -45Z',
            cool ? '#c4cee4' : '#ffd4a5',
          );
          path('M-24 -31L-12 -13L-26 5L-72 21L-78 1Z', cool ? '#8b92b2' : '#eda180');
          path('M16 33L41 -15L55 -29L78 -19L93 11Z', '#4d38566e');
          line('M-68 -22L-30 -32L-13 -14L31 -41L53 -32', '#fff6ccba', 3);
          line('M-23 -32L-2 -45L-9 -49 M16 34L12 13L-3 0 M44 -12L55 -19', '#593753a8', 2.6);
          for (let i = 0; i < 32; i++)
            oval(rand() * 140 - 70, rand() * 80 - 53, rand() * 4 + 0.5, 1.5, '#ffeed477');
        },
      );
      path(outline, null, '#603955', 3.5);
      for (let i = 0; i < 6; i++) {
        const xx = -50 + rand() * 54;
        leaf(xx, -42, 12 + rand() * 12, rand() * 2 - 1, '#c6df95', '#338777');
        if (i % 2 === 0) bloom(xx, -49, 6, '#ff9c91');
      }
      for (const [px, py] of [
        [61, 24],
        [74, 13],
        [-66, 20],
      ]) {
        oval(px, py, 11, 7, cool ? '#9989ac' : '#e09b7b', '#673751', 2);
        oval(px - 2, py - 3, 6, 2, '#ffe4ba');
      }
    },
    0,
    k,
  );
}
export function details() {
  return [
    ...['rose', 'violet'].map((id, i) => [id, 182, 126, (b) => rocks(b, 89, 81, 1, !!i)]),
    ['spray', 162, 104, (b) => tuft(b, 81, 87, 1)],
    ['star-dunes', 64, 64, (b) => starfish(b, 32, 32, 25, '#ff9d4b')],
    ['wave-fan-shell', 64, 64, (b) => shell(b, 32, 35, 1.19, true)],
    [
      'moon-speckle-shell',
      64,
      64,
      (b) => {
        const { oval, path, grad, line, star } = b;
        oval(34, 50, 26, 8, '#79425c43');
        path(
          'M15 51Q-6 18 26 8 Q60 0 56 38Q51 63 15 51',
          grad(8, 53, '#f9e3ff', '#bf91e0', '#7967ae'),
          '#60335a',
          3,
        );
        line('M44 50C16 58 12 33 22 25Q39 11 44 30 Q47 45 33 41 Q26 37 33 31', '#fff3bb', 4);
        for (const [x, y] of [
          [13, 25],
          [22, 15],
          [37, 12],
          [51, 32],
        ])
          star(x, y, 4);
      },
    ],
    [
      'moonlit-point',
      64,
      64,
      (b) => {
        b.path(
          'M45 7C13 4 -3 36 20 51Q46 65 58 37Q11 47 45 7',
          b.grad(8, 52, '#fffbd3', '#ffd668', '#ff9658'),
          '#693860',
          3,
        );
        b.star(44, 23, 11, '#fff4bc');
      },
    ],
    [
      'tide-pools',
      64,
      64,
      (b) => {
        for (const [x, y, r] of [
          [20, 39, 14],
          [40, 16, 9],
          [51, 43, 6],
        ]) {
          b.oval(x, y, r, r, b.grad(y - r, y + r, '#fffeee', '#77eef4', '#ba95e7'), '#336990', 2);
          b.oval(x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.2, '#fff');
        }
      },
    ],
    [
      'twinkle',
      56,
      56,
      (b) => {
        b.glow(28, 28, 28, '#fffad7cd');
        b.star(28, 28, 18, '#fffdfa');
        b.star(38, 14, 6);
      },
    ],
    [
      'shade',
      116,
      46,
      (b) => {
        b.glow(58, 23, 58, '#52243866', 0.39);
        b.oval(58, 23, 39, 9, '#52243825');
      },
    ],
    [
      'wake',
      104,
      48,
      (b) => {
        b.oval(52, 24, 43, 15, '#89ecdf44', '#c5fff0a4', 2);
        b.line('M2 22Q3 5 37 5 M18 37 Q80 59 101 25 M29 29Q51 38 74 29', '#f6ffff', 2.4);
        b.star(90, 35, 5, '#fffde4');
      },
    ],
    [
      'wash',
      492,
      94,
      (b) => {
        const { line, oval, rand, star } = b;
        for (let i = 0; i < 4; i++)
          line(
            `M${18 + i * 18} ${42 + i * 5} q55 -30 112 -5 t110 0 t112 -2 t${122 - i * 29} 0`,
            i === 0 ? '#ffffebef' : '#dbfff9b0',
            4 - i * 0.65,
          );
        for (let i = 0; i < 87; i++) {
          const x = 25 + rand() * 437,
            y = 46 - 13 * Math.sin((x - 18) / 36);
          oval(x, y + rand() * 33 - 19, rand() * 6, rand() * 3, '#fffefaad');
          if (i % 16 === 0) star(x, y + 11, 7, '#fff8d2');
        }
      },
    ],
    ...['flag', 'wind-flag'].map((id, i) => [
      id,
      112,
      120,
      (b) => {
        b.oval(24, 105, 19, 6, '#99614f79');
        b.box(15, 13, 9, 94, 4, '#e4a466', b.ink, 2);
        b.oval(19, 13, 8, 8, b.gold, b.ink, 2);
        if (i) {
          const d = 'M24 19Q41 13 62 26T104 36L99 52Q79 58 59 51T24 54Z';
          b.clip(b.path(d, '#ff6853'), () => {
            for (let j = 0; j < 3; j++) b.line(`M${39 + 25 * j} 12l-6 56`, '#fff2bd', 12);
          });
          b.path(d, null, b.ink, 3);
        } else {
          b.path(
            'M24 19C45 13 57 38 79 29L55 53L24 49Z',
            b.grad(18, 55, '#ffbf99', '#f26487', '#c23767'),
            b.ink,
            3,
          );
          b.star(42, 33, 11);
        }
      },
    ]),
    [
      'sign-foot',
      50,
      92,
      (b) => {
        b.oval(25, 82, 23, 7, '#9c69546b');
        b.box(16, 4, 18, 78, 5, b.across(16, 34, '#b36548', '#feb468', '#8c4950'), b.ink, 3);
        for (const y of [55, 61, 67]) b.box(11, y, 28, 6, 3, b.cream, '#9e5145', 1.5);
        b.leaf(24, 81, 22, -0.99);
        b.leaf(24, 81, 20, 0.82);
        b.bloom(23, 76, 7, '#ff9e77');
      },
    ],
    ...['sea-sign', 'coral-sign'].map((id, i) => [
      id,
      238,
      68,
      (b) => {
        b.box(3, 6, 232, 60, 23, b.grad(5, 64, '#ffde8d', '#ac5753'), b.ink, 4);
        b.box(
          8,
          9,
          222,
          51,
          19,
          b.grad(10, 57, ...(i ? ['#a44974', '#5c2f58'] : ['#307084', '#24304e'])),
          '#fff1ab',
          2,
        );
        for (const x of [17, 221]) {
          b.oval(x, 34, 6, 6, b.gold, b.ink, 2);
          b.star(x, 32, 4);
        }
      },
    ]),
  ];
}
