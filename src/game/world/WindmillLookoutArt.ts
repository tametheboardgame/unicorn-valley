import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import type { AtmosphericTimeState } from '../atmosphere/AtmosphericTimeService';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { type LookoutChimeCue, lookoutChimeCue } from '../audio/WorldSoundEffects';
import { cream, honey, type InteriorBrush, interiorPainting, timber } from './InteriorPainting';

function meadow(p: InteriorBrush, time: AtmosphericTimeState) {
  const night = time === 'night';
  const sky = night
    ? ['#171c53', '#444e91', '#9fa4e1']
    : time === 'sunset'
      ? ['#7a56bc', '#f199a7', '#ffdf8d']
      : ['#56aee6', '#99e4fc', '#ffefc5'];
  const c = p.c;
  p.box(0, 0, 1280, 420, 0, p.gradient(0, 290, ...sky));
  p.glow(814, 147, 206, night ? '#c4d2fc' : '#ffffc7');
  if (night) {
    for (let i = 0; i < 24; i++) p.star(206 + i * 35, 98 + ((i * 47) % 92), 3 + (i % 4));
    p.oval(812, 144, 28, 28, cream);
  }
  for (const [x, y] of [
    [274, 167],
    [532, 136],
    [786, 189],
    [954, 128],
    [1112, 178],
  ]) {
    for (const [dx, r] of [
      [-38, 19],
      [0, 36],
      [33, 26],
      [59, 12],
    ])
      p.oval(x + dx, y - r * 0.48, r * 1.25, r * 0.69, '#fff9e2');
    p.oval(x + 9, y + 4, 68, 6, '#fff6df');
  }
  for (const [i, col] of [
    '#ff9896',
    '#ffc984',
    '#fff88f',
    '#a6efaf',
    '#7edcf8',
    '#c7a4f6',
  ].entries()) {
    c.beginPath();
    c.arc(546, 316, 202 - i * 9, Math.PI, 2 * Math.PI);
    c.strokeStyle = col + (night ? '54' : 'cd');
    c.lineWidth = 10;
    c.stroke();
  }
  p.path(
    'M0 217 Q245 102 412 220 L530 167 L586 209 L696 136 L839 220 Q952 159 1108 214 L1280 178 V392 H0Z',
    '#91bcd3',
  );
  p.path(
    'M632 179 L696 136 L770 183 L720 166 L712 177 L688 159 L675 172 L671 163Z M489 185 L530 167 L560 190 L531 180 L521 189 L513 180Z',
    '#fff5ea',
  );
  p.path('M0 271 Q280 158 510 241 Q698 183 844 245 Q1000 162 1280 207 V430 H0Z', '#64b6a8');
  p.path(
    'M0 249 Q311 177 584 265 Q817 182 1280 246 V400 H0Z',
    p.gradient(209, 352, '#e5ec93', '#87c86a', '#4da383'),
  );
  p.path(
    'M722 222 Q640 231 711 248 Q851 274 651 341 L600 345 Q803 274 698 253 Q627 232 722 222',
    '#ffdf97',
  );
  for (let i = 0; i < 36; i++) {
    const x = 164 + i * 26,
      y = 215 + Math.sin(i * 0.24) * 14 + Math.cos(i * 5) * 7;
    if (Math.abs(x - 701) < 60) continue;
    p.oval(x, y, 10, 12, '#499b81');
    p.oval(x - 2, y - 6, 8, 9, '#90c977');
  }
  for (const [x, y] of [
    [546, 224],
    [607, 223],
    [660, 233],
    [1004, 232],
    [1051, 228],
  ]) {
    p.box(x - 16, y, 32, 20, 2, '#fff1c4', '#b48061', 1);
    p.path('M' + (x - 21) + ' ' + y + ' l21 -16 l22 16Z', '#c15d68', '#924b55', 1.5);
    p.box(x - 5, y + 5, 10, 15, 4, '#88576b');
  }
  p.oval(534, 294, 119, 34, '#fff1b9');
  p.oval(536, 295, 111, 31, p.gradient(264, 325, '#4aadcc', '#85e8e5'));
  for (let i = 0; i < 10; i++) {
    const x = 470 + Math.sin(i * 6.95) * 69 + i * 6,
      y = 279 + ((i * 19) % 32);
    p.line('#e9ffffbc', 2, x, y, x + 12 + i, y);
  }
  p.path('M0 268 Q217 207 462 351 Q790 284 1070 246 L1280 242 V424 H0Z', '#a1d96d');
  p.path('M0 302 Q247 245 382 344 Q398 316 637 342 Q950 268 1280 318 V411 H0Z', '#60ae68');
  for (let i = 0; i < 100; i++) {
    const x = 131 + ((i * 137) % 1000),
      y = 307 + Math.sin(x / 94) * 19 + ((i * 21) % 67);
    if (x > 404 && x < 660 && y < 325) continue;
    p.flower(x, y, 3 + (i % 5), ['#fff4af', '#ff99aa', '#fffceb', '#d6b0f2'][i % 4]);
  }
  for (const x of [195, 1064, 1129]) {
    p.line(timber, 12, x, 270, x, 358);
    for (let j = 0; j < 6; j++)
      p.oval(x + Math.sin(j * 4) * 31, 247 + j * 11, 32, 29, j < 3 ? '#91cf59' : '#349674');
  }
  for (const [x, y] of [
    [444, 180],
    [489, 166],
    [804, 156],
  ]) {
    p.path('M' + x + ' ' + y + ' q9 -1 13 6 q3 -9 14 -11 q-10 8 -13 17Z', '#536788');
  }
}

function deck(p: InteriorBrush) {
  p.boards(1280, 380, 720, 53, '#e7b576', '#c58961');
  for (let x = 28; x < 1280; x += 96) {
    p.box(x, 324, 20, 68, 6, p.gradient(324, 392, '#935333', '#c2824c'), timber);
    p.line('#edb769', 4, x + 6, 339, x + 6, 378);
  }
  p.box(0, 376, 1280, 23, 5, '#9f593d', timber);
  p.box(0, 316, 1280, 26, 6, p.gradient(316, 342, '#ffd18a', '#c87b44', '#944c35'), timber);
  p.line(cream, 3, 0, 320, 1280, 320);
  p.line('#82422e', 6, 0, 371, 1280, 371);
  for (const side of [0, 1]) {
    p.c.save();
    if (side) {
      p.c.translate(1280, 0);
      p.c.scale(-1, 1);
    }
    p.path(
      'M0 0 H640 V52 Q235 27 155 283 V720 H0Z',
      p.gradient(20, 428, '#844332', '#d78549', '#854538'),
      timber,
      8,
    );
    p.path('M99 349 Q120 25 614 35 V53 Q195 53 161 330Z', '#b4663d', timber, 6);
    p.box(82, 270, 84, 361, 9, '#bd7042', timber, 6);
    for (const y of [279, 557]) p.box(70, y, 112, 30, 6, honey, timber, 5);
    for (const x of [99, 149]) p.line('#f1a053', 6, x, 320, x, 541);
    p.box(0, 529, 161, 162, 12, '#915039', timber, 4);
    for (let j = 0; j < 5; j++)
      p.foliage(25 + j * 33, 442 + (j % 3) * 52, 52, j % 2 ? '#ff9891' : cream);
    p.box(0, 611, 505, 109, 9, '#915139', timber, 6);
    p.box(0, 613, 515, 21, 6, '#edac69', timber, 4);
    p.c.restore();
  }
  p.oval(640, 510, 279, 96, '#7a423f55');
  for (const [r, col] of [
    [270, '#935140'],
    [264, honey],
    [256, '#25788a'],
    [236, cream],
    [233, '#3693a0'],
  ] as const)
    p.oval(640, 502, r, r * 0.34, col);
  p.c.save();
  p.c.translate(640, 502);
  p.c.scale(1, 0.38);
  for (let i = 0; i < 16; i++) {
    p.c.rotate(Math.PI / 8);
    p.path('M0 -190 L36 -35 L0 0 L-36 -35Z', i % 2 ? honey : '#72c2bc');
    p.path('M0 -190 L36 -35 L0 0Z', '#ffffff68');
    p.oval(0, -217, 6, 6, cream);
  }
  p.oval(0, 0, 46, 46, '#f6af4b', cream, 6);
  p.c.restore();
  p.box(512, 586, 256, 164, 23, '#542f3c', timber, 8);
  for (let i = 0; i < 5; i++)
    p.box(
      523 + 9 * i,
      594 + i * 29,
      234 - 18 * i,
      20,
      5,
      i > 2 ? '#94573e' : '#d5874c',
      '#522d39',
      4,
    );
  for (const x of [505, 775]) {
    p.box(x - 16, 566, 32, 160, 7, '#ad663d', timber, 4);
    p.oval(x, 571, 22, 20, honey, timber, 4);
    p.oval(x - 6, 565, 8, 6, cream);
  }
  for (let i = 0; i < 2; i++)
    p.line(cream, 7, 619, 596 + 16 * i, 640, 606 + 16 * i, 661, 596 + 16 * i);
}

function spyglass(p: InteriorBrush) {
  p.oval(91, 150, 62, 11, '#59314755');
  for (const x of [48, 94, 136]) {
    p.line('#52323a', 13, 94, 55, x, 144);
    p.line('#df9047', 7, 94, 55, x, 144);
    p.box(x - 9, 137, 18, 13, 4, honey, timber);
  }
  p.oval(94, 59, 20, 20, honey, timber);
  p.c.translate(94, 42);
  p.c.rotate(-0.31);
  p.box(-85, -10, 68, 22, 6, '#434767', '#442b46', 4);
  p.box(-57, -18, 124, 37, 9, p.gradient(-18, 18, '#fff1a5', '#efa634', '#a15027'), timber, 4);
  for (const x of [-56, -35, 34, 57]) p.box(x, -24, 13, 48, 4, honey, timber);
  p.oval(74, 0, 14, 25, '#3bc2d4', '#503553', 5);
  p.oval(71, -8, 6, 10, '#d3fbff');
}

export function createLookoutArt(scene: Phaser.Scene, completed: boolean) {
  const paint = interiorPainting(scene, 'windmill-lookout');
  paint('sky', 640, 360, 1280, 720, 0, meadow, true);
  paint('tower', 640, 360, 1280, 720, 2, deck);
  const bunting = scene.add.graphics().setDepth(3).setName('windmill-lookout:bunting');
  for (let i = 0; i <= 16; i++) {
    const x = 160 + i * 60,
      y = 69 + Math.sin((i * Math.PI) / 16) * 47;
    if (i > 0)
      bunting
        .lineStyle(4, 0x754039)
        .lineBetween(x - 60, 69 + Math.sin(((i - 1) * Math.PI) / 16) * 47, x, y);
    bunting
      .fillStyle([0xec766a, 0xffd175, 0x3396af][i % 3])
      .fillTriangle(x - 20, y, x + 20, y, x, y + 32);
  }
  paint('rail', 640, 340, 158, 86, 4, (p) => {
    p.box(3, 16, 152, 56, 21, '#a45d37', timber, 5);
    p.box(8, 20, 142, 46, 17, '#2f7783', honey, 3);
    for (const x of [62, 96]) {
      p.oval(x, 40, 18, 16, '#dcefee', cream, 4);
      p.oval(x, 43, 14, 13, '#36506a');
      p.oval(x - 5, 39, 5, 4, '#96e3f3');
    }
    for (const x of [23, 135]) p.oval(x, 43, 4, 4, honey);
  });
  // Its angled objective lens extends above the old 166px canvas. Keep the
  // painted prop's world anchor and add transparent headroom rather than cropping it.
  paint('spyglass', 918, 329, 190, 178, 5, (brush) => {
    brush.c.translate(0, 12);
    spyglass(brush);
  });
  const chimes = scene.add
    .graphics({ x: 325, y: 100 })
    .setDepth(5)
    .setName('windmill-lookout:chimes');
  chimes
    .lineStyle(5, 0x724330)
    .lineBetween(0, -20, 0, 60)
    .lineBetween(0, 60, -54, 104)
    .lineBetween(0, 60, 54, 104);
  chimes.fillStyle(0xbf6840).fillRoundedRect(-64, 98, 128, 14, 7);
  for (let i = -2; i <= 2; i++) {
    const x = i * 25,
      len = 87 - Math.abs(i) * 14;
    chimes.lineStyle(3, 0x69435a).lineBetween(x, 112, x, 148 + len);
    chimes.fillStyle(0x855332).fillRoundedRect(x - 9, 123, 18, len, 6);
    chimes.fillStyle(i % 2 ? 0x5bd7d7 : 0xffc759).fillRoundedRect(x - 7, 125, 14, len - 5, 5);
    chimes.fillStyle(0xfff2be).fillRoundedRect(x - 5, 129, 4, len - 15, 2);
    chimes.fillStyle(0xb74959).fillCircle(x, 144 + len, 6);
  }
  const trail = paint('flower-trail', 720, 270, 352, 102, 1, (p) => {
    for (let i = 0; i < 20; i++) {
      const x = 16 + i * 15,
        y = 72 - 2.2 * i + Math.sin(i * 0.35) * 13;
      p.glow(x, y, 22, '#ffed86');
      p.star(x, y, 6 + (i % 3));
    }
    p.foliage(310, 31, 28, '#ff95b4');
  }).setVisible(completed);
  paint('sunburst', 854, 254, 76, 76, 4, (p) => {
    p.glow(38, 38, 38, '#fff06d');
    p.star(38, 38, 27, '#fffde3');
  });
  const glint = scene.add
    .rectangle(854, 254, 15, 15, 0xffdd50)
    .setAngle(45)
    .setStrokeStyle(3, 0xffffff)
    .setDepth(6)
    .setName('windmill-lookout:sky-glint');
  const exit = scene.add.graphics().setName('windmill-lookout:exit').setDepth(3);
  exit.lineStyle(4, 0xffcd70).lineBetween(524, 585, 756, 585);
  if (!isReducedMotionEnabled())
    scene.tweens.add({
      targets: glint,
      scale: 1.4,
      alpha: 0.55,
      yoyo: true,
      repeat: -1,
      duration: 950,
      ease: 'Sine.InOut',
    });
  let previousChime: LookoutChimeCue | null = null;
  return {
    reveal: () => {
      trail.setVisible(true);
      if (!isReducedMotionEnabled())
        scene.tweens.add({ targets: trail, alpha: { from: 0, to: 1 }, duration: 600 });
    },
    ring: () => {
      previousChime = lookoutChimeCue(previousChime);
      getVerticalSliceAudio().playSfx(previousChime);
      if (!isReducedMotionEnabled() && !scene.tweens.isTweening(chimes))
        scene.tweens.add({
          targets: chimes,
          angle: 6,
          yoyo: true,
          repeat: 1,
          duration: 280,
          ease: 'Sine.InOut',
        });
    },
  };
}
