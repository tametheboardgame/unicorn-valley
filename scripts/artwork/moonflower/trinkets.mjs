// Draw each collectible in its catalogue colour, from shelf scale to the Decorate close-up.
import { dark, nut, rim, silk, jewel, trim, posy } from './joinery.mjs';
function weave(b) {
  const { oval, line, grad, star } = b;
  oval(72, 52, 63, 36, '#36173452');
  oval(72, 45, 59, 35, grad(10, 82, rim, '#ab6542', '#813945'), dark, 3);
  oval(72, 40, 56, 29, '#ac5e42', rim, 4);
  oval(72, 40, 49, 23, grad(13, 60, '#67417c', '#f7cce1', '#be8ac6'), nut, 2);
  for (let i = -5; i <= 5; i++) {
    const x = 72 + 10 * i,
      y = 72 - i * i * 0.6;
    line(`M${x - 4} ${y} l8 -6`, dark, 4);
    line(`M${x - 4} ${y} l8 -6`, rim, 2);
  }
  posy(b, 22, 61, 0.86);
  posy(b, 122, 61, 0.86);
  star(72, 71, 7);
}
function eggs(b, stage) {
  const { oval, grad, line, glow, star, moon, path } = b;
  weave(b);
  const upper = stage === 'found' ? '#fbecd1' : stage === 'warm' ? '#ffd68d' : '#fff1a0';
  if (stage !== 'found') glow(72, 20, 52, '#ffd05be9');
  path(
    'M72 -27C39 -27 24 47 72 47C120 47 105 -27 72 -27Z',
    grad(-19, 48, silk, upper, '#dea4c9'),
    nut,
    3,
  );
  oval(61, -8, 5, 9, '#ffffffb3', null, 0, 0.4);
  moon(73, 17, 9);
  for (const [x, y] of [
    [57, 28],
    [91, 10],
    [65, 35],
    [82, -9],
  ])
    oval(x, y, 3, 3, '#9171b8');
  if (stage === 'cracking') {
    line('M58 -22L73 -5L68 2L82 12L76 22L91 35', dark, 5);
    line('M58 -22L73 -5L68 2L82 12L76 22L91 35', silk, 2);
  }
  if (stage === 'glowing' || stage === 'cracking') {
    glow(73, 8, 39, '#fffca5ab');
    star(45, -10, 9);
    star(100, 9, 11);
  }
}
function trinket(b, kind, c, id) {
  const {
    box,
    at,
    oval,
    grad,

    star,
    moon,
    sprig,
    bloom,
    glow,
    path,
    line,

    leaf,
    pendant,
    tau,
  } = b;
  const enamel = grad(-40, 38, silk, c, c, '#8d4d68');
  const medal = () => {
    oval(0, -9, 20, 20, enamel, dark, 3);
    jewel(b, 0, -9, 14);
    star(0, -9, 9);
  };
  switch (kind) {
    case 'hoop':
      oval(0, 1, 36, 36, '#fff6e183', dark, 9);
      oval(0, 1, 36, 36, null, rim, 5);
      for (let i = 0; i < 8; i++)
        at(
          0,
          0,
          () => {
            leaf(0, -36, 18, 0.94);
            bloom(0, -34, 10, c);
          },
          (i * tau) / 8,
        );
      moon(0, 0, 17);
      break;
    case 'bunting':
      line('M-62 -18Q0 24 62 -18', dark, 5);
      for (let i = -2; i <= 2; i++)
        at(
          i * 23,
          1 - i * i * 3,
          () => {
            path(
              'M-12 -4H12L0 27Z',
              ['#af7ad2', '#80c4cf', c, '#e87d96', '#88c795'][i + 2],
              dark,
              2,
            );
            star(0, 6, 7);
          },
          -i * 0.23,
        );
      break;
    case 'rug': {
      oval(0, 5, 92, 50, '#361e4055');
      oval(0, 0, 92, 50, enamel, dark, 3);
      for (let i = 0; i < 4; i++)
        oval(
          0,
          0,
          87 - 5 * i,
          46 - 3 * i,
          null,
          id.includes('rainbow')
            ? ['#f79da0', '#ffcb6b', '#8fc8c7', '#ac88d9'][i]
            : [rim, silk, '#3f7772', silk][i],
          3.5,
        );
      oval(0, 0, 68, 33, '#31536e60', dark, 2);
      for (let i = 0; i < 10; i++)
        bloom(55 * Math.cos((i * tau) / 10), 22 * Math.sin((i * tau) / 10), 7);
      moon(0, 0, 17);
      break;
    }
    case 'vase':
      oval(0, 33, 29, 9, '#481f4352');
      sprig(0, -2, 33);
      path('M-16 -9H16C6 6 35 13 16 31Q0 39 -16 31C-35 13 -6 6 -16 -9Z', enamel, dark, 3);
      line('M-17 -7H17 M-18 22Q0 29 18 22', rim, 4);
      for (let i = -1; i <= 1; i++) bloom(i * 16, -28 + 8 * Math.abs(i), 14, '#fff7e1');
      star(0, 13, 10);
      break;
    case 'cushion':
      path('M-42 -22Q0 -15 42 -22Q33 -3 42 23Q0 15 -42 23Q-33 1 -42 -22Z', enamel, dark, 3);
      moon(0, 0, 14);
      break;
    case 'ribbon':
    case 'rosette':
      for (const d of [-1, 1])
        at(0, 0, () => path('M0 -8L19 -3L23 40L11 32L2 42Z', enamel, dark, 2), -0.21 * d, d, 1);
      if (kind === 'rosette')
        for (let i = 0; i < 12; i++)
          at(0, -9, () => oval(0, -21, 9, 12, c, nut, 2), (i * tau) / 12);
      medal();
      break;
    case 'pennant':
      path('M-30 -30H30V12L0 40L-30 12Z', enamel, dark, 3);
      trim(b, -38, -37, 76, 12);
      moon(0, 0, 14);
      star(13, -13, 7);
      break;
    case 'basket':
      oval(0, 0, 30, 33, null, dark, 9);
      oval(0, 0, 30, 33, null, rim, 4);
      box(-37, -9, 74, 42, 10, grad(-12, 32, rim, nut), dark, 3);
      for (let i = -3; i <= 3; i++) line(`M${i * 9} -2v28`, rim, 3);
      box(-40, -10, 80, 19, 6, '#ed7874', dark, 2);
      posy(b, 0, 9);
      break;
    case 'jar':
      glow(0, 0, 46, '#ffc564c0');
      box(-27, -28, 54, 65, 21, grad(-30, 36, '#579cab', '#fff9c6', '#eb9843'), dark, 3);
      trim(b, -21, -37, 42, 14);
      oval(-16, -6, 4, 10, '#ffffffbc');
      star(1, 5, 21, nut);
      star(1, 5, 18, '#fffbe0');
      break;
    case 'lantern':
      glow(0, 0, 46, c);
      pendant(0, 0, 1.32);
      bloom(0, 23, 9, c);
      break;
    case 'mobile':
    case 'chime':
    case 'charm':
      line('M-30 -14Q0 -53 30 -14', dark, 4);
      for (let i = -1; i <= 1; i++) {
        const x = i * 23;
        line(`M${x} -22V3`, nut, 2);
        at(x, i === 0 ? 16 : 4, () => {
          if (kind === 'charm') {
            for (const d of [-1, 1]) oval(d * 6, 0, 6, 12, enamel, dark, 1.7, 0.5 * d);
          } else path('M0 -18L10 -6L8 8L0 20L-8 8L-10 -6Z', enamel, dark, 2);
          star(0, 0, 9);
        });
      }
      break;
    case 'bookend':
    case 'ornament':
    case 'keepsake':
      trim(b, -34, 22, 68, 15);
      for (let i = -1; i <= 1; i++)
        oval(i * 19, 11 - 11 * (i === 0), 14, 14 + 10 * (i === 0), enamel, dark, 2);
      star(0, -2, 14);
      break;
  }
}
export function trinkets(decorations) {
  const plates = [['nest', 144, 96, weave]];
  for (const stage of ['found', 'warm', 'glowing', 'cracking'])
    plates.push([`egg-${stage}`, 144, 132, (b) => b.at(0, 36, () => eggs(b, stage))]);
  for (const { id, kind, colour } of decorations) {
    const w = kind === 'rug' ? 192 : kind === 'bunting' ? 134 : 104;
    plates.push([
      id,
      w,
      112,
      (b) =>
        b.at(w / 2, 56, () => trinket(b, kind, `#${colour.toString(16).padStart(6, '0')}`, id)),
    ]);
  }
  return plates;
}
