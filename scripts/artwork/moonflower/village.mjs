import { tree } from './grove.mjs';
import { frontages } from './sunhouses.mjs';
import { square } from './sunsquare.mjs';
import { avenues, plaza } from './sunpaths.mjs';
function hedge(b) {
  const { oval, rand, pick, grad, leaf, bloom } = b;
  oval(59, 52, 56, 13, '#2249386d');
  for (let i = 0; i < 6; i++) {
    const x = 20 + 16 * i,
      y = 28 + Math.abs(i - 2.5) * 5;
    oval(x, y, 18, 20, grad(y - 20, y + 21, '#abc749', '#59a15d', '#285758'), '#305448', 2.5);
    for (let j = -1; j <= 1; j++) leaf(x + j * 4, y, 15 + 8 * rand(), j * 0.66);
    bloom(x, y - 2, 5 + 4 * rand(), pick(['#ffe285', '#ff8da4', '#fff7cb']));
  }
}
function bed(b) {
  const { box, grad, ink, line, rand, oval, pick } = b;
  box(4, 8, 163, 93, 14, grad(8, 101, '#ffcf79', '#985347'), ink, 3);
  box(8, 11, 155, 77, 11, grad(8, 89, '#7b3e32', '#c9895a'), ink, 3);
  for (let j = 0; j < 55; j++)
    oval(19 + rand() * 132, 19 + rand() * 62, 2 + rand() * 3, 1.6, pick(['#853f3c', '#ffcf9789']));
  for (const x of [14, 156]) for (const y of [17, 88]) oval(x, y, 5, 5, '#ffcd66', ink, 2);
  line('M24 93H149', '#ffc872', 2);
}
function bench(b) {
  const { box, ink, grad, gold, oval, bloom, sprig, line } = b;
  oval(64, 99, 60, 14, '#255c4959');
  for (const x of [18, 94]) box(x, 60, 14, 42, 3, '#a96248', ink, 3);
  box(5, 53, 118, 24, 6, grad(53, 77, '#ffda88', '#ae5946'), ink, 3);
  line('M11 62H117', '#804339', 2);
  for (const x of [34, 91]) {
    box(x - 17, 32, 34, 23, 8, '#d66b4c', ink, 3);
    box(x - 21, 26, 42, 10, 4, gold, ink, 3);
    sprig(x, 28, 26);
    bloom(x, 14, 12, x === 34 ? '#fb8b99' : gold);
  }
}
function play(b, kind) {
  const { line, box, oval, ink, star, cream, gold, path } = b;
  function pipe(d, col, w) {
    line(d, ink, w + 5);
    line(d, col, w);
    line(d, '#fff0b487', w * 0.35);
  }
  oval(0, kind === 0 ? 29 : 48, kind === 0 ? 92 : 62, 14, '#5040624d');
  if (kind === 0) {
    path('M-24 29L-9 -2H8L23 29Z', '#3899a6', ink, 4);
    pipe('M-85 10L85 -11', gold, 14);
    for (const s of [-1, 1]) {
      const x = s * 57,
        y = s * -7;
      pipe(`M${x} ${y}v-19`, '#b96257', 6);
      oval(x, y - 20, 9, 6, '#ff96aa', ink, 2);
      box(72 * s - 14, -9 * s - 15, 28, 13, 6, '#e36873', ink, 2);
    }
    oval(0, 0, 12, 12, '#cc535c', ink, 3);
    star(0, 0, 9);
  }
  if (kind === 1) {
    for (const y of [-30, -6, 18]) pipe(`M-59 ${y}h31`, gold, 7);
    pipe('M-57 33V-54H-23V36', '#43c9ce', 10);
    pipe('M-25 -42C-3 -38 -6 45 51 40', '#be5f3c', 27);
    pipe('M-25 -44C-3 -40 -6 43 51 38', gold, 22);
    line('M-25 -46C-3 -42 -6 40 52 35', cream, 6);
    path('M-70 -50Q-43 -64 -38 -77Q-20 -54 1 -50Z', '#ef6276', ink, 4);
    star(-37, -59, 9);
  }
  if (kind === 2) {
    for (const x of [-24, 0, 24]) pipe(`M${x} 39V-37`, gold, 8);
    for (const y of [-15, 11, 34]) pipe(`M-44 ${y}H44`, '#5bc3c5', 7);
    pipe('M-50 39V-16Q-50 -43 -26 -43H26Q50 -43 50 -16V39', '#f998a7', 12);
    for (const x of [-50, 50]) oval(x, 39, 11, 7, gold, ink, 3);
    star(0, -43, 12);
  }
}
function gate(b) {
  const { box, grad, line, oval, ink, sprig, star, cream, bloom, gold } = b;
  box(23, 6, 44, 16, 6, gold, ink, 3);
  box(23, 81, 44, 22, 5, grad(81, 103, gold, '#a45036'), ink, 3);
  line('M36 23V78', cream, 3);
  for (const x of [14, 70]) {
    sprig(x, 100, 30);
    bloom(x, 92, 10);
  }
  oval(45, 50, 9, 11, cream, ink, 2);
  star(45, 50, 7, '#dd873c');
}
function rail(b) {
  const { box, grad, bark, line, oval, gold, cream, sprig, bloom } = b;
  box(-4, 26, 296, 20, 3, grad(26, 46, '#ffe2a2', '#d68b53', '#a4513c'), bark, 3);
  for (let x = 15; x < 288; x += 48) {
    line(`M${x} 38q5 -4 14 -2t21 -1`, '#8442387a', 1.5);
  }
  box(129, 11, 30, 49, 4, grad(11, 60, gold, '#9e493c'), bark, 3);
  box(124, 10, 40, 17, 5, grad(10, 27, cream, '#d57741'), bark, 3);
  oval(144, 38, 6, 6, gold, bark, 2);
  for (const x of [102, 119, 169, 182]) {
    sprig(x, 53, x === 119 || x === 169 ? 33 : 22);
    bloom(x, 46, 7, x < 130 ? '#ffe288' : '#ff97a0');
  }
}
function finial(b) {
  const { box, oval, grad, ink, gold, star, sprig, bloom } = b;
  box(36, 26, 36, 42, 6, grad(26, 68, '#ffcb77', '#a55143'), ink, 3);
  box(30, 20, 48, 16, 5, gold, ink, 3);
  oval(54, 17, 14, 15, grad(2, 32, '#ffffde', gold, '#dc7b44'), ink, 3);
  star(54, 17, 9);
  for (const x of [21, 33, 75, 87]) {
    sprig(x, 70, 32);
    bloom(x, 61, 9);
  }
}
function seat(b, bench) {
  const { oval, line, box, bark, gold, cream, grad, star } = b;
  const w = bench ? 78 : 37,
    wood = grad(-35, 35, '#ffc36b', '#c47143', '#a95441');
  oval(0, 37, w + 15, 17, '#4a314744');
  for (const x of [-w + 9, w - 9]) {
    box(x - 6, -30, 12, 77, 4, wood, bark, 3);
    oval(x, -34, 8, 7, gold, bark, 2);
  }
  for (const y of [-30, -12, 13])
    box(-w, y, w * 2, 16, 5, grad(y, y + 17, '#ffdf91', '#cc7043'), bark, 3);
  box(-w + 3, 1, 2 * w - 6, 18, 6, grad(0, 20, '#91e7cb', '#379495'), bark, 3);
  oval(0, -18, 12, 12, gold, bark, 2);
  star(0, -18, 9, cream);
  for (const x of [7 - w, w - 7]) line(`M${x} -2v15`, cream, 3);
}
function flags(b, n, dy, w) {
  const { line, path, oval, gold, bark, star } = b;
  const y = (t) => 10 + Math.max(-dy, 0) + dy * t + 22 * Math.sin(Math.PI * t);
  const x = (t) => 10 + (w - 20) * t;
  const string = Array.from(
    { length: 25 },
    (_, i) => `${(i ? 'L' : 'M') + x(i / 24)} ${y(i / 24)}`,
  ).join('');
  line(string, bark, 4);
  line(string, gold, 1.6);
  for (let j = 1; j <= n; j++) {
    const t = j / (n + 1),
      u = x(t),
      v = y(t);
    const fill = ['#f78288', '#ffbe4e', '#58c7d6', '#a5d34f', '#e396dc'][j % 5];
    b.at(
      u,
      v,
      () => {
        path('M-15 0H15L0 31Z', fill, bark, 2);
        line('M-11 3L0 25L11 3', '#fff7c477', 2);
        star(0, 10, 6);
      },
      Math.atan2(dy + 69 * Math.cos(Math.PI * t), w - 20),
    );
  }
  for (const t of [0, 1]) oval(x(t), y(t), 6, 6, gold, bark, 2);
}
export function plates(_p, _d, layout) {
  return [
    ['roads', layout.map.width / 2, layout.map.height / 2, (b) => avenues(b, layout)],
    [
      'clover',
      168,
      70,
      (b) => {
        for (const x of [23, 58, 101, 139]) {
          const y = 37 + b.rand() * 16;
          b.oval(x, y + 3, 20, 6, '#376a5559');
          for (const s of [-1, 0, 1]) b.leaf(x + s * 6, y, 17 + b.rand() * 9, s * 0.65);
          b.bloom(x, y - 15, 6 + b.rand() * 5, x === 101 ? '#fa9a98' : '#ffe37d');
        }
      },
    ],
    ['square', 638, 452, plaza],
    ['lime', 300, 312, tree],
    ['hedge', 120, 68, hedge],
    ['bed', 172, 108, bed],
    ['potting', 128, 116, bench],
    [
      'shoots',
      52,
      48,
      (b) => {
        b.oval(25, 39, 21, 6, '#58302699');
        b.sprig(26, 37, 33);
      },
    ],
    ['post', 90, 112, gate],
    ['rail', 288, 72, rail],
    ['finial', 108, 80, finial],
    ['seat', 112, 112, (b) => b.at(56, 56, () => seat(b, false))],
    ['bench', 196, 112, (b) => b.at(98, 56, () => seat(b, true))],
    ...layout.highStreetBunting.map(({ from, to, flagCount }, i) => {
      const end = ({ building, anchor }) => {
        const shop = layout.buildings[building],
          a = shop.roofAnchors[anchor];
        return [shop.x + a.x, shop.y + a.y];
      };
      const [x, y] = end(from),
        [u, v] = end(to),
        w = u - x + 20;
      return [`flags${i}`, w, Math.abs(v - y) + 74, (b) => flags(b, flagCount, v - y, w)];
    }),
    ['seesaw', 194, 102, (b) => b.at(97, 50, () => play(b, 0))],
    ['slide', 156, 160, (b) => b.at(78, 84, () => play(b, 1))],
    ['climber', 142, 128, (b) => b.at(71, 61, () => play(b, 2))],
    ['lantern', 140, 140, (b) => b.pendant(70, 70, 0.85)],
    ['evening', 134, 122, (b) => b.glow(67, 61, 66, '#ffd161cc', 0.9)],
    ...square(),
    ...frontages(),
  ];
}
