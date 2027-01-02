// The two shops share Sunbeam's gilded joinery, but have quite different light and materials.
import { trim, posy, roping, jewel, dark, rim, silk } from './joinery.mjs';

function windowSeat(b, x, bake) {
  const { at, grad, line, path, oval, clip, glow, bloom, leaf, star } = b;
  at(x, 311, () => {
    const arch = 'M-92 0V-92A92 92 0 0 1 92 -92V0Z';
    path(arch, null, dark, 24);
    path(arch, null, rim, 16);
    const p = path(
      arch,
      grad(-187, 0, bake ? '#64cddd' : '#6867bc', bake ? '#ffefbb' : '#ffcdce', '#ffedb7'),
      dark,
      5,
    );
    clip(p, () => {
      glow(-24, -70, 115, '#fffcd488');
      for (let j = 0; j < 11; j++) {
        const xx = j * 20 - 100,
          yy = -36 + Math.sin(j * 0.6) * 15;
        oval(xx, yy, 32, 27, grad(yy - 28, yy + 12, '#ffec93', '#83bf85', '#268595'));
      }
      for (const side of [-1, 1]) {
        path(`M${side * 45 - 28} -28v-41h56v41`, silk);
        path(`M${side * 45 - 40} -65l40 -32 40 32Z`, side === 1 ? '#a06494' : '#d07463', dark, 2);
      }
      for (let i = 0; i < 15; i++)
        star(b.rand() * 180 - 90, -40 - b.rand() * 126, b.rand() * 4 + 2, silk);
      path('M-100 -2L45 -193H75L-60 0ZM-33 0L101 -180V-159L-18 0Z', '#fff9e455');
    });
    for (const d of ['M0 0V-182M-91 -93H91', 'M0 -93L-62 -158M0 -93L62 -158']) {
      line(d, dark, 8);
      line(d, rim, 3);
    }
    star(0, -93, 21);
    trim(b, -111, -8, 222, 19);
    for (const side of [-1, 1])
      at(
        0,
        0,
        () => {
          const tone = bake ? '#c9445b' : '#713993';
          path(
            'M-110 -188Q-36 -223 0 -192Q-14 -151 -79 -102Q-53 -42 -68 0L-109 0Z',
            grad(-190, 0, tone, bake ? '#ffa08c' : '#db88d3', tone),
            dark,
            4,
          );
          line(
            'M-87 -171Q-92 -119 -79 -102Q-85 -68 -86 -15M-46 -181Q-60 -138 -79 -102',
            `${silk}6b`,
            5,
          );
          line('M-109 -109L-78 -100 M-109 -102L-79 -93', rim, 4);
          jewel(b, -79, -98, 8);
          for (let n = 0; n < 5; n++) leaf(-91 + n * 6, 0, 19 + n * 3, (n - 2) * 0.75);
          bloom(-92, -9, 14);
          bloom(-69, -10, 10, '#ffb562');
        },
        0,
        side,
        1,
      );
    roping(b, -111, -183, 222, 25);
    jewel(b, 0, -184, 15);
  });
}

function oven(b) {
  const { box, path, oval, grad, line, glow, star, at } = b;
  box(594, 79, 312, 264, 24, grad(84, 346, '#72354a', '#d68564', '#a04c46'), dark, 5);
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 5; i++)
      box(
        601 + i * 60,
        102 + j * 38,
        57,
        35,
        7,
        b.pick(['#cd7655', '#b95d4b', '#ea9565']),
        '#8e4645',
        2,
      );
  const door = 'M637 325V258A113 100 0 0 1 863 258V325Z';
  path(door, null, dark, 35);
  path(door, null, '#f4c378', 26);
  path(door, grad(170, 326, '#352139', '#772732', '#fc6238', '#ffb42f'), dark, 6);
  for (let j = 0; j < 9; j++)
    at(750, 257, () => line('M0 -106V-119', dark, 4), (j - 4) * 0.34, 1.12, 1);
  trim(b, 603, 313, 294, 25);
  glow(750, 294, 175, '#ffad4c60', 0.7);
  oval(750, 141, 38, 35, '#87334c', dark, 5);
  for (let i = 0; i < 12; i++) at(750, 140, () => star(0, 27, 8, rim), (i * b.tau) / 12);
  jewel(b, 750, 140, 18);
}

// Paint just the opening above the sill. Integer wave counts keep the
// last frame flowing into the first, including each rising ember.
export function hearth(b, phase) {
  const { at, path, grad, oval, glow, tau } = b;
  const t = phase * tau;
  const wave = Math.sin;
  for (let row = 0; row < 2; row++) {
    const count = row ? 7 : 8;
    for (let i = 0; i < count; i++) {
      const x = (row ? 21 : 12) + i * 17;
      const clock = t + i * 1.9 + row;
      const height = (row ? 33 : 56) + 10 * wave(clock * 2) + 6 * wave(clock * 3 + i);
      const tip = 6 * wave(clock * 2 + 0.7) + 3 * wave(clock * 3);
      const curl = 5 * wave(clock * 2 - 1);
      at(
        x,
        88,
        () => {
          path(
            `M-11 0 C-17 -22 ${curl + 2} -28 ${tip} -60 C${tip + 17} -37 2 -30 10 -20 Q16 -9 10 0Z`,
            row
              ? grad(-60, 0, '#ffbe39', '#fff28a', '#fffad3')
              : grad(-60, 0, '#ff5227', '#ff9c21', '#ffe470'),
          );
          if (row) path(`M-7 0 Q-9 -13 ${curl} -37 Q1 -20 9 0Z`, '#fffadb');
        },
        0,
        1,
        height / 60,
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const rise = (phase + i / 6) % 1;
    const x = 23 + i * 19 + 5 * wave(t + i);
    const y = 61 - rise * (i === 0 || i === 5 ? 40 : 54);
    const size = Math.sin(rise * Math.PI);
    glow(x, y, 7 * size + 0.1, '#ffb629bb');
    oval(x, y, size * 1.35, size * 2.4, '#fff3a4', null, 0, wave(t + i) * 0.42);
  }
}

function floor(b, bake) {
  const { box, at, clip, path, oval, star, grad, line, grain, glow } = b;
  const p = box(80, 328, 1340, 692, 0, bake ? '#cf896b' : '#784362');
  clip(p, () => {
    for (let j = 0; j < 12; j++)
      for (let i = -1; i < 13; i++) {
        const x = 81 + i * 116 + (bake ? 0 : (j % 2) * 58),
          y = 331 + j * 63;
        const t = bake
          ? (i + j) % 2
            ? '#f7cc9e'
            : '#fce1b6'
          : b.pick(['#ad6490', '#bb749a', '#aa6590', '#b97197']);
        box(x, y, 114, 61, 5, t);
        line(`M${x + 5} ${y + 56}v-52h101`, '#ffefbd61', 2.5);
        if (bake) path(`M${x} ${y - 7}l11 7 -11 7 -11 -7Z`, '#9c5351', silk, 1);
        else
          for (let k = 0; k < 3; k++)
            oval(x + 53, y + 14 + b.rand() * 37, 10 + b.rand() * 34, 2, null, '#6025532e', 1.4);
      }
    grain(80, 357, 1340, 675, 3300, '#55284e22');
    for (const i of [-1, 1]) {
      const x = 750 + i * 370;
      path(`M${x - 67} 356h141l-138 493h-220Z`, '#fff9bb26');
      glow(x, 480, 351, '#fff9a83c');
    }
    box(84, 349, 1332, 650, 0, grad(349, 506, '#4d2a46ab', '#47274000'));
    for (const i of [0, 1])
      box(
        124 + i * 7,
        390 + i * 7,
        1252 - i * 14,
        579 - i * 14,
        24,
        null,
        bake ? '#cc865b' : '#e69e8e',
        3,
      );
    if (bake) {
      for (const side of [-1, 1]) {
        box(750 + side * 340 - 199, 405, 398, 131, 44, '#794d4e52');
        oval(750 + side * 330, 703, 113, 56, '#c9795d50', '#fff7cc', 4);
        oval(750 + side * 330, 703, 105, 50, null, '#a7564d', 2);
      }
      for (let j = 0; j < 40; j++)
        oval(
          750 + 197 * Math.cos((j * b.tau) / 40),
          715 + 109 * Math.sin((j * b.tau) / 40),
          19,
          13,
          '#fff7d8ce',
          '#97505796',
          2,
        );
      oval(750, 715, 200, 113, grad(593, 830, '#983455', '#d55c69', '#b83956'), dark, 3);
      for (const r of [190, 178, 144]) oval(750, 715, r, r * 0.54, null, rim, 2.5);
      for (let j = 0; j < 30; j++)
        star(
          750 + 163 * Math.cos((j * b.tau) / 30),
          715 + 87 * Math.sin((j * b.tau) / 30),
          7,
          silk,
        );
    } else {
      // A continuous embroidered runway, with a twin loop like the shop's signature bow.
      box(
        535,
        375,
        430,
        700,
        150,
        grad(373, 1030, '#472254', '#644592', '#763e84', '#452454'),
        dark,
        6,
      );
      for (const i of [0, 9, 36, 41])
        box(
          545 + i,
          386 + i,
          410 - i * 2,
          694 - i * 2,
          140 - i,
          null,
          i === 9 ? '#f5cf80' : '#dca594',
          3,
        );
      for (const s of [-1, 1])
        at(
          750,
          0,
          () => {
            for (let i = 0; i < 13; i++) {
              const y = 533 + 34 * i;
              line(`M174 ${y}q-18 17 0 34q18 -17 0 -34`, rim, 1.6);
              star(174, y + 17, 6);
            }
            line('M0 817C108 730 221 894 0 843C87 835 119 913 77 927', '#efa4c2', 7);
            line('M0 817C108 730 221 894 0 843C87 835 119 913 77 927', silk, 2);
            for (let i = 0; i < 15; i++)
              star(60 + b.rand() * 85, 474 + b.rand() * 463, b.rand() * 6 + 3, '#f2c3edab');
          },
          0,
          s,
          1,
        );
      star(750, 835, 40, rim);
      star(750, 834, 29, silk);
      oval(492, 662, 149, 64, '#884e7788', '#ffce96', 4);
      oval(492, 662, 140, 59, null, '#ffdfba', 2);
      oval(1190, 736, 121, 57, '#884e7788', '#ffce96', 4);
      oval(1190, 736, 112, 52, null, '#ffdfba', 2);
    }
    for (const s of [-1, 1])
      at(
        750,
        351,
        () => box(500, 0, 180, 660, 0, b.across(500, 674, '#52274500', '#431e48a0')),
        0,
        s,
        1,
      );
  });
}

export function room(b, bake) {
  const { at, box, grad, star, glow, line, oval, pendant, moon } = b;
  at(
    0,
    0,
    () => {
      box(0, 0, 1500, 1080, 0, bake ? '#432037' : '#2c204a');
      box(
        79,
        77,
        1342,
        290,
        12,
        grad(
          68,
          360,
          bake ? '#ab5160' : '#432457',
          bake ? '#ffd38d' : '#bb76af',
          bake ? '#d57762' : '#884887',
        ),
        dark,
        7,
      );
      for (let i = 0; i < 29; i++) {
        const x = 99 + i * 46;
        line(`M${x} 100v225`, '#682e5738', 4);
        for (let j = 0; j < 4; j++) star(x + 22, 125 + j * 56, 6, `${silk}75`);
      }
      floor(b, bake);
      for (const y of [85, 333, 352])
        trim(b, 73, y - 10, 1354, 21, bake ? '#ffce82' : '#d29bb5', bake ? '#8a393e' : '#582753');
      for (const side of [-1, 1]) {
        windowSeat(b, 750 + side * 365, bake);
        at(
          750,
          0,
          () => {
            for (let i = 0; i < 2; i++) {
              const x = 165 + 384 * i;
              line(`M${x} 100v${127 + i * 30}`, dark, 4);
              pendant(x, 243 + i * 30, 1.25);
            }
            for (let j = 0; j < 2; j++) {
              const x = 537 + j * 67;
              box(x, 308, 57, 12, 5, '#874441', dark, 3);
              posy(b, x + 28, 310, 1.25);
            }
            box(648, 75, 28, 930, 12, grad(90, 1011, '#fbba73', '#93504d', '#662c48'), dark, 4);
            line('M655 101V978', '#ffd4888a', 5);
            for (let i = 0; i < 7; i++) {
              trim(b, 640, 139 + i * 130, 46, 21);
              jewel(b, 661, 149 + i * 130, 8);
            }
          },
          0,
          side,
          1,
        );
      }
      if (bake) oven(b);
      else {
        oval(750, 218, 126, 119, '#552d62', dark, 6);
        oval(750, 218, 115, 108, grad(103, 330, '#3d3b83', '#9367cf', '#ffafac'), rim, 6);
        for (let j = 0; j < 18; j++)
          at(
            750,
            218,
            () => {
              line('M0 86V106', rim, 3);
              star(0, 92, 7);
            },
            (j * b.tau) / 18,
          );
        moon(750, 206, 65);
        star(786, 192, 25);
        star(807, 220, 11);
        roping(b, 560, 96, 380, 54, 2);
        glow(750, 210, 164, '#ffcb9d40');
      }
      for (const i of [-1, 1])
        at(
          750,
          0,
          () => {
            trim(b, 108, 977, 575, 38);
            for (let j = 0; j < 6; j++) jewel(b, 154 + j * 95, 995, 9);
          },
          0,
          i,
          1,
        );
      glow(750, 977, 154, '#ffe6a969', 0.37);
    },
    0,
    2 / 3,
  );
}
export function threshold(b) {
  const { box, grad, line, path, pendant } = b;
  box(22, 62, 248, 66, 9, grad(62, 129, '#ad7259', '#ffda85', '#d79658', '#723d42'), dark, 3);
  for (const y of [71, 92, 110]) line(`M29 ${y}h234`, '#744245', 3);
  for (const x of [27, 265]) {
    trim(b, x - 13, 36, 26, 57);
    pendant(x, 34, 1.05);
  }
  path('M120 76l26 18 26 -18', null, dark, 13);
  path('M120 74l26 18 26 -18', null, silk, 7);
}
