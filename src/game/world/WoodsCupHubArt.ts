import { lamp, mushroom, sprig, seeds } from './WoodsArt';
import { honey, cream, interiorPainting, type InteriorBrush as Brush } from './InteriorPainting';
import type Phaser from 'phaser';
import { createRegionalCupTrophy } from '../racing/RainbowTrophyArt';
import { createRacePlate } from '../racing/RaceInterface';
import { createUiText } from '../ui/UiPrimitives';
import { WOODS_CUP_HUB_MAP, WOODS_CUP_LAYOUT } from './WhisperingWoodsMap';
import { worldDepthForY } from './WorldDepth';

const bark = '#482936',
  ink = '#152d46';
const skies = [
  ['#403782', '#c9a1e3', '#5f628f', '#394985'],
  ['#b85164', '#ffd79d', '#bd773d', '#813b42'],
  ['#157495', '#c3ffe8', '#47af81', '#176165'],
  ['#191946', '#7b7ace', '#545098', '#30376b'],
];
// Each arch looks out onto a different trail. The race manager still owns
// the four signs, colours, unlocks and actions at these exact positions.
function vista(p: Brush, index: number) {
  const c = p.c,
    [sky, horizon, far, near] = skies[index];
  p.box(-117, -247, 234, 239, 114, '#775046', bark, 6);
  p.box(-113, -242, 226, 226, 111, 'transparent', honey, 3);
  c.save();
  const opening = new Path2D('M-88 -30 V-134 A88 88 0 0 1 88 -134 V-30Z');
  c.clip(opening);
  p.box(-91, -227, 182, 200, 0, p.gradient(-217, -44, sky, horizon));
  p.glow(18, -132, 58, '#fffca690');
  p.oval(18, -117, 21, 21, cream);
  if (index === 3) p.oval(28, -122, 20, 20, sky);
  p.path('M-92 -93 Q-43 -144 13 -103 Q68 -136 95 -122 V-21 H-92Z', far);
  p.path('M-95 -107 Q-31 -86 2 -93 Q63 -105 90 -82 V-24 H-95Z', near);
  p.path(
    'M-19 -98 Q61 -94 17 -76 Q3 -68 53 -19 H-64 Q-41 -68 4 -81 Q40 -91 -19 -98',
    index === 3 ? '#96aae9' : '#efd291',
  );
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    p.path('M47 -38 Q76 -89 38 -136 Q64 -128 73 -104 Q88 -132 78 -164 H95 V-31Z', ink);
    for (let j = 0; j < 6; j++) p.oval(59 + 5 * j, -138 + j * 6, 24, 14, near);
    switch (index) {
      case 0:
        mushroom(p, 52, -46, 0.59, 0);
        mushroom(p, 32, -36, 0.35, 3);
        break;
      case 1:
        for (let j = 0; j < 6; j++)
          p.oval(
            28 + j * 9,
            -48 - Math.sin(j * 2) * 18,
            10,
            4,
            j % 2 ? '#fb9b3d' : '#ffdc78',
            bark,
            1,
            0.44 * j,
          );
        break;
      case 2:
        sprig(p, 56, -42, 52, -0.7);
        sprig(p, 37, -37, 31, 0.41);
        break;
      case 3:
        p.line(ink, 2, 55, -129, 55, -88);
        lamp(p, 55, -81, 0.49);
        break;
    }
    c.restore();
  }
  for (let j = 0; j < 5; j++) p.star(j * 23 - 47, -115 - Math.sin(j * 2 + index) * 15, 3, cream);
  c.restore();
  for (const d of [-1, 1]) {
    p.box(d * 104 - 15, -148, 30, 137, 12, '#935434', bark, 4);
    p.line('#d9934e', 4, d * 110, -137, d * 110, -30);
    sprig(p, d * 114, -35, 46, d * 0.17);
    p.flower(d * 109, -37, 13, horizon);
    p.oval(d * 64, 14, 39, 6, '#62483049');
  }
  p.oval(0, -222, 23, 23, sky, bark, 4);
  p.oval(0, -222, 21, 21, 'transparent', honey, 3);
  p.star(0, -222, 14, cream);
}

function lodge(p: Brush) {
  const { mooncap, hollow, glowfern, lantern } = WOODS_CUP_LAYOUT;
  const c = p.c;
  p.box(0, 0, 1280, 720, 0, p.gradient(0, 315, '#102b45', '#14515b', '#326556'));
  for (let i = 0; i < 53; i++) {
    const x = i * 25;
    p.line('#16354160', 4, x, 60, x, 330);
    p.line('#9ccc8c25', 2, x + 4, 60, x + 4, 330);
  }
  for (const y of [72, 279, 307]) p.box(-5, y, 1290, 23, 4, '#844733', bark, 5);
  p.boards(1280, 323, 740, 46, '#c79160', '#ad6e47');
  p.box(-3, 322, 1286, 14, 5, '#ffcc70', bark, 3);
  for (let i = 0; i < 4; i++) {
    const gate = [mooncap, hollow, glowfern, lantern][i];
    c.save();
    c.translate(gate.x, gate.y);
    p.oval(0, 17, 123, 34, skies[i][3], bark, 4);
    p.oval(0, 17, 116, 28, 'transparent', honey, 3);
    for (let j = -3; j <= 3; j++) p.star(j * 28, 17, j === 0 ? 14 : 6, cream);
    vista(p, i);
    c.restore();
  }
  const rand = seeds(419);
  for (let i = 0; i < 70; i++) {
    const x = rand() * 1280,
      y = 55 + rand() * 38;
    p.oval(x, y, 50, 26, '#113f43', ink, 2);
    p.oval(x, y - 8, 47, 21, i % 2 ? '#307a5d' : '#459157');
    p.oval(x + 18, y, 10, 5, '#98cb68', undefined, 0, -0.7);
    if (i % 3 === 0) p.flower(x - 5, y + 12, 10, i % 2 ? '#f6a7c0' : cream);
  }
  for (const x of [35, 336, 640, 944, 1245]) {
    p.line(bark, 5, x, 77, x, 208);
    lamp(p, x, 212, 1);
    sprig(p, x, 326, 64, -0.35);
    mushroom(p, x - 12, 330, 0.6, 1);
    mushroom(p, x + 12, 337, 0.52, 3);
  }
  p.box(513, 418, 254, 330, 20, '#0a5354', bark, 6);
  for (const x of [528, 752]) {
    p.line(honey, 4, x, 454, x, 720);
    for (let j = 0; j < 7; j++) p.star(x + (x < 640 ? 16 : -16), 515 + 33 * j, 6, honey);
  }
  p.oval(640, 451, 195, 77, '#124342', bark, 5);
  p.oval(640, 451, 186, 70, '#1e7061', honey, 3);
  for (const d of [-1, 1]) {
    const x = 640 + d * 168;
    sprig(p, x, 472, 40, -d * 0.5);
    mushroom(p, x, 476, 0.61, 0);
    mushroom(p, x + 21 * d, 473, 0.43, 3);
    for (let j = 0; j < 9; j++) {
      const u = 640 + d * (226 + j * 51),
        v = 715 + Math.sin(j * 2) * 14;
      p.oval(u, v, 72, 34, '#135145', ink, 3);
      sprig(p, u, v, 69, -0.3);
      p.foliage(u + 25, v, 30, j % 2 ? '#ffae91' : '#9dd7fc');
    }
  }
  p.glow(640, 341, 91, '#ffcd699e');
}

export function createWoodsCupHubArt(scene: Phaser.Scene): void {
  const { width, height } = WOODS_CUP_HUB_MAP;
  const { trophy, plinth, exit } = WOODS_CUP_LAYOUT;
  interiorPainting(scene, 'woods-cup-hub')(
    'ground',
    width / 2,
    height / 2,
    width,
    height,
    1,
    lodge,
  );
  const front = plinth.y + plinth.height / 2;
  const left = plinth.x - plinth.width / 2;
  const pedestal = scene.add.graphics().setDepth(worldDepthForY(front));
  pedestal.fillStyle(0x273f3d, 0.5).fillEllipse(plinth.x, front - 4, 234, 37);
  pedestal.fillStyle(0x473a35).fillRoundedRect(left, plinth.y - 43, plinth.width, 97, 22);
  pedestal.fillStyle(0x775c46).fillRoundedRect(left + 7, plinth.y - 43, plinth.width - 14, 89, 19);
  pedestal.fillStyle(0xc39e73).fillEllipse(plinth.x, plinth.y - 42, plinth.width, 29);
  pedestal.lineStyle(2, 0x9b7558).strokeEllipse(plinth.x, plinth.y - 42, 156, 18);
  createRegionalCupTrophy(scene, 'woods', trophy.x, trophy.y - 37, 0.65)
    .setDepth(worldDepthForY(front, 0.2))
    .setName('woods-cup-hub:trophy');

  const exitPlate = createRacePlate(scene, exit.x, exit.y - 41, 222, 39, 'plum', 16)
    .setName('woods-cup-hub:exit')
    .setDepth(3);
  exitPlate.add(
    createUiText(scene, 0, 0, '↓ Whispering Woods', {
      color: '#fff8ed',
      fontStyle: 'bold',
      fontSize: '17px',
    }).setOrigin(0.5),
  );
}
