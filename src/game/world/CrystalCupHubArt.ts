import type Phaser from 'phaser';
import { createRacePlate } from '../racing/RaceInterface';
import { createRegionalCupTrophy } from '../racing/RainbowTrophyArt';
import { createUiText } from '../ui/UiPrimitives';
import { CRYSTAL_CUP_HUB_LAYOUT } from './CrystalCupHubMap';
import { worldDepthForY } from './WorldDepth';

const FRAME = 0x464d75;
const ICE = 0xdef7f8;
const BLUE = 0x89c7d9;
const PERIWINKLE = 0xa6a5de;
const TEAL = 0x679cae;

function crystal(
  art: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  height: number,
  colour: number,
): void {
  const halfWidth = height * 0.24;
  art
    .fillStyle(colour)
    .beginPath()
    .moveTo(x, y - height)
    .lineTo(x + halfWidth, y - height * 0.52)
    .lineTo(x + halfWidth * 0.76, y)
    .lineTo(x - halfWidth * 0.76, y)
    .lineTo(x - halfWidth, y - height * 0.52)
    .closePath()
    .fillPath();
  art.lineStyle(2, 0xf5ffff, 0.75).lineBetween(x, y - height * 0.84, x, y - 8);
}

function nameplate(scene: Phaser.Scene, x: number, y: number, title: string, depth: number): void {
  const plate = createRacePlate(scene, x, y, 254, 40, 'plum', 18).setDepth(depth);
  plate.add(
    createUiText(scene, 0, 0, title, {
      color: '#fff8ed',
      fontSize: '18px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
}

export function createCrystalRacewayPlaza(scene: Phaser.Scene): void {
  const art = scene.add.graphics().setName('crystal-cup-hub:ground');
  art.fillStyle(0xa4d5e4).fillRect(0, 0, 1800, 1100);
  art.fillStyle(0xb9e2ed).fillEllipse(900, 551, 1670, 935);
  art.fillStyle(0x8db8d1, 0.53).fillEllipse(900, 587, 1400, 746);
  art.fillStyle(ICE).fillEllipse(900, 569, 1400, 746);
  art.fillStyle(0xb0dce6).fillEllipse(900, 568, 1090, 506);
  art.lineStyle(4, 0xeaffff, 0.79).strokeEllipse(900, 569, 1220, 602);
  art.fillStyle(ICE).fillRoundedRect(818, 856, 164, 218, 66);
  art.fillStyle(ICE).fillRoundedRect(818, 142, 164, 195, 63);

  for (const [x, y, colour] of [
    [362, 515, BLUE],
    [1453, 514, PERIWINKLE],
    [521, 841, PERIWINKLE],
    [1273, 862, BLUE],
    [1145, 237, PERIWINKLE],
    [656, 240, BLUE],
  ] as const) {
    art.fillStyle(0x61839c, 0.19).fillEllipse(x, y, 104, 35);
    crystal(art, x - 24, y, 57, colour);
    crystal(art, x + 3, y + 2, 83, colour);
    crystal(art, x + 32, y, 48, colour);
  }
  for (let index = 0; index < 48; index++) {
    const angle = (index / 48) * Math.PI * 2;
    const x = 900 + 609 * Math.cos(angle);
    const y = 570 + 302 * Math.sin(angle);
    art.fillStyle(index % 3 === 0 ? PERIWINKLE : BLUE, 0.77).fillCircle(x, y, 3.8);
  }

  const { x, y } = CRYSTAL_CUP_HUB_LAYOUT.clubhouse.position;
  const depth = worldDepthForY(y + 74);
  const house = scene.add.graphics({ x, y }).setName('crystal-cup-hub:clubhouse').setDepth(depth);
  house.fillStyle(0x57718d, 0.2).fillEllipse(0, 87, 472, 69);
  house.fillStyle(TEAL).fillRoundedRect(-205, 59, 410, 31, 15);
  house.fillStyle(ICE).fillRoundedRect(-205, 52, 410, 26, 12);
  house.fillStyle(FRAME).fillRoundedRect(-188, -83, 376, 159, 28);
  house.fillStyle(ICE).fillRoundedRect(-181, -76, 362, 145, 22);
  for (const side of [-1, 1]) {
    const xWindow = side * 110;
    house.fillStyle(FRAME).fillRoundedRect(xWindow - 43, -31, 86, 72, 17);
    house.fillStyle(BLUE).fillRoundedRect(xWindow - 38, -26, 76, 61, 13);
    house.fillStyle(0xe9ffff, 0.7).fillRoundedRect(xWindow - 31, -21, 62, 32, 11);
    house.lineStyle(3, FRAME).lineBetween(xWindow, -26, xWindow, 35);
    house.lineBetween(xWindow - 37, 3, xWindow + 37, 3);
    house.fillStyle(TEAL).fillRoundedRect(xWindow - 47, 33, 94, 12, 5);
  }
  house.fillStyle(FRAME).fillRoundedRect(-38, -32, 76, 104, 23);
  house.fillStyle(PERIWINKLE).fillRoundedRect(-31, -25, 62, 91, 18);
  house.fillStyle(0xffe7a6).fillCircle(18, 18, 5);

  house
    .fillStyle(FRAME)
    .beginPath()
    .moveTo(-216, -45)
    .lineTo(-161, -114)
    .lineTo(0, -160)
    .lineTo(161, -114)
    .lineTo(216, -45)
    .closePath()
    .fillPath();
  house
    .fillStyle(PERIWINKLE)
    .beginPath()
    .moveTo(-199, -51)
    .lineTo(-155, -108)
    .lineTo(0, -150)
    .lineTo(155, -108)
    .lineTo(199, -51)
    .closePath()
    .fillPath();
  house.fillStyle(BLUE).fillTriangle(-152, -107, 0, -149, -74, -55);
  house.fillStyle(0xccecf7).fillTriangle(0, -149, 154, -107, 73, -55);
  house.fillStyle(FRAME).fillRoundedRect(-214, -54, 428, 14, 7);
  nameplate(scene, x, y - 64, 'Crystal Cup Clubhouse', depth + 1);

  const exit = CRYSTAL_CUP_HUB_LAYOUT.brookExit.approach;
  nameplate(scene, exit.x, exit.y + 48, 'Crystal Brook', worldDepthForY(exit.y));
}

export function createCrystalRacewayClubhouse(scene: Phaser.Scene): void {
  const art = scene.add.graphics().setName('crystal-cup-clubhouse:interior');
  art.fillStyle(0x455772).fillRect(0, 0, 1280, 720);
  art.fillStyle(0x889cb4).fillRoundedRect(69, 96, 1142, 558, 42);
  art.fillStyle(ICE).fillRoundedRect(78, 104, 1124, 536, 36);
  art.fillStyle(0xc0dfe9).fillRoundedRect(78, 104, 1124, 131, 36);
  art.fillStyle(TEAL).fillRoundedRect(94, 214, 1092, 21, 9);
  art.lineStyle(2, 0xa1c4d4, 0.66);
  for (let y = 255; y <= 607; y += 44) art.lineBetween(95, y, 1185, y);
  art.fillStyle(PERIWINKLE).fillRoundedRect(430, 323, 420, 278, 37);
  art.lineStyle(3, 0xf1fbff, 0.9).strokeRoundedRect(441, 334, 398, 255, 31);
  for (const x of [345, 935]) {
    art.fillStyle(0xa5cfdb).fillEllipse(x, 371, 234, 106);
    art.lineStyle(3, 0xf4ffff, 0.92).strokeEllipse(x, 371, 222, 94);
    art.fillStyle(FRAME).fillRoundedRect(x - 67, 129, 134, 70, 14);
    art.fillStyle(0xb5d6e8).fillRoundedRect(x - 61, 135, 122, 58, 10);
    crystal(art, x - 25, 188, 43, BLUE);
    crystal(art, x + 2, 188, 49, PERIWINKLE);
    crystal(art, x + 30, 188, 38, BLUE);
  }
  art.fillStyle(FRAME).fillRoundedRect(528, 249, 224, 58, 13);
  art.fillStyle(TEAL).fillRoundedRect(533, 253, 214, 34, 9);
  art.fillStyle(ICE).fillRoundedRect(536, 253, 208, 9, 4);
  createRegionalCupTrophy(scene, 'crystal', 640, 235, 0.55)
    .setName('crystal-cup-clubhouse:trophy')
    .setDepth(2);
  nameplate(scene, 640, 156, 'Crystal Cup Clubhouse', 2);
  nameplate(scene, 640, 626, 'Raceway plaza', 2);
}
