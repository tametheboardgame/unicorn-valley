import { trim, jewel, posy, roping, dark, rim, silk } from './joinery.mjs';
import { cabinet } from './patisserie.mjs';

const silks = ['#de4981', '#369cac', '#925bc2', '#da7053', '#5474c0'];
export function bow(b, x, y, c, s) {
  const { at, path, grad, line } = b;
  at(
    x,
    y,
    () => {
      for (const d of [-1, 1])
        at(
          0,
          0,
          () => {
            path('M0 3Q4 24 9 45L19 35L33 40Q18 22 13 -2Z', grad(1, 40, c, '#622652', c), dark, 3);
            path(
              'M0 -5Q41 -45 46 -22Q51 -7 44 16Q42 30 0 8Z',
              grad(-28, 23, c, silk, c, c, '#702352'),
              dark,
              3,
            );
            line('M3 2Q17 -7 33 -4M3 3L24 9', '#5923509c', 3);
            line('M23 -20Q38 -31 42 -21', silk, 2.2);
          },
          0,
          d,
          1,
        );
      jewel(b, 0, 2, 11);
    },
    0,
    s,
  );
}
function spool(b, x, y, c, s) {
  const { at, box, line, across, oval } = b;
  at(
    x,
    y,
    () => {
      oval(0, 0, 22, 8, rim, dark, 3);
      box(-18, -44, 36, 42, 6, across(-18, 18, c, silk, c, '#692445'), dark, 2);
      for (let i = -8; i > -42; i -= 5) line(`M-16 ${i}l32 -3`, '#51215480', 1.5);
      oval(0, -44, 22, 8, silk, dark, 3);
      oval(0, -44, 9, 4, dark);
    },
    0,
    s,
  );
}
export function desk(b) {
  const { at, box, path, grad, oval, line, star } = b;
  at(0, 94, () => cabinet(b, true));
  // Cast iron sewing machine, thread guide, flywheel and folded cloth.
  box(20, 77, 380, 40, 14, grad(77, 120, '#ffdda2', '#ae5975'), dark, 4);
  for (let j = 0; j < 4; j++) spool(b, 64 + j * 36, 86, silks[j], 0.77);
  for (let i = 0; i < 3; i++) {
    const y = 80 - i * 18;
    box(273, y, 104, 24, 9, grad(y, y + 24, silk, silks[i]), dark, 2.6);
    line(`M286 ${y + 12}h80`, dark, 1);
  }
  box(318, 40, 14, 65, 5, rim, dark, 2);
  bow(b, 325, 51, silks[0], 0.65);
  oval(264, 56, 20, 22, null, dark, 9);
  oval(264, 56, 20, 22, null, rim, 3);
  path(
    'M164 72V44Q164 30 180 35H238Q257 32 257 51V92H225V68Q198 58 188 65V76Z',
    grad(31, 90, '#528492', '#243d53', '#1c213e'),
    dark,
    3,
  );
  box(160, 87, 115, 12, 5, '#34203f', rim, 2);
  line('M176 70v19M234 83V49H174', rim, 2);
  star(244, 57, 8);
  spool(b, 238, 32, silks[0], 0.45);
  line('M231 20L176 33V51', '#ffafc7', 1.7);
}
export function rack(b) {
  const { grad, box, oval, path, line, star } = b;
  oval(99, 278, 93, 17, '#34113977');
  box(22, 38, 154, 240, 11, grad(20, 262, '#813561', '#45264d'), dark, 4);
  for (const x of [20, 159]) {
    trim(b, x - 3, 50, 22, 229);
    jewel(b, x + 8, 65, 7);
  }
  for (const y of [64, 177, 248]) trim(b, 10, y, 177, 17);
  path(
    'M16 64Q9 29 46 35Q99 -20 151 35Q186 26 184 64Z',
    grad(7, 69, '#ef927b', '#803960'),
    dark,
    4,
  );
  bow(b, 99, 33, silks[0], 0.83);
  for (let j = 0; j < 4; j++) {
    const x = 41 + j * 31;
    const y = 85 + (j % 2) * 8;
    path(
      `M${x} 75q12 14 24 0v87l-12 -11 -12 11Z`,
      grad(78, 165, silks[j], silk, silks[j]),
      dark,
      2,
    );
    line(`M${x + 6} 89v48`, '#fff8cf99', 2);
    star(x + 12, y + 24, 7);
    spool(b, x + 11, 237, silks[4 - j], 0.76);
  }
  roping(b, 18, 66, 162, 16, 4);
  posy(b, 32, 254);
  posy(b, 168, 254);
}
export function island(b, decor) {
  const { oval, grad, box, star, line, at, moon, glow } = b;
  oval(120, 138, 114, 26, '#4823406b');
  for (const x of [38, 182]) trim(b, x, 100, 22, 45);
  box(22, 69, 196, 63, 13, grad(71, 131, '#742350', '#ce72a2', '#6e305d'), dark, 4);
  box(16, 56, 208, 44, 17, grad(57, 96, '#ffe5c2', '#b96980'), dark, 4);
  line('M32 92H207', rim, 3);
  roping(b, 33, 99, 174, 16, 3);
  if (decor) {
    box(37, 26, 63, 56, 8, '#91494d', dark, 4);
    box(43, 32, 51, 43, 3, '#454379', rim, 2);
    moon(67, 53, 17);
    star(82, 41, 5);
    oval(157, 78, 37, 8, '#66304499');
    trim(b, 145, 38, 8, 38);
    trim(b, 128, 70, 43, 11);
    b.path('M123 15h52l13 39h-78Z', grad(15, 54, '#f47c97', '#ffe6a3'), dark, 3);
    star(149, 34, 13, silk);
    glow(148, 40, 50, '#ffd56c66');
    posy(b, 193, 69, 1);
  } else {
    for (let j = 0; j < 3; j++)
      at(60 + j * 60, 73 - (j % 2) * 21, () => {
        oval(0, 3, 29, 9, '#392443', rim, 2);
        trim(b, -7, -22, 14, 22);
        bow(b, 0, -23, silks[j], 0.65);
      });
    posy(b, 27, 89, 0.88);
    posy(b, 212, 89, 0.88);
  }
}
// Keep the silvering behind the pony and the frame and highlights in front.
export function silvering({ oval, grad }) {
  oval(72, 89, 71, 88, grad(-1, 177, '#764da3', '#beddff', '#fff8d3', '#ffacca'));
}

export function mirror(b) {
  const { grad, oval, star, line, clip, path } = b;
  oval(103, 238, 99, 17, '#44204c70');
  for (const x of [32, 149]) {
    trim(b, x, 129, 23, 104);
    trim(b, x - 10, 214, 42, 24);
  }
  oval(103, 123, 88, 104, grad(18, 220, '#ffde7b', '#c16a47', '#863859'), dark, 5);
  oval(103, 123, 79, 96, null, '#fff0ad', 3);
  const glass = oval(103, 123, 71, 88);
  clip(glass, () => b.c.clearRect(0, 0, 206, 258));
  oval(103, 123, 71, 88, null, dark, 4);
  clip(glass, () => {
    path(
      'M30 110L99 21H119L27 146ZM22 170L137 26H146L23 188ZM58 219L193 47V69L87 214Z',
      '#fff8f960',
    );
    for (let i = 0; i < 35; i++)
      star(30 + b.rand() * 145, 43 + b.rand() * 140, b.rand() * 4 + 1, 'white');
  });
  line('M46 83Q53 62 71 54', silk, 4);
  for (const x of [17, 189]) {
    jewel(b, x, 131, 11);
    star(x, 130, 9);
  }
  bow(b, 103, 26, silks[0], 0.91);
  for (const x of [56, 149]) posy(b, x, 214, 1.07);
  jewel(b, 103, 217, 13);
}
