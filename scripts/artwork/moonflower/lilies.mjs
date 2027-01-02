// The shallow gold shelf follows the same ellipse as the five collision slices.
function bank(b) {
  const { at, oval, grad, rand, pick, leaf, bloom } = b;
  at(292, 193, () => {
    oval(3, 10, 272, 164, '#36665750');
    oval(0, 0, 263, 165, grad(-165, 165, '#3b816a', '#638b66', '#fcda95', '#9bc476'), '#477d5e', 4);
    for (let i = 0; i < 136; i++) {
      const a = (i * 6.283) / 136,
        x = Math.sin(a) * 261,
        y = Math.cos(a) * 158;
      const r = 5 + rand() * 10;
      oval(x, y + 5, r + 3, r * 0.57, '#2558597c');
      if (i % 6 < 3) {
        oval(x, y, r, r * 0.69, grad(y - r, y + r, '#ffedb9', '#92b6a0', '#427f76'), '#316868', 2);
        oval(x - 2, y - r * 0.28, r * 0.48, r * 0.2, '#fffdcca8');
      } else {
        for (let j = -1; j <= 1; j++) leaf(x + j * 5, y, rand() * 15 + 11, j * 0.75);
        if (i % 3 === 0) bloom(x, y - 11, rand() * 6 + 5, pick(['#ff9baf', '#fff0be', '#afcaff']));
      }
    }
  });
}

function water(b) {
  const { at, oval, grad, glow, line, rand, clip, star } = b;
  at(252, 152, () => {
    const pool = oval(
      0,
      0,
      249,
      149,
      grad(-150, 150, '#266077', '#68c1c6', '#89e2c9', '#58bfb6', '#81e7ca'),
      '#396e6c',
      3,
    );
    clip(pool, () => {
      for (let i = 0; i < 4; i++) {
        oval(
          -i * 6,
          -6 - i * 5,
          238 - i * 26,
          133 - i * 17,
          ['#60dad1', '#38abbf', '#269bb4', '#318db2'][i],
        );
        glow(0, -14, 233 - i * 29, '#3b66a976', 0.58);
      }
      glow(-85, -67, 121, '#86e9ffb0', 0.5);
      for (let i = 0; i < 112; i++) {
        const x = rand() * 480 - 240,
          y = rand() * 286 - 143;
        line(
          `M${x} ${y} q12 4 ${14 + rand() * 30} 0`,
          i % 2 ? '#ffffff4c' : '#217e9447',
          rand() * 3 + 1,
        );
        if (i % 8 === 0) star(x, y, 3 + rand() * 6);
      }
      for (let i = 0; i < 78; i++) {
        const a = (i * 6.283) / 78;
        oval(
          Math.sin(a) * 229,
          Math.cos(a) * 135,
          9 + rand() * 17,
          3 + rand() * 8,
          '#bcffe54d',
          null,
          0,
          -a * 0.31,
        );
      }
      line(
        'M-226 16 Q-213 103 -42 127 M35 131 Q157 124 201 65 M-110 -115 Q5 -143 140 -98',
        '#e1ffedca',
        3,
      );
    });
  });
}
function pad(b) {
  const { path, oval, grad, line, at } = b;
  at(44, 25, () => {
    oval(1, 3, 41, 20, null, '#ddffea87', 2);
    oval(1, 5, 32, 14, '#14556d80');
    path(
      'M2 2L29 -5C33 13 7 18 -13 13C-42 6 -30 -15 -4 -15Q14 -16 22 -10Z',
      grad(-15, 16, '#d6f98e', '#72c77d', '#348875'),
      '#286762',
      2.7,
    );
    line('M-21 -6l21 7 -16 5 M-4 -11l4 12 10 9', '#d4f788', 1.4);
  });
}
function lotus(b) {
  const { oval, at, grad } = b;
  for (let i = -2; i <= 2; i++)
    at(
      20,
      20,
      () => oval(0, -9, 5.5, 11, grad(-19, 1, '#fffce7', '#ff9ec5', '#e05899'), '#a64479', 1.2),
      i * 0.58,
    );
  oval(20, 18, 6, 4, '#ffdc62', '#c26b53', 1.5);
}
function frog(b, colour) {
  const { oval, grad, line } = b;
  const tone = grad(6, 37, '#eaff8d', colour, '#429277');
  for (const x of [8, 36]) oval(x, 31, 6, 5, tone, '#215f57', 2);
  oval(22, 25, 14, 12, tone, '#215f57', 2);
  oval(22, 28, 9, 7, '#fffab8');
  oval(22, 19, 17, 10, tone, '#215f57', 2.5);
  for (const x of [13, 31]) {
    oval(x, 11, 7, 8, '#fffbdc', '#236556', 2);
    oval(x, 11, 4.3, 5, '#412843');
    oval(x - 1, 9, 1.6, 1.6, 'white');
    oval(x, 21, 3, 1.5, '#f3998c');
  }
  line('M18 21q4 5 8 0', '#483346', 1.8);
}
function reeds(b) {
  for (let i = 0; i < 7; i++) {
    const x = 19 + i * 15,
      y = 87 + 5 * Math.sin(i),
      h = 34 + b.rand() * 38;
    b.oval(x, y, 18, 6, '#326a636e');
    for (const d of [-1, 1]) b.leaf(x, y, 24 + b.rand() * 13, d * 0.58);
    b.line(`M${x} ${y}q-4 -18 4 ${-h}`, '#225e58', 3);
    b.oval(
      x + 4,
      y - h,
      4.5,
      11,
      b.across(x - 1, x + 8, '#823c46', '#ec8d4d', '#943e43'),
      '#553246',
      2,
      0.12,
    );
    if (i % 3 === 1) b.bloom(x, y - 11, 10);
  }
}
export function brookPlates(pond) {
  return [
    ['pond-bank', 584, 386, bank],
    ['pond', 504, 304, water],
    ['pond-reeds', 128, 104, reeds],
    ['pad', 88, 50, pad],
    ['lotus', 40, 26, lotus],
    ...pond.frogs.map((f) => [`frog-${f.id}`, 44, 40, (b) => frog(b, `#${f.colour.toString(16)}`)]),
  ];
}
