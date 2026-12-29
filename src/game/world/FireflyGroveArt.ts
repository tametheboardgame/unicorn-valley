import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { cream, honey, interiorPainting, type InteriorBrush as Brush } from './InteriorPainting';
import { lamp, mushroom, seeds, sprig } from './WoodsArt';

const dark = '#132e43',
  wine = '#43273d',
  glow = '#fff4a0';
function glade(p: Brush) {
  const c = p.c,
    r = seeds(811);
  p.box(
    0,
    0,
    1280,
    720,
    0,
    p.gradient(0, 720, '#142450', '#29648a', '#318580', '#1b5963', '#143854'),
  );
  p.glow(658, 134, 388, '#9debe49f');
  for (let i = 0; i < 25; i++) {
    const x = i * 60 - 62,
      y = 128 + r() * 63,
      w = 10 + r() * 24;
    const col = i % 2 ? '#15365b66' : '#3b6c8c85';
    c.save();
    c.translate(x, y);
    c.scale(r() > 0.5 ? 1 : -1, 1);
    p.path(
      'M-' + w + ' 0 Q0 -87 -40 -194 L0 -200 Q4 -93 68 -140 Q53 -97 21 -88 Q9 -24 ' + w + ' 4Z',
      col,
    );
    c.restore();
    for (let j = 0; j < 6; j++)
      p.oval(x + r() * 82, y - 11 + r() * 27, 20 + r() * 20, 17, '#20647c77');
  }
  p.glow(662, 289, 383, '#acfada62');
  for (let i = 0; i < 155; i++) {
    const x = r() * 1280,
      y = 166 + r() * 520;
    p.oval(x, y, 10 + r() * 45, r() * 9, i % 2 ? '#93ffe016' : '#0b204126');
    if (i % 3 === 0) p.line('#9bd79c55', 2, x - 6, y - 3, x, y, x + 3, y - 7);
  }
  for (let i = 0; i < 32; i++) {
    const x = r() * 1280,
      y = 85 + r() * 170;
    p.glow(x, y, 11, '#dbff9085');
    p.oval(x, y, 2, 2, glow);
  }
  for (const d of [1, -1]) {
    c.save();
    c.translate(d === 1 ? 0 : 1280, 0);
    c.scale(d, 1);
    p.path(
      'M0 310 Q100 258 41 0 H540 Q410 94 185 103 Q108 280 203 315 L92 293 L64 324Z',
      p.gradient(0, 291, '#121f3f', '#254460', '#284865'),
      dark,
      5,
    );
    p.path(
      'M0 295 Q120 276 77 86 Q193 26 242 65 M156 274 Q98 228 158 92',
      'transparent',
      '#5e7385',
      5,
    );
    for (let i = 0; i < 27; i++) {
      const x = 15 + r() * 652,
        y = 89 - (83 * x) / 667 + r() * 25;
      p.oval(x, y - 32, 73, 48, '#102c48');
      p.oval(x, y - 49, 56, 40, i % 2 ? '#125056' : '#1c6466');
      for (let j = 0; j < 6; j++)
        p.oval(x + j * 9, y - 28 + r() * 11, 9, 4, '#358076', undefined, 0, j % 2 ? 0.7 : -0.6);
    }
    for (const [x, y] of [
      [174, 204],
      [468, 166],
      [504, 128],
    ]) {
      p.line(dark, 3, x, 50, x, y);
      for (let i = 0; i < 6; i++)
        p.oval(
          x + (i % 2 ? 6 : -6),
          74 + i * 10,
          11,
          5,
          i % 2 ? '#469a7b' : '#86c779',
          dark,
          1.5,
          i % 2 ? -0.7 : 0.7,
        );
      lamp(p, x, y, x === 504 ? 0.46 : 0.68);
    }
    for (let i = 0; i < 22; i++) {
      const x = 34 + r() * 475,
        y = 719 - i * 4 + r() * 53;
      p.oval(x, y, 76, 34, '#112e46');
      sprig(p, x, y, 44 + r() * 52, r() * 2 - 1, i % 2 ? '#369489' : '#65c2a0');
      if (i % 3 === 0) mushroom(p, x + 9, y, 0.55 + r() * 0.5, i % 2 ? 1 : 3);
    }
    for (let i = 0; i < 9; i++) {
      const x = 24 + r() * 97,
        y = 296 + i * 30;
      sprig(p, x - 15, y, 40 + r() * 36, -0.8);
      p.foliage(x, y, 30, i % 2 ? '#f9bbe4' : '#a2d7fd');
      if (i % 3 === 1) mushroom(p, x + 41, y, 0.78, 0);
    }
    c.restore();
  }
  for (const [x, y] of [
    [470, 304],
    [1100, 365],
    [966, 500],
    [196, 455],
    [1004, 229],
  ]) {
    p.oval(x, y + 5, 46, 10, '#14364966');
    sprig(p, x, y, 43, -0.71);
    mushroom(p, x, y, 0.72, 1);
    mushroom(p, x + 24, y + 2, 0.47, 3);
    p.flower(x - 25, y, 10, '#dfaeff');
  }
}
function ancient(p: Brush) {
  p.oval(170, 411, 137, 23, '#12264270');
  p.path(
    'M11 421 Q117 395 104 229 Q76 151 6 104 L72 104 Q156 193 99 8 H260 Q179 142 321 36 L328 108 Q202 155 238 316 Q238 389 319 419 L231 403 L231 435 L190 405 Q169 409 142 439 L110 409Z',
    p.gradient(100, 426, '#552d44', '#aa5947', '#c77a46', '#824037'),
    wine,
    6,
  );
  for (const d of [1, -1]) {
    const c = p.c;
    c.save();
    c.translate(171, 0);
    c.scale(d, 1);
    p.path(
      'M100 399 Q39 361 64 229 Q58 183 86 158 M38 402 Q23 377 52 317 M9 205 Q55 165 30 99',
      'transparent',
      '#70373c',
      7,
    );
    p.path('M70 392 Q39 366 47 341 M58 206 Q40 155 74 132', 'transparent', '#f6af64', 4);
    p.oval(33, 254, 17, 24, wine, '#f7b75c', 3);
    p.oval(33, 259, 11, 15, '#552439');
    p.oval(29, 246, 6, 8, cream);
    p.oval(36, 259, 3, 3, honey);
    p.oval(46, 282, 13, 6, '#fb9070');
    p.path('M12 224 Q22 203 59 211 Q38 232 12 224Z', '#b1d976', wine, 3);
    p.foliage(94, 394, 32, '#ffd781');
    sprig(p, 74, 411, 50, 0.5);
    mushroom(p, 92, 411, 0.66, 3);
    mushroom(p, 122, 415, 0.4, 1);
    c.restore();
  }
  p.path('M144 290 Q171 303 198 290 Q174 338 144 290Z', wine, wine, 4);
  p.path('M156 302 Q171 293 185 302 Q171 318 156 302Z', '#fd9d8c');
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      x = 170 + Math.sin(a) * 112,
      y = 75 + Math.cos(a) * 54;
    p.oval(x, y, 50, 39, '#116361', dark, 4);
    p.oval(x, y - 13, 49, 31, '#27886b');
    p.oval(x - 14, y - 22, 29, 15, '#65b86e', undefined, 0, -0.38);
    p.flower(x + 8, y + 17, 11, i % 2 ? '#fed584' : '#ffc5da');
  }
  p.glow(170, 175, 44, '#fcbb6f9a');
  p.star(170, 174, 17, glow);
}
function pool(p: Brush) {
  const r = seeds(192);
  p.oval(312, 93, 298, 75, '#132d4b', dark, 6);
  p.oval(312, 96, 286, 64, p.gradient(31, 164, '#174376', '#258292', '#58cac0'), '#8fe0cd', 3);
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    const x = 312 + 292 * Math.cos(a),
      y = 93 + 72 * Math.sin(a);
    if (i % 5 !== 1) {
      p.oval(x, y, 13 + r() * 10, 9, '#374f63', dark, 2);
      p.oval(x, y - 3, 13, 4, i % 2 ? '#839ea1' : '#689797');
    } else p.flower(x, y - 2, 8, i % 3 ? '#ffc2df' : '#c3e485');
  }
  for (let i = 0; i < 64; i++) {
    const x = r() * 460 - 230,
      y = (r() - 0.5) * 84 * Math.sqrt(1 - (x / 240) ** 2);
    p.oval(x + 312, y + 95, 8 + r() * 27, 0.9, '#b9fff07a');
  }
  for (const [x, y] of [
    [115, 91],
    [146, 105],
    [468, 70],
    [512, 96],
    [258, 132],
  ]) {
    p.oval(x, y + 4, 29, 11, '#1638559e');
    p.oval(x, y, 25, 10, '#4aad79', '#244962', 2);
    p.flower(x, y - 9, 13, '#ffd1fb');
  }
}

function lanternPlant(p: Brush, open: boolean) {
  p.oval(150, 205, 102, 20, '#13344595');
  p.glow(150, 128, 125, open ? '#ffe163df' : '#c3f8b654');
  for (const d of [-1, 1]) {
    const c = p.c;
    c.save();
    c.translate(150, 208);
    c.scale(d, 1);
    sprig(p, 40, -6, 63, 0.27);
    sprig(p, 59, -7, 46, 0.72);
    for (let j = 0; j < 3; j++) {
      c.rotate(0.49);
      p.path(
        'M0 0 Q-27 -39 5 -84 Q45 -26 0 0Z',
        p.gradient(-78, 0, j === 1 ? '#adeb80' : '#6cdcb1', '#276a62'),
        dark,
        4,
      );
      p.line('#b1ec9d', 2, 0, 0, 6, -62);
    }
    c.restore();
  }
  p.line(dark, 18, 150, 198, 159, 147, 150, 92);
  p.line('#91d788', 11, 150, 198, 159, 147, 150, 92);
  p.glow(150, 94, 86, open ? '#ffd571' : '#a2eef587');
  if (open) {
    for (let i = 0; i < 9; i++) {
      const c = p.c;
      c.save();
      c.translate(150, 94);
      c.rotate((i * Math.PI * 2) / 9);
      p.path(
        'M0 0 Q-40 -26 0 -80 Q40 -26 0 0Z',
        p.gradient(-77, 0, '#fff9bd', '#ffbd62', '#e46565'),
        wine,
        3,
      );
      p.line(cream, 3, 0, -23, 0, -57);
      c.restore();
    }
    p.oval(150, 94, 32, 32, '#ed8a27', wine, 4);
    p.star(150, 94, 25, '#ffffff');
    p.glow(150, 94, 70, '#fffd9ab5');
  } else {
    p.path(
      'M150 149 Q82 112 150 31 Q220 112 150 149Z',
      p.gradient(36, 142, cream, '#ffad67', '#b12961'),
      wine,
      5,
    );
    p.path(
      'M150 143 Q91 135 103 73 Q126 83 150 121 Q165 84 197 73 Q208 137 150 143Z',
      p.gradient(66, 150, '#9bf8e2', '#278d82', '#325675'),
      dark,
      4,
    );
    p.star(150, 84, 13, glow);
  }
  for (const d of [-1, 1]) p.flower(150 + 50 * d, 204, 13, '#ffd8d6');
}

function steps(p: Brush) {
  for (let j = 0; j < 5; j++) {
    const x = 60 - 11 * j,
      y = 52 + j * 24;
    p.box(x, y, 340 - 2 * x, 32, 9, '#714035', wine, 4);
    p.box(x, y, 340 - 2 * x, 21, 9, p.gradient(y, y + 20, '#e8b369', '#a15e43'), wine, 3);
    p.line('#eeb978', 2, x + 17, y + 9, x + 77, y + 10, x + 114, y + 7);
    for (const u of [x + 12, 327 - x]) p.oval(u, y + 12, 3, 3, wine);
  }
  for (const x of [45, 295]) {
    p.box(x - 11, 39, 22, 48, 4, '#925343', wine, 4);
    lamp(p, x, 34, 0.94);
  }
  p.path('M158 61 H182 V80 H205 L170 107 L135 80 H158Z', glow, wine, 4);
}

export function paintGrove(scene: Phaser.Scene, lit: boolean) {
  const draw = interiorPainting(scene, 'firefly-grove');
  draw('room', 640, 360, 1280, 720, 1, glade);
  draw('pool', 620, 470, 624, 186, 2, pool);
  draw('friendly-tree', 335, 265, 342, 450, 3, ancient);
  draw('exit', 640, 644, 340, 168, 3, steps);
  const bud = draw('lantern-plant', 825, 284, 300, 234, 3, (p) => lanternPlant(p, false));
  const flower = draw('open-flower', 825, 284, 300, 234, 3, (p) => lanternPlant(p, true));
  const reflection = draw('completed-glow', 661, 354, 828, 476, 2.5, (p) => {
    p.glow(578, 149, 230, '#ffde6f99');
    for (let i = 0; i < 19; i++) {
      const x = 144 + i * 25,
        y = 107 + Math.sin(i * 0.23) * 88;
      p.star(x, y, 5 + (i % 4), glow);
      p.glow(x, y, 29, '#ffd65f8c');
      p.oval(x, 350 + Math.sin(i * 5) * 27, 7 + (i % 8), 1.5, '#fff7adc9');
    }
  });
  const mote = draw('wing', 510, 240, 82, 82, 5, (p) => {
    p.glow(41, 41, 41, '#ffdf43bf');
    for (const d of [-1, 1]) p.oval(41 + d * 8, 34, 9, 4, '#e4fffdc9', undefined, 0, -d * 0.7);
    p.oval(41, 40, 5, 8, glow, '#edaf37', 2);
    p.star(41, 41, 7, '#ffffff');
  });
  const lights = [
    [510, 240],
    [585, 190],
    [667, 228],
    [738, 186],
    [910, 218],
    [973, 276],
    [568, 406],
    [733, 435],
  ].map(([x, y], i) => {
    const light = i === 0 ? mote : scene.add.image(x, y, mote.texture.key).setDepth(5);
    light.setName('firefly-grove:light-' + i);
    if (!isReducedMotionEnabled())
      scene.tweens.add({
        targets: light,
        x: x + 12,
        y: y - 16,
        alpha: 0.56,
        duration: 1100 + i * 113,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    return light;
  });
  function light(up: boolean) {
    reflection.setVisible(up);
    flower.setVisible(up);
    bud.setVisible(!up);
    lights.forEach((bug, i) => {
      bug.setScale((up ? 1.12 : 0.81) - (i % 3) * 0.1);
    });
  }
  light(lit);
  const rings = [0, 1, 2].map((i) =>
    scene.add
      .ellipse(620, 468, 176 - i * 34, 42 - i * 8)
      .setStrokeStyle(3, 0xd2ffec)
      .setDepth(3)
      .setName('firefly-grove:ripple-' + i)
      .setVisible(false),
  );
  const flight = [0, 1, 2].map((i) =>
    scene.add
      .image(0, 0, mote.texture.key)
      .setDepth(12)
      .setName('firefly-grove:visitor-' + i)
      .setVisible(false),
  );
  function gather(x: number, y: number) {
    flight.forEach((bug, i) => {
      scene.tweens.killTweensOf(bug);
      const still = isReducedMotionEnabled();
      bug
        .setPosition(x + i * 19, y - i * 12)
        .setAlpha(1)
        .setVisible(true);
      scene.tweens.add({
        targets: bug,
        delay: i * 117,
        duration: still ? 330 : 1140,
        x: still ? bug.x : 788 + i * 31,
        y: still ? bug.y : 256 + Math.sin(i * 4) * 47,
        ease: 'Sine.InOut',
        onComplete: () => bug.setVisible(false),
      });
    });
  }
  return {
    greet: () => gather(326, 235),
    bloom: () => light(true),
    shimmer: () => gather(797, 232),
    ripple() {
      gather(598, 472);
      rings.forEach((ring, i) => {
        scene.tweens.killTweensOf(ring);
        ring
          .setVisible(true)
          .setScale(isReducedMotionEnabled() ? 1 : 0.2)
          .setAlpha(0.95);
        scene.tweens.add({
          targets: ring,
          delay: 125 * i,
          duration: 1040,
          scale: isReducedMotionEnabled() ? 1 : 1.85,
          alpha: 0,
          ease: 'Sine.Out',
          onComplete: () => ring.setVisible(false),
        });
      });
    },
  };
}
