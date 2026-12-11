import type Phaser from 'phaser';
import { createUiText } from '../ui/UiPrimitives';
import { type ArcadeCabinet, STARLIGHT_ARCADE_CABINETS } from './StarlightArcadeMap';

const INK = 0x423351;
const GOLD = 0xffdb99;

export function createStarlightArcadeArt(scene: Phaser.Scene): void {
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

  for (const cabinet of STARLIGHT_ARCADE_CABINETS) drawCabinet(scene, cabinet);
}

function drawCabinet(scene: Phaser.Scene, cabinet: ArcadeCabinet): void {
  const { x, y } = cabinet.display;
  const art = scene.add.graphics({ x, y }).setName(`starlight-cabinet:${cabinet.id}`).setDepth(1);
  art.fillStyle(0x563d55, 0.29).fillEllipse(0, 74, 228, 38);
  art.fillStyle(INK).fillRoundedRect(-101, -95, 202, 174, 17);
  art.fillStyle(cabinet.colour).fillRoundedRect(-92, -88, 184, 153, 13);
  art.fillStyle(cabinet.light).fillRoundedRect(-86, -82, 172, 26, 7);
  art.fillStyle(0x35364c).fillRoundedRect(-77, -50, 154, 83, 11);
  const lily = cabinet.id === 'lily-pad-leap';
  art.fillStyle(lily ? 0x5da4b8 : 0x363961).fillRoundedRect(-69, -42, 138, 67, 7);
  if (lily) drawLilyScreen(art);
  else drawLanternScreen(art);
  art.fillStyle(0x392c49).fillRoundedRect(-91, 32, 182, 30, 8);
  art.fillStyle(GOLD).fillCircle(-45, 45, 10);
  art.fillStyle(0xe997c3).fillCircle(42, 43, 7);
  art.fillStyle(cabinet.light).fillCircle(62, 47, 6);
  art.fillStyle(0xffe8be).fillRoundedRect(-42, 67, 84, 4, 2);
  for (const x of [-21, 0, 21]) sparkle(art, x, -69, 7, INK);
  label(scene, x, y + 104, cabinet.title, 22, '#4c3455');
}

function drawLilyScreen(art: Phaser.GameObjects.Graphics): void {
  for (const [x, y] of [
    [-42, 9],
    [-3, 4],
    [38, -2],
  ]) {
    art.fillStyle(0x8cc783).fillEllipse(x, y, 34, 15);
    art.lineStyle(2, 0x518e75).lineBetween(x, y, x + 13, y + 6);
  }
  art.fillStyle(0x4b8168).fillEllipse(-3, -8, 29, 18);
  art.fillStyle(0xc5e69b).fillCircle(-12, -15, 6).fillCircle(6, -15, 6);
  art.fillStyle(INK).fillCircle(-12, -15, 2).fillCircle(6, -15, 2);
}

function drawLanternScreen(art: Phaser.GameObjects.Graphics): void {
  art.fillStyle(0xe2a96f).fillRoundedRect(-16, -25, 32, 36, 7);
  art.fillStyle(0xffdb91).fillRoundedRect(-11, -20, 22, 24, 5);
  art.lineStyle(2, 0xffefb7).strokeCircle(0, -27, 7);
  for (const [x, y, scale] of [
    [-37, -23, 6],
    [38, 6, 7],
    [28, -22, 4],
    [-44, 9, 4],
  ]) {
    sparkle(art, x, y, scale, GOLD);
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
): void {
  createUiText(scene, x, y, text, {
    color: colour,
    fontSize: `${size}px`,
    fontStyle: 'bold',
  })
    .setOrigin(0.5)
    .setDepth(2);
}
