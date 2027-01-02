import type { AtmosphericTimeState } from '../atmosphere/AtmosphericTimeService';
import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { type InteriorBrush, cream, honey, interiorPainting, timber } from './InteriorPainting';
import type { VillageInteriorDefinition, VillageInteriorId } from './VillageInteriorMap';
import { worldDepthForY } from './WorldDepth';

export type HomeId = Extract<VillageInteriorId, `${string}-cottage`>;
export function isHome(id: VillageInteriorId): id is HomeId {
  return id === 'rosehip-cottage' || id === 'bluebell-cottage' || id === 'sunpetal-cottage';
}

const palettes = {
  'rosehip-cottage': {
    wall: '#ffe4d7',
    floor: '#f5c89c',
    shade: '#e6ad81',
    ink: '#853957',
    accent: '#ce5370',
    light: '#ffadc0',
    leaf: '#558769',
  },
  'bluebell-cottage': {
    wall: '#c3e2f6',
    floor: '#bed8df',
    shade: '#92b3cf',
    ink: '#3d447b',
    accent: '#5067a8',
    light: '#78d6e4',
    leaf: '#9b80cf',
  },
  'sunpetal-cottage': {
    wall: '#fff3c0',
    floor: '#ffdb92',
    shade: '#efb571',
    ink: '#8b4228',
    accent: '#e17732',
    light: '#ffcc46',
    leaf: '#639342',
  },
} as const;
type Palette = (typeof palettes)[HomeId];
type Painter = ReturnType<typeof interiorPainting>;

function shell(p: InteriorBrush, t: Palette, time: AtmosphericTimeState) {
  const night = time === 'night';
  const dusk = time === 'sunset';
  p.box(0, 0, 1500, 1080, 0, '#634257');
  p.box(80, 76, 1340, 292, 15, p.gradient(76, 360, t.wall, cream, t.wall));
  for (let x = 95; x < 1420; x += 38) p.box(x, 82, 17, 277, 0, t.accent + '16');
  p.c.save();
  p.c.beginPath();
  p.c.rect(80, 354, 1340, 641);
  p.c.clip();
  p.boards(1500, 352, 1000, 61, t.floor, t.shade);
  for (const x of [390, 1110]) {
    p.path(
      'M' + (x - 96) + ' 354 h192 l-172 370 h-310Z',
      p.gradient(355, 720, night ? '#bab8ff42' : dusk ? '#ffb46763' : '#fffee250', '#fff7c000'),
    );
  }
  p.c.restore();
  for (const x of [80, 1380]) p.box(x, 77, 40, 932, 9, t.accent, t.ink, 6);
  for (const y of [74, 334]) p.box(86, y, 1328, 28, 8, t.accent, t.ink, 5);
  p.line(cream, 4, 115, 338, 1385, 338);
  for (const x of [390, 1110]) {
    p.box(x - 131, 131, 262, 196, 76, cream, t.ink, 5);
    p.box(
      x - 119,
      142,
      238,
      171,
      63,
      p.gradient(
        143,
        314,
        night ? '#373374' : dusk ? '#955d9f' : '#74cdf5',
        night ? '#7a8fca' : dusk ? '#ffbc6a' : '#feefba',
      ),
      t.accent,
      4,
    );
    p.oval(x - 42, dusk ? 243 : 205, 30, 30, '#fffad1');
    if (night) {
      p.oval(x - 32, 197, 24, 24, '#514f90');
      for (const dx of [38, 65, -82]) p.star(x + dx, 185 + (dx % 17), 6);
    }
    p.glow(x - 42, dusk ? 243 : 205, 52, '#fff4a4');
    for (let i = -2; i <= 2; i++)
      p.oval(x + i * 39, 282, 34, 23 + i * 3, i % 2 ? '#74b786' : '#9ace77');
    p.line(cream, 9, x, 143, x, 314);
    p.line(cream, 9, x - 117, 231, x + 117, 231);
    for (const side of [-1, 1]) {
      p.c.save();
      p.c.translate(x, 0);
      p.c.scale(side, 1);
      p.path('M42 123 Q79 240 127 251 L91 320 L163 320 L139 248 L170 122 Z', t.light, t.ink, 3);
      p.path('M94 125 Q113 216 136 246 M141 130 L137 220', 'transparent', t.accent, 6);
      p.flower(128, 248, 19, t.accent);
      p.c.restore();
    }
    p.box(x - 167, 314, 334, 20, 6, honey, t.ink, 4);
  }
  for (let i = 0; i < 13; i++) {
    const x = 525 + i * 37,
      y = 128 + Math.sin((i * Math.PI) / 12) * 64;
    p.line(t.ink, 3, x - 20, y - 3, x + 19, y + 3);
    p.line(t.ink, 2, x, y, x, y + 22);
    p.glow(x, y + 27, night || dusk ? 44 : 20, '#ffcc67');
    p.oval(x, y + 27, 7, 9, '#fff7c8', '#eeab49', 2);
  }
  for (const x of [80, 870]) {
    p.box(x, 974, 550, 34, 9, t.accent, t.ink, 5);
    p.line(honey, 4, x + 4, 981, x + 546, 981);
  }
  p.box(620, 974, 260, 106, 5, '#6e4950');
  p.box(623, 950, 254, 45, 10, t.ink, timber);
  p.box(640, 940, 220, 52, 14, t.accent, cream, 3);
  for (const dx of [-75, 75]) p.star(750 + dx, 965, 11);
  p.line(cream, 8, 724, 958, 750, 975, 776, 958);
  p.line(honey, 6, 643, 1017, 858, 1017);
}

function rug(p: InteriorBrush, t: Palette, home: HomeId) {
  p.c.translate(285, 166);
  p.c.scale(1, 0.56);
  p.oval(0, 10, 278, 272, '#75454647');
  p.oval(0, 0, 270, 270, t.accent, t.ink, 4);
  for (let i = 0; i < 48; i++) {
    p.c.rotate(Math.PI / 24);
    p.oval(0, -252, 14, 10, i % 2 ? t.light : cream);
  }
  p.oval(0, 0, 231, 231, t.light, cream, 6);
  if (home === 'rosehip-cottage') {
    p.flower(0, 0, 189, '#f07689', '#ffc282', 9);
    p.flower(0, 0, 125, '#ffe2cb', '#ff99a0', 8);
  } else if (home === 'bluebell-cottage') {
    p.oval(0, 0, 216, 216, t.accent);
    p.oval(-10, 0, 149, 149, '#ffe9ae');
    p.oval(45, -38, 133, 133, t.accent);
    for (const [x, y, r] of [
      [81, 39, 47],
      [153, -66, 24],
      [-128, -123, 17],
      [48, -89, 19],
      [39, 152, 12],
    ])
      p.star(x, y, r);
  } else {
    p.flower(0, 0, 201, cream, t.accent, 14);
    p.oval(0, 0, 66, 66, honey, t.ink);
  }
}

function surface(p: InteriorBrush, w: number, h: number, t: Palette) {
  p.oval(w / 2, h - 24, w * 0.47, 23, '#57294343');
  for (const x of [21, w - 47]) p.box(x, h - 64, 27, 53, 7, t.accent, t.ink, 4);
  p.box(15, h - 79, w - 30, 55, 12, t.accent, t.ink, 4);
  p.box(29, h - 58, w - 58, 24, 5, t.light, t.ink, 2);
  for (const x of [w * 0.34, w * 0.66]) p.oval(x, h - 46, 6, 5, honey, t.ink, 2);
  p.box(5, h - 134, w - 10, 78, 15, p.gradient(h - 132, h - 55, cream, '#efba78'), t.ink, 4);
  p.line('#fff5d7', 4, 18, h - 63, w - 18, h - 63);
}

function bed(p: InteriorBrush, w: number, t: Palette) {
  p.oval(w / 2, 224, w / 2 - 7, 25, '#65303e42');
  p.box(13, 21, w - 26, 210, 22, t.accent, t.ink, 5);
  p.box(25, 65, w - 50, 136, 20, cream, t.ink, 3);
  for (const x of [w * 0.31, w * 0.69]) {
    p.box(x - w * 0.15, 46, w * 0.3, 66, 19, '#fffcf2', t.ink, 3);
    p.box(x - w * 0.13, 53, w * 0.26, 48, 15, t.wall, t.light, 2);
  }
  p.box(16, 106, w - 32, 102, 17, p.gradient(110, 210, t.light, t.accent), t.ink, 4);
  for (let i = 0; i < 7; i++) {
    const x = 44 + (i * (w - 88)) / 6;
    p.oval(x, 109, 23, 13, cream);
    if (i % 2) p.flower(x, 155, 17, cream, t.accent);
    else p.star(x, 155, 12, cream);
  }
  p.box(17, 191, w - 34, 30, 9, t.accent, t.ink, 4);
  for (const x of [16, w - 16]) {
    p.box(x - 10, 173, 20, 61, 7, t.light, t.ink, 3);
    p.oval(x, 172, 14, 14, honey, t.ink);
  }
}

function seat(p: InteriorBrush, w: number, t: Palette) {
  p.oval(w / 2, 164, w * 0.47, 23, '#4a193e4c');
  p.box(11, 16, w - 22, 146, 44, t.accent, t.ink, 5);
  p.box(25, 28, w - 50, 91, 32, t.light, cream);
  for (const dx of [-1, 0, 1]) p.oval(w / 2 + dx * 25, 61, 4, 4, t.accent);
  p.box(17, 98, w - 34, 56, 21, cream, t.ink);
  for (const x of [5, w - 40]) p.box(x, 84, 35, 76, 16, t.light, t.ink, 4);
  p.box(w * 0.39, 121, w * 0.37, 49, 6, t.leaf, t.ink);
  for (let i = 0; i < 5; i++)
    p.line(cream, 3, w * 0.44 + i * w * 0.06, 158, w * 0.44 + i * w * 0.06, 174);
}

function cup(p: InteriorBrush, x: number, y: number, t: Palette) {
  p.oval(x, y + 11, 26, 11, cream, t.ink, 2);
  p.oval(x + 16, y, 9, 7, cream, t.ink, 3);
  p.box(x - 16, y - 10, 32, 23, 10, t.light, t.ink);
  p.oval(x, y - 9, 15, 6, '#fff9ed', t.ink, 2);
}

function book(p: InteriorBrush, x: number, y: number, t: Palette, sky: boolean) {
  p.box(x - 73, y - 38, 146, 88, 8, t.accent, t.ink);
  for (const dx of [-67, 0]) p.box(x + dx, y - 43, 67, 81, 6, sky ? t.ink : cream, t.ink, 2);
  if (sky) {
    p.line(
      t.light,
      2,
      x - 58,
      y + 18,
      x - 33,
      y - 18,
      x - 12,
      y + 11,
      x + 31,
      y - 16,
      x + 49,
      y + 3,
    );
    for (const [a, b] of [
      [-58, 18],
      [-33, -18],
      [-12, 11],
      [31, -16],
      [49, 3],
    ])
      p.star(x + a, y + b, 9, honey);
  } else {
    p.line('#529457', 4, x - 40, y - 19, x - 21, y + 24);
    p.flower(x - 40, y - 14, 21, t.accent);
    for (let i = 0; i < 4; i++)
      p.line('#c0936e', 3, x + 11, y - 24 + i * 12, x + 47 + (i % 2) * 8, y - 24 + i * 12);
  }
  p.path('M' + (x + 6) + ' ' + (y + 17) + ' v39 l8 -7 l8 7 v-39Z', t.accent);
}

function pot(p: InteriorBrush, x: number, y: number) {
  p.box(x - 20, y, 40, 29, 9, '#c77048', timber);
  p.box(x - 25, y - 5, 50, 13, 5, '#ffae68', timber);
  p.oval(x, y - 5, 21, 5, '#764134');
  p.line('#528b54', 4, x, y - 6, x, y - 24);
  for (const side of [-1, 1])
    p.oval(x + 10 * side, y - 21, 13, 6, '#9ccc61', '#3a754b', 2, side * -0.55);
}

function rosehip(paint: Painter, t: Palette) {
  paint('bed', 390, 451, 392, 250, worldDepthForY(563), (p) => bed(p, 392, t));
  paint('bedside', 610, 445, 104, 170, worldDepthForY(515), (p) => {
    surface(p, 104, 170, t);
    p.line(timber, 9, 52, 79, 52, 30);
    p.oval(52, 80, 22, 7, honey, timber);
    p.path('M25 13 H78 L92 54 H11Z', cream, t.ink);
    p.glow(52, 45, 41, '#ffe684');
    p.flower(52, 36, 13, t.accent);
  });
  paint('tea-dresser', 1115, 439, 298, 230, worldDepthForY(538), (p) => {
    p.box(22, 12, 254, 167, 26, t.accent, t.ink, 5);
    p.box(34, 26, 230, 118, 18, t.light, t.ink);
    for (const x of [75, 149, 223]) {
      p.oval(x, 67, 31, 30, cream, t.ink);
      p.flower(x, 65, 20, t.accent);
    }
    surface(p, 298, 230, t);
    for (const [i, x] of [75, 149, 223].entries()) {
      p.box(x - 24, 106, 48, 47, 10, ['#ef6887', '#f4a238', '#75b793'][i], t.ink);
      p.box(x - 26, 98, 52, 13, 4, honey, t.ink);
      p.flower(x, 131, 14, cream);
    }
  });
  paint('garden-journal', 250, 652, 200, 168, worldDepthForY(717), (p) => {
    surface(p, 200, 168, t);
    book(p, 100, 62, t, false);
  });
  paint('reading-chair', 535, 792, 170, 190, worldDepthForY(804), (p) => seat(p, 170, t));
  paint('tea-table', 1030, 737, 244, 205, worldDepthForY(829), (p) => {
    p.oval(122, 176, 110, 25, '#6833374d');
    p.oval(122, 122, 112, 71, t.accent, t.ink, 5);
    p.oval(122, 102, 112, 68, cream, t.ink, 5);
    p.oval(122, 102, 101, 58, '#ffdbc6', t.light, 3);
    p.oval(157, 58, 19, 17, cream, t.ink, 5);
    p.path('M97 58 Q73 57 65 34 L53 35 Q64 79 100 76Z', t.light, t.ink);
    p.oval(122, 61, 39, 32, t.light, t.ink, 4);
    p.flower(122, 64, 18, cream);
    p.oval(122, 33, 29, 9, t.accent, t.ink);
    p.oval(122, 23, 7, 7, honey, t.ink);
    for (const x of [64, 180]) cup(p, x, 117, t);
    for (const x of [112, 133]) {
      p.oval(x, 132, 14, 10, honey, timber, 2);
      p.oval(x, 131, 5, 4, t.accent);
    }
  });
  paint('foreground-plant', 178, 906, 160, 174, worldDepthForY(960), (p) => {
    p.box(35, 79, 92, 76, 22, t.accent, t.ink, 4);
    p.foliage(80, 57, 61, '#ff8393');
  });
}

function bluebell(paint: Painter, t: Palette) {
  paint('daybed', 1180, 461, 300, 250, worldDepthForY(580), (p) => bed(p, 300, t));
  paint('bell-cabinet', 285, 460, 256, 224, worldDepthForY(554), (p) => {
    p.box(12, 12, 232, 194, 39, t.accent, t.ink, 5);
    p.box(28, 26, 200, 135, 26, t.ink, honey, 4);
    p.box(20, 160, 216, 40, 10, t.light, t.ink, 4);
    for (let i = 0; i < 3; i++) {
      const x = 65 + i * 63;
      p.line(cream, 3, x, 30, x, 75);
      p.oval(x, 135, 8, 8, honey, timber);
      p.path(
        'M' + x + ' 68 q19 1 19 29 q0 16 9 25 h-56 q9 -9 9 -25 q0 -28 19 -29Z',
        [t.light, honey, '#e9a7ef'][i],
        cream,
        3,
      );
      p.line(cream, 4, x - 8, 88, x - 10, 103);
      p.star(x, 179, 10, t.ink);
    }
  });
  paint('sky-desk', 310, 667, 250, 186, worldDepthForY(745), (p) => {
    surface(p, 250, 186, t);
    book(p, 108, 82, t, true);
    p.oval(207, 103, 16, 13, t.accent, t.ink);
    p.oval(216, 65, 9, 33, t.light, t.ink, 2, 0.31);
  });
  paint('chime-table', 770, 604, 329, 207, worldDepthForY(703), (p) => {
    surface(p, 329, 207, t);
    p.box(34, 29, 256, 18, 9, honey, t.ink, 4);
    for (const x of [48, 275]) p.line(t.ink, 10, x, 40, x, 119);
    for (let i = 0; i < 5; i++) {
      const x = 84 + 39 * i,
        length = 40 + ((i * 17) % 37);
      p.line(t.ink, 3, x, 45, x, 75 + length);
      p.box(x - 10, 53, 20, length, 8, [t.light, honey, '#eca6f0'][i % 3], t.ink, 3);
      p.line(cream, 4, x - 4, 63, x - 4, length + 43);
      p.star(x, length + 73, 11, t.ink);
    }
  });
  paint('window-bench', 1185, 729, 254, 190, worldDepthForY(737), (p) => seat(p, 254, t));
  paint('foreground-chimes', 1278, 936, 155, 92, worldDepthForY(978), (p) => {
    p.line(t.ink, 6, 6, 6, 149, 6);
    for (let i = 0; i < 5; i++) {
      const x = 15 + 30 * i,
        y = i % 2 ? 43 : 67;
      p.line(t.ink, 3, x, 6, x, y);
      p.star(x, y, 15, i % 2 ? cream : honey);
    }
  });
}

function sunpetal(paint: Painter, t: Palette) {
  paint('seed-shelf', 1165, 462, 280, 218, worldDepthForY(560), (p) => {
    p.box(15, 15, 250, 166, 25, t.leaf, t.ink, 5);
    for (let i = 0; i < 4; i++) p.foliage(53 + i * 58, 59, 33, i % 2 ? cream : honey);
    surface(p, 280, 218, t);
    for (let i = 0; i < 3; i++) {
      const x = 69 + i * 70;
      p.box(x - 29, 66, 58, 76, 5, cream, t.ink);
      p.path('M' + (x - 28) + ' 66 h56 l-28 17Z', honey, t.ink, 2);
      p.flower(x, 109, 20, [honey, '#f38487', '#9c77d9'][i], '#a85535', 10);
    }
  });
  paint('sun-table', 620, 531, 284, 225, worldDepthForY(630), (p) => {
    p.oval(142, 196, 120, 23, '#7c343345');
    p.oval(142, 137, 127, 78, t.accent, t.ink, 5);
    p.oval(142, 116, 127, 74, cream, t.ink, 4);
    p.oval(142, 116, 117, 64, honey, t.ink, 2);
    for (let i = -4; i <= 4; i++) p.line('#fff1bb', 4, 142 + i * 22, 83, 142 + i * 22, 148);
    p.oval(142, 126, 41, 16, t.accent);
    p.oval(142, 96, 35, 36, '#68b795', t.ink);
    p.box(117, 55, 50, 15, 6, '#a2dac4', t.ink);
    p.flower(142, 100, 16, cream);
  });
  paint('potting-bench', 1165, 670, 302, 202, worldDepthForY(760), (p) => {
    surface(p, 302, 202, t);
    for (const x of [49, 115, 181]) pot(p, x, 103);
    p.oval(269, 90, 22, 22, cream, t.ink);
    p.path('M234 98 L207 66 L195 68 L234 121Z', '#52b59c', t.ink);
    p.box(224, 70, 49, 57, 11, '#78cfb2', t.ink);
    p.flower(248, 100, 16, cream);
  });
  paint('breakfast-nook', 330, 711, 274, 190, worldDepthForY(718), (p) => seat(p, 274, t));
  paint('boot-bench', 1220, 855, 238, 153, worldDepthForY(905), (p) => {
    surface(p, 238, 153, t);
    for (const x of [78, 140]) {
      p.path('M' + x + ' 9 h41 v75 h-66 q-3 -21 25 -28Z', t.leaf, t.ink, 4);
      p.box(x - 4, 8, 49, 16, 7, honey, t.ink);
      p.flower(x + 15, 44, 12, cream);
    }
  });
  paint('foreground-herbs', 220, 926, 205, 116, worldDepthForY(974), (p) => {
    for (const x of [36, 102, 168]) {
      pot(p, x, 69);
      p.foliage(x, 44, 29, cream);
    }
  });
}

export function furnishHome(scene: Phaser.Scene, home: HomeId, map: VillageInteriorDefinition) {
  const paint = interiorPainting(scene, 'village-interior:' + home);
  const t = palettes[home];
  paint('room-shell', 750, 540, map.width, map.height, 1, (p, time) => shell(p, t, time), true);
  const rose = home === 'rosehip-cottage',
    blue = home === 'bluebell-cottage';
  paint(
    rose ? 'rose-rug' : blue ? 'blue-runner' : 'sun-rug',
    750,
    blue ? 765 : 715,
    570,
    332,
    2,
    (p) => rug(p, t, home),
  );
  if (rose) rosehip(paint, t);
  else if (blue) bluebell(paint, t);
  else sunpetal(paint, t);
  const chair = map.anchors['npc-work'].position;
  const note = paint(
    'letter',
    chair.x,
    chair.y - 27,
    102,
    82,
    worldDepthForY(chair.y + 36),
    (p) => {
      p.glow(51, 41, 41, '#ffdc74');
      p.box(14, 19, 74, 48, 7, cream, t.ink, 3);
      p.line(t.ink, 3, 16, 22, 51, 48, 86, 22);
      p.flower(51, 45, 12, t.accent);
      p.star(87, 17, 11);
    },
  );
  return { ...createKeepsakes(scene, paint, home, t), note };
}

// Art variants share a visit's scene lifetime. No catalogue entries or inventory items.
function createKeepsakes(scene: Phaser.Scene, paint: Painter, home: HomeId, t: Palette) {
  const rose = home === 'rosehip-cottage',
    blue = home === 'bluebell-cottage';
  const colours = rose
    ? ['#c63656', '#ef8b27', '#409560']
    : blue
      ? [t.light, honey, '#e9a7ef']
      : [honey, '#f38487', '#9c77d9'];
  const choices = colours.map((colour, i) => {
    const x = rose ? 1041 + i * 74 : blue ? 222 + i * 63 : 1094 + i * 70;
    return paint(
      'choice-' + i,
      x,
      rose ? 485 : blue ? 461 : 484,
      96,
      90,
      worldDepthForY(566),
      (p) => {
        p.glow(48, 44, 45, '#fff59980');
        p.star(74, 25, 14, cream);
        p.star(18, 52, 9, honey);
        p.path('M32 77 H64 L48 63Z', colour, cream);
      },
    ).setVisible(false);
  });
  const results = colours.map((colour, i) => {
    if (rose)
      return paint('tea-' + i, 1030, 717, 176, 95, worldDepthForY(830), (p) => {
        for (const x of [30, 146]) {
          p.oval(x, 26 + 50, 13, 5, colour);
          p.path('M' + x + ' 64 q-15 -10 -2 -24 q9 -11 1 -20', 'transparent', '#fffdf5', 5);
        }
        p.flower(88, 27, 14, colour);
      }).setVisible(false);
    if (blue)
      return paint('ribbon-' + i, 770, 563, 304, 146, worldDepthForY(704), (p) => {
        for (const x of [47, 257]) {
          p.path('M' + x + ' 54 l-18 65 15 -8 8 15 7 -64 15 52 6 -17 13 4 -32 -52Z', colour, t.ink);
          p.oval(x - 13, 49, 17, 11, colour, t.ink, 3, 0.4);
          p.oval(x + 14, 49, 17, 11, colour, t.ink, 3, -0.4);
          p.oval(x, 49, 8, 9, honey, t.ink);
        }
        for (const x of [88, 152, 216]) p.star(x, 22, 14, cream);
      }).setVisible(false);
    return paint('blooms-' + i, 1129, 630, 204, 105, worldDepthForY(762), (p) => {
      for (let j = 0; j < 3; j++) {
        const x = 36 + 66 * j,
          y = j === 1 ? 28 : 48;
        p.line('#348347', 6, x, y, x, 92);
        p.flower(x, y, 24, colour, '#a85535', i === 0 ? 12 : 6);
      }
    }).setVisible(false);
  });
  const details = colours.map((colour, i) => {
    if (rose)
      return paint('pressed-' + i, 281, 623, 66, 80, worldDepthForY(718), (p) => {
        p.box(1, 1, 64, 78, 6, cream);
        p.line(t.leaf, 4, 29, 25, 42, 62);
        p.flower(26, 26, 20, colour);
      }).setVisible(false);
    if (blue)
      return paint('sky-' + i, 746, 470, 292, 118, 3, (p) => {
        const points = [
          [30, 75],
          [77, 36 + 12 * i],
          [122, 75 - 22 * i],
          [190, 32 + 22 * i],
          [255, 49],
        ];
        p.line(t.ink, 5, ...points.flat());
        p.line(cream, 2, ...points.flat());
        for (const [x, y] of points) {
          p.glow(x, y, 27, cream);
          p.star(x, y, 16, t.ink);
          p.star(x, y, 11, colour);
        }
      }).setVisible(false);
    return paint('bouquet-' + i, 620, 452, 150, 128, worldDepthForY(631), (p) => {
      for (const dx of [-39, 39, 0]) {
        const y = dx ? 55 : 27;
        p.line(t.leaf, 5, 75, 110, 75 + dx, y);
        p.flower(75 + dx, y, 25, colour, '#a85535', i === 0 ? 12 : 6);
      }
    }).setVisible(false);
  });
  const reveal = (group: typeof choices, index: number) => {
    group.forEach((object, i) => {
      object.setVisible(i === index);
    });
    const object = group[index];
    scene.tweens.killTweensOf(object);
    object.setScale(1);
    if (!isReducedMotionEnabled())
      scene.tweens.add({
        targets: object,
        scale: { from: 0.75, to: 1 },
        ease: 'Back.Out',
        duration: 460,
      });
  };
  return {
    choose: (i: number) => reveal(choices, i),
    use: (i: number) => reveal(results, i),
    display: (i: number) => reveal(details, i),
  };
}
