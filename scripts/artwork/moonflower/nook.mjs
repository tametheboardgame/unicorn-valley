// The floor ellipse, approach and three separate furnishings use the traversal map dimensions.
function room(b) {
  const {
    c,
    oval,
    grad,

    path,
    line,
    box,
    at,
    clip,
    glow,
    star,
    moon,
    leaf,
    sprig,
    bloom,
    cap,
    pendant,
    vine,
    rand,
    grain,
    ink,
    bark,
    gold,
    cream,
    tau,
  } = b;
  box(0, 0, 1280, 720, 0, grad(0, 720, '#251b3c', '#47304b', '#1d1c36'));
  // Bands of heartwood curving around the room.
  for (let i = 0; i < 9; i++) {
    const r = 716 - i * 25;
    oval(
      640,
      335,
      r,
      490 - i * 26,
      grad(0, 724, '#45213c', '#784145', '#582b42', '#281d36'),
      i % 3 ? '#392137' : '#ab5651',
      6,
    );
  }
  oval(640, 303, 526, 277, grad(20, 518, '#4f2440', '#84403a', '#492641'), ink, 9);
  for (let i = 0; i < 21; i++) {
    const x = 159 + i * 48;
    const d = `M${x} 360q${(640 - x) * 0.18} -140 ${(640 - x) * 0.1} -293`;
    line(d, '#40203b', 9);
    at(7, 0, () => line(d, '#d76b414f', 5));
  }
  glow(640, 237, 439, '#ff963e9e', 0.6);
  // Radial floor, boards and annular maple inlays.
  oval(640, 393, 508, 275, '#4b2637', '#d2854e', 9);
  const floor = oval(
    640,
    393,
    485,
    257,
    grad(138, 655, '#642a37', '#b86041', '#e79a5d', '#8a483c'),
    ink,
    6,
  );
  clip(floor, () => {
    for (let j = -6; j <= 6; j++) {
      const y = 369 + 46 * j;
      for (let i = -3; i < 3; i++) {
        const x = 640 + i * 233 + (j % 2) * 114;
        box(
          x,
          y,
          233,
          46,
          6,
          grad(y, y + 46, '#efab61', rand() > 0.5 ? '#cb7144' : '#c47546', '#a24c39'),
          '#793936',
          3,
        );
        line(`M${x + 6} ${y + 4}h220`, '#ffc872', 2.4);
        for (let k = 0; k < 5; k++) {
          const d = `M${x + rand() * 42} ${y + 8 + rand() * 33}q56 -7 92 0t89 -3`;
          line(d, '#71334248', 1 + rand() * 2);
        }
        oval(x + 14, y + 16, 3, 3, '#783539');
        oval(x + 218, y + 32, 3, 3, '#743438');
      }
    }
    grain(153, 133, 976, 527, 3600, '#fff9be55');
    const shade = c.createRadialGradient(640, 390, 100, 640, 390, 495);
    shade.addColorStop(0, '#ffcf6a56');
    shade.addColorStop(0.66, '#cd6c3620');
    shade.addColorStop(1, '#3d183753');
    oval(640, 392, 495, 267, shade);
    for (const r of [477, 463]) oval(640, 393, r, r * 0.52, null, '#ffd47891', 4);
    glow(855, 333, 282, '#ffe2789f', 0.67);
    glow(398, 309, 193, '#f397468c');
  });
  // Embroidered night-sky rug.
  oval(640, 466, 284, 133, '#63314e76');
  for (const [r, f, s] of [
    [275, '#6b203f', '#4c253f'],
    [269, '#b55961', '#f8ab5f'],
    [257, '#49305f', '#612747'],
    [232, '#7e4382', '#ffca74'],
    [224, '#693d70', '#d88882'],
  ]) {
    oval(640, 455, r, r * 0.45, f, s, 4);
  }
  for (let i = 0; i < 44; i++) {
    const a = (tau * i) / 44;
    at(
      640 + 244 * Math.cos(a),
      455 + 109 * Math.sin(a),
      () => star(0, 0, i % 2 ? 5 : 9, i % 2 ? '#f9ad6a' : '#ffe1a5'),
      a,
    );
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    // Rotate the local weaving within a flattened circle.
    at(
      640,
      455,
      () => at(0, 0, () => path('M0 0 Q50 -38 175 0 Q50 38 0 0Z', '#a95780', '#d88886', 3), a),
      0,
      1,
      0.445,
    );
  }
  for (const side of [-1, 1]) {
    // A pair of moonlit windows, framing roots and a recessed sill.
    at(
      640,
      0,
      () => {
        glow(304, 192, 166, '#ffc45d8f');
        oval(302, 179, 89, 92, '#492539', ink, 7);
        oval(302, 179, 78, 81, '#814242', '#ce7543', 6);
        const window = oval(
          302,
          179,
          65,
          68,
          grad(111, 247, '#432b69', '#537fc5', '#44cec0', '#d4e884'),
          gold,
          4,
        );
        clip(window, () => {
          moon(315, 152, 21);
          for (let i = 0; i < 21; i++) star(247 + rand() * 108, 120 + rand() * 107, rand() * 5 + 1);
          for (let i = 0; i < 8; i++)
            oval(242 + rand() * 126, 214 + rand() * 32, 28, 24, i % 2 ? '#365e7b' : '#3e8190');
          line('M236 179H368 M303 111V247 M235 226Q300 145 366 225', '#542b44', 8);
          line('M238 176H364 M300 112V244', '#ffc276', 2.6);
          line('M268 112L309 247 M278 104L323 247', '#edfff332', 8);
        });
        box(222, 235, 162, 19, 8, grad(235, 254, '#ffc264', '#99523a'), bark, 4);
        for (let i = 0; i < 5; i++) {
          sprig(227 + i * 35, 243, 26);
          bloom(222 + i * 37, 235, 9, i % 2 ? '#a69dfa' : '#ff9862');
        }
        const d = 'M583 652 Q437 540 507 378 C579 221 440 121 384 71 Q337 33 228 0';
        for (const [w, s] of [
          [114, '#321b35'],
          [99, '#874039'],
          [70, '#a44f3d'],
          [51, '#663040'],
          [39, '#98493c'],
          [10, '#bf6840'],
        ])
          line(d, s, w);
        line('M556 659 C465 537 399 533 487 324 Q503 238 384 130', '#40203c', 27);
        line('M556 659 C465 537 399 533 487 324 Q503 238 384 130', '#bc603f', 14);
        const ivy = 'M441 118Q503 253 460 352T459 591';
        line(ivy, '#1f3743', 8);
        line(ivy, '#82ac69', 3);
        for (let i = 0; i < 15; i++) {
          const x = 458 + 20 * Math.cos((i - 3) * 0.4),
            y = 166 + i * 29;
          leaf(x, y, 39 + rand() * 34, i % 2 ? 1.6 : -1.2, '#69bc91', '#183c50');
          if (i % 2 === 0) bloom(x - 6, y + 8, 12, '#e56da0');
        }
        for (let i = 0; i < 8; i++) sprig(393 + i * 24, 531 + 16 * i, 59);
        for (const [x, y, r] of [
          [465, 525, 1.4],
          [503, 531, 1],
          [508, 281, 1.5],
          [485, 284, 0.86],
          [432, 557, 1.2],
        ])
          cap(x, y, r, '#ed7c46');
        glow(408, 335, 132, '#ff9239a6');
        line('M408 65v246', bark, 5);
        pendant(408, 328, 1.62);
        for (let i = 0; i < 3; i++)
          vine(`M${119 + i * 30} 47q21 53 0 116`, 119 + i * 30, 47, 106 - i * 15, 9);
        line('M0 75 Q218 148 389 67', '#36213b', 8);
        line('M0 75 Q218 148 389 67', '#c57d43', 3);
        for (let i = 0; i < 11; i++) {
          const x = 35 + i * 31,
            y = 85 + Math.sin(i * 0.32) * 24;
          glow(x, y, 19, '#ffb13dd9');
          oval(x, y, 4, 5, cream, gold, 2);
        }
      },
      0,
      side,
      1,
    );
  }
  for (let i = 0; i < 130; i++) {
    const x = rand() * 1240,
      y = rand() * 680,
      r = rand() * 3 + 0.7;
    glow(x, y, r * 4, '#ffc85774');
    star(x, y, r, '#fff4ac');
  }
}

function shelf(b, heart) {
  const {
    box,
    oval,
    at,
    grad,
    across,
    path,
    line,
    sprig,
    bloom,
    star,
    glow,
    moon,
    ink,
    bark,
    gold,
    cream,
  } = b;
  oval(117, 169, 114, 14, '#48213a70');
  for (const x of [32, 181]) box(x, 148, 21, 26, 7, '#a55336', bark, 4);
  path(
    'M18 153V78Q20 48 63 42Q117 -28 171 42Q215 48 216 78V153Z',
    grad(10, 151, '#c36b47', '#74353d', '#ae5d35'),
    ink,
    5,
  );
  path(
    'M28 141V79Q29 55 67 50Q117 -13 167 50Q204 54 206 79V141Z',
    grad(14, 140, '#54243c', '#321d38', '#844036'),
    '#f4ab54',
    3,
  );
  for (let i = 0; i < 7; i++) box(39 + i * 23, 64, 19, 75, 6, '#d5754930');
  for (const x of [22, 187]) {
    box(x, 77, 25, 71, 9, across(x, x + 25, '#8c4240', '#ed9c4b', '#903b36'), ink, 4);
    oval(x + 12, 76, 13, 12, gold, ink, 3);
    star(x + 12, 76, 9);
    sprig(x + 10, 66, 28);
    bloom(x + 9, 62, 10, heart ? '#ffb44f' : '#ed8fcc');
  }
  for (const [x, y, w, h] of [
    [17, 133, 200, 32],
    [9, 119, 216, 19],
  ]) {
    box(x, y, w, h, 8, grad(y, y + h, '#ffcd73', '#b86433', '#77343a'), ink, 4);
    line(`M${x + 9} ${y + 4}h${w - 18}`, '#ffd890', 2);
  }
  for (const x of [39, 80, 154, 195]) star(x, 150, 7);
  oval(117, 151, 17, 15, ink, gold, 3);
  moon(117, 151, 10);
  if (heart) {
    star(117, 34, 17);
    for (const x of [63, 171]) {
      sprig(x, 118, 32);
      bloom(x, 110, 10, '#ff9964');
    }
    // Cork, blown glass and a warm core inside the Star Jar.
    glow(117, 87, 85, '#ff9229fa');
    box(97, 50, 40, 20, 6, grad(50, 66, '#e79b51', '#833333'), ink, 3);
    path(
      'M96 62H138V71 Q157 77 149 107 Q143 124 117 120 Q85 122 84 98 Q81 77 96 71Z',
      grad(64, 125, '#6feeec', '#ffdd7194', '#e3965c', '#916477'),
      ink,
      4,
    );
    box(92, 60, 50, 10, 4, '#b2fff3', ink, 3);
    line('M99 78Q87 85 93 98 M140 107L135 112', '#fffbe5', 5);
    star(117, 94, 23, '#ff9941');
    star(117, 93, 18, '#fffed0');
    glow(117, 94, 47, '#fff3889a');
    for (const [x, y, r] of [
      [77, 69, 9],
      [150, 49, 6],
      [156, 80, 8],
      [87, 41, 6],
    ])
      star(x, y, r);
  } else {
    moon(117, 36, 15);
    for (const [x, y, col] of [
      [56, 76, '#58909b'],
      [69, 67, '#9958a7'],
      [82, 78, '#c95452'],
    ]) {
      box(x, y, 13, 119 - y, 3, grad(y, 120, col, ink), bark, 2);
      for (const h of [y + 6, 111]) line(`M${x + 2} ${h}h9`, gold, 2);
    }
    oval(116, 105, 15, 16, '#d87c40', bark, 3);
    oval(116, 94, 18, 8, '#874837', bark, 3);
    line('M116 93q-3 -9 4 -13', bark, 4);
    line('M108 104l3 7', cream, 3);
    leafFeather(b, 143, 114, 0.45);
    at(163, 112, () => {
      path(
        'M-5 6 Q-31 -12 -16 -15 Q-12 -26 -5 -21 Q0 -30 6 -21 Q16 -24 18 -13 Q30 -8 6 6Z',
        grad(-22, 5, cream, '#ff9395'),
        bark,
        3,
      );
      for (const x of [-14, -6, 6, 14]) line(`M0 3L${x} -14`, '#d85d68', 2);
    });
  }
}
function leafFeather(b, x, y, angle) {
  b.at(
    x,
    y,
    () => {
      b.path(
        'M0 -7Q-29 -43 2 -67 Q17 -48 10 -38L4 -32L11 -34Q12 -17 0 -7Z',
        b.grad(-61, 0, '#85ffe6', '#5287bd', '#774881'),
        b.ink,
        2,
      );
      b.line('M0 0Q-4 -33 1 -56', b.cream, 2);
    },
    angle,
  );
}
function table(b) {
  const { oval, grad, box, path, line, star, at, ink, gold, bark, sprig, bloom } = b;
  oval(100, 122, 94, 23, '#301c345c');
  for (const x of [41, 134]) box(x, 90, 26, 40, 10, '#a44c3e', ink, 4);
  oval(100, 91, 78, 30, '#793549', ink, 5);
  oval(100, 76, 86, 34, grad(48, 108, '#ffbd66', '#bb603a', '#8f4040'), ink, 5);
  oval(100, 72, 81, 29, null, gold, 3);
  for (const x of [74, 100, 126]) star(x, 114 - Math.abs(x - 100) * 0.12, 6);
  for (const dir of [-1, 1])
    at(
      91,
      83,
      () => {
        path('M0 6Q14 0 41 6L36 -30 Q10 -37 0 -30Z', '#b64456', bark, 3);
        path(
          'M0 0Q18 -7 37 0L32 -34Q12 -39 0 -32Z',
          grad(-36, 0, '#fffadc', '#ffc973'),
          '#883935',
          2,
        );
        for (let i = 0; i < 3; i++) line(`M5 ${-23 + 6 * i}q9 -4 21 -1`, '#ba714b', 1.8);
      },
      0,
      dir,
      1,
    );
  box(133, 58, 20, 19, 6, '#51438b', ink, 3);
  leafFeather(b, 142, 63, 0.51);
  sprig(35, 76, 23);
  bloom(39, 73, 9);
}
function chime(b) {
  const { line, oval, star, path, grad, ink, cream, gold, glow } = b;
  line('M23 2Q13 26 23 57', ink, 7);
  line('M22 2Q12 26 22 57', '#e3984b', 3);
  oval(23, 30, 6, 6, gold, ink, 2);
  glow(23, 75, 24, '#ffe086a0');
  path(
    'M23 46Q41 58 32 77L23 97L14 77Q5 58 23 46Z',
    grad(48, 92, '#fff586', '#5dcad6', '#9162bf'),
    ink,
    3,
  );
  star(23, 66, 15, cream);
  line('M14 76H32', gold, 3);
  oval(23, 102, 4, 5, gold, ink, 2);
}
function threshold(b) {
  b.box(3, 5, 230, 51, 22, b.grad(5, 56, '#ffcd71', '#ad6142', '#702f3f'), b.ink, 5);
  b.box(10, 10, 216, 37, 16, b.grad(10, 47, '#763b49', '#351e3d'), '#ffa960', 2);
  b.moon(118, 27, 15);
  for (const x of [36, 200]) b.bloom(x, 28, 12, '#dd96fd');
  for (const x of [77, 159]) b.at(x, 26, () => b.line('M-11 -4L0 5L11 -4', b.cream, 5));
}
export function plates() {
  return [
    ['room', 1280, 720, room],
    ['memory-shelf', 234, 186, (b) => shelf(b, false)],
    ['heart-shelf', 234, 186, (b) => shelf(b, true)],
    ['root-table', 200, 150, table],
    ['root-chimes', 46, 110, chime],
    ['exit', 236, 60, threshold],
    [
      'mushroom',
      62,
      62,
      (b) => {
        b.cap(31, 53, 1.68, '#fa6e82');
        for (const x of [27, 36]) b.oval(x, 44, 1.5, 2, b.ink);
      },
    ],
    [
      'starlight',
      114,
      114,
      (b) => {
        b.glow(57, 57, 56, '#ffef71f9');
        b.star(57, 57, 31, '#ffffda');
        b.star(31, 38, 8);
        b.star(79, 68, 12);
      },
    ],
  ];
}
