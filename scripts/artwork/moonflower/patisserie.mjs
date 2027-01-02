import { trim, jewel, posy, dark, rim, silk, roping, tea } from './joinery.mjs';

const icing = ['#fd6687', '#b277e1', '#66d5d2', '#ffb345', '#d867a5', '#7bbceb'];
const cherry = '#972340';
export function bun(b, n, x, y, s = 1) {
  const { at, grad, oval, line, path, star } = b;
  at(
    x,
    y,
    () => {
      oval(0, 1, 24, 6, '#45183f49');
      path('M-19 -23L-13 0Q0 6 13 0L19 -23Z', grad(-24, 1, rim, icing[n], cherry), dark, 2.8);
      for (let i = -2; i <= 2; i++) line(`M${i * 6} -15l${-i} 14`, `${silk}b4`, 2.4);
      path(
        'M-20 -16Q-25 -23 -17 -27Q-17 -34 -9 -36Q0 -38 -5 -49Q10 -48 11 -37Q18 -35 18 -28Q25 -26 21 -17Q14 -8 7 -16Q1 -7 -6 -15Q-14 -8 -20 -16Z',
        grad(-46, -11, silk, icing[n], icing[n]),
        dark,
        2.6,
      );
      line('M-17 -27Q-8 -24 5 -31M-11 -35Q-6 -32 3 -36', silk, 3);
      oval(6, -44, 6, 6, '#e72f50', dark, 2);
      star(5, -46, 3, 'white');
      star(-4, -22, 6);
    },
    0,
    s,
  );
}
export function loaf(b, x, y, r = 0, s = 1) {
  const { at, oval, path, grad, line } = b;
  at(
    x,
    y,
    () => {
      oval(0, 1, 33, 5, '#431c3e55');
      path(
        'M-32 -2C-54 -35 37 -57 35 -13Q35 -4 27 0Q-5 6 -32 -2Z',
        grad(-34, 1, '#ffe797', '#f6a546', '#a6472e'),
        dark,
        2.8,
      );
      for (let j = 0; j < 3; j++) {
        const xx = -19 + 15 * j;
        path(
          `M${xx} ${-27 - Math.sin(j * 1.3) * 6}q13 6 10 19q-4 -10 -10 -13Z`,
          silk,
          '#b56932',
          1.4,
        );
      }
      line('M-28 -6Q-4 -2 15 -6', '#ffd478', 2);
    },
    r,
    s,
  );
}
export function ring(b, n, x, y, s = 1) {
  const { at, oval, grad, line, star, pick, rand } = b;
  at(
    x,
    y,
    () => {
      oval(0, 3, 23, 23, grad(-19, 25, rim, '#b05532'), dark, 3);
      oval(0, -2, 22, 21, grad(-22, 18, silk, icing[n], icing[n]), dark, 2);
      oval(0, -1, 8, 8, '#842e37', dark, 2);
      oval(0, 1, 6, 5, '#ffc875');
      for (let j = 0; j < 12; j++)
        at(
          0,
          -2,
          () => line('M-1 15l4 -1', pick([silk, '#ff6893', '#fff589', '#80ecf1']), 2.6),
          (j * b.tau) / 12 + rand() * 0.1,
        );
      star(-10, -13, 5, 'white');
    },
    0,
    s,
  );
}

// Raised canopy and glass are separate from the cabinet to keep the lettering on the joinery.
export function cabinet(b, purple = false) {
  const { box, grad, line, oval, at, path } = b;
  const colour = purple ? '#793e86' : '#aa4052';
  oval(211, 99, 207, 23, '#54203855');
  for (const x of [38, 368]) trim(b, x, 84, 19, 23);
  box(16, 19, 388, 76, 16, grad(24, 95, '#52213a', colour, '#7d3650'), dark, 4);
  for (let j = 0; j < 6; j++) {
    const x = 32 + j * 60;
    box(x, 34, 55, 48, 6, grad(31, 83, colour, purple ? '#b068ae' : '#df7666'), dark, 2);
    line(`M${x + 7} 76v-33h40`, rim, 2);
  }
  for (const x of [60, 360])
    at(x, 57, () => {
      path('M-22 0Q-12 -15 0 -14Q17 -16 23 0Q10 16 0 13Q-16 16 -22 0Z', silk, dark, 2);
      jewel(b, 0, 0, 10);
    });
  trim(b, 13, 82, 394, 13);
  trim(b, 9, 5, 402, 24);
  box(100, 37, 220, 43, 17, grad(37, 80, '#713848', '#42213c'), rim, 3);
  for (const x of [109, 311]) jewel(b, x, 59, 4);
}
export function pastryCase(b, bread) {
  const { grad, box, at, line, path, oval, glow } = b;
  const sea = bread ? '#327c76' : '#bc405b';
  box(22, 26, 376, 148, 16, grad(26, 176, '#71394c', '#edbc80', '#f19f63'), dark, 4);
  for (let j = 0; j < 2; j++) {
    const y = 111 + j * 52;
    for (let n = 0; n < 6; n++) {
      const x = 66 + 58 * n;
      oval(x, y - 4, 30, 9, silk, dark, 2);
      if (bread) loaf(b, x, y - 8, j === 1 ? -0.18 : 0.05, j === 1 ? 0.75 : 0.68);
      else if (j === 0) bun(b, n, x, y - 8, 0.85);
      else ring(b, 5 - n, x, y - 27, 0.78);
    }
    trim(b, 20, y, 380, 11);
  }
  box(32, 52, 356, 114, 5, grad(53, 170, '#ffe5bf2b', '#83dbed28', '#f4f6ce4d'), silk, 3);
  for (const x of [71, 196, 304])
    path(`M${x} 161l47 -108h24l-47 108Zm34 0l47 -108h7l-47 108Z`, '#fff9ed55');
  for (const x of [22, 200, 384]) {
    box(x, 20, 14, 160, 7, grad(20, 177, rim, '#b35439', rim), dark, 3);
    line(`M${x + 4} 27v143`, silk, 2);
  }
  for (let n = 0; n < 11; n++)
    at(12 + n * 36, 0, () => {
      const c = n % 2 ? silk : sea;
      path(
        'M0 36L6 12H33L36 36V44Q18 70 0 44Z',
        grad(11, 60, c, n % 2 ? '#fff2c4' : sea, n % 2 ? '#e7a570' : '#69283d'),
        dark,
        2.4,
      );
      line('M3 38H33', rim, 2);
    });
  trim(b, 15, 6, 390, 12);
  for (const x of [28, 390]) {
    glow(x, 67, 42, '#ffc35a87');
    jewel(b, x, 65, 9);
  }
}
function littleTable(b) {
  const { oval, grad, box, line } = b;
  oval(90, 173, 86, 15, '#41213760');
  trim(b, 46, 153, 88, 24);
  trim(b, 70, 122, 40, 46);
  oval(90, 140, 72, 20, '#813549', dark, 4);
  oval(90, 131, 73, 20, grad(112, 148, '#fff3d7', '#eb9c7b'), dark, 3);
  oval(90, 130, 63, 15, null, rim, 3);
  box(28, 138, 124, 29, 11, grad(134, 170, '#cd7e60', '#7b3155'), dark, 2);
  line('M31 142h117', rim, 2);
}
export function carousel(b) {
  const { oval, grad, at } = b;
  littleTable(b);
  trim(b, 84, 32, 12, 96);
  for (const [i, w] of [31, 46, 61].entries()) {
    const y = 51 + i * 38;
    oval(90, y + 6, w, 11, '#ae6746', dark, 3);
    oval(90, y, w, 11, grad(y - 10, y + 11, silk, rim), dark, 2);
    for (let n = 0; n <= i; n++) bun(b, (2 * i + n) % 6, 90 + (n - i / 2) * 35, y - 3, 0.78);
  }
  at(90, 10, () => b.star(0, 0, 8));
}
export function wheel(b) {
  const { oval, at, line, star } = b;
  littleTable(b);
  oval(90, 70, 58, 58, '#5c9ba7', dark, 4);
  oval(90, 70, 51, 51, '#345e77', rim, 3);
  for (let j = 0; j < 8; j++)
    at(
      90,
      70,
      () => {
        line('M0 0V43', rim, 4);
        ring(b, j % 6, 0, 44, 0.73);
      },
      (j * b.tau) / 8,
    );
  jewel(b, 90, 70, 16);
  star(90, 70, 11);
}
export function plaque(b) {
  b.box(4, 5, 150, 32, 15, b.grad(4, 37, '#a24958', '#692947'), dark, 3);
  b.box(7, 8, 144, 25, 12, null, rim, 2);
  for (const x of [16, 142]) b.star(x, 21, 6);
}
export function cakeTable(b) {
  const { oval, grad } = b;
  oval(166, 100, 133, 26, '#40213c55');
  for (const x of [69, 228]) trim(b, x, 56, 30, 49);
  oval(166, 63, 144, 46, grad(25, 106, '#a04552', '#803353'), dark, 4);
  oval(166, 50, 146, 44, grad(7, 91, silk, '#f5b991'), dark, 4);
  oval(166, 51, 132, 36, null, '#bb664d', 3);
  roping(b, 49, 81, 234, 18, 6);
  for (const x of [39, 294]) posy(b, x, 70, 1.1);
}
export function cake(b) {
  const { at, grad, oval, path, box, star } = b;
  oval(129, 197, 111, 23, '#75284666');
  oval(129, 191, 107, 22, silk, '#783746', 3);
  for (let j = 0; j < 3; j++) {
    const w = 89 - j * 21,
      y = 187 - j * 49;
    at(
      129,
      y,
      () => {
        path(
          `M-${w} -47h${2 * w}v45q-${w} 26 -${2 * w} 0Z`,
          grad(-51, 7, '#e77849', '#ffda77', '#c65f34'),
          dark,
          3,
        );
        path(`M-${w} -24q${w} 26 ${2 * w} 0v8q-${w} 26 -${2 * w} 0Z`, '#a33251', dark, 1.5);
        box(-w - 1, -54, w * 2 + 2, 20, 9, icing[j], dark, 2.3);
        for (let i = 0; i < 7; i++)
          oval(((i - 3) * w) / 3.5, -36, 12 - j * 2, 10 + (i % 2) * 7, icing[j]);
        oval(0, -49, w + 3, 14, grad(-63, -34, silk, icing[j]), dark, 2.5);
        for (let i = -2; i <= 2; i++) star(i * w * 0.38, -43, 5);
        for (const s of [-1, 1]) {
          const x = s * w * 0.84;
          b.leaf(x, -57, 19, s);
          oval(x, -57, 9, 11, '#ec455f', dark, 2);
          oval(x - 3, -61, 3, 2, silk);
        }
      },
      (j - 1) * 0.045,
    );
  }
  b.glow(129, 25, 34, '#fff07188');
  jewel(b, 129, 25, 19);
  star(129, 25, 14);
}
export function dome(b) {
  const { path, line, star } = b;
  path(
    'M15 223V137A119 113 0 0 1 253 137V223Q134 267 15 223Z',
    b.across(15, 252, '#a6ffff88', '#fffbea0a', '#fdffff08', '#8cfff86a'),
    '#276172',
    4,
  );
  line('M21 216V135Q25 59 102 36 M246 171V140Q247 91 218 69', '#fffef6', 5);
  line('M41 149Q37 98 74 74', '#fff9efa0', 13);
  line('M16 223Q134 267 252 223', rim, 7);
  jewel(b, 134, 20, 15);
  star(37, 103, 16, 'white');
  star(247, 202, 10);
}
export function recipes(b) {
  const { box, grad, line } = b;
  box(13, 15, 101, 186, 14, grad(9, 193, '#793c46', '#5b2541'), dark, 4);
  for (const y of [79, 163]) {
    for (let j = 0; j < 4; j++) {
      const x = 23 + 20 * j;
      box(x, y - 44 - (j % 3) * 8, 17, 58, 3, icing[j], dark, 2);
      line(`M${x} ${y - 25}h17m-17 18h17`, rim, 3);
    }
    trim(b, 7, y, 114, 17);
  }
  b.path('M41 101L101 94L108 161L44 168Z', silk, dark, 2);
  loaf(b, 74, 127, -0.14, 0.56);
  line('M57 140l34 -4m-33 12l22 -3', '#994354', 3);
  trim(b, 6, 4, 116, 20);
  posy(b, 55, 23, 0.92);
}
export function cafe(b) {
  b.oval(111, 136, 104, 26, '#55244666');
  b.at(7, 5, () => tea(b, '#863c48', '#e29557'), 0, 0.88);
  bun(b, 0, 94, 105, 0.62);
}
export function stool(b) {
  b.oval(34, 55, 31, 10, '#5e2b4b59');
  for (const x of [15, 43]) trim(b, x, 23, 10, 31);
  b.oval(34, 27, 29, 18, '#bb7451', dark, 3);
  b.oval(34, 20, 29, 17, b.grad(3, 35, '#ffde99', '#be455d'), dark, 3);
  b.oval(34, 20, 22, 12, null, silk, 1.6);
}
