import type Phaser from 'phaser';
import { FULL_COLUMNS, FULL_ROWS } from '../minigames/crystalarium/CrystalariumFullRules';
import type { CrystalNoteId } from '../story/CrystalGrottoStoryService';
import { type InteriorBrush, interiorPainting, cream, honey } from './InteriorPainting';
import {
  CRYSTALARIUM_TABLE,
  GROTTO_EXIT,
  GROTTO_NOTES,
  GROTTO_POOL,
  GROTTO_WORKSHOP,
} from './MicroLocationTraversalMaps';
import { seeds } from './WorldScenery';

const ink = '#1b183a';
const tones = {
  low: ['#7de8ff', '#318adc', '#4335a1'],
  bright: ['#91ffec', '#20cbbe', '#2455a1'],
  bell: ['#f7beff', '#b06bec', '#6033ab'],
};
const voices = [
  { note: 'low', width: 74, height: 112 },
  { note: 'bright', width: 57, height: 139 },
  { note: 'bell', width: 49, height: 91 },
] as const;

// A cut prism has a clear cap, an internal fracture and a reflected face at the foot.
function prism(
  p: InteriorBrush,
  x: number,
  y: number,
  w: number,
  h: number,
  tilt: number,
  colours: string[],
) {
  const { c } = p;
  const [light, mid, deep] = colours;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(w / 60, h / 100);
  p.path(
    'M-28 -9 L-24 -72 L0 -100 L23 -74 L29 -12 L9 0 L-13 0 Z',
    p.gradient(-96, 0, '#ffffff', light, mid, deep),
    light,
    2,
  );
  p.path('M-28 -9 L-24 -72 L-9 -63 L-12 -6 L-19 -21Z', light);
  p.path('M0 -100 L-9 -63 L-24 -72Z', '#ffffffd9');
  p.path('M0 -100 L11 -66 L23 -74 L29 -12 L11 -24Z', p.gradient(-88, -15, mid, deep));
  p.path('M-9 -63 L0 -100 L11 -66Z', '#edffff82');
  p.path('M-11 -26 L11 -54 L11 -41 L-12 -15Z M-10 -34 L11 -58 L11 -55 L-10 -30Z', '#ecffff6e');
  p.path('M-27 -10 L-2 -27 L11 -23 L28 -12 L8 -2 L-11 -2Z', light + '94');
  p.line('#ffffffcb', 1.3, -12, -9, -9, -63, 11, -66, 22, -74);
  p.star(-8, -65, 5, '#fff');
  c.restore();
}

function garden(p: InteriorBrush, x: number, y: number, scale: number, rand: () => number) {
  p.c.save();
  p.c.translate(x, y);
  p.c.scale(scale, scale);
  p.oval(0, 0, 68, 19, '#130e39a3');
  p.glow(0, -42, 94, '#40b5fe52');
  for (let i = -2; i <= 2; i++) {
    prism(
      p,
      i * 15,
      0,
      20 + rand() * 15,
      32 + (2 - Math.abs(i)) * 26 + rand() * 40,
      i * 0.28,
      i === 0 ? tones.low : i < 0 ? tones.bell : tones.bright,
    );
  }
  for (let j = 0; j < 16; j++) {
    const a = rand() * Math.PI * 2;
    const u = 54 * Math.cos(a),
      v = 10 * Math.sin(a);
    p.oval(u, v, 14, 6, j % 2 ? '#1c435f' : '#225276', '#3b7592', 1.3, rand() - 0.5);
    if (j % 3 === 0) p.flower(u, v - 6, 4 + rand() * 4, j % 2 ? '#ed9aff' : '#70ffe1', cream, 5);
  }
  p.star(-4, -74, 6);
  p.star(32, -36, 4);
  p.c.restore();
}

function stoneFloor(p: InteriorBrush) {
  const rand = seeds(472);
  p.box(
    0,
    0,
    1280,
    720,
    0,
    p.gradient(185, 720, '#28204e', '#616796', '#756f9d', '#423563', '#181637'),
  );
  for (let j = 0; j < 11; j++) {
    const y = 210 + 30 * j + j * j * 2,
      h = 32 + j * 4,
      w = h * 2.45;
    for (let x = -w * (j % 2 ? 0.45 : 1); x < 1280; x += w) {
      p.box(x, y, w - 1, h - 1, 7, rand() > 0.5 ? '#18143916' : '#e6dcff09', '#2c1b541c', 1);
      p.line('#d9dfff29', 1.5, x + 6, y + 2, x + w - 9, y + 2);
      for (let k = 0; k < 5; k++)
        p.oval(
          x + w * rand(),
          y + h * rand(),
          rand() * 8 + 2,
          1.4,
          k % 2 ? '#31285726' : '#eddfff1c',
        );
    }
  }
  p.glow(640, 371, 479, '#79eefe60');
  // Streaks of light break at the joints of the glazed tiles.
  for (const { note } of voices) {
    const { x, y } = GROTTO_NOTES[note].position;
    const colour = tones[note][0];
    p.glow(x, y + 16, 121, colour + '50');
    for (let i = 0; i < 35; i++) {
      const v = rand();
      p.oval(
        x + (rand() - 0.5) * 73,
        y + 15 + v * 97,
        3 + rand() * 20,
        1.2,
        colour + (v < 0.6 ? '42' : '1f'),
      );
    }
  }
  // Brass stave inlaid flush with the walkable tiles.
  const { x, y } = GROTTO_POOL.position;
  for (const r of [238, 247, 282, 287]) {
    p.oval(
      x,
      y,
      r,
      r * 0.414,
      'transparent',
      r === 247 ? '#ffdea2a6' : '#b8f6ff70',
      r === 247 ? 2 : 1,
    );
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20;
    const u = x + 264 * Math.cos(a),
      v = y + 109 * Math.sin(a);
    p.star(u, v, i % 5 === 0 ? 10 : i % 2 === 0 ? 5 : 2, '#ffedbc');
  }
  for (const side of [0, 1]) {
    p.c.save();
    p.c.translate(side * 1280, 0);
    p.c.scale(side ? -1 : 1, 1);
    p.path(
      'M0 0H98L61 285L84 334L47 462L57 523L30 613L203 659L461 668L592 720H0Z',
      p.gradient(277, 650, '#30245e', '#241c4a', ink),
    );
    p.path(
      'M0 266L61 285L84 334L40 409Z M0 583L57 523L30 613Z M205 659L462 668L379 710Z',
      '#443472',
    );
    garden(p, 33, 385, 0.94, rand);
    garden(p, 19, 562, 1.22, rand);
    garden(p, 344, 689, 0.84, rand);
    garden(p, 463, 690, 0.52, rand);
    p.c.restore();
  }
}

function vault(p: InteriorBrush) {
  const rand = seeds(477);
  p.box(0, 0, 1280, 210, 0, p.gradient(0, 220, '#131133', '#353576', '#2d92ab'));
  p.glow(640, 78, 253, '#66ffdf87');
  for (let i = 0; i < 220; i++) {
    const x = rand() * 1280,
      y = rand() * 207;
    p.star(x, y, i % 15 === 0 ? 5 : rand() * 2, '#c5fcffab');
  }
  for (let i = 0; i < 15; i++) {
    const x = rand() * 1280;
    p.path(
      'M' + x + ' 4l-71 252h' + (10 + rand() * 65) + 'Z',
      p.gradient(8, 240, '#5bedf500', '#a1fff82b', '#afffff00'),
    );
  }
  for (const side of [0, 1]) {
    p.c.save();
    p.c.translate(side * 1280, 0);
    p.c.scale(side ? -1 : 1, 1);
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < 8; i++) {
        const x = i * 86 + rand() * 30,
          y = 235 - layer * 23 - 26 * Math.sin(i * 0.39),
          h = 40 + rand() * 42 + (7 - i) * 10;
        p.c.save();
        p.c.translate(x, y);
        p.path(
          'M-74 19L-53 -36L-21 -' + h + 'L34 -37L94 17Z',
          p.gradient(-h, 20, ['#44356b', '#474180', '#67bdd2'][layer], ink),
        );
        p.path('M-21 -' + h + 'L34 -37L15 -3Z', '#a089ed38');
        p.c.restore();
      }
    }
    p.path(
      'M0 0H623L516 59L401 73L340 132L227 116L71 203L0 270Z',
      p.gradient(0, 210, ink, '#423177', '#181635'),
    );
    for (let i = 0; i < 15; i++) {
      const x = i * 38,
        y = 140 - i * 10;
      p.path('M' + x + ' ' + y + 'l-48 -160l102 33Z', '#302960');
      prism(
        p,
        x,
        y - 32,
        12 + rand() * 37,
        rand() * 54 + 27,
        Math.PI + 0.24 - rand() * 0.48,
        i % 2 ? tones.low : tones.bell,
      );
    }
    garden(p, 47, 259, 0.95, rand);
    garden(p, 265, 239, 0.52, rand);
    garden(p, 486, 214, 0.46, rand);
    // Chains hung between the lanterns pick out the vault against the dark stone.
    p.path('M291 78 Q380 143 511 74 M511 49 Q566 105 626 65', 'transparent', '#ebbb86', 1.8);
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      const x = (1 - t) ** 2 * 291 + 2 * (1 - t) * t * 380 + t ** 2 * 511;
      const y = (1 - t) ** 2 * 78 + 2 * (1 - t) * t * 143 + t ** 2 * 74;
      p.oval(x, y, 2.5, 3, cream);
      if (j % 3 === 2) {
        p.line(honey, 1.5, x, y, x, y + 16);
        p.star(x, y + 18, 5);
      }
    }
    p.c.restore();
  }
  for (const x of [289, 511, 769, 991]) {
    const y = x === 289 || x === 991 ? 166 : 142;
    p.line(honey, 2, x, 0, x, y);
    for (let v = y - 61; v < y; v += 14) p.oval(x, v, 3, 4, honey);
    p.glow(x, y, 76, '#ffac50ab');
    p.box(
      x - 11,
      y - 17,
      22,
      36,
      10,
      p.gradient(y - 17, y + 18, '#ff971c', cream, '#ffa02f'),
      '#622c44',
      4,
    );
    p.box(x - 14, y - 20, 28, 6, 3, honey);
    p.box(x - 14, y + 14, 28, 6, 3, honey);
    p.star(x, y, 9, '#fff');
    p.star(x, y + 27, 6);
  }
}

function workshopDoor(p: InteriorBrush, open: boolean) {
  p.c.translate(112, 169);
  p.oval(0, 4, 102, 17, '#130f33a8');
  const arch = 'M-63 -9V-78A63 63 0 0 1 63 -78V-9Z';
  p.path(arch, ink, ink, 29);
  p.path(arch, ink, '#76688e', 22);
  p.path(arch, ink, honey, 3);
  for (let i = 0; i < 11; i++) {
    p.c.save();
    p.c.translate(0, -78);
    p.c.rotate(((i - 5) * Math.PI) / 11);
    p.box(-9, -77, 18, 14, 3, p.gradient(-77, -63, '#dbc3b9', '#715882'), ink, 1.2);
    p.c.restore();
  }
  if (open) {
    p.path(arch, p.gradient(-136, -7, '#512540', '#f38136', '#ffea92'));
    p.path(
      'M-44 -10V-77A44 44 0 0 1 44 -77V-10Z',
      p.gradient(-120, 0, '#662e4a', '#ffb43a', '#fffaad'),
      honey,
      3,
    );
    p.path('M-62 -89L-33 -67V-9H-62Z M62 -89L33 -67V-9H62Z', '#7b3644', ink, 3);
    for (const i of [-1, 1]) p.star(15 * i, -51 + i * 9, 7);
  } else {
    p.c.save();
    p.c.clip(new Path2D(arch));
    for (let i = -4; i < 4; i++) {
      const x = i * 16;
      p.box(
        x,
        -145,
        16,
        140,
        1,
        p.gradient(-120, -12, '#b46548', '#8e4044', '#532540'),
        '#472038',
        2,
      );
      p.line('#ffba784d', 1, x + 4, -133, x + 4, -13);
    }
    for (const y of [-90, -23]) {
      p.box(-65, y, 130, 11, 0, ink);
      for (let x = -55; x <= 55; x += 22) p.oval(x, y + 5, 2.4, 2.4, honey);
    }
    p.c.restore();
    for (const x of [-22, 22]) p.oval(x, -60, 7, 9, 'transparent', honey, 4);
  }
  for (const side of [-1, 1]) {
    const x = 73 * side;
    for (let y = -74; y < -11; y += 22)
      p.box(x - 11, y, 22, 21, 3, p.gradient(y, y + 22, '#c6a9ad', '#665882'), ink, 2);
    p.box(x - 16, -21, 32, 14, 3, '#8e777e', ink);
    p.glow(x, -54, 39, '#ffad38c7');
    p.box(x - 7, -69, 14, 27, 7, cream, honey);
  }
  for (let j = 0; j < 3; j++)
    p.box(
      -76 - j * 5,
      -9 + j * 8,
      152 + j * 10,
      11,
      4,
      p.gradient(-10 + j * 8, j * 8, open ? cream : '#d3b1a1', open ? '#d68041' : '#625078'),
      ink,
      1.5,
    );
  p.oval(0, -122, 23, 23, ink, honey);
  for (const side of [-1, 1]) {
    p.c.save();
    p.c.translate(0, -122);
    p.c.rotate(side * 0.78);
    p.box(-2, -10, 4, 25, 1, honey);
    p.box(-9, -12, 18, 7, 1, cream);
    p.c.restore();
  }
  if (open) p.glow(0, -7, 73, '#ffe78567');
}

function crystalarium(p: InteriorBrush) {
  p.c.translate(110, 58);
  p.oval(0, 45, 99, 13, '#1d143b8c');
  for (const x of [-74, 74]) p.box(x - 7, 24, 14, 24, 4, honey, ink);
  p.box(-88, -28, 176, 68, 9, '#743b55', ink, 5);
  p.path('M-82 -48 H82 L93 28 H-93Z', p.gradient(-48, 28, '#174365', '#13203a'), honey, 4);
  for (let j = 0; j < FULL_ROWS; j++) {
    for (let i = 0; i < FULL_COLUMNS; i++) {
      const x = -74 + i * 17,
        y = -42 + 10.8 * j;
      p.box(x, y, 15, 9, 1, '#081931', '#4682a0', 1);
      if ((j === 1 && (i === 1 || i === 2)) || (i + j === 7 && j >= 3 && j <= 4)) {
        const tone = j === 1 ? tones.low : j === 4 ? tones.bell : tones.bright;
        p.glow(x + 8, y, 14, tone[0] + '99');
        prism(p, x + 8, y + 8, 10, 14, 0, tone);
      }
    }
  }
  voices.forEach(({ note }, i) => {
    const y = i * 21 - 28;
    p.oval(62, y, 14, 7, ink, honey, 1.5);
    prism(p, 62, y, 14, 18, 0, tones[note]);
  });
  p.star(0, 33, 9);
}

function pool(p: InteriorBrush) {
  p.c.translate(206, 76);
  p.oval(0, 5, 193, 59, '#20183d80');
  p.oval(0, 4, 185, 55, '#282745', ink, 3);
  p.oval(0, 0, 185, 55, p.gradient(-55, 55, '#6487af', '#f7dea8', '#857ba7'), honey, 2);
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14;
    p.line('#493b6c', 2, 184 * Math.cos(a), 54 * Math.sin(a), 164 * Math.cos(a), 45 * Math.sin(a));
  }
  p.oval(0, 0, 168, 47, p.gradient(-46, 47, '#0b204d', '#115b83', '#36cfc4'), '#9af9fb', 3);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = side * (154 - j * 9),
        y = 4 + j * 6;
      p.oval(x, y, 14, 5, '#17776f', '#87e8ba', 1.2);
      if (j === 1) p.flower(x, y - 3, 7, '#f8bdff');
    }
  }
}

function reflections(p: InteriorBrush) {
  p.c.translate(162, 45);
  const rand = seeds(680);
  voices.forEach(({ note }, i) => {
    const x = (i - 1) * 91;
    for (let j = 0; j < 14; j++) {
      const w = (14 - j) * (0.85 + rand());
      const y = j * 4 + (i === 1 ? -41 : -29);
      p.oval(x + rand() * 11 - 5, y, w, 1.7, tones[note][0] + '99');
    }
    p.star(x - 3, -13, 5, '#fff');
  });
  for (let i = 0; i < 56; i++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand());
    p.oval(Math.cos(a) * 145 * r, Math.sin(a) * 38 * r, 1 + rand() * 4, 0.8, '#adffffbb');
  }
  for (const r of [17, 43, 79]) p.oval(0, 6, r, r * 0.26, 'transparent', '#b0ffe7a1', 1.3);
}

function instrument(p: InteriorBrush, i: number) {
  const { note, width, height } = voices[i];
  const colours = tones[note];
  p.c.translate(94, 171);
  p.oval(0, 9, 82, 20, '#1f154385');
  p.glow(0, -58, 90, colours[0] + '95');
  for (const j of [2, 1, 0]) {
    const y = j * 7 - 8;
    p.oval(
      0,
      y,
      62 + j * 3,
      15,
      p.gradient(y - 10, y + 16, '#6d508d', ink, '#946796'),
      j === 1 ? honey : ink,
      2,
    );
  }
  p.oval(0, -8, 57, 13, colours[2], colours[0], 2);
  for (const d of [-1, 1]) {
    prism(p, 38 * d, -7, 26, height * 0.52, d * 0.48, colours);
    prism(p, 30 * d, -7, 19, height * 0.75, d * 0.21, colours);
  }
  prism(p, 0, -6, width, height, 0, colours);
  for (const d of [-1, 1]) {
    prism(p, 23 * d, -3, 15, 24, d * 0.7, colours);
    p.star(39 * d, -height * (d === 1 ? 0.8 : 0.62), 6);
  }
  p.oval(0, 10, 20, 20, ink, honey, 3);
  p.oval(0, 10, 16, 16, '#2d214e', colours[0], 1);
  p.c.font = 'bold 22px system-ui,sans-serif';
  p.c.textAlign = 'center';
  p.c.fillStyle = cream;
  p.c.fillText(String(i + 1), 0, 18);
}

export function drawCrystalGrottoChamber(scene: Phaser.Scene, open: boolean) {
  const paint = interiorPainting(scene, 'crystal-grotto');
  // The vault is opaque to y=210. Keep a small overlap at the joint without
  // allocating or uploading those hidden rows of floor on every visit.
  paint('room', 640, 460, 1280, 520, 0, (p) => {
    p.c.translate(0, -200);
    stoneFloor(p);
  });
  paint('cavern-walls', 640, 142, 1280, 284, 0, vault);
  const door = GROTTO_WORKSHOP.position;
  paint('workshop', door.x, door.y - 70, 224, 198, 0, (p) => workshopDoor(p, open)).setName(
    open ? 'hornsmith-door-open' : 'hornsmith-door',
  );
  const { x, y } = GROTTO_POOL.position;
  paint('pool', x, y, 412, 152, 0, pool);
  paint('pool-reflections', x, y, 324, 90, 0, reflections);
  const glow = paint('completed-glow', x, y, 394, 142, 1, (p) => {
    p.oval(197, 71, 187, 57, 'transparent', cream, 3);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      p.star(197 + 187 * Math.cos(a), 71 + 57 * Math.sin(a), i % 3 === 0 ? 8 : 4);
    }
    p.glow(197, 71, 70, '#7afff9a0');
    p.star(197, 71, 17);
  });
  const beacon = paint('guide', 0, 0, 178, 62, 1, (p) => {
    p.oval(89, 31, 82, 24, 'transparent', '#feae39', 6);
    p.oval(89, 31, 82, 24, 'transparent', '#fff9c5', 3);
    p.star(17, 19, 9);
    p.star(161, 19, 9);
  });
  const jewels = voices.map(({ note }, i) => {
    const point = GROTTO_NOTES[note].position;
    paint(note + '-crystal', point.x, point.y, 188, 208, 2, (p) => instrument(p, i)).setOrigin(
      0.5,
      171 / 208,
    );
    const u = x + 104 * (i - 1),
      v = y - (i === 1 ? 51 : 40);
    return paint('echo-' + note, u, v, 64, 64, 2, (p) => {
      const colour = tones[note][0];
      p.glow(32, 32, 32, colour);
      p.oval(32, 32, 14, 14, ink, honey, 2);
      p.star(32, 32, 11, colour);
    });
  });
  paint(
    'crystalarium-altar',
    CRYSTALARIUM_TABLE.x,
    CRYSTALARIUM_TABLE.y,
    220,
    116,
    18,
    crystalarium,
  );
  paint('exit', GROTTO_EXIT.position.x, GROTTO_EXIT.position.y, 260, 82, 0, (p) => {
    for (let j = 0; j < 4; j++) {
      const top = 19 + j * 12;
      p.box(
        45 - j * 12,
        top,
        170 + j * 24,
        17,
        6,
        p.gradient(top, top + 17, '#e2c0a6', '#79537a', ink),
        ink,
        1.6,
      );
      p.line(honey, 2, 51 - j * 12, top + 2, 209 + j * 12, top + 2);
    }
    p.oval(130, 36, 34, 18, ink, honey, 2);
    p.line(cream, 5, 115, 31, 130, 41, 145, 31);
  });
  return (next: CrystalNoteId | null, complete: boolean) => {
    glow.setVisible(complete);
    beacon.setVisible(!!next);
    if (next) {
      const { x, y } = GROTTO_NOTES[next].position;
      beacon.setPosition(x, y + 5);
    }
    const played = complete ? voices.length : voices.findIndex((v) => v.note === next);
    jewels.forEach((jewel, i) => {
      jewel.setVisible(i < played);
    });
  };
}
