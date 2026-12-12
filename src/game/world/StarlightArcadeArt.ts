import type Phaser from 'phaser';
import { createUiText } from '../ui/UiPrimitives';
import { ARCADE_ROUND_PRICE } from '../economy/StarlightArcadeService';
import {
  CLOUD_CLAW_CABINET,
  PEARL_PITCH_CABINET,
  STARLIGHT_ARCADE_BENCHES,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_MAP,
  STARLIGHT_PRIZE_COUNTER,
  STARLIGHT_REELS_CABINET,
} from './StarlightArcadeMap';
import { worldDepthForY } from './WorldDepth';

const INK = 0x423351;
const GOLD = 0xffdb99;

export function createStarlightArcadeArt(scene: Phaser.Scene): Phaser.GameObjects.Text {
  const art = scene.add.graphics().setName('starlight-arcade-interior').setDepth(0);
  const { width, height } = STARLIGHT_ARCADE_MAP;
  art.fillStyle(0x27213b).fillRect(0, 0, width, height);
  art.fillStyle(0x3f355b).fillRoundedRect(55, 54, 1790, 950, 48);
  art.fillStyle(0xe1bb98).fillRect(102, 186, 1696, 766);
  for (let row = 0; row < 20; row++) {
    const y = 186 + row * 38;
    art.fillStyle(row % 2 ? 0xf2cfaa : 0xeac09e).fillRect(102, y, 1696, 37);
    art.lineStyle(2, 0xb4808b, 0.33).lineBetween(102, y, 1798, y);
    for (let x = row % 2 ? 154 : 225; x < 1780; x += 150) art.lineBetween(x, y, x, y + 37);
  }

  art.fillStyle(0x5e497e).fillRoundedRect(94, 69, 1712, 136, 30);
  art.fillStyle(0x7a5c93).fillRect(104, 98, 1692, 95);
  art.fillStyle(GOLD).fillRect(102, 199, 1696, 4);
  art.fillStyle(INK).fillRoundedRect(700, 100, 500, 81, 23);
  art.lineStyle(3, GOLD).strokeRoundedRect(707, 107, 486, 67, 19);
  label(scene, 950, 140, 'Starlight Arcade', 42, '#fff1ca');
  for (const x of [240, 521, 1379, 1660]) {
    art.fillStyle(INK).fillRoundedRect(x - 87, 102, 174, 75, 26);
    art.fillStyle(0x809fbe).fillRoundedRect(x - 79, 108, 158, 62, 23);
    art.fillStyle(0xb2d7d1).fillEllipse(x, 152, 151, 24);
    sparkle(art, x - 26, 131, 11, 0xffe4ae);
    sparkle(art, x + 34, 133, 6, 0xffe4ae);
  }

  art.fillStyle(0x69658c).fillRoundedRect(245, 354, 523, 265, 34);
  art.fillStyle(0x426479).fillRoundedRect(1180, 354, 506, 265, 34);
  art.lineStyle(3, 0xf8d797, 0.78).strokeRoundedRect(254, 363, 505, 247, 28);
  art.strokeRoundedRect(1189, 363, 488, 247, 28);
  art.fillStyle(0x527d91).fillRoundedRect(807, 525, 286, 411, 76);
  art.lineStyle(4, GOLD).strokeRoundedRect(819, 537, 262, 387, 63);
  for (const [x, y, size] of [
    [950, 692, 32],
    [888, 724, 13],
    [1012, 651, 13],
  ]) {
    sparkle(art, x, y, size, 0xf8deb0);
  }
  const counterSign = STARLIGHT_PRIZE_COUNTER.sign;
  sign(scene, art, counterSign.x, counterSign.y, 218, '↑ Prize Counter');
  sign(scene, art, 506, 325, 232, 'Skill Cabinets');
  sign(scene, art, 1400, 325, 224, 'Reel Gallery');
  for (const { x, y, width: benchWidth, height: benchHeight } of STARLIGHT_ARCADE_BENCHES) {
    art.fillStyle(INK).fillRoundedRect(x - benchWidth / 2, y - 36, benchWidth, benchHeight, 23);
    art
      .fillStyle(0xad86ab)
      .fillRoundedRect(x - benchWidth / 2 + 8, y - 27, benchWidth - 16, 43, 18);
    art.fillStyle(GOLD).fillRoundedRect(x - benchWidth / 2 + 14, y + 16, benchWidth - 28, 8, 4);
  }
  for (const { x, y, width: w, height: h, id } of STARLIGHT_ARCADE_MAP.colliders) {
    if (id.endsWith('counter-wall')) {
      art.fillStyle(0x644d72).fillRoundedRect(x - w / 2, y - h / 2, w, h, 13);
      art.lineStyle(3, GOLD).lineBetween(x, y - h / 2 + 15, x, y + h / 2 - 12);
    }
    if (id.startsWith('front-')) {
      art.fillStyle(0x574269).fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    }
  }
  const exit = STARLIGHT_ARCADE_EXIT;
  sign(scene, art, exit.x, exit.y, 132, 'Exit ↓');
  drawCabinet(scene);
  drawClawCabinet(scene);
  drawReelsCabinet(scene);
  drawPrizeCounter(scene);
  art.fillStyle(0x534267).fillRoundedRect(840, 411, 220, 36, 14);
  art.lineStyle(2, GOLD, 0.8).strokeRoundedRect(844, 414, 212, 30, 11);
  return label(scene, 950, 429, '', 18, '#fff1ca').setName('starlight-arcade-tickets');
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

function drawClawCabinet(scene: Phaser.Scene): void {
  const { x, y } = CLOUD_CLAW_CABINET.display;
  const art = scene.add.graphics({ x, y }).setName('starlight-cabinet:cloud-claw').setDepth(1);
  art.fillStyle(INK).fillRoundedRect(-101, -95, 202, 174, 17);
  art.fillStyle(0xac76a2).fillRoundedRect(-92, -88, 184, 153, 13);
  art.fillStyle(GOLD).fillRoundedRect(-85, -80, 170, 25, 10);
  art.fillStyle(0x494967).fillRoundedRect(-80, -48, 160, 87, 13);
  art.fillStyle(0x9bb3c9).fillRoundedRect(-73, -41, 146, 73, 9);
  art.lineStyle(4, 0xffedc8).lineBetween(0, -38, 0, -18);
  art.lineBetween(0, -18, -12, -10).lineBetween(0, -18, 12, -10);
  for (const [offset, colour] of [
    [-48, 0xefabc4],
    [0, 0xfad48d],
    [48, 0x9fdbca],
  ]) {
    art.fillStyle(colour).fillRoundedRect(offset - 17, 4, 34, 25, 10);
  }
  art.fillStyle(INK).fillRoundedRect(-74, 42, 148, 20, 7);
  label(scene, x, y - 67, CLOUD_CLAW_CABINET.title, 19, '#4c3455');
  label(scene, x, y + 117, `${ARCADE_ROUND_PRICE} sparkle`, 17, '#fff1ca');
}

function drawPrizeCounter(scene: Phaser.Scene): void {
  const { x, y, width } = STARLIGHT_PRIZE_COUNTER.display;
  const art = scene.add
    .graphics({ x, y })
    .setName('starlight-prize-counter')
    .setDepth(worldDepthForY(y + 42));
  art.fillStyle(INK).fillRoundedRect(-width / 2, -48, width, 96, 22);
  art.fillStyle(0x93749f).fillRoundedRect(-width / 2 + 9, -37, width - 18, 71, 15);
  art.fillStyle(0xf9d797).fillRoundedRect(-width / 2, -39, width, 16, 9);
  art.fillStyle(0x5e4a76).fillRoundedRect(-122, -14, 244, 41, 15);
  label(scene, x, y + 6, STARLIGHT_PRIZE_COUNTER.title, 25, '#fff1ca').setDepth(
    worldDepthForY(y + 43),
  );
  sparkle(art, -146, 8, 10, GOLD);
  sparkle(art, 146, 8, 10, GOLD);
}

function sign(
  scene: Phaser.Scene,
  art: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  value: string,
): void {
  art.fillStyle(INK).fillRoundedRect(x - width / 2, y - 22, width, 44, 15);
  art.lineStyle(2, GOLD).strokeRoundedRect(x - width / 2 + 4, y - 18, width - 8, 36, 12);
  label(scene, x, y, value, 22, '#fff1ca');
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
