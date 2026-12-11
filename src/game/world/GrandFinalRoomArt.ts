import type Phaser from 'phaser';
import { createUiText } from '../ui/UiPrimitives';
import { GRAND_FINAL_ROOMS, type GrandFinalRoomId } from './GrandFinalRooms';

const INK = 0x513d55;
const GOLD = 0xe8bd77;
const CUP_COLOURS = [0xdc8bb6, 0x85bfd9, 0x8cb17b, 0xeab56d] as const;
const CUP_NAMES = ['Rainbow Meadow', 'Crystal Brook', 'Whispering Woods', 'Starlight Beach'];

export function createGrandFinalRoomArt(scene: Phaser.Scene, roomId: GrandFinalRoomId): void {
  const welcome = roomId === 'welcome';
  const trim = welcome ? 0x73578c : 0x456e67;
  const wall = welcome ? 0xe0cdec : 0xd9e4d1;
  const mat = welcome ? 0xb184b8 : 0x75a494;
  const art = scene.add.graphics().setName(`grand-final-room:${roomId}`).setDepth(0);

  art.fillStyle(0x3f384e).fillRect(0, 0, 1280, 720);
  art.fillStyle(0x553e52).fillRoundedRect(110, 42, 1060, 629, 24);
  art.fillStyle(0xefdab7).fillRoundedRect(128, 151, 1024, 473, 15);
  for (let row = 0; row < 11; row++) {
    const y = 164 + row * 41;
    art.fillStyle(row % 2 === 0 ? 0xffedcf : 0xe3c7a4, 0.46).fillRect(132, y, 1016, 39);
    art.lineStyle(1, 0xaa825f, 0.38).lineBetween(132, y, 1148, y);
    for (let x = row % 2 ? 190 : 250; x < 1140; x += 150) {
      art.lineBetween(x, y, x, y + 39);
    }
  }
  art.fillStyle(wall).fillRoundedRect(128, 55, 1024, 116, 12);
  art.fillStyle(trim).fillRect(128, 151, 1024, 20);
  art.fillStyle(GOLD).fillRect(128, 168, 1024, 4);
  art.fillStyle(INK).fillRoundedRect(416, 77, 448, 57, 18);
  art.lineStyle(2, GOLD).strokeRoundedRect(420, 81, 440, 49, 16);

  for (const x of [240, 1040]) {
    art.fillStyle(trim).fillRoundedRect(x - 58, 68, 116, 72, 12);
    art.fillStyle(0x9fcee0).fillRoundedRect(x - 52, 74, 104, 58, 8);
    art.fillStyle(0xb9d5a2).fillTriangle(x - 52, 132, x + 25, 132, x - 11, 93);
    art.fillTriangle(x - 12, 132, x + 52, 132, x + 28, 99);
    art.lineStyle(3, trim).lineBetween(x, 74, x, 134);
    art.lineBetween(x - 51, 103, x + 51, 103);
  }

  art.fillStyle(0xa88173, 0.35).fillRoundedRect(440, 364, 400, 191, 88);
  art.fillStyle(mat).fillRoundedRect(446, 357, 388, 184, 87);
  art.lineStyle(3, GOLD).strokeRoundedRect(457, 366, 366, 166, 79);
  art.fillStyle(0xffffff, 0.2).fillCircle(640, 449, 52);
  art.fillStyle(GOLD).fillTriangle(640, 410, 610, 470, 670, 470);

  art.fillStyle(0x88655c).fillRoundedRect(428, 174, 424, 107, 16);
  art.fillStyle(INK).fillRoundedRect(436, 180, 408, 93, 11);
  art.lineStyle(2, GOLD).strokeRoundedRect(443, 186, 394, 80, 8);
  if (welcome) {
    art.fillStyle(0xf4e3be).fillRoundedRect(460, 191, 360, 70, 10);
    art.fillStyle(0x9bb388).fillRoundedRect(468, 197, 344, 58, 7);
    art.lineStyle(9, 0xf4e3be).lineBetween(640, 200, 640, 253);
    art.lineBetween(503, 222, 773, 222);
    for (const [x, y, colour] of [
      [640, 202, 0x74548b],
      [502, 221, 0x74548b],
      [773, 228, 0x527966],
      [640, 249, GOLD],
    ]) {
      art.fillStyle(INK).fillCircle(x, y, 8);
      art.fillStyle(colour).fillCircle(x, y, 5);
    }
  } else {
    CUP_COLOURS.forEach((colour, index) => {
      const x = 493 + 98 * index;
      art.fillStyle(colour).fillRoundedRect(x - 18, 198, 36, 21, 8);
      art.lineStyle(3, colour).strokeEllipse(x - 18, 205, 14, 12);
      art.strokeEllipse(x + 18, 205, 14, 12);
      art.fillStyle(GOLD).fillRect(x - 3, 219, 6, 8);
      art.fillRoundedRect(x - 11, 226, 22, 5, 2);
      label(scene, x, 250, CUP_NAMES[index], 13, '#fff0cd');
    });
  }

  art.fillStyle(INK).fillRoundedRect(887, 263, 174, 101, 16);
  art.fillStyle(trim).fillRoundedRect(893, 267, 162, 74, 11);
  art.fillStyle(wall).fillRoundedRect(904, 276, 64, 34, 7);
  art.fillRoundedRect(980, 276, 64, 34, 7);
  for (const x of [204, 1076]) {
    art.fillStyle(0xb87862).fillRoundedRect(x - 30, 492, 60, 47, 12);
    for (const dx of [-18, 0, 18]) {
      art.fillStyle(0x678c65).fillEllipse(x + dx, 490 - Math.abs(dx) / 2, 28, 54);
      art.fillStyle(GOLD).fillCircle(x + dx, 473 - Math.abs(dx) / 2, 5);
    }
  }

  art.fillStyle(trim).fillRoundedRect(128, 592, 434, 51, 13);
  art.fillRoundedRect(718, 592, 434, 51, 13);
  art.fillStyle(GOLD).fillRoundedRect(567, 601, 146, 57, 12);
  art.fillStyle(0xffe6aa).fillRoundedRect(574, 607, 132, 46, 9);
  label(scene, 640, 105, GRAND_FINAL_ROOMS[roomId].title, 28, '#fff0cd');
  label(scene, 640, 299, GRAND_FINAL_ROOMS[roomId].exhibit, 18, '#513d55');
  label(scene, 640, 628, 'Exit ↓', 23, '#513d55');
}

function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size: number,
  colour: string,
) {
  return createUiText(scene, x, y, text, {
    color: colour,
    fontSize: `${size}px`,
    fontStyle: 'bold',
  })
    .setOrigin(0.5)
    .setDepth(2);
}
