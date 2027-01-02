function crown(b, x, y, r, violet) {
  const { at, oval, grad, leaf, bloom, rand, glow, pick, teal } = b;
  at(
    x,
    y,
    () => {
      for (let row = 0; row < 3; row++) {
        for (let i = -3 + row; i <= 3 - row; i++) {
          const dx = 21 * i,
            dy = 4 + Math.abs(i) * 2 - 23 * row + rand() * 12;
          const hue = violet
            ? ['#e5acff', '#aa7bdf', '#65489c']
            : ['#abde78', '#56b978', '#348877'];
          oval(
            dx,
            dy,
            rand() * 10 + 28,
            rand() * 5 + 28,
            grad(
              dy - 25,
              dy + 30,
              hue[2 - row],
              row === 0 ? '#24465d' : violet ? '#7047a0' : '#277369',
            ),
            teal,
            3,
          );
          for (let j = 0; j < 8; j++) {
            const a = dx + rand() * 38 - 20,
              d = dy + rand() * 21 - 20;
            oval(
              a,
              d,
              rand() * 8 + 5,
              rand() * 5 + 4,
              row === 2 ? '#e6ff9e4f' : '#f8fff329',
              null,
              0,
              rand() * 2,
            );
          }
        }
      }
      for (let i = 0; i < 12; i++) {
        const a = rand() * 150 - 75,
          d = rand() * 60 - 26;
        leaf(
          a,
          d,
          15 + rand() * 11,
          rand() * 4 - 2,
          violet ? '#e7affa' : '#9ee28f',
          violet ? '#7055af' : '#368668',
        );
        if (i % 4 === 0) bloom(a, d, 6 + rand() * 5, pick(['#ffb4bf', '#f7d482', '#efa5e9']));
      }
      glow(-28, -47, 56, '#fff68051', 0.8);
    },
    0,
    r / 95,
  );
}

export function tree(b) {
  const { oval, path, line, across, cap, sprig, bark } = b;
  oval(150, 282, 117, 25, '#143d5247');
  path(
    'M80 280 Q145 240 122 190 L92 140 L156 188 L220 122 Q170 212 180 247 L223 274 Q162 266 158 290 L127 274Z',
    across(95, 207, '#73434b', '#bb7954', '#87504e', '#643841'),
    bark,
    5,
  );
  line('M107 270 Q151 255 137 208 M165 275 Q148 247 159 229', '#ecaa66', 5);
  crown(b, 150, 165, 143, false);
  crown(b, 116, 110, 103, false);
  crown(b, 177, 79, 88, false);
  sprig(104, 279, 36);
  sprig(204, 278, 43);
  cap(179, 280, 1, '#9e74df');
  cap(193, 284, 0.72);
}

export function oak(b) {
  const {
    oval,
    path,
    grad,
    across,
    line,
    glow,
    clip,
    at,

    star,
    moon,
    sprig,
    cap,
    bloom,
    vine,
    pendant,
    rand,

    bark,
    cream,
    gold,
  } = b;
  oval(310, 561, 243, 32, '#183e544a');
  glow(300, 548, 250, '#2c3a5b9e', 0.28);
  // The broad crown sits on a narrow walk-blocking trunk, branching below the canopy.
  const form =
    'M137 551 Q213 543 215 483 C244 295 158 365 77 250 Q157 280 204 288 Q232 283 159 184 Q248 224 266 260 L318 167 L360 254 Q435 213 482 162 Q453 254 422 274 Q481 269 552 225 C494 332 371 302 403 476 Q402 527 496 552 Q428 557 394 537 Q395 571 434 574 Q375 584 351 557 L276 569 Q235 594 187 573 Q232 565 235 540 Q203 555 137 551Z';
  const p = path(
    form,
    across(188, 430, '#693547', '#ac5943', '#d78847', '#ae6043', '#6b3543', '#492c42'),
    bark,
    7,
  );
  clip(p, () => {
    for (let i = -6; i <= 6; i++) {
      const x = 309 + i * 17;
      const d =
        'M' +
        (x + i * 22) +
        ' 585 C' +
        (x - i * 14) +
        ' 519 ' +
        (x + i * 6) +
        ' 447 ' +
        x +
        ' 386 S' +
        (x - i * 10) +
        ' 305 ' +
        (x + i * 26) +
        ' 226';
      line(d, '#54243965', 11);
      at(5, 0, () => line(d, '#ffbf6870', 4));
    }
    glow(305, 292, 165, '#331e47d4');
    glow(278, 472, 116, '#ffbc4ca6');
  });
  for (const [x, y, r] of [
    [95, 236, 85],
    [172, 210, 111],
    [429, 207, 92],
    [519, 194, 87],
    [236, 221, 106],
    [349, 200, 127],
    [104, 151, 82],
    [250, 150, 148],
    [451, 127, 113],
    [334, 82, 105],
  ]) {
    crown(b, x, y, r, y < 155);
  }
  for (const x of [103, 161, 435, 523]) {
    const y = x < 200 ? 247 : 214;
    vine(`M${x} ${y}q16 35 0 60t0 54`, x, y, 114, 8);
  }
  for (const [x, y, s] of [
    [155, 404, 0.94],
    [452, 374, 1.15],
    [91, 365, 0.7],
    [511, 334, 0.66],
  ]) {
    line(`M${x} ${y - 116}v101`, '#5a3346', 3);
    pendant(x, y, s);
  }
  // Carved heartwood, knotholes, luminous clue spirals and a crescent transom.
  path(
    'M247 552 Q226 371 308 362 Q392 365 373 555Z',
    across(238, 379, '#542838', '#bc7041', '#9e4f32', '#551f3d'),
    bark,
    6,
  );
  line('M246 503 Q232 380 308 369 Q379 371 373 482', '#f0a151', 5);
  path(
    'M260 552 L259 455 Q270 399 309 405 Q351 399 361 455 L360 552Z',
    grad(407, 550, '#552e46', '#975138', '#663441'),
    bark,
    5,
  );
  for (let i = 0; i < 5; i++) line(`M${273 + i * 18} 433v112`, '#633040', 2.5);
  for (const [x, y, r] of [
    [309, 450, 1.1],
    [279, 489, 0.78],
    [339, 489, 0.78],
  ]) {
    glow(x, y, 38, '#ffba34bc');
    at(
      x,
      y,
      () => line('M0 2 C11 0 5 -11 -4 -8 C-20 -5 -10 19 6 13 Q22 8 13 -12', '#ffda74', 4),
      -0.35,
      r,
    );
    star(x + 12, y - 12, 5, '#fff7c3');
  }
  oval(309, 352, 46, 48, '#572c40', bark, 4);
  oval(309, 351, 38, 40, grad(316, 391, '#382855', '#88639c'), gold, 4);
  moon(308, 350, 23);
  star(321, 341, 8);
  glow(306, 353, 57, '#ffbc5055');
  for (const side of [-1, 1]) {
    at(
      310,
      0,
      () => {
        path(
          'M64 567 Q100 531 90 457 Q102 510 150 525 L204 560 Q140 566 108 546 L140 575 Q93 576 64 567Z',
          grad(482, 576, '#633541', '#be7242', '#764142'),
          bark,
          5,
        );
        line('M81 563 Q105 551 101 523 Q128 545 177 553', '#e29550', 4);
        for (const [x, y] of [
          [82, 441],
          [99, 414],
          [112, 536],
          [148, 552],
          [202, 559],
          [84, 571],
        ]) {
          sprig(x, y, 28 + 20 * rand());
          bloom(x - 7, y - 13, 9, '#d79aff');
        }
        for (const [x, y, s] of [
          [115, 550, 1.62],
          [145, 561, 0.92],
          [61, 575, 0.95],
          [196, 563, 0.77],
        ])
          cap(x, y, s, side > 0 ? '#ca79ef' : '#ff7979');
        for (let i = 0; i < 19; i++) {
          const x = 98 + rand() * 135,
            y = 342 + rand() * 176;
          glow(x, y, 15, '#fff47499');
          star(x, y, 3 + rand() * 4, cream);
        }
      },
      0,
      side,
      1,
    );
  }
}

export function openDoor(b) {
  const { path, grad, box, oval, glow, star, line, cream, bark, gold } = b;
  glow(84, 116, 91, '#ffda68b3');
  path(
    'M27 157 L27 68 Q28 17 84 12 Q141 19 141 68 L141 157Z',
    grad(25, 145, '#542846', '#512448', '#bb5c3c', '#ffcf68'),
    bark,
    8,
  );
  line('M27 157 L27 68 Q28 17 84 12 Q141 19 141 68 L141 157', gold, 5);
  glow(84, 140, 75, '#fffca9ed');
  star(84, 82, 14);
  star(104, 62, 7);
  star(61, 88, 6);
  for (let i = 0; i < 3; i++)
    box(
      29 - 10 * i,
      135 + 14 * i,
      110 + 20 * i,
      18,
      7,
      grad(133 + i * 14, 154 + i * 14, cream, gold, '#ae6644'),
      bark,
      3,
    );
  oval(84, 178, 60, 8, '#ffd66966');
}
