import type Phaser from 'phaser';
import { createRegionalCupTrophy } from '../racing/RainbowTrophyArt';
import { createRacePlate } from '../racing/RaceInterface';
import { createUiText } from '../ui/UiPrimitives';
import { WOODS_CUP_HUB_MAP, WOODS_CUP_LAYOUT } from './WhisperingWoodsMap';
import { worldDepthForY } from './WorldDepth';

export function createWoodsCupHubArt(scene: Phaser.Scene): void {
  const { width, height } = WOODS_CUP_HUB_MAP;
  const { board, trophy, plinth, exit, mooncap, hollow, glowfern, lantern } = WOODS_CUP_LAYOUT;
  const ground = scene.add.graphics().setName('woods-cup-hub:ground');
  ground.fillStyle(0x244744).fillRect(0, 0, width, height);
  ground.fillStyle(0x3d6553).fillEllipse(640, 395, 1220, 655);
  ground.lineStyle(5, 0x8cab79, 0.7).strokeEllipse(640, 395, 1170, 610);
  ground.fillStyle(0x6b7960).fillRoundedRect(54, 280, 1172, 134, 57);
  ground.fillStyle(0xa69671).fillRoundedRect(64, 298, 1152, 112, 44);
  ground.fillStyle(0xa69671).fillRoundedRect(590, 350, 100, 370, 44);
  ground.lineStyle(2, 0xeed5a4, 0.35).lineBetween(113, 397, 1167, 397);

  for (const [index, gate] of [mooncap, hollow, glowfern, lantern].entries()) {
    const tint = [0x83c8ad, 0xe6bc77, 0x8de4da, 0xb3adf2][index];
    ground.fillStyle(0x314e47, 0.28).fillEllipse(gate.x, gate.y + 26, 241, 81);
    ground.fillStyle(0xead3a6).fillEllipse(gate.x, gate.y + 20, 224, 62);
    ground.lineStyle(4, tint, 0.98).strokeEllipse(gate.x, gate.y + 20, 218, 56);
  }
  ground.fillStyle(0x355951).fillEllipse(board.x, board.y - 30, 328, 168);
  ground.lineStyle(3, 0xc4b781, 0.88).strokeEllipse(board.x, board.y - 30, 310, 153);

  for (const x of [56, 116, 280, 390, 572, 708, 890, 1000, 1164, 1224]) {
    const rise = (x * 17) % 46;
    ground.fillStyle(0x1c3939, 0.68).fillTriangle(x, 31 + rise, x - 42, 215, x + 42, 215);
    ground.fillStyle(0x52705a).fillTriangle(x, 45 + rise, x - 30, 199, x + 30, 199);
  }
  for (const x of [100, 305, 385, 575, 705, 895, 975, 1180]) {
    ground.fillStyle(0xffd989, 0.17).fillCircle(x, 407, 14);
    ground.fillStyle(0xffe4a1).fillCircle(x, 407, 4);
  }
  for (const x of [475, 805]) {
    ground.fillStyle(0x33584e).fillEllipse(x, 581, 104, 53);
    for (const offset of [-24, 0, 24]) {
      ground.fillStyle(0xffe3b7, 0.75).fillRoundedRect(x + offset - 3, 565, 6, 18, 3);
      ground.fillStyle(0xbac8e2).fillEllipse(x + offset, 565, 20, 12);
    }
  }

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
