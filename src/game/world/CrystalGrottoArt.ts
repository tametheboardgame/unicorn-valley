import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { FULL_COLUMNS, FULL_ROWS } from '../minigames/crystalarium/CrystalariumFullRules';
import { crystalShard } from './CrystalBrookDistrictPresentation';
import { CRYSTALARIUM_TABLE, GROTTO_POOL, GROTTO_WORKSHOP } from './MicroLocationTraversalMaps';

type Point = readonly [number, number];

function contour(
  art: Phaser.GameObjects.Graphics,
  colour: number,
  points: readonly Point[],
  alpha = 1,
): void {
  art.fillStyle(colour, alpha).fillPoints(
    points.map(([x, y]) => new Phaser.Math.Vector2(x, y)),
    true,
  );
}

type Art = Phaser.GameObjects.Graphics;

function glint(art: Art, x: number, y: number, size: number, colour: number): void {
  art.fillStyle(colour, 0.85);
  art.fillTriangle(x - size, y, x, y - size * 0.4, x + size, y);
  art.fillTriangle(x - size, y, x, y + size * 0.4, x + size, y);
  art.fillTriangle(x, y - size * 1.6, x - size * 0.38, y, x + size * 0.38, y);
  art.fillTriangle(x, y + size * 1.6, x - size * 0.38, y, x + size * 0.38, y);
}

function lantern(art: Art, x: number, y: number): void {
  for (const radius of [36, 24, 15]) {
    art.fillStyle(0xffbe59, 0.13).fillCircle(x, y, radius);
  }
  art.fillStyle(0x513243).fillRoundedRect(x - 8, y - 15, 16, 30, 5);
  art.fillStyle(0xffb24c).fillRoundedRect(x - 6, y - 11, 12, 22, 4);
  art.fillStyle(0xfff5ae).fillEllipse(x, y, 8, 18);
  art.fillStyle(0xe1934d).fillTriangle(x - 11, y - 11, x, y - 19, x + 11, y - 11);
}

function drawVault(art: Art): void {
  // Faceted ribs frame the three resonators. The centre of the vault is lit from above.
  art.fillStyle(0x191b3c).fillRect(0, 0, GAME_WIDTH, 225);
  for (const side of [-1, 1]) {
    const at = (x: number, y: number): Point => [640 + side * x, y];
    contour(art, 0x24365c, [at(0, 0), at(620, 0), at(640, 238), at(0, 230)]);
    contour(art, 0x305274, [at(0, 0), at(99, 0), at(173, 180), at(0, 225)]);
    contour(art, 0x203050, [at(100, 0), at(260, 0), at(313, 219), at(177, 199)]);
    contour(art, 0x393562, [at(90, 0), at(580, 0), at(398, 131), at(223, 153)]);
    contour(art, 0x272448, [at(40, 0), at(640, 0), at(640, 166), at(380, 89), at(161, 117)]);
    contour(art, 0x87eefe, [at(0, 0), at(44, 0), at(142, 245), at(0, 267)], 0.08);
    for (const [offset, bottom, width] of [
      [120, 199, 44],
      [154, 174, 32],
      [329, 170, 42],
      [363, 192, 27],
    ]) {
      const x = 640 + side * offset;
      art.fillStyle(0x396087).fillTriangle(x - width, 42, x + width, 42, x, bottom);
      art.fillStyle(0x72b7cd, 0.56).fillTriangle(x - width, 42, x - 8, 42, x, bottom);
      glint(art, x - 5, bottom - 30, 3, 0xcdfaff);
    }
    for (const distance of [175, 322]) {
      const x = 640 + distance * side;
      const y = distance === 175 ? 154 : 124;
      art.lineStyle(2, 0xd39260).lineBetween(x, 0, x, y);
      lantern(art, x, y);
    }
    // Natural shelves behind the floor, with a low highlight along the seam.
    contour(art, 0x242843, [
      at(0, 218),
      at(185, 185),
      at(329, 207),
      at(505, 185),
      at(640, 199),
      at(640, 252),
      at(280, 234),
      at(0, 228),
    ]);
    contour(art, 0x696588, [
      at(0, 225),
      at(348, 224),
      at(610, 209),
      at(640, 275),
      at(285, 250),
      at(0, 236),
    ]);
    contour(art, 0x38395b, [
      at(640, 172),
      at(577, 228),
      at(557, 345),
      at(578, 466),
      at(555, 579),
      at(640, 685),
    ]);
    contour(art, 0x242442, [at(640, 270), at(597, 330), at(614, 471), at(571, 580), at(640, 660)]);
    contour(art, 0x41415c, [
      at(640, 511),
      at(506, 635),
      at(355, 652),
      at(100, 640),
      at(72, 720),
      at(640, 720),
    ]);
    contour(art, 0x23203d, [
      at(640, 605),
      at(462, 658),
      at(339, 683),
      at(164, 663),
      at(92, 720),
      at(640, 720),
    ]);
    for (const [offset, foot, height] of [
      [603, 428, 118],
      [581, 441, 67],
      [574, 612, 99],
      [602, 628, 167],
      [523, 645, 54],
    ]) {
      crystalShard(art, 640 + offset * side, foot, height * 0.45, height, -side * 11, {
        face: 0x51578e,
        light: 0x9faeda,
        shadow: 0x2c335f,
        glimmer: 0x88bfde,
      });
    }
  }
}

function drawSingingPool(scene: Phaser.Scene): void {
  const water = scene.add.graphics(GROTTO_POOL.position).setName('crystal-grotto:pool');
  const rim = (index: number, width: number, height: number): Point => {
    const angle = (index * Math.PI) / 12;
    return [width * Math.cos(angle), height * Math.sin(angle)];
  };
  water.fillStyle(0x302441, 0.36).fillEllipse(0, 7, 383, 119);
  water.fillStyle(0x353354).fillEllipse(0, 2, 370, 112);
  for (let i = 0; i < 24; i++) {
    contour(water, [0x8c8cac, 0x787497, 0xa095ac][i % 3], [
      rim(i, 184, 54),
      rim(i + 0.96, 184, 54),
      rim(i + 0.96, 164, 43),
      rim(i, 164, 43),
    ]);
  }
  water.fillStyle(0x82e9db).fillEllipse(0, 0, 337, 88);
  water.fillStyle(0x278697).fillEllipse(0, 1, 324, 82);
  water.fillStyle(0x164969).fillEllipse(0, -4, 301, 68);
  water.fillStyle(0x153655).fillEllipse(0, -10, 244, 49);
  for (const [x, colour] of [
    [-96, 0x65caff],
    [0, 0x5ff3d6],
    [96, 0xd1a2ff],
  ]) {
    for (let i = 0; i < 7; i++) {
      const width = 43 - i * 5;
      water
        .fillStyle(colour, 0.48 - i * 0.045)
        .fillEllipse(x + Math.sin(i * 4) * 6, -22 + i * 6, width, 4);
    }
    glint(water, x + 12, -12, 4, 0xe0ffff);
  }
  const ripples = scene.add
    .graphics(GROTTO_POOL.position)
    .setName('crystal-grotto:pool-reflections');
  for (const size of [38, 84, 134]) {
    ripples.lineStyle(1.6, 0xabffff, 0.67).strokeEllipse(0, 0, size, size * 0.32);
  }
  scene.tweens.add({
    targets: ripples,
    scale: 1.55,
    alpha: 0,
    duration: 2400,
    repeat: -1,
    ease: 'Sine.Out',
  });
}

export function drawCrystalGrottoChamber(scene: Phaser.Scene): void {
  const room = scene.add.graphics().setName('crystal-grotto:room');
  room.fillStyle(0x756887).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  room.fillStyle(0x92859c).fillEllipse(640, 391, 1380, 536);
  room.fillStyle(0xa798a7).fillEllipse(640, 421, 1088, 406);
  for (let i = 0; i < 160; i++) {
    const x = 50 + ((i * 277) % 1180);
    const y = 245 + ((i * i * 11 + 89 * i) % 390);
    room.fillStyle(i % 2 ? 0xe8cbba : 0x534966, 0.14).fillEllipse(x, y, 5 + (i % 18), 3);
  }
  // Brass inlays follow the water on the open, walkable stone floor.
  for (const radius of [232, 239, 271]) {
    room.lineStyle(2, 0xfde2b7, 0.38).strokeEllipse(640, 460, radius * 2, radius * 0.78);
  }
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    glint(room, 640 + 255 * Math.cos(angle), 460 + 99 * Math.sin(angle), 5, 0xffe6bd);
  }
  drawVault(scene.add.graphics().setName('crystal-grotto:cavern-walls'));
  drawSingingPool(scene);
}

export function drawWorkshopDoor(scene: Phaser.Scene, open: boolean): void {
  const { x, y } = GROTTO_WORKSHOP.position;
  const art = scene.add
    .graphics({ x, y: y - 14 })
    .setName(open ? 'hornsmith-door-open' : 'hornsmith-door');
  // Stone voussoirs climb out of the adjoining wall. Each jamb ends on the top step.
  contour(art, 0x23233e, [
    [-145, 10],
    [-99, -121],
    [-35, -148],
    [41, -140],
    [112, -84],
    [131, -5],
    [68, 13],
  ]);
  contour(art, 0x434468, [
    [-130, -32],
    [-99, -121],
    [-35, -148],
    [-76, -36],
  ]);
  contour(art, 0x383857, [
    [81, -42],
    [41, -140],
    [112, -84],
    [131, -5],
  ]);
  art.fillStyle(0x191327).fillCircle(0, -56, 62).fillRect(-62, -56, 124, 64);
  for (let i = 0; i < 3; i++) {
    const w = 65 + i * 8;
    art.fillStyle(0x413452).fillRoundedRect(-w, i * 10, 2 * w, 14, 4);
    art.fillStyle(open ? 0xd69666 : 0x888299).fillRoundedRect(-w, i * 10, 2 * w, 8, 3);
  }
  if (open) {
    // Receding treads and the reflected light of the furnace lead into the passage.
    art.fillStyle(0x653040).fillCircle(0, -52, 44).fillRect(-44, -52, 88, 53);
    art.fillStyle(0xc45635).fillCircle(0, -46, 29).fillRect(-29, -46, 58, 47);
    art.fillStyle(0xffbc58).fillCircle(0, -42, 19).fillRect(-19, -42, 38, 42);
    art.fillStyle(0xffedaa).fillTriangle(-15, -24, 4, -54, 14, -24);
    for (let i = 0; i < 4; i++) {
      const half = 24 + i * 11;
      art.fillStyle(0x733945).fillRect(-half, i * 7 - 27, half * 2, 7);
      art.fillStyle(0xffb454).fillRect(-half, i * 7 - 27, half * 2, 2);
    }
    contour(
      art,
      0xffce65,
      [
        [-38, -2],
        [38, -2],
        [98, 68],
        [-98, 68],
      ],
      0.17,
    );
    art.fillStyle(0xffb75b, 0.12).fillEllipse(0, 31, 205, 81);
  } else {
    for (let i = -5; i < 5; i++) {
      const top = -56 - Math.sqrt(56 ** 2 - (i * 11 + 5.5) ** 2);
      art.fillStyle(i % 2 ? 0x88494a : 0x703c47).fillRect(i * 11 + 1, top, 10, -top);
    }
    for (const side of [-1, 1]) {
      for (const h of [-65, -18]) {
        art.fillStyle(0x39283b).fillRect(29 * side - 25, h, 50, 9);
        for (const dx of [10, 46]) art.fillStyle(0xffc66c).fillCircle(dx * side, h + 4, 2);
      }
      art.lineStyle(3, 0xf4bf66).strokeCircle(25 * side, -41, 6);
    }
  }
  const arch = (angle: number, r: number): Point => [
    Math.cos(angle) * r,
    -56 - Math.sin(angle) * r,
  ];
  for (let i = 0; i < 11; i++) {
    const start = (i * Math.PI) / 11;
    const end = ((i + 0.96) * Math.PI) / 11;
    const r = i === 5 ? 88 : 80;
    contour(art, i % 2 ? 0x666185 : 0x807695, [
      arch(start, 60),
      arch(end, 60),
      arch(end, r),
      arch(start, r),
    ]);
    contour(art, 0xd5b993, [arch(start, 59), arch(end, 59), arch(end, 62), arch(start, 62)]);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      art.fillStyle(i === 1 ? 0x686281 : 0x8c8297).fillRect(side * 70 - 11, i * 19 - 56, 22, 18);
    }
    art.fillStyle(0x484361).fillRect(side * 70 - 15, -5, 30, 10);
    lantern(art, side * 79, -55);
  }
  // The tools above the door identify the workshop even when the smith has gone inside.
  art.fillStyle(0x342339).fillCircle(0, -111, 21);
  art.lineStyle(2, 0xffc165).strokeCircle(0, -111, 19);
  art.lineStyle(4, 0xffcb79).lineBetween(-9, -101, 7, -119).lineBetween(0, -124, 13, -113);
  art.fillStyle(0xffe8a4).fillTriangle(-10, -117, -5, -121, 9, -100);
}

export function drawResonancePlinth(
  art: Phaser.GameObjects.Graphics,
  width: number,
  colour: number,
): void {
  const radius = width / 2 + 25;
  art.fillStyle(0x333042, 0.55).fillEllipse(1, 17, radius * 2.45, 37);
  contour(art, 0x52445d, [
    [-radius, 2],
    [-radius * 0.65, -18],
    [radius * 0.66, -17],
    [radius, 3],
    [radius * 0.81, 20],
    [-radius * 0.77, 22],
  ]);
  contour(art, 0x998177, [
    [-radius, 2],
    [-radius * 0.65, -18],
    [radius * 0.66, -17],
    [radius, 3],
    [radius * 0.55, 13],
    [-radius * 0.54, 14],
  ]);
  art.lineStyle(2, 0xf2d6a0, 0.7).strokeEllipse(0, 1, radius * 1.58, 19);
  art.fillStyle(colour, 0.36).fillEllipse(0, -2, radius * 1.4, 21);
}

export function drawCrystalariumTable(art: Phaser.GameObjects.Graphics): void {
  const halfWidth = CRYSTALARIUM_TABLE.width / 2;
  const back = -CRYSTALARIUM_TABLE.height / 2;
  const front = CRYSTALARIUM_TABLE.height / 2;
  const brass = 0xd7b76f;

  art.fillStyle(0x222335, 0.5).fillEllipse(0, front - 4, 201, 24);
  art.fillStyle(0x353746).fillRoundedRect(-76, 18, 152, front - 18, 8);
  art.fillStyle(0x706477).fillRoundedRect(-71, 26, 142, front - 31, 6);
  art.fillStyle(0x4c475f).fillRoundedRect(-50, 29, 100, 15, 6);

  // The visible tabletop widens towards the player. Every socket follows its plane.
  const lip = 25;
  const project = (x: number, y: number): Point => [
    x * (0.86 + (0.14 * (y - back)) / (lip - back)),
    y,
  ];
  const slab = (left: number, top: number, right: number, bottom: number): Point[] => [
    project(left, top),
    project(right, top),
    project(right, bottom),
    project(left, bottom),
  ];
  contour(art, 0x554b63, [
    [-halfWidth, lip],
    [halfWidth, lip],
    [89, 37],
    [-89, 37],
  ]);
  contour(art, brass, slab(-halfWidth, back, halfWidth, lip));
  contour(art, 0x183752, slab(-91, back + 3, 91, lip - 3));
  contour(art, 0x285271, slab(-86, back + 8, 43, lip - 6));
  contour(art, 0x102a45, slab(48, back + 8, 86, lip - 6));
  art.lineStyle(1.5, brass, 0.8).lineBetween(45, back + 9, 46, lip - 7);

  const gridLeft = -83;
  const gridTop = back + 10;
  const cellWidth = 18;
  const cellHeight = 10;
  for (let row = 0; row < FULL_ROWS; row += 1) {
    for (let column = 0; column < FULL_COLUMNS; column += 1) {
      const x = gridLeft + column * cellWidth;
      const y = gridTop + row * cellHeight;
      contour(art, 0x59819b, slab(x, y, x + 16, y + 8.5));
      contour(art, 0x112b45, slab(x + 1, y + 1, x + 15, y + 7.5));
    }
  }

  const blue = { face: 0x5cd7ff, light: 0xe5fbff, shadow: 0x247bb8, glimmer: 0x63a9f0 };
  const green = { face: 0x7ce2a3, light: 0xe2ffd5, shadow: 0x318762, glimmer: 0x85cb7b };
  const violet = { face: 0xc789f3, light: 0xf6d7ff, shadow: 0x7845a0, glimmer: 0xa17adb };
  const pieces = [
    { column: 1, row: 1, palette: blue },
    { column: 2, row: 1, palette: blue },
    { column: 4, row: 3, palette: green },
    { column: 3, row: 4, palette: violet },
  ];
  for (const { column, row, palette } of pieces) {
    const [x, y] = project(gridLeft + column * cellWidth + 8, gridTop + row * cellHeight + 7);
    art.fillStyle(palette.face, 0.27).fillEllipse(x, y - 1, 15, 8);
    crystalShard(art, x, y, 9, 14, 1, palette);
  }
  for (const [index, palette] of [blue, green, violet].entries()) {
    const [x, y] = project(65, back + 18 + index * 22);
    art.fillStyle(0x345570).fillEllipse(x, y, 29, 15);
    art.lineStyle(1.5, brass).strokeEllipse(x, y, 24, 12);
    art.fillStyle(palette.face, 0.38).fillEllipse(x, y - 2, 19, 7);
    crystalShard(art, x - 6, y - 1, 6, 11, -2, palette);
    crystalShard(art, x + 4, y - 1, 11, 18, 1, palette);
  }
  art.lineStyle(1.5, 0xe2c78c, 0.63).lineBetween(-80, 32, 80, 32);
  contour(art, 0xe2c78c, [
    [0, 32],
    [6, 39],
    [0, 46],
    [-6, 39],
  ]);
}
