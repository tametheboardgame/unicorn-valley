import type Phaser from 'phaser';
import { createUiText } from '../ui/UiPrimitives';
import type { ItemId } from '../../content/contentTypes';
import { ARCADE_ROUND_PRICE } from '../economy/StarlightArcadeService';
import {
  PEARL_PITCH_CABINET,
  STARLIGHT_PRIZE_COUNTER,
  STARLIGHT_REELS_CABINET,
} from './StarlightArcadeMap';

const INK = 0x423351;
const GOLD = 0xffdb99;

export function createStarlightArcadeArt(scene: Phaser.Scene): Phaser.GameObjects.Text {
  const art = scene.add.graphics().setName('starlight-arcade-interior').setDepth(0);
  art.fillStyle(0x322943).fillRect(0, 0, 1280, 720);
  art.fillStyle(0x5c466a).fillRoundedRect(104, 51, 1072, 626, 35);
  art.fillStyle(0xe0b99f).fillRoundedRect(127, 160, 1026, 487, 18);
  for (let row = 0; row < 11; row++) {
    const y = 181 + row * 40;
    art.fillStyle(row % 2 ? 0xe4bd9e : 0xf4d4b2).fillRect(131, y, 1018, 38);
    art.lineStyle(2, 0xb88687, 0.44).lineBetween(131, y, 1149, y);
    for (let x = row % 2 ? 228 : 158; x < 1140; x += 159) {
      art.lineBetween(x, y, x, y + 38);
    }
  }
  art.fillStyle(0x645382).fillRoundedRect(128, 67, 1024, 127, 15);
  art.fillStyle(0x8d6598).fillRect(134, 78, 1012, 98);
  art.fillStyle(GOLD).fillRect(131, 177, 1018, 4);
  art.fillStyle(0x4a385d).fillRect(130, 181, 1020, 15);
  for (const x of [242, 1038]) {
    art.fillStyle(INK).fillRoundedRect(x - 69, 94, 138, 61, 25);
    art.fillStyle(0x8ecdcf).fillRoundedRect(x - 62, 100, 124, 47, 20);
    art.fillStyle(0x5998b4).fillEllipse(x, 132, 122, 26);
    art.fillStyle(0xffe5ae).fillCircle(x - 33, 116, 10);
    art.lineStyle(3, 0xd8ebd7, 0.75).lineBetween(x - 10, 130, x + 38, 130);
  }
  art.fillStyle(INK).fillRoundedRect(435, 85, 410, 70, 22);
  art.lineStyle(2, GOLD).strokeRoundedRect(441, 91, 398, 58, 18);
  for (const x of [458, 822]) {
    art.fillStyle(GOLD).fillCircle(x, 120, 5);
  }
  label(scene, 640, 120, 'Starlight Arcade', 34, '#fff1ca');

  art.fillStyle(0xa87587, 0.42).fillRoundedRect(405, 421, 470, 149, 62);
  art.fillStyle(0x5a809d).fillRoundedRect(411, 416, 458, 145, 61);
  art.lineStyle(3, GOLD).strokeRoundedRect(425, 428, 430, 121, 50);
  for (const [x, y, scale] of [
    [640, 488, 24],
    [590, 506, 10],
    [689, 467, 12],
  ]) {
    sparkle(art, x, y, scale, 0xf9e2ac);
  }
  art.fillStyle(0x5a466a).fillRoundedRect(128, 603, 430, 49, 10);
  art.fillRoundedRect(722, 603, 430, 49, 10);
  art.fillStyle(0xe0a66d).fillRoundedRect(568, 611, 144, 53, 10);
  art.fillStyle(GOLD).fillRoundedRect(576, 617, 128, 41, 8);
  label(scene, 640, 636, 'Exit ↓', 22, '#513754');

  drawCabinet(scene);
  drawReelsCabinet(scene);
  drawPrizeCounter(scene);
  art.fillStyle(0x534267).fillRoundedRect(540, 162, 200, 37, 14);
  art.lineStyle(2, GOLD, 0.8).strokeRoundedRect(544, 166, 192, 29, 11);
  return label(scene, 640, 180, '', 18, '#fff1ca').setName('starlight-arcade-tickets');
}

function drawCabinet(scene: Phaser.Scene): void {
  const { x, y } = PEARL_PITCH_CABINET.display;
  const art = scene.add.graphics({ x, y }).setName('starlight-cabinet:pearl-pitch').setDepth(1);
  art.fillStyle(0x563d55, 0.29).fillEllipse(0, 74, 228, 38);
  art.fillStyle(INK).fillRoundedRect(-101, -95, 202, 174, 17);
  art.fillStyle(0x477c87).fillRoundedRect(-92, -88, 184, 153, 13);
  art.fillStyle(0xf0c48d).fillRoundedRect(-86, -82, 172, 26, 7);
  art.fillStyle(0x35364c).fillRoundedRect(-77, -50, 154, 83, 11);
  art.fillStyle(0x5da4b8).fillRoundedRect(-69, -42, 138, 67, 7);
  art.fillStyle(0xfad18e).fillEllipse(0, -25, 52, 22);
  art.fillStyle(0x40748c).fillEllipse(0, -25, 37, 12);
  art.lineStyle(2, 0xe6e8d3, 0.85).lineBetween(0, -10, 0, 11);
  art.fillStyle(0xffedce).fillCircle(0, 12, 10);
  art.fillStyle(0xffffff).fillCircle(-3, 9, 4);
  art.fillStyle(0x392c49).fillRoundedRect(-91, 32, 182, 30, 8);
  art.fillStyle(GOLD).fillCircle(-45, 45, 10);
  art.fillStyle(0xe997c3).fillCircle(42, 43, 7);
  art.fillStyle(0x9cdbcd).fillCircle(62, 47, 6);
  art.fillStyle(0xffe8be).fillRoundedRect(-42, 67, 84, 4, 2);
  label(scene, x, y - 69, PEARL_PITCH_CABINET.title, 19, '#4c3455');
  label(scene, x, y + 120, `${ARCADE_ROUND_PRICE} sparkle`, 17, '#4c3455');
}

function drawReelsCabinet(scene: Phaser.Scene): void {
  const { x, y } = STARLIGHT_REELS_CABINET.display;
  const art = scene.add.graphics({ x, y }).setName('starlight-cabinet:starlight-reels').setDepth(1);
  art.fillStyle(0x563d55, 0.29).fillEllipse(0, 74, 226, 38);
  art.fillStyle(INK).fillRoundedRect(-101, -95, 202, 174, 17);
  art.fillStyle(0x825d8a).fillRoundedRect(-92, -88, 184, 153, 13);
  art.fillStyle(GOLD).fillRoundedRect(-85, -80, 170, 25, 10);
  for (const offset of [-54, 0, 54]) {
    art.fillStyle(0xffe4bc).fillRoundedRect(offset - 24, -39, 48, 57, 7);
    art.fillStyle(INK).fillRoundedRect(offset - 20, -35, 40, 49, 5);
    sparkle(art, offset, -11, 13, offset === 0 ? 0xf3c0d7 : GOLD);
  }
  art.fillStyle(INK).fillRoundedRect(-87, 30, 174, 24, 8);
  art.fillStyle(0x99d6c7).fillCircle(0, 42, 10);
  label(scene, x, y - 67, STARLIGHT_REELS_CABINET.title, 19, '#4c3455');
  label(scene, x, y + 120, `${ARCADE_ROUND_PRICE} sparkle`, 17, '#4c3455');
}

function drawPrizeCounter(scene: Phaser.Scene): void {
  const { x, y } = STARLIGHT_PRIZE_COUNTER.display;
  const art = scene.add.graphics({ x, y }).setName('starlight-prize-counter').setDepth(1);
  art.fillStyle(0x563d55, 0.28).fillEllipse(0, 75, 278, 40);
  art.fillStyle(INK).fillRoundedRect(-127, -83, 254, 158, 16);
  art.fillStyle(0x765987).fillRoundedRect(-118, -75, 236, 137, 10);
  art.fillStyle(0xa6799a).fillRoundedRect(-106, 27, 212, 33, 7);
  art.fillStyle(0xf3cb9b).fillRoundedRect(-125, 9, 250, 20, 6);
  art.fillStyle(0x574a76).fillRoundedRect(-97, -63, 194, 73, 10);
  art.fillStyle(0x876d96).fillRoundedRect(-90, -56, 180, 58, 8);
  art.lineStyle(2, GOLD, 0.82).lineBetween(-97, -9, 97, -9);
  for (const [offset, id] of [
    [-52, 'item:moon-shell-pin'],
    [52, 'item:pier-lantern-charm'],
  ] as const) {
    const prize = scene.add.graphics({ x: x + offset, y: y - 30 }).setDepth(2);
    drawArcadePrize(prize, id);
  }
  label(scene, x, y + 104, STARLIGHT_PRIZE_COUNTER.title, 24, '#4c3455');
}

export function drawArcadePrize(art: Phaser.GameObjects.Graphics, id: ItemId): void {
  if (id === 'item:moon-shell-pin') {
    art.fillStyle(0x63597c).fillEllipse(0, 15, 38, 9);
    art.fillStyle(0xf3c8cb).fillEllipse(0, 1, 44, 32);
    art.fillStyle(0xffe6d5).fillEllipse(-2, -4, 35, 22);
    art.lineStyle(2, 0xd891a5).lineBetween(-2, 10, -12, -9);
    art.lineBetween(2, 10, 11, -9);
    sparkle(art, 11, -8, 8, 0xfff7cd);
  } else {
    art.lineStyle(3, 0xffdd9f).strokeCircle(0, -15, 6);
    art.fillStyle(0xab7959).fillRoundedRect(-15, -12, 30, 31, 7);
    art.fillStyle(0xffcc82).fillRoundedRect(-10, -7, 20, 21, 5);
    art.fillStyle(0xffeab8).fillCircle(0, 2, 6);
    art.fillStyle(0xf3af76).fillRoundedRect(-19, 12, 38, 7, 3);
  }
}

function sparkle(
  art: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  size: number,
  colour: number,
): void {
  art.fillStyle(colour).fillTriangle(x, y - size, x - size * 0.38, y, x + size * 0.38, y);
  art.fillTriangle(x, y + size, x - size * 0.38, y, x + size * 0.38, y);
  art.fillTriangle(x - size, y, x, y - size * 0.34, x, y + size * 0.34);
  art.fillTriangle(x + size, y, x, y - size * 0.34, x, y + size * 0.34);
}

function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size: number,
  colour: string,
): Phaser.GameObjects.Text {
  return createUiText(scene, x, y, text, {
    color: colour,
    fontSize: `${size}px`,
    fontStyle: 'bold',
  })
    .setOrigin(0.5)
    .setDepth(2);
}
