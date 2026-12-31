// The grass, towpaths and water are a single continuous plate. The stream is
// centred on x=1400, leaving the 220-pixel collision corridor clear of the dry banks.
export function terrain(b) {
  const {
    c,
    grad,
    across,
    box,
    oval,
    path,
    clip,
    glow,
    star,

    bloom,
    sprig,
    grain,
    cap,
    line,
    rand,
    pick,
    tau,
  } = b;
  c.scale(0.64, 0.64);
  box(0, 0, 2800, 1800, 0, grad(0, 1800, '#427678', '#82c499', '#a4d896', '#75b792', '#458177'));
  for (const [x, y, r, color] of [
    [660, 720, 540, '#fded9ab8'],
    [2250, 380, 740, '#448594dc'],
    [2240, 1300, 460, '#638ebbdf'],
    [2150, 1220, 420, '#aea4e797'],
    [970, 1310, 550, '#a6d9a8ce'],
    [1870, 960, 510, '#e0e798bc'],
  ])
    glow(x, y, r, color);
  for (let i = 0; i < 3600; i++) {
    const x = rand() * 2800,
      y = rand() * 1800,
      r = rand() ** 3 * 30 + 3;
    oval(
      x,
      y,
      r,
      r * 0.57,
      pick(['#caff9333', '#2e7c7821', '#33796e12', '#e7ffb221', '#fdfaa827']),
      null,
      0,
      rand() * 1.6 - 1,
    );
    if (i % 7 === 0)
      for (let k = -1; k < 2; k++)
        line(`M${x} ${y}l${k * 5} -8`, k ? '#458c724e' : '#ebffa88c', 2.5);
  }
  for (let i = 0; i < 255; i++) {
    const x = rand() * 2800,
      y = rand() * 1800;
    if (i % 4) bloom(x, y, rand() * 4 + 3, pick(['#fba6cb', '#fec356', '#a785df']));
    else sprig(x, y, 19 + rand() * 12);
  }
  // Blue-green thickets along the playable boundary.
  for (const [x, y, n, dx, dy] of [
    [0, 145, 54, 52, 0],
    [0, 1680, 54, 52, 0],
    [115, 60, 14, 0, 52],
    [111, 1080, 14, 0, 52],
    [2710, 100, 12, 0, 54],
    [2690, 1130, 11, 0, 50],
  ]) {
    for (let i = 0; i < n; i++) {
      const px = x + dx * i,
        py = y + dy * i;
      glow(px, py, 180, '#1b4b51c0');
      for (let j = 0; j < 9; j++) {
        const a = px + rand() * 110 - 60,
          d = py + rand() * 84 - 54;
        oval(a, d, 50, 43, grad(d - 47, d + 34, '#63bd84', '#317c6e', '#224b5b'), '#205160', 3);
      }
      sprig(px, py + 72, 39);
      bloom(px + 2, py + 64, 10, '#d493ff');
    }
  }
  // Stroke every branch together so a rim never crosses a junction.
  const road = 'M-60 900 Q303 901 550 896 T1080 900 T1610 900 T2180 900 T2880 900';
  const branches =
    'M640 908 Q599 796 563 695 M1768 902 Q1798 1059 1890 1195 M2130 886 Q2220 804 2200 668 M771 484 Q913 479 1062 478';
  for (const [s, w] of [
    ['#305d5450', 150],
    ['#9b7556', 134],
    ['#f0c380', 126],
    ['#ffe2ab', 111],
  ]) {
    line(road, s, w);
    line(branches, s, w - 55);
  }
  const dust = (x, y, r) => {
    oval(x, y, r, r * 0.58, '#b9886061');
    oval(x - 1, y - 2, r * 0.82, r * 0.45, '#ffefc4');
  };
  for (let i = 0; i < 720; i++) {
    const x = rand() * 2800,
      y = rand() * 102 + 849;
    dust(x, y, rand() * 6 + 1);
  }
  for (let i = 0; i < 290; i++) {
    const x = rand() * 2800,
      y = 900 + (i % 2 ? 1 : -1) * (66 + rand() * 16) + Math.sin(x / 160) * 3;
    if (
      (Math.abs(x - 620) < 90 && y < 900) ||
      (Math.abs(x - 1770) < 70 && y > 900) ||
      (Math.abs(x - 2190) < 110 && y < 900)
    )
      continue;
    oval(x, y, 13, 6, '#5584518c');
    oval(x - 3, y - 2, 9, 4, '#c2db75');
    if (i % 7 === 0) bloom(x, y, 7, '#ffc74e');
  }
  // Glade stream: shadowed cut bank, wet sand, shallow aquamarine edge and a sinuous current.
  const bend = (y, side) =>
    1400 +
    side * (107 + 8 * Math.sin(y * 0.011 + side) + 6 * Math.cos(0.029 * y)) +
    9 * Math.sin(y * 0.016);
  const rim = (side, inset) =>
    Array.from({ length: 184 }, (_, i) => {
      const y = i * 10 - 10;
      return [bend(y, side) - side * inset, y];
    });
  const d = `M${[...rim(-1, 0), ...rim(1, 0).reverse()].join('L')}Z`;
  line(d, '#2365595e', 42);
  line(d, '#437f68', 26);
  line(d, '#b6cd7a', 17);
  line(d, '#dbb77a', 10);
  const water = path(
    d,
    across(1270, 1530, '#408e8c', '#73e4cb', '#47cfd2', '#2997c2', '#34bacb', '#7ef3d6', '#328880'),
    '#377f7d',
    5,
  );
  clip(water, () => {
    for (const side of [-1, 1]) {
      for (const [delta, w, color] of [
        [4, 8, '#38787993'],
        [9, 5, '#b6fff0af'],
        [17, 2, '#dcfff8a6'],
        [32, 12, '#aeffe83c'],
      ])
        line(`M${rim(side, delta).join('L')}`, color, w);
    }
    for (let i = 0; i < 500; i++) {
      const x = 1270 + rand() * 260,
        y = rand() * 1800;
      if (Math.abs(x - 1400) > 64)
        oval(x, y, rand() * 11 + 4, rand() * 8 + 3, '#236d902a', '#ddfffb44', 1.8);
      if (i % 4 === 0)
        line(
          'M' +
            x +
            ' ' +
            y +
            'q' +
            (rand() * 31 - 14) +
            ' 25 ' +
            (rand() * 15 - 8) +
            ' ' +
            (30 + rand() * 60),
          '#d8ffff55',
          rand() * 4 + 1,
        );
      if (i % 6 === 0) {
        glow(x, y, 13, '#feffcdb6');
        star(x, y, 6, '#edffff');
      }
    }
    for (let i = 0; i < 23; i++) {
      const x = 1400 + rand() * 138 - 69,
        y = i * 80 + rand() * 40;
      oval(x, y, 16, 6, null, '#d3fff9b0', 2);
      oval(x + 1, y - 1, 9, 3, null, '#d3fff984', 1.6);
    }
  });
  for (let i = 0; i < 57; i++) {
    const side = i % 2 ? 1 : -1,
      y = rand() * 1800,
      x = bend(y, side);
    if (Math.abs(y - 900) < 140) continue;
    const r = rand() * 11 + 7;
    oval(x, y, r + 2, r * 0.72 + 3, '#255b667f');
    oval(
      x,
      y - 3,
      r,
      r * 0.72,
      grad(y - r, y + 6, '#fff6c7', '#95bfb2', '#537785'),
      '#395d63',
      2.4,
    );
    if (i % 5 === 0) {
      oval(x - side * 25, y + 8, 20, 11, '#6ca94e', '#337860', 3);
      bloom(x - side * 23, y, 16, '#fe83bf');
    }
    if (i % 3 === 1) sprig(x + side * 17, y, 21 + rand() * 12);
  }
  // Stone clusters lead from the path to the field. Keep the glowing pickups clear.
  for (const [x, y, r] of [
    [1880, 1190, 36],
    [1920, 1220, 24],
    [1944, 1256, 14],
    [2080, 865, 18],
    [2150, 796, 17],
    [2188, 741, 27],
    [560, 686, 43],
    [547, 716, 26],
  ]) {
    oval(x, y + 3, r, r * 0.53, '#75576b7a');
    oval(x, y, r, r * 0.49, '#ffefc0', '#bf9268', 3);
  }
  for (let i = 0; i < 70; i++) {
    const a = rand() * tau,
      x = 2235 + 374 * Math.sin(a),
      y = 1302 + 290 * Math.cos(a);
    if (y < 1060 || y > 1568 || x > 2550 || (x < 1890 && y < 1280)) continue;
    sprig(x, y, rand() * 24 + 12);
    bloom(x - 4, y - 12, 8, pick(['#d6a6ff', '#98ddff', '#ed97f3']));
  }
  for (let i = 0; i < 50; i++) {
    const x = 1920 + rand() * 584,
      y = 1088 + rand() * 450;
    glow(x, y, 73, '#bcf2ff47');
    star(x, y, 6, '#fff0a792');
  }
  for (const [x, y, count] of [
    [382, 778, 4],
    [898, 790, 5],
    [1094, 731, 6],
    [288, 1050, 5],
    [1067, 1416, 5],
    [1633, 1124, 7],
    [1787, 690, 6],
    [1950, 797, 5],
    [2360, 790, 4],
    [2515, 975, 3],
    [690, 1450, 8],
    [1770, 1450, 7],
    [2370, 390, 4],
    [1830, 390, 9],
  ]) {
    for (let i = 0; i < count; i++) {
      const px = x + i * 21,
        py = y + Math.sin(i * 7) * 9;
      oval(px, py, 27, 9, '#275e6550');
      sprig(px, py, 24 + rand() * 24);
      if (i % 3 === 0) cap(px, py - 4, 0.7 + rand() * 0.4);
      else bloom(px - 6, py - 15, rand() * 8 + 7, pick(['#ff99bd', '#d489ff', '#f9b762']));
    }
  }
  // Home meadow, behind the moving butterflies and achievement display.
  for (const [x, y, scale] of [
    [650, 1160, 0.9],
    [700, 1215, 1.05],
    [755, 1105, 0.82],
    [820, 1240, 0.94],
    [885, 1150, 0.9],
    [950, 1225, 1.02],
    [1010, 1120, 0.86],
    [1070, 1190, 0.96],
    [760, 1360, 0.82],
    [890, 1370, 0.88],
    [1030, 1340, 0.84],
  ])
    sprig(x, y + 10, 30 * scale);
  for (const [x, y, colour, scale] of [
    [690, 1085, '#f4b4ce', 0.9],
    [735, 1150, '#d7b1f4', 0.75],
    [780, 1055, '#f5d48e', 0.7],
    [815, 1195, '#b9d9f0', 0.85],
    [860, 1105, '#e0b0f5', 0.8],
    [910, 1170, '#f5b4c7', 0.72],
    [955, 1065, '#c8dfa1', 0.78],
    [1000, 1140, '#b9d9f0', 0.82],
    [1040, 1210, '#f0c0db', 0.74],
    [1085, 1095, '#d8b2f4', 0.8],
    [715, 1260, '#c7dda0', 0.72],
    [775, 1315, '#f3c488', 0.76],
    [850, 1275, '#f0aeca', 0.82],
    [930, 1330, '#c1dcf1', 0.72],
    [1015, 1280, '#d8b2f4', 0.78],
  ]) {
    sprig(x, y + 18, 25 * scale);
    bloom(x, y, 17 * scale, colour);
  }
  for (const [x, y, r] of [
    [720, 1370, 21],
    [790, 1390, 17],
    [1050, 1325, 19],
  ])
    oval(x, y, r, r * 0.48, grad(y - r / 2, y + r / 2, '#fff3c7', '#929b85'), '#527060', 2);
  grain(0, 0, 2800, 1800, 4800, '#fffbe450');
}
