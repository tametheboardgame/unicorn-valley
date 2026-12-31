// The same sun wheel appears in the paving, basin, lamps and sundial.
function wheel(b, x, y, s) {
  const { at, oval, gold, star, tau, path, grad, cream } = b;
  at(
    x,
    y,
    () => {
      for (let j = 0; j < 12; j++)
        at(0, 0, () => path('M-5 -16L0 -30L5 -16Z', gold, '#97512c', 1.5), (j * tau) / 12);
      oval(0, 0, 18, 18, grad(-20, 19, cream, gold, '#e97832'), '#994a30', 2);
      oval(0, 0, 14, 14, null, cream, 1.5);
      star(-6, -6, 9);
    },
    0,
    s,
  );
}
function basin(b, open) {
  const { at, oval, box, ink, line, star, tau, path, grad, cream, rand, glow, across } = b;
  const stone = grad(-46, 85, '#fff9cb', '#d5915a', '#bd5c4a', '#ffce89');
  oval(0, 29, 126, 83, '#45304053');
  oval(0, 17, 116, 85, stone, ink, 5);
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.235,
      x = 110 * Math.sin(a),
      y = 81 * Math.cos(a);
    line(`M${x} ${y - 3}v19`, '#824044', 2);
    oval(x, y + 9, 5, 5, '#ffd778', '#954e39', 1);
  }
  oval(0, -1, 117, 84, grad(-79, 80, cream, '#e2a16c', '#ffeab2'), ink, 4);
  oval(0, -1, 111, 78, null, '#bf784b', 2);
  oval(0, -1, 101, 70, grad(-60, 57, '#29658d', '#25bdcf', '#8ef3df', '#42b6bd'), '#593651', 4);
  for (let i = 0; i < 33; i++) {
    const a = rand() * tau,
      r = rand() * 80;
    oval(
      Math.sin(a) * r,
      Math.cos(a) * r * 0.65,
      rand() * 10 + 2,
      rand() + 0.7,
      i % 2 ? '#f1ffffaa' : '#0679a36f',
    );
  }
  for (const s of [-1, 1]) {
    oval(s * 66, 12, 26, 11, null, '#effffdbf', 2);
    oval(s * 66, 12, 17, 7, null, '#faf9d6', 2);
  }
  oval(0, 17, 45, 23, stone, ink, 3);
  box(-23, -55, 46, 72, 14, across(-23, 23, '#b46d63', '#ffffbf', '#e5995a', '#974649'), ink, 3);
  wheel(b, 0, -7, 0.64);
  path(
    'M-67 -67Q-56 -22 0 -22Q56 -22 67 -67Z',
    grad(-60, -20, '#cb7f56', '#ffdc8c', '#b96041'),
    ink,
    4,
  );
  oval(0, -66, 67, 28, cream, ink, 4);
  oval(0, -65, 58, 21, grad(-83, -42, '#085c90', '#45dfe2', '#f5ffff'), '#a05c35', 2);
  wheel(b, 0, -85, 1.1);
  if (open) {
    glow(0, -89, 74, '#fff2a991');
    for (const s of [-1, 1])
      at(
        0,
        0,
        () => {
          for (let j = 0; j < 3; j++) {
            const d = `M${42 + j * 5} -56Q${59 + j * 10} -59 ${56 + j * 9} 11`;
            line(d, '#1e94b7', 9);
            line(d, '#73f8f5', 6);
            line(d, 'white', 2);
          }
          line('M12 -101Q58 -164 51 -66', '#45dde9', 6);
          line('M12 -102Q58 -165 51 -67', '#fdffdf', 2);
          for (let j = 0; j < 16; j++)
            oval(68 + rand() * 32, 14 - rand() * 54, 1 + rand() * 2, 3, '#c7ffff');
          star(58, -116, 12);
          star(82, -30, 9);
        },
        0,
        s,
        1,
      );
  } else {
    line('M-14 -63L-21 -48L-16 -45L-30 -33M-21 -48L-39 -50', '#793c42', 3);
    line('M68 51L76 60L73 65L81 78', '#884040', 3);
  }
  star(-75, 28, 9);
  star(34, -49, 7);
}
function head(b) {
  const { oval, ink, gold, box, grad, across, star, glow } = b;
  oval(0, 31, 34, 13, '#3940354e');
  box(-18, 11, 36, 23, 6, grad(11, 34, '#f4bc79', '#934f42'), ink, 3);
  box(-13, -20, 26, 45, 5, across(-13, 13, '#bf7346', '#ffe09b', '#a05542'), ink, 3);
  box(-20, -20, 40, 10, 4, gold, ink, 3);
  oval(0, -34, 19, 20, grad(-52, -15, '#ffe76f', '#fffeba', '#ff9436'), ink, 3);
  glow(0, -34, 40, '#ffd769ac');
  star(0, -34, 13, 'white');
}
function posts(b) {
  const { box, grad, bark, bloom, across, sprig } = b;
  for (const s of [-1, 1]) {
    const x = 118 * s;
    box(x - 9, -6, 18, 87, 3, across(x - 9, x + 9, '#bd7241', '#ffbf71', '#834041'), bark, 3);
    box(x - 15, 65, 30, 16, 6, grad(65, 82, '#ffd876', '#a05738'), bark, 2);
    sprig(x + 10 * s, 80, 30);
    bloom(x + s * 10, 71, 9);
  }
}
function rim(b, w) {
  const { box, ink, line, cream, gold, oval, grad, leaf, bloom } = b;
  const a = w / 2;
  box(-a, -29, w, 58, 16, null, ink, 10);
  box(-a, -29, w, 58, 16, null, grad(-30, 30, cream, gold, '#ad5d3b', gold), 6);
  line(`M${-a + 24} -23H${a - 24}`, cream, 2);
  for (const s of [-1, 1]) {
    const x = (a - 10) * s;
    leaf(x, 5, 36, s * 0.6);
    leaf(x, 6, 25, s * 1.35);
    bloom(x, 6, 13);
    oval(x, -14, 4, 4, gold, ink, 1);
  }
}
function sundial(b) {
  const { box, oval, ink, grad, across, cream, gold, path, line, at, tau, star } = b;
  oval(4, 45, 78, 31, '#37454354');
  oval(0, 37, 61, 28, grad(9, 64, '#ffe6b3', '#ba7552'), ink, 4);
  box(-24, -23, 48, 62, 7, across(-24, 24, '#c78362', '#ffedbb', '#c3724f'), ink, 4);
  wheel(b, 0, 24, 0.48);
  oval(0, -15, 66, 35, '#a25c48', ink, 4);
  oval(0, -24, 66, 35, grad(-57, 10, cream, gold, '#d18148'), ink, 3);
  oval(0, -24, 54, 27, null, '#b0673b', 2);
  for (let i = 0; i < 24; i++)
    at(
      0,
      -24,
      () => at(0, 0, () => line('M0 -50V-40', ink, i % 6 ? 2 : 4), (i * tau) / 24),
      0,
      1,
      0.5,
    );
  path('M-10 -24L44 -9L11 -24Z', '#6c3d4863');
  path('M-14 -24L-4 -82L15 -24Z', '#795055', ink, 3);
  path('M-14 -24L-4 -82L-2 -24Z', gold);
  star(-4, -78, 9);
}
function notice(b) {
  const { box, oval, ink, grad, across, gold, line, path, sprig, bloom } = b;
  oval(0, 85, 93, 18, '#43554055');
  for (const s of [-1, 1]) {
    const x = 53 * s;
    box(x - 9, 24, 18, 63, 4, across(x - 9, x + 9, '#824345', '#ffb16f', '#935642'), ink, 3);
    sprig(x, 90, 34);
    bloom(x + s * 9, 78, 11);
  }
  box(-70, -47, 140, 94, 9, grad(-47, 47, '#f6b765', '#964839'), ink, 4);
  box(-59, -37, 118, 71, 4, grad(-37, 34, '#d89049', '#ffe3a1'), ink, 3);
  path(
    'M-85 -42Q-42 -50 0 -79Q38 -52 85 -42L74 -29Q-10 -38 -74 -29Z',
    grad(-79, -28, '#ffad68', '#cc5351', '#7a3644'),
    ink,
    4,
  );
  line('M-72 -37Q-11 -44 73 -37', gold, 3);
  wheel(b, 0, -57, 0.66);
}
export function square() {
  const mid = (key, w, h, draw, y = 0) => [key, w, h, (b) => b.at(w / 2, h / 2 + y, () => draw(b))];
  return [
    mid('fountain', 268, 272, (b) => basin(b, false), 24),
    mid('flow', 268, 272, (b) => basin(b, true), 24),
    mid('lamp', 84, 118, head, 11),
    mid(
      'waymark',
      344,
      144,
      (b) => {
        posts(b);
        rim(b, 300);
      },
      -22,
    ),
    mid('garden-rim', 334, 98, (b) => rim(b, 286)),
    mid('fascia', 326, 96, (b) => rim(b, 276)),
    mid('dial', 166, 170, sundial, 5),
    mid('board', 198, 210, notice, -5),
    mid('fish', 42, 32, (b) => {
      b.path('M5 0L19 -12V12Z', b.gold, b.ink);
      b.oval(-4, 0, 13, 9, b.grad(-9, 8, b.cream, '#ff956d'), b.ink);
      b.oval(-10, -2, 2, 2, b.ink);
      b.star(2, -4, 6);
    }),
    mid('glint', 38, 38, (b) => {
      b.glow(0, 0, 18, '#ffbd57dd');
      b.star(0, 0, 17);
    }),
  ];
}
