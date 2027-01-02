export function cottage(b) {
  const {
    grad,
    across,
    path,
    line,
    clip,
    glow,
    star,
    moon,
    bloom,
    leaf,
    pendant,
    sprig,
    oval,
    at,
    box,
    rand,
    ink,
    bark,
    cream,
    gold,
  } = b;
  oval(266, 402, 235, 45, '#29555461');
  // Cream plaster on a rounded stone footing.
  box(62, 125, 411, 263, 42, grad(159, 398, '#d08455', '#ffe7ab', '#fbd4a1', '#cc855b'), bark, 6);
  for (let i = 0; i < 12; i++)
    box(62 + 34 * i, 352, 34, 38, 9, grad(352, 391, '#f1b37b', '#98605c'), bark, 3);
  for (const x of [74, 455]) {
    box(x - 12, 181, 27, 181, 10, across(x - 12, x + 16, '#894244', '#bf6344', '#7b4446'), bark, 4);
    line(`M${x - 4} 201v141`, '#e49e64', 3);
  }
  // Leaning chimney pots, pale lilac fish-scale tiles, a round moon window.
  box(378, 43, 60, 104, 10, '#bf7156', bark, 5);
  for (let i = 0; i < 4; i++) box(380, 44 + i * 22, 56, 20, 6, '#e49160', '#9e564a', 3);
  box(366, 32, 83, 27, 9, grad(33, 58, '#ffc681', '#c35c4e'), bark, 5);
  const roof =
    'M14 183 Q93 148 151 72 Q247 12 351 74 Q431 115 517 184 Q500 223 460 201 Q389 186 344 202 Q268 219 190 202 C115 191 55 232 14 183Z';
  const p = path(roof, grad(60, 223, '#a668b1', '#65356e', '#442844'), ink, 8);
  clip(p, () => {
    for (let j = 0; j < 6; j++)
      for (let i = -1; i < 13; i++) {
        const x = i * 44 + (j % 2) * 22,
          y = 28 + j * 26 + Math.cos(x / 75) * 6;
        at(x, y, () =>
          path(
            'M-23 -6H23 V9 Q22 33 0 35 Q-22 33 -23 9Z',
            grad(-5, 35, '#664185', j % 2 ? '#9864b1' : '#aa73ba', '#df97d4'),
            '#502e62',
            3,
          ),
        );
      }
    glow(199, 100, 190, '#fccaf465');
  });
  path(
    'M25 184 Q83 208 176 192 Q287 209 397 191 Q463 182 510 189 Q495 216 458 211 Q286 218 148 206 Q31 224 25 184Z',
    '#a05548',
    bark,
    5,
  );
  line('M32 189 Q80 207 173 193 Q289 210 398 194 Q465 188 501 193', '#ffba68', 5);
  path('M177 175 Q231 139 268 51 Q306 135 354 176 L340 222 L192 222Z', '#ffdd92', bark, 6);
  path(
    'M155 175 Q207 141 268 28 Q325 134 379 175 L356 185 Q312 150 268 78 Q226 151 179 185Z',
    grad(35, 187, '#f5acdc', '#764793', '#904ba1'),
    ink,
    6,
  );
  line('M167 174 Q222 131 268 41 Q319 135 369 174', '#ffd17b', 5);
  oval(268, 151, 39, 40, '#8b4b4f', bark, 4);
  oval(268, 151, 32, 32, grad(118, 187, '#614483', '#c286bd'), gold, 4);
  moon(264, 150, 21);
  star(282, 143, 7);
  glow(267, 158, 54, '#ffce6f65');
  for (const x of [132, 399])
    at(x, 265, () => {
      box(-42, -45, 84, 100, 29, '#935144', bark, 5);
      box(-32, -36, 64, 82, 24, grad(-38, 50, '#4681a0', '#a3e7d9', '#fff7b5'), '#ffc569', 4);
      line('M-26 6 H26 M0 -33 L0 39', '#794346', 7);
      line('M-26 5H26 M-2 -32V39', cream, 3);
      line('M-23 -15l13 -13 M8 31l14 -14', '#ffffefd1', 5);
      for (const side of [-1, 1])
        at(
          0,
          0,
          () => {
            box(44, -27, 20, 73, 5, '#479580', '#534354', 4);
            for (let i = 0; i < 4; i++) box(45, -16 + i * 13, 18, 6, 3, '#8cdb9a', '#36705d', 2);
          },
          0,
          side,
          1,
        );
      box(-51, 45, 102, 27, 9, '#c36a43', bark, 4);
      box(-56, 40, 112, 12, 5, gold, bark, 3);
      for (let i = -2; i <= 2; i++) {
        sprig(i * 19, 39, 19 + rand() * 12);
        bloom(i * 18, 33 - rand() * 9, 9 + rand() * 4, i % 2 ? '#f47eae' : '#aa79ff');
      }
    });
  for (let i = 0; i < 3; i++)
    box(
      193 - i * 9,
      366 + i * 16,
      148 + i * 18,
      24,
      11,
      grad(367 + i * 16, 390 + i * 16, '#fff0bc', '#e8ac72', '#a4614b'),
      bark,
      4,
    );
  box(206, 225, 120, 159, 45, '#6d3540', bark, 5);
  const door = path(
    'M218 370 V286 Q219 246 267 242 Q313 247 314 286 L314 370Z',
    grad(243, 370, '#d06b52', '#9e3845', '#62283d'),
    bark,
    4,
  );
  clip(door, () => {
    for (let x = 232; x <= 312; x += 17) line(`M${x} 249v124`, '#712341', 2.5);
  });
  oval(266, 292, 24, 24, '#4a485d', gold, 5);
  star(266, 292, 16);
  glow(266, 292, 30, '#ffd87298');
  oval(296, 330, 9, 10, gold, bark, 3);
  oval(294, 327, 4, 4, cream);
  box(160, 192, 211, 48, 15, grad(194, 240, '#a0523e', '#663241', '#49263e'), bark, 5);
  box(165, 197, 201, 38, 12, null, gold, 2);
  for (const x of [192, 339]) {
    line(`M${x} 241v14`, ink, 4);
    pendant(x, 270, 0.71);
  }
  for (const x of [63, 460])
    for (let i = 0; i < 8; i++) {
      const y = 173 + i * 10;
      leaf(x, y, 27, i % 2 ? 1.3 : -1.4);
      if (i % 3 === 0) bloom(x + rand() * 16 - 8, y - 7, 12, '#f486ac');
    }
  for (let i = 0; i < 16; i++)
    bloom(46 + i * 7, 190 + Math.sin(i * 0.4) * 11, 6 + rand() * 3, '#e0a1fa');
}

export function flowerbed(b) {
  const { oval, grad, bloom, sprig, rand, pick } = b;
  oval(88, 65, 85, 29, '#24494a82');
  for (let i = 0; i < 9; i++)
    oval(
      15 + i * 18,
      65 + Math.sin((i / 8) * Math.PI) * 9,
      13,
      10,
      grad(56, 84, '#ffe6bc', '#b77c64'),
      '#73434b',
      2,
    );
  for (let i = 0; i < 11; i++) {
    const x = 19 + i * 14,
      y = 57 + Math.sin(i * 0.36) * 11;
    sprig(x, y, 26 + rand() * 19);
    bloom(
      x,
      y - 15 - rand() * 22,
      10 + rand() * 8,
      pick(['#e690e9', '#b086ff', '#fb88a7', '#fff396']),
    );
  }
}
