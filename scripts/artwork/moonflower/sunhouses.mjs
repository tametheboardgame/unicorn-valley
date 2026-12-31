// Centred local coordinates. Shop windows and doors sit on their own live layers.
export const roofs = [
  ['#ff9e71', '#cf4c4c', '#8d354c', '#ffebad', '#edac69'],
  ['#f7b8ef', '#aa5da9', '#593a80', '#ffe6e6', '#df96ca'],
  ['#7dd9ea', '#478ec3', '#354778', '#ecfcfa', '#99c5df'],
  ['#ff967f', '#cc4c59', '#8b364e', '#ffe4b5', '#f29b75'],
  ['#96ceff', '#567bbd', '#454479', '#d2f7fa', '#82bcdb'],
  ['#ffd667', '#de7f37', '#ac4544', '#fff1aa', '#ffbf5b'],
];
export function crest(b, x, y, r, type) {
  const { oval, at, path, line, star, cream, ink, grad, gold, bloom } = b;
  at(
    x,
    y,
    () => {
      oval(0, 2, 33, 32, '#623047', ink, 3);
      oval(0, 0, 33, 32, grad(-32, 32, cream, gold, '#b66235'), ink, 2);
      oval(0, 0, 28, 27, roofs[type][2], cream, 2);
      if (type === 0) {
        oval(0, 0, 25, 15, grad(-14, 14, '#ffffcb', '#ffa737', '#a74030'), ink, 2, -0.4);
        for (let i = -1; i <= 1; i++) line(`M${i * 10 - 4} ${-i * 4 - 10}q10 1 9 9`, cream, 4);
      } else if (type === 1) {
        path('M-4 0L-13 20L-5 16L0 21L4 0L18 18L18 8Z', '#fc7c9b', ink);
        for (const s of [-1, 1])
          at(
            0,
            0,
            () =>
              path(
                'M0 0Q28 -32 22 -4Q26 21 0 3Z',
                grad(-17, 12, '#fff1dd', '#ff85ba', '#c64184'),
                ink,
                2,
              ),
            0,
            s,
            1,
          );
        oval(0, 0, 6, 8, gold, ink, 2);
      } else if (type === 2) {
        path('M-21 -9Q-8 -14 0 -4Q10 -13 21 -9V14Q10 11 0 18Q-12 10 -21 14Z', cream, gold, 2);
        line('M0 -4V16M-16 -3L-6 0M7 0L16 -3M-16 4L-6 7M7 7L16 4', '#bc705a', 2);
        star(0, -15, 10);
      } else if (type === 4) {
        path(
          'M-21 10Q-15 5 -14 -4Q-10 -23 0 -20Q16 -18 14 -3L21 10Q0 20 -21 10Z',
          grad(-20, 13, '#f6f4ff', '#82bcfc', '#ae74e9'),
          cream,
          2,
        );
        oval(0, 12, 6, 5, gold);
      } else bloom(0, 0, 21, type === 3 ? '#ff6783' : '#ffc237');
      star(-21, -17, 6);
    },
    0,
    r / 34,
  );
}

function windowbox(b, x, y, w, t) {
  const { box, sprig, bloom, rand, cream, grad, ink } = b;
  box(x - w / 2 + 5, y, w - 10, 21, 8, grad(y, y + 21, '#c07851', '#743a42'), ink, 3);
  box(x - w / 2, y - 3, w, 9, 4, '#efb764', ink, 2);
  for (let j = -2; j <= 2; j++) {
    const a = x + j * w * 0.18;
    sprig(a, y, 17 + rand() * 9);
    bloom(a, y - 9 - rand() * 9, 7 + rand() * 5, j % 2 ? cream : roofs[t][0]);
  }
}

function tiles(b, r, peak, top, bottom, t) {
  const { path, clip, box, line, oval, grad, ink, rand, cream } = b;
  const [hi, mid, lo] = roofs[t],
    w = top - bottom;
  const rim = `M${-r} ${bottom} Q${-r * 0.55} ${bottom + w * 0.26} ${peak} ${top} Q${r * 0.52} ${bottom + w * 0.29} ${r} ${bottom} Q0 ${bottom + 18} ${-r} ${bottom}Z`;
  const roof = path(rim, lo, ink, 9);
  clip(roof, () => {
    for (let j = 0; j < 10; j++) {
      const y = bottom - 20 - j * 22;
      for (let x = -r - 44 + (j % 2) * 22; x < r; x += 44) {
        box(x, y, 45, 29, 11, grad(y, y + 29, hi, mid, lo), lo, 2);
        line(`M${x + 6} ${y + 17}q10 6 29 0`, hi, 2);
        if (rand() < 0.48) oval(x + 10, y + 14, 4, 2, `${cream}80`);
      }
    }
  });
  line(rim, ink, 6);
  line(rim, '#e9a457', 3);
  line(`M${-r + 8} ${bottom}Q0 ${bottom + 14} ${r - 8} ${bottom}`, cream, 3);
}

function house(b, i, r, bottom, top, eave, peak) {
  const { box, oval, grad, across, line, ink, at, bloom, rand, sprig, cream, path, star } = b;
  const [hi, mid, lo, light, shade] = roofs[i];
  oval(4, bottom + 4, r + 23, 26, '#27453657');
  box(-r, eave, r * 2, bottom - eave, 22, grad(eave, bottom, shade, light, light, shade), ink, 5);
  for (let y = eave + 23; y < bottom - 9; y += 21) {
    line(`M${-r + 4} ${y}h${2 * r - 8}`, '#773e4624', 1.6);
    for (let j = 0; j < 3; j++) box(-r + rand() * (r * 2 - 42) + 4, y - 16, 34, 13, 5, '#a0524721');
  }
  box(-r, bottom - 19, 2 * r, 21, 9, grad(bottom - 20, bottom, '#ffc684', '#925044'), ink, 3);
  for (const side of [-1, 1]) {
    const x = (r - 12) * side;
    box(
      x - 11,
      eave,
      22,
      bottom - eave,
      8,
      across(x - 11, x + 11, '#894241', '#fac57f', '#ae5951', '#783b3d'),
      ink,
      3,
    );
    for (const y of [bottom - 28, eave + 26]) box(x - 15, y, 30, 12, 4, cream, ink, 2);
    for (let k = 0; k < 4; k++) {
      const a = x + side * (k - 2) * 10;
      sprig(a, bottom + 5, 22 + rand() * 20);
      bloom(a, bottom - (k % 2) * 8 - 4, 9, k % 2 ? hi : cream);
    }
  }
  box(-r, eave, 2 * r, 30, 10, '#76234542');
  tiles(b, r + 29, peak, top, eave + 4, i);
  for (const side of [-1, 1]) {
    const x = side * (r - 4);
    for (let j = 0; j < 5; j++) {
      const y = eave + j * 10;
      b.leaf(x, y, 26, side * (j % 2 ? 0.8 : -0.8));
      if (j % 2 === 0) bloom(x, y, 9, hi);
    }
  }
  if (i < 3) {
    const apex = i === 1 ? 18 : 0;
    path(
      `M${apex - 79} ${eave + 8}Q${apex - 43} ${eave - 10} ${apex} ${eave - 74}Q${apex + 29} ${eave - 17} ${apex + 78} ${eave + 8}Z`,
      grad(eave - 72, eave, light, shade),
      ink,
      4,
    );
    line(
      `M${apex - 79} ${eave + 5}Q${apex - 43} ${eave - 14} ${apex} ${eave - 77}Q${apex + 31} ${eave - 19} ${apex + 78} ${eave + 5}`,
      cream,
      5,
    );
    if (i !== 2) crest(b, apex, eave - 26, 33, i);
    else crest(b, 0, -103, 31, i);
    // Brass hanging rods reach from the eaves to the shop fascia.
    for (const s of [-1, 1]) {
      const x = s * 113 + (i === 1 ? 24 : 0);
      line(`M${x} ${eave}V-18`, ink, 6);
      line(`M${x} ${eave}V-18`, '#ffcd6c', 2);
      oval(x, eave + 17, 6, 6, '#ffda74', ink, 2);
    }
    return;
  }
  if (i !== 4) crest(b, peak, eave - 15, 23, i);
  const windows = i === 3 ? [-112, 82] : i === 4 ? [-62] : [26, 112];
  for (const x of windows)
    at(x, 38, () => {
      box(-29, -35, 58, 65, 21, cream, ink, 4);
      box(-23, -29, 46, 53, 16, grad(-29, 20, '#5785aa', '#b8f9f3', '#ffd788'), lo, 3);
      line('M0 -28V22M-21 -5H21', cream, 4);
      for (const s of [-1, 1]) box(s * 33 - 5, -20, 10, 46, 4, mid, lo, 2);
      star(11, -15, 6);
      windowbox(b, 0, 32, 75, i);
    });
}

function door(b, t) {
  const { path, line, grad, box, oval, cream, ink, star, glow } = b;
  const [, mid, lo] = roofs[t];
  path('M-48 74V-24Q-48 -69 0 -69Q48 -69 48 -24V74Z', grad(-67, 72, lo, mid, lo), ink, 4);
  for (let x = -36; x < 44; x += 12) line(`M${x} -29V70`, '#37183a63', 1.7);
  box(-36, 21, 72, 40, 5, '#54283c5e', '#ffda8877', 2);
  oval(0, -20, 32, 36, grad(-55, 16, '#588abb', '#a5f0ed', '#ffe9a8'), ink, 4);
  oval(0, -20, 29, 33, null, cream, 3);
  line('M0 -50V10M-26 -23H26', cream, 3);
  star(-12, -37, 9);
  oval(36, 16, 9, 9, '#ffbd49', ink, 3);
  oval(33, 13, 3, 3, cream);
  glow(-9, -30, 22, '#ffecac68');
}

function display(b, t) {
  const { grad, oval, box, ink, cream, line, path, glow, star, at } = b;
  const pane = t === 1 ? oval(0, -4, 49, 45, null, ink, 4) : box(-47, -47, 94, 86, 8, null, ink, 4);
  b.clip(pane, () => {
    box(-52, -55, 104, 98, 0, grad(-45, 42, '#6a438766', '#fff2bf11', '#f8b36b9c'));
    if (t === 0) {
      for (const x of [-30, 0, 30])
        at(x, 12, () => {
          box(-10, 4, 20, 14, 4, '#c1634f', ink, 2);
          path(
            'M-13 5Q-20 -5 -9 -9Q-3 -24 7 -12Q20 -8 13 6Z',
            grad(-17, 5, '#fffed4', '#ff9dab'),
            ink,
            2,
          );
          oval(0, -15, 4, 4, '#ef4b63', ink, 1);
        });
      line('M-43 -19H43M0 -20V-48', cream, 4);
    } else if (t === 1) {
      line('M-43 -26L-24 -4L0 -18L24 -4L43 -26', '#fff5ae', 3);
      for (const x of [-24, 0, 24]) star(x, x ? -3 : -16, 10);
      line('M-29 25H33M0 -3V23M-23 10V23M23 10V23', '#6f4261', 5);
    } else {
      for (let j = 0; j < 7; j++) {
        const h = 22 + (j % 3) * 6;
        box(j * 11 - 38, 25 - h, 11, h, 2, roofs[j % 6][0], ink, 1.7);
        box(j * 11 - 36, 18, 7, 3, 1, cream);
      }
      line('M-46 -17H46M0 -17V-48', cream, 4);
    }
    path('M-39 27L-6 -47H7L-27 30ZM-14 29L21 -47H26L-9 29Z', '#ffffff4a');
  });
  glow(-14, -19, 33, '#fff6ba66');
  windowbox(b, 0, 36, 107, t);
}

export function frontages() {
  const layers = [];
  for (const [i, r, y, top, eave, peak] of [
    [0, 210, 148, -244, -124, -12],
    [1, 194, 160, -265, -131, 18],
    [2, 222, 175, -332, -157, 0],
    [3, 154, 103, -150, -40, -42],
    [4, 119, 111, -174, -50, 22],
    [5, 162, 99, -142, -38, 64],
  ]) {
    const w = (r + 40) * 2,
      h = y - top + 59;
    layers.push([
      `wall${i}`,
      w,
      h,
      (b) => b.at(w / 2, 18 - top, () => house(b, i, r, y, top, eave, peak)),
    ]);
    layers.push([`door${i}`, 108, 158, (b) => b.at(54, 76, () => door(b, i))]);
    if (i < 3) layers.push([`window${i}`, 116, 122, (b) => b.at(58, 57, () => display(b, i))]);
  }
  layers.push(
    [
      'chimney',
      82,
      152,
      (b) => {
        b.box(17, 20, 48, 130, 5, b.across(17, 65, '#91494b', '#fcab76', '#bc6153'), b.ink, 4);
        for (let y = 35; y < 141; y += 16) b.line(`M18 ${y}h46m-24 0v-16`, '#91494b', 2);
        b.box(7, 4, 68, 26, 6, b.grad(4, 30, b.cream, '#ab5745'), b.ink, 4);
      },
    ],
    [
      'turret',
      119,
      204,
      (b) => {
        b.box(20, 80, 79, 121, 9, b.across(20, 99, '#7d5187', '#f4badd', '#80588c'), b.ink, 4);
        b.path(
          'M5 103Q39 52 59 21Q73 55 114 103Q63 118 5 103Z',
          b.grad(20, 110, '#83e8ee', '#517ab8', '#58337a'),
          b.ink,
          5,
        );
        b.oval(59, 20, 12, 12, b.gold, b.ink, 4);
        b.star(56, 17, 9);
        b.oval(58, 137, 18, 22, '#ffecb0', b.ink, 4);
      },
    ],
    [
      'round',
      88,
      88,
      (b) => {
        b.oval(44, 44, 40, 40, b.grad(2, 84, '#fed178', '#b15939'), b.ink, 4);
        b.oval(44, 44, 32, 32, b.grad(15, 73, '#6d6cb0', '#93e5fa'), b.cream, 3);
        b.line('M44 13V75M13 44H75', b.cream, 4);
        b.star(30, 29, 10);
      },
    ],
    [
      'bow',
      48,
      42,
      (b) => {
        b.path('M24 15L7 38L20 33L24 39L27 26L37 37L45 34L28 15Z', '#f7b3e6', b.ink, 2);
        for (const s of [-1, 1])
          b.at(
            24,
            16,
            () =>
              b.path(
                'M0 0Q24 -25 20 0Q23 17 0 2Z',
                b.grad(-14, 11, '#fff09f', '#f274bc'),
                b.ink,
                2,
              ),
            0,
            s,
            1,
          );
        b.oval(24, 16, 6, 6, b.gold, b.ink, 2);
      },
    ],
  );
  return layers;
}
