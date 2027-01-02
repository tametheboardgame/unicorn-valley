import { terrain } from './terrain.mjs';
import { oak, openDoor, tree } from './grove.mjs';
import { cottage, flowerbed } from './cottage.mjs';
function bridge(b) {
  const { grad, box, oval, line, moon, star, glow, rand, bark, gold } = b;
  oval(214, 134, 211, 76, '#17385c75');
  box(24, 16, 380, 170, 10, '#734049', bark, 6);
  for (let i = 0; i < 13; i++) {
    const x = 27 + i * 28.8;
    box(
      x,
      20,
      29,
      158,
      4,
      grad(22, 178, '#a95339', '#ed9852', i % 3 ? '#ffc176' : '#f9ad60', '#bc6038'),
      '#803e37',
      2.5,
    );
    line(`M${x + 4} 28v136`, '#ffe3a498', 2);
    for (let j = 0; j < 5; j++)
      line(`M${x + 6 + rand() * 16} ${30 + rand() * 92} q-5 9 0 30`, '#883c363d', 1.7);
    for (const y of [40, 159]) oval(x + 14, y, 3, 3, '#763b3c', '#ffcb75', 1.4);
  }
  for (const y of [52, 147]) line(`M24 ${y}h380`, '#ffdd9259', 4);
  oval(214, 100, 50, 42, '#8b4837', bark, 4);
  oval(214, 100, 44, 36, '#624565', gold, 3);
  moon(211, 100, 24);
  star(228, 89, 8);
  glow(219, 103, 36, '#f399454a');
}
function rail(b) {
  const { box, line, grad, oval, star, pendant, leaf, bloom, bark, gold } = b;
  for (let i = 0; i <= 6; i++) {
    const x = 44 + i * 56;
    box(x - 6, 59, 12, 42, 4, '#a95339', bark, 3);
    if (i < 6) {
      line(`M${x} 62q28 54 56 0`, bark, 8);
      line(`M${x} 61q28 54 56 0`, gold, 3);
    }
  }
  box(24, 91, 380, 15, 6, '#954732', bark, 3);
  box(17, 47, 394, 19, 9, grad(47, 66, '#ffdb85', '#c16a37', '#8b3f39'), bark, 4);
  for (const x of [44, 384]) {
    box(x - 14, 45, 28, 61, 6, grad(48, 111, '#e58040', '#8e4239'), bark, 4);
    box(x - 19, 40, 38, 14, 6, gold, bark, 3);
    pendant(x, 25, 0.76);
    star(x, 75, 9);
    for (let i = 0; i < 7; i++) {
      const a = x + (x === 44 ? 1 : -1) * i * 16,
        y = 99 + Math.sin(i * 0.73) * 13;
      leaf(a, y, 23, i % 2 ? 1.1 : -1.1);
      bloom(a, y, 8, i % 3 ? '#cc87e6' : '#ffaf96');
    }
  }
  for (const x of [156, 212, 268]) {
    oval(x, 56, 9, 10, '#723b54', gold, 2);
    star(x, 56, 8);
  }
}
function sign(b, w) {
  const { box, line, grad, oval, star, bloom, sprig, bark, gold } = b;
  oval(w / 2, 128, 48, 10, '#1d485663');
  box(w / 2 - 11, 44, 22, 85, 5, '#954b39', bark, 4);
  line(`M${w / 2 - 5} 77v46`, '#ffba62', 3);
  box(5, 11, w - 10, 63, 18, grad(12, 74, '#ffcf69', '#bf622c', '#6b353d'), bark, 5);
  box(11, 16, w - 22, 51, 14, grad(16, 70, '#a45755', '#50304a', '#33283f'), gold, 3);
  star(26, 42, 8);
  star(w - 26, 42, 8);
  sprig(w / 2 - 21, 128, 20);
  bloom(w / 2 - 17, 120, 9, '#eda6dc');
}
function gate(b) {
  const { box, grad, path, oval, moon, leaf, pendant, sprig, bloom, across, gold, bark } = b;
  oval(105, 240, 92, 20, '#19435961');
  for (let i = 0; i < 8; i++)
    box(
      32 + i * 18,
      98,
      17,
      136,
      8,
      across(33 + i * 18, 50 + i * 18, '#874542', '#c87740', '#98513e'),
      bark,
      3,
    );
  for (const y of [135, 204]) box(22, y, 162, 13, 5, '#eea562', bark, 4);
  for (const x of [31, 176]) {
    box(x - 13, 70, 26, 174, 9, '#935337', bark, 4);
    box(x - 17, 78, 34, 24, 5, gold, bark, 3);
    pendant(x, 57, 0.95);
    sprig(x, 239, 36);
  }
  path(
    'M10 97Q105 -26 199 97 L188 114Q105 27 25 114Z',
    grad(29, 110, '#88cd79', '#316962'),
    bark,
    5,
  );
  for (let i = 0; i <= 12; i++) {
    const x = 21 + i * 14,
      y = 89 - Math.sin((i / 12) * Math.PI) * 49;
    leaf(x, y, 25, i % 2 ? 0.9 : -1);
    bloom(x, y, 10, i % 2 ? '#ffa9c3' : '#a687e4');
  }
  box(84, 155, 42, 39, 9, '#683942', gold, 3);
  moon(106, 174, 14);
}
function garden(b, w, h) {
  const { box, grad, sprig, bloom, oval, grain, rand, at, bark } = b;
  box(6, 11, w - 12, h - 14, 29, '#2150475a');
  box(7, 7, w - 14, h - 17, 25, grad(8, h, '#ffce83', '#d66736', '#854038'), bark, 4);
  box(17, 17, w - 34, h - 39, 17, grad(25, h, '#643a42', '#a05f42', '#7a4243'), '#693442', 3);
  for (let i = 0; i < 3; i++) {
    const vert = w < h,
      x = vert ? w / 2 + (i - 1) * 43 : w / 2,
      y = vert ? h / 2 : h / 2 + (i - 1) * 55;
    at(
      x,
      y,
      () => {
        const d = (vert ? h : w) - 64;
        box(-d / 2, -11, d, 22, 11, grad(-11, 12, '#4c2930', '#6f382f', '#a15d39'), '#c67a4c', 2);
        if (w !== 304 || h !== 214)
          for (let j = -1.5; j <= 1.5; j++) {
            at(
              d * j * 0.245,
              0,
              () => {
                sprig(0, 6, 21 + rand() * 7);
                if (i === 1) bloom(0, -7, 8, '#ffe399');
              },
              vert ? -Math.PI / 2 : 0,
            );
          }
      },
      vert ? Math.PI / 2 : 0,
    );
  }
  grain(24, 24, w - 48, h - 54, 225, '#ffdb9161');
  for (const x of [20, w - 20])
    for (const y of [19, h - 21]) {
      oval(x, y, 13, 14, '#a85f3e', bark, 3);
      oval(x, y - 4, 12, 9, '#ffcd77', bark, 2);
      sprig(x, y + 6, 22);
      bloom(x, y - 6, 9, '#f097d4');
    }
  if (w === 304 && h === 214)
    for (const [x, y] of [
      [74, 117],
      [121, 62],
      [180, 62],
      [230, 117],
    ]) {
      sprig(x, y + 8, 24);
      bloom(x, y - 6, 14, '#dc99f1');
    }
}

export function plates() {
  return [
    ...keepsakes(),
    ['sunlight', 144, 144, (b) => b.glow(72, 72, 72, '#fff4ad55')],
    ['grass', 1792, 1152, terrain],
    ['oak', 620, 604, oak],
    ['cottage', 532, 456, cottage],
    ['tree', 300, 312, tree],
    ['bed', 176, 96, flowerbed],
    ['deck', 428, 212, bridge],
    ['rail', 428, 132, rail],
    ['gate', 210, 264, gate],
    ['sign', 236, 142, sign],
    ['door', 168, 192, openDoor],
    ['garden:main', 304, 214, garden],
    ['garden:upper', 304, 216, garden],
    ['garden:stream-bank', 184, 500, garden],
    [
      'bells',
      130,
      140,
      (b) => {
        b.sprig(65, 129, 72);
        for (const [x, y, r] of [
          [40, 69, 24],
          [92, 75, 23],
          [64, 41, 32],
        ]) {
          b.line(`M65 121L${x} ${y}`, '#296055', 6);
          b.bloom(x, y, r, '#d57cf8');
          b.star(x, y, 11);
        }
      },
    ],
    [
      'reeds',
      164,
      130,
      (b) => {
        for (let i = 0; i < 10; i++) {
          const x = 24 + i * 12;
          b.leaf(x, 116, 45 + b.rand() * 40, b.rand() - 0.5);
          if (i % 3 === 1) {
            const y = 23 + b.rand() * 33;
            b.line(`M${x} 117V${y}`, '#497944', 4);
            b.box(x - 5, y - 14, 10, 25, 5, '#b65e41', b.bark, 3);
          }
        }
        b.bloom(73, 103, 12, '#e994b3');
      },
    ],
  ];
}

function keepsakes() {
  return [
    [
      'sparkle',
      36,
      36,
      (b) => {
        b.glow(18, 18, 18, '#ffda60');
        b.star(18, 18, 15);
      },
    ],
    [
      'butterfly',
      36,
      36,
      (b) => {
        for (const side of [-1, 1])
          b.at(
            18,
            18,
            () => {
              b.path(
                'M0 0Q19 -26 16 -6Q15 4 6 2Q16 14 6 13Q-2 12 0 0Z',
                b.grad(-14, 12, '#ffff93', '#ee9ad2', '#9a73f2'),
                b.ink,
                2,
              );
              b.oval(11, -6, 2, 2, b.cream);
              b.line('M0 1L4 -10', b.ink, 2);
            },
            0,
            side,
            1,
          );
        b.oval(18, 19, 2, 7, b.ink);
      },
    ],
    [
      'ribbon',
      36,
      36,
      (b) => {
        b.path(
          'M18 14L10 33L5 28L12 16Q-3 23 3 6Q8 1 18 11Q33 -1 33 8Q36 20 24 17L31 29L23 32Z',
          b.grad(4, 33, '#ffef81', '#f65a78', '#bc4765'),
          b.ink,
          2,
        );
        b.oval(18, 14, 5, 5, b.gold, b.ink, 2);
      },
    ],
    [
      'medal',
      36,
      36,
      (b) => {
        b.path('M13 20L3 3H12L18 11L24 3H33L23 20Z', '#9e88ff', b.ink, 2);
        b.oval(18, 22, 12, 12, b.gold, b.ink, 2);
        b.star(18, 22, 11);
      },
    ],
    [
      'prism',
      36,
      36,
      (b) => {
        b.path(
          'M2 12L10 3H25L34 12L18 33Z',
          b.grad(3, 33, '#befeff', '#2cb4dc', '#945dda'),
          b.ink,
          2,
        );
        b.line('M3 12H33M10 12L18 31L25 12L18 4L10 12', b.cream, 2);
      },
    ],
    [
      'gear',
      36,
      36,
      (b) => {
        for (let i = 0; i < 8; i++)
          b.at(18, 18, () => b.box(-4, -17, 8, 8, 2, b.gold, b.bark, 2), (i * b.tau) / 8);
        b.oval(18, 18, 12, 12, b.gold, b.ink, 2);
        b.oval(18, 18, 5, 5, '#5e5079', b.ink, 2);
      },
    ],
    [
      'star-jar',
      36,
      36,
      (b) => {
        b.box(5, 9, 26, 25, 9, b.grad(9, 32, '#9bfffb', b.gold), b.ink, 2);
        b.box(7, 3, 22, 7, 3, '#f79b51', b.ink, 2);
        b.star(18, 21, 12);
      },
    ],
  ];
}
