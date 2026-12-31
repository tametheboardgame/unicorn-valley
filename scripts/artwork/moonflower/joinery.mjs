// Each piece is an independent frame so furnishings can sort either side of a moving player.
export const nut = '#85444a';
export const dark = '#45243e';
export const silk = '#fff5d9';
export const rim = '#edaf60';
function trim(b, x, y, w, h, light = '#e39a54', shade = '#793344') {
  const { box, grad, line } = b;
  box(x, y, w, h, Math.min(h / 2, 9), grad(y, y + h, light, '#ae5a42', shade), dark, 3);
  line(`M${x + 7} ${y + 4} h${w - 14}`, '#ffe9a881', 2);
  line(`M${x + 6} ${y + h - 4} h${w - 12}`, '#49213880', 2);
}
function jewel({ oval, grad, star }, x, y, r = 10) {
  oval(x, y, r, r, '#bf733a', dark, 2);
  oval(x, y - 1, r - 2, r - 2, grad(y - r, y + r, '#fff7c6', '#ffbf55', '#cb6642'), '#ffd87d', 1.7);
  star(x - 2, y - 3, r * 0.53, 'white');
}
function roping({ line, star, oval }, x, y, w, h, n = 3) {
  for (let i = 0; i < n; i++) {
    const l = x + (i * w) / n;
    const d = `M${l} ${y} q${w / (2 * n)} ${h * 2} ${w / n} 0`;
    line(d, dark, 4);
    line(d, rim, 2);
    oval(l + w / n / 2, y + h + 4, 3, 5, rim, dark, 1);
    star(l + w / n / 2, y + h + 9, 6, silk);
  }
}
function posy({ sprig, bloom, at, leaf }, x, y, s = 1) {
  at(
    x,
    y,
    () => {
      sprig(0, 0, 27);
      for (let i = -1; i < 2; i++)
        bloom(i * 12, -8 + Math.abs(i) * 3, 9, ['#e89dcb', '#ffdc86', '#a696f3'][i + 1]);
      leaf(19, -3, 12, 2.1);
      leaf(-19, -3, 11, -2.1);
    },
    0,
    s,
  );
}
export function bed(b, wood, quilt) {
  const { across, oval, grad, path, line, moon, box, star, at, clip } = b;
  // Tall carved headboard, two rolled down pillows and the part of the duvet below the sleeper.
  oval(167, 239, 155, 36, '#40223c44');
  path(
    'M21 243V85 Q21 50 86 47 Q164 -27 242 47 Q307 50 307 85V243Z',
    grad(16, 229, '#efa761', wood, '#4d2940'),
    dark,
    5,
  );
  path(
    'M41 115V79Q48 57 96 57Q164 -5 232 57Q280 57 287 79V115Z',
    grad(27, 110, wood, dark),
    rim,
    3,
  );
  path('M66 80 Q115 73 135 47 M262 80 Q213 73 193 47', null, '#f4c88099', 3);
  moon(164, 56, 23);
  for (const i of [-1, 1]) {
    star(164 + i * 46, 61, 8);
    star(164 + i * 71, 73, 4);
    const x = 164 + i * 137;
    box(x - 11, 73, 22, 179, 10, across(x - 11, x + 11, wood, '#d68c63', wood), dark, 3);
    jewel(b, x, 69, 13);
    posy(b, x, 81, 0.88);
  }
  box(40, 88, 248, 156, 20, grad(88, 220, '#d59285', silk, '#b87379'), dark, 3);
  for (const d of [-1, 1])
    at(
      164 + d * 58,
      116,
      () => {
        box(-55, -24, 110, 54, 18, grad(-24, 28, '#ffe1b7', '#fffaec', '#f8cec0'), nut, 2);
        box(-49, -19, 98, 43, 15, null, '#dd9a77', 1.3);
        for (const i of [-1, 1])
          line(`M${i * 49} -10 l${-i * 8} 7 M${i * 49} 10 l${-i * 9} -5`, '#cf9276a1', 2);
        star(0, 0, 9, rim);
      },
      d * 0.045,
    );
  const blanket = box(38, 137, 252, 110, 16, grad(132, 240, quilt, wood), dark, 3);
  clip(blanket, () => {
    for (let i = -2; i < 12; i++)
      line(`M${i * 34} 140 l110 105 M${i * 34} 140 l-110 105`, '#fff9cf5e', 2);
  });
}
export function cover(b, wood, quilt) {
  const { grad, box, line, oval, star, moon, clip } = b;
  const p = box(37, 6, 254, 85, 17, grad(1, 88, silk, quilt, quilt, wood), dark, 3);
  clip(p, () => {
    for (let i = -3; i < 11; i++) {
      line(`M${i * 38} 12l76 76 M${i * 38} 12l-76 76`, '#fff8db68', 2);
      for (let j = 0; j < 2; j++) {
        const x = i * 38 + 19 * (j % 2);
        const y = 36 + j * 19;
        star(x, y, 4, '#fff2dc');
      }
    }
  });
  box(36, 3, 256, 21, 10, grad(2, 23, '#fff6ce', quilt), nut, 2);
  line('M46 15H281', silk, 2);
  trim(b, 19, 70, 290, 30, '#eca865', wood);
  for (const i of [-1, 1]) {
    jewel(b, 164 + i * 137, 73, 12);
    posy(b, 164 + i * 104, 86, 0.69);
  }
  oval(164, 83, 38, 14, wood, dark, 2);
  moon(163, 82, 10);
  star(182, 82, 5);
  star(146, 82, 4);
}
function pillow(b, x, y, color, angle, flower) {
  const { at, path, line, grad, bloom, moon } = b;
  at(
    x,
    y,
    () => {
      path(
        'M-28 -26Q-3 -22 27 -26Q23 0 28 24Q0 18 -28 24Q-20 0 -28 -26Z',
        grad(-27, 26, silk, color, color, '#b05e69'),
        dark,
        2.6,
      );
      line('M-21 -18Q0 -14 20 -18 M-23 16 Q0 10 23 16', '#fff5ce99', 2);
      if (flower) bloom(0, 0, 11, '#e392b4');
      else moon(0, -1, 11);
    },
    angle,
  );
}
export function sofa(b, shade, soft) {
  const { box, oval, grad, path, line, star, across } = b;
  oval(170, 176, 151, 24, '#3818394a');
  for (const i of [-1, 1])
    box(160 + i * 112, 154, 18, 37, 7, grad(154, 191, rim, nut, dark), dark, 3);
  path(
    'M34 131V64Q29 24 100 28Q164 -4 228 28Q299 24 294 64V131Z',
    grad(15, 129, rim, shade, dark),
    dark,
    4,
  );
  path(
    'M42 116V63Q42 34 107 37Q164 10 221 37Q286 34 286 63V116Z',
    grad(26, 117, '#ffefcf', soft, shade),
    dark,
    3,
  );
  for (let i = 0; i < 7; i++) {
    const x = 71 + i * 31,
      y = 56 + 9 * Math.abs(i - 3);
    line(`M${x - 12} ${y - 11} l24 22 m0 -22 l-24 22`, `${shade}aa`, 2);
    oval(x, y, 4, 4, rim, shade, 2);
  }
  box(31, 110, 266, 65, 19, grad(109, 175, soft, shade, dark), dark, 4);
  trim(b, 34, 163, 260, 14);
  for (let i = 0; i < 2; i++) {
    const x = 44 + i * 120;
    box(x, 102, 120, 52, 15, grad(101, 155, '#ffffe3', soft, soft, shade), dark, 2.5);
    line(`M${x + 9} 142 h102`, '#fff0bb94', 2);
  }
  pillow(b, 95, 93, '#f39a99', -0.23, true);
  pillow(b, 238, 94, '#9d83d4', 0.23, false);
  for (const x of [35, 293]) {
    box(x - 24, 97, 48, 72, 22, across(x - 24, x + 24, shade, soft, shade), dark, 3);
    oval(x, 104, 23, 21, grad(81, 125, '#fffadc', soft, shade), dark, 3);
    oval(x, 104, 15, 13, null, '#fff0ba8c', 2);
    jewel(b, x, 104, 7);
  }
  roping(b, 100, 158, 128, 6, 4);
  star(164, 43, 10);
}
export function chair(b, wood, tone) {
  const { box, grad, oval, moon } = b;
  oval(48, 119, 45, 10, '#391e404a');
  for (const x of [19, 73]) box(x - 5, 85, 11, 38, 5, wood, dark, 2);
  box(9, 12, 74, 92, 27, grad(10, 112, tone, wood, dark), dark, 3);
  box(16, 20, 60, 56, 21, grad(19, 77, '#fff0c2', '#c27180', '#804357'), dark, 2);
  moon(46, 40, 11);
  oval(46, 83, 41, 26, wood, dark, 3);
  oval(46, 77, 39, 23, grad(53, 99, '#fff7d2', '#f1c78b', '#cb775b'), dark, 2);
  oval(46, 75, 31, 15, null, '#ba72469e', 2);
}
export function tea(b, wood, tone, filled = true) {
  const { oval, box, grad, at, clip, line, path, star, grain, bloom } = b;
  oval(118, 86, 111, 75, wood, dark, 4);
  const top = oval(118, 77, 111, 72, grad(5, 145, '#fae1a1', tone, tone, wood), dark, 3);
  clip(top, () => {
    for (let i = 0; i < 7; i++) line(`M3 ${19 + 18 * i}h230`, `${wood}60`, 1.5);
    grain(12, 12, 210, 124, 130, '#fff5bc55');
  });
  oval(118, 76, 102, 64, null, rim, 2.2);
  oval(118, 76, 97, 60, null, '#fff4cd9e', 1.5);
  for (let i = 0; i < 18; i++)
    oval(
      118 + 54 * Math.cos((i * b.tau) / 18),
      77 + 35 * Math.sin((i * b.tau) / 18),
      10,
      7,
      '#fff4d189',
      nut,
      1,
    );
  oval(118, 77, 55, 34, grad(42, 115, silk, '#f8ccb8'), nut, 2);
  oval(118, 77, 47, 27, null, '#d79085', 2);
  for (const i of [-1, 1])
    at(118 + i * 62, 98, () => {
      oval(0, 10, 21, 8, silk, nut, 2);
      oval(i * 13, -3, 7, 7, null, nut, 3);
      box(-12, -10, 24, 21, 8, grad(-10, 10, '#fffbed', '#e0b2c0'), nut, 2);
      oval(0, -8, 12, 6, '#af5840', silk, 2);
      star(-3, 0, 4, rim);
    });
  if (!filled) return;
  oval(143, 59, 13, 14, null, dark, 7);
  oval(143, 59, 13, 14, null, rim, 3);
  path('M99 62 Q89 61 86 48 L74 48 Q81 74 103 77Z', silk, dark, 2);
  oval(118, 66, 25, 24, grad(41, 89, '#fffde7', '#cbafe3', '#8f65ae'), dark, 2.5);
  oval(118, 46, 20, 7, silk, dark, 2);
  jewel(b, 118, 39, 6);
  bloom(117, 66, 11);
}
export function fire(b, stone, light) {
  const { box, grad, path, glow, oval, at, moon, star, line, rand } = b;
  box(19, 74, 268, 161, 16, grad(74, 235, stone, light, stone), dark, 4);
  for (let row = 0; row < 5; row++) {
    const y = 84 + row * 28;
    for (let i = 0; i < 6; i++) {
      const x = 24 + i * 43;
      box(x, y, 42, 27, 6, grad(y, y + 27, '#ffdeb0', light, stone), nut, 1.6);
      line(`M${x + 6} ${y + 8}h${6 + rand() * 17}`, '#fff6d674', 2);
    }
  }
  box(9, 217, 288, 27, 9, grad(217, 244, light, stone, nut), dark, 3);
  path('M65 217V163C65 70 241 70 241 163V217Z', grad(95, 220, light, stone, nut), dark, 3);
  for (let i = -3; i <= 3; i++) at(153, 168, () => line('M0 -61V-76', nut, 2.7), i * 0.46);
  path(
    'M80 216V164C80 89 226 89 226 164V216Z',
    grad(106, 216, '#231635', '#753744', '#ed7036'),
    dark,
    4,
  );
  glow(153, 191, 120, '#ff811996');
  for (const i of [-1, 1])
    at(
      153,
      203,
      () => {
        box(-55, -8, 110, 17, 7, nut, dark, 2);
        line('M-43 -3H46', rim, 2);
      },
      i * 0.16,
    );
  path(
    'M122 199Q92 182 110 144Q118 167 129 160Q148 144 142 117Q177 132 175 166Q186 162 190 145Q213 192 182 199Z',
    grad(115, 199, '#ed5241', '#ff9b24', '#ffda6f'),
    '#a54133',
    2,
  );
  path(
    'M131 199Q116 173 136 167Q132 178 146 178Q161 159 155 147Q184 176 168 200Z',
    grad(150, 199, '#fff279', '#fffde7'),
  );
  glow(152, 189, 70, '#ffca40b8');
  trim(b, 7, 55, 292, 30);
  trim(b, 19, 83, 268, 12);
  for (const x of [37, 269]) {
    box(x - 9, 30, 18, 28, 4, silk, nut, 2);
    glow(x, 25, 34, '#ffcb54ce');
    star(x, 22, 10, '#fffce1');
    posy(b, x, 61, 0.9);
  }
  oval(153, 72, 39, 18, dark, rim, 2);
  moon(153, 71, 13);
  star(132, 71, 5);
  star(175, 71, 5);
}
export { trim, jewel, posy, roping };
