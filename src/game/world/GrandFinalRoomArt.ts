import Phaser from 'phaser';
import type { UnicartStyle } from '../economy/ChampionshipVillageShopService';
import { createRegionalCupTrophy } from '../racing/RainbowTrophyArt';
import { createUiText } from '../ui/UiPrimitives';
import { GRAND_FINAL_ROOMS, type GrandFinalRoomId } from './GrandFinalRooms';

const INK = 0x513d55;
const GOLD = 0xe8bd77;
const ROOM_COLOURS = {
  welcome: { trim: 0x73578c, wall: 0xe0cdec, mat: 0xb184b8, light: 0xffedcf, dark: 0xe3c7a4 },
  clubhouse: { trim: 0x456e67, wall: 0xd9e4d1, mat: 0x75a494, light: 0xffedcf, dark: 0xe3c7a4 },
  cafe: { trim: 0x985777, wall: 0xffd9dc, mat: 0xd886a2, light: 0xffead6, dark: 0xeabbab },
  showroom: { trim: 0x416c79, wall: 0xcae4e6, mat: 0x5f8c9b, light: 0xe0eff0, dark: 0xadc9cb },
} satisfies Record<GrandFinalRoomId, Record<string, number>>;
const CUP_PLACARDS = [
  ['meadow', 'Rainbow\nMeadow'],
  ['crystal', 'Crystal\nBrook'],
  ['woods', 'Whispering\nWoods'],
  ['beach', 'Starlight\nBeach'],
] as const;

export function createGrandFinalRoomArt(
  scene: Phaser.Scene,
  roomId: GrandFinalRoomId,
  championUnicart?: UnicartStyle,
): Phaser.GameObjects.Graphics | null {
  const { trim, wall, mat, light, dark } = ROOM_COLOURS[roomId];
  const art = scene.add.graphics().setName(`grand-final-room:${roomId}`).setDepth(0);

  art.fillStyle(0x3f384e).fillRect(0, 0, 1280, 720);
  art.fillStyle(0x553e52).fillRoundedRect(110, 42, 1060, 629, 24);
  art
    .fillStyle(roomId === 'showroom' ? 0xb4ced0 : 0xefdab7)
    .fillRoundedRect(128, 151, 1024, 473, 15);
  for (let row = 0; row < 11; row++) {
    const y = 164 + row * 41;
    art.fillStyle(row % 2 === 0 ? light : dark, 0.54).fillRect(132, y, 1016, 39);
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
  drawMatEmblem(art, roomId);

  art.fillStyle(0x88655c).fillRoundedRect(428, 174, 424, 107, 16);
  art.fillStyle(INK).fillRoundedRect(436, 180, 408, 93, 11);
  art.lineStyle(2, GOLD).strokeRoundedRect(443, 186, 394, 80, 8);
  let displayedUnicart = null;
  if (roomId === 'welcome') {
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
  } else if (roomId === 'clubhouse') {
    CUP_PLACARDS.forEach(([cup, name], index) => {
      const x = 493 + 98 * index;
      createRegionalCupTrophy(scene, cup, x, 219, 0.35)
        .setName(`grand-final-exhibit-trophy:${cup}`)
        .setDepth(1);
      label(scene, x, 252, name, 13, '#fff0cd');
    });
  } else if (roomId === 'cafe') {
    drawCafeDisplay(scene);
  } else {
    displayedUnicart = drawShowroomDisplay(scene, championUnicart);
  }
  if (roomId === 'cafe' || displayedUnicart) {
    art.fillStyle(trim).fillRoundedRect(249, 211, 178, 33, 10);
    label(scene, 338, 227, roomId === 'cafe' ? 'Buy treats' : 'Customise your kart', 15, '#fff0cd');
  }

  art.fillStyle(INK).fillRoundedRect(887, 263, 174, 101, 16);
  art.fillStyle(trim).fillRoundedRect(893, 267, 162, 74, 11);
  art.fillStyle(wall).fillRoundedRect(904, 276, 64, 34, 7);
  art.fillRoundedRect(980, 276, 64, 34, 7);
  if (roomId === 'cafe') {
    art.fillStyle(0xffeccc).fillRoundedRect(925, 312, 98, 20, 9);
    art.fillStyle(0xce7893).fillCircle(974, 321, 7);
  } else if (roomId === 'showroom') {
    art.fillStyle(0xeac070).fillRoundedRect(899, 324, 150, 9, 4);
    for (const x of [916, 974, 1031]) {
      art.fillStyle(INK).fillCircle(x, 298, 14);
      art.lineStyle(3, GOLD).strokeCircle(x, 298, 8);
    }
  }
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
  return displayedUnicart;
}

function drawMatEmblem(art: Phaser.GameObjects.Graphics, room: GrandFinalRoomId): void {
  art.fillStyle(0xffffff, 0.2).fillCircle(640, 449, 52);
  if (room === 'showroom') {
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 4; column++) {
        art
          .fillStyle((row + column) % 2 ? INK : 0xffefcd)
          .fillRect(608 + column * 16, 417 + row * 16, 16, 16);
      }
    }
  } else if (room === 'cafe') {
    art.fillStyle(0xffebd4).fillEllipse(640, 471, 62, 12);
    art.lineStyle(6, 0xffebd4).strokeCircle(660, 443, 11);
    art.fillRoundedRect(614, 428, 48, 35, { tl: 4, tr: 4, bl: 16, br: 16 });
    art.lineStyle(3, 0xffebd4).lineBetween(632, 419, 636, 407);
    art.lineBetween(646, 419, 650, 407);
  } else {
    art.fillStyle(GOLD).fillTriangle(640, 410, 610, 470, 670, 470);
  }
}

function drawCafeDisplay(scene: Phaser.Scene): void {
  const art = scene.add.graphics().setName('grand-final-cafe-treats').setDepth(1);
  art.fillStyle(0xa76789).fillRoundedRect(445, 188, 390, 75, 8);
  art.fillStyle(0xf4bfd1).fillRoundedRect(452, 195, 376, 47, 6);
  for (const x of [509, 640, 771]) {
    art.fillStyle(0xffeed1).fillEllipse(x, 231, 81, 12);
  }
  for (const x of [484, 508, 533]) {
    art.fillStyle(0xaa6258).fillEllipse(x, 220, 28, 18);
    art.fillStyle(0xe6a36c).fillEllipse(x, 216, 25, 14);
    art.fillStyle(0x985775).fillCircle(x + 3, 214, 4);
  }
  for (const [x, y] of [
    [620, 215],
    [642, 208],
    [661, 219],
  ]) {
    art.fillStyle(0xbf7a54).fillPoints(starPoints(x, y + 2), true);
    art.fillStyle(0xffd795).fillPoints(starPoints(x, y), true);
  }
  for (const x of [756, 784]) {
    art.fillStyle(0xfffbdf).fillRoundedRect(x - 9, 202, 18, 28, 5);
    art.fillStyle(0xe77caa).fillRoundedRect(x - 7, 211, 14, 17, 4);
    art.lineStyle(2, 0x749677).lineBetween(x + 5, 218, x + 9, 198);
    art.fillStyle(GOLD).fillCircle(x - 7, 204, 5);
  }
  for (const [x, name] of [
    [509, 'Berry buns'],
    [640, 'Star biscuits'],
    [771, 'Pink lemonade'],
  ] as const) {
    label(scene, x, 252, name, 13, '#fff6e4');
  }
}

function starPoints(x: number, y: number): Phaser.Math.Vector2[] {
  return Array.from({ length: 10 }, (_, index) => {
    const angle = (index * Math.PI) / 5 - Math.PI / 2;
    const radius = index % 2 ? 5 : 11;
    return new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  });
}

function drawShowroomDisplay(
  scene: Phaser.Scene,
  championUnicart?: UnicartStyle,
): Phaser.GameObjects.Graphics | null {
  for (const [x, name, colour] of [
    [489, 'Blossom', 0xd88fba],
    [574, 'Crystal', 0x80cbd8],
    [659, 'Golden', 0xe5ad59],
  ] as const) {
    const model = scene.add.graphics({ x, y: 218 }).setScale(0.57).setDepth(1);
    drawDisplayKart(model, { body: colour, trim: GOLD, decal: 'none' });
    label(scene, x, 252, name, 13, '#fff6e4');
  }
  const bay = scene.add.graphics({ x: 772, y: 218 }).setDepth(1);
  bay.fillStyle(0x28263d).fillRoundedRect(-61, -30, 122, 74, 10);
  bay.lineStyle(2, GOLD, 0.7).strokeRoundedRect(-60, -29, 120, 72, 9);
  if (championUnicart) {
    const kart = scene.add
      .graphics({ x: 772, y: 216 })
      .setName('grand-final-owned-unicart')
      .setScale(0.61)
      .setDepth(1);
    drawDisplayKart(kart, championUnicart);
    label(scene, 772, 251, 'Your Unicart', 13, '#fff1c9');
    return kart;
  }
  bay.setName('grand-final-unicart-vacant-bay');
  bay.lineStyle(3, GOLD).strokeRoundedRect(-7, -19, 14, 15, 6);
  bay.fillStyle(GOLD).fillRoundedRect(-10, -11, 20, 13, 4);
  label(scene, 772, 234, 'Champion Unicart\nWin the Grand Final', 10, '#fff1c9');
  return null;
}

export function drawDisplayKart(
  art: Phaser.GameObjects.Graphics,
  { body, trim, decal }: UnicartStyle,
): void {
  art.clear();
  art.fillStyle(0x2b263a, 0.35).fillEllipse(0, 24, 112, 31);
  for (const side of [-1, 1]) {
    art.fillStyle(0x262738).fillRoundedRect(side * 39 - 15, -32, 30, 38, 8);
    art.fillRoundedRect(side * 39 - 15, 14, 30, 38, 8);
    art.fillStyle(trim).fillCircle(side * 39, 32, 6);
  }
  art.fillStyle(INK).fillRoundedRect(-37, -44, 74, 89, 23);
  art.fillStyle(body).fillRoundedRect(-33, -41, 66, 82, 20);
  art.fillStyle(0xffffff, 0.24).fillRoundedRect(-24, -34, 11, 61, 6);
  art.fillStyle(0x574c66).fillRoundedRect(-21, -3, 42, 37, 12);
  art.fillStyle(0xa6dce6).fillRoundedRect(-22, -23, 44, 14, 7);
  art.lineStyle(5, trim).strokeCircle(0, -2, 10);
  art.fillStyle(0xffeab2).fillCircle(-17, -35, 4).fillCircle(17, -35, 4);
  if (decal === 'star') art.fillStyle(trim).fillPoints(starPoints(0, -31), true);
  if (decal === 'stripe') {
    art.fillStyle(trim).fillRect(-27, -30, 5, 59).fillRect(22, -30, 5, 59);
  }
  art.fillStyle(trim).fillRoundedRect(-44, 34, 88, 8, 4);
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
    align: 'center',
  })
    .setOrigin(0.5)
    .setDepth(2);
}
