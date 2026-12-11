import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { FULL_COLUMNS, FULL_ROWS } from '../minigames/crystalarium/CrystalariumFullRules';
import { crystalShard } from './CrystalBrookDistrictPresentation';
import { CRYSTALARIUM_TABLE } from './MicroLocationTraversalMaps';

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

const SHORE: readonly Point[] = [
  [282, 475],
  [310, 436],
  [373, 410],
  [497, 401],
  [575, 413],
  [649, 393],
  [745, 399],
  [844, 420],
  [931, 440],
  [979, 477],
  [960, 511],
  [890, 530],
  [782, 546],
  [668, 540],
  [557, 551],
  [459, 543],
  [359, 534],
  [304, 512],
];

export function drawCrystalGrottoChamber(scene: Phaser.Scene): void {
  const room = scene.add.graphics().setName('crystal-grotto:room');
  room
    .fillGradientStyle(0x141b31, 0x203745, 0x5e4c5b, 0x3c5863)
    .fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Warm sandstone surrounds the cool water, tracing the walkable ring.
  contour(room, 0x827580, [
    [95, 465],
    [191, 333],
    [346, 278],
    [523, 288],
    [656, 265],
    [821, 276],
    [1038, 239],
    [1155, 268],
    [1203, 402],
    [1183, 557],
    [1099, 627],
    [853, 674],
    [445, 692],
    [218, 635],
    [122, 560],
  ]);
  contour(room, 0x6b6576, [
    [87, 513],
    [228, 536],
    [448, 601],
    [617, 609],
    [766, 596],
    [948, 561],
    [1126, 521],
    [1216, 495],
    [1183, 582],
    [1034, 645],
    [838, 675],
    [635, 691],
    [404, 682],
    [215, 635],
    [111, 569],
  ]);
  contour(
    room,
    0xa3918d,
    [
      [113, 488],
      [216, 382],
      [381, 319],
      [578, 315],
      [697, 296],
      [907, 314],
      [1066, 276],
      [1144, 301],
      [1177, 380],
      [1146, 455],
      [1061, 518],
      [978, 542],
      [832, 556],
      [670, 590],
      [468, 568],
      [304, 567],
      [174, 532],
    ],
    0.46,
  );
  for (let i = 0; i < 130; i += 1) {
    const x = 122 + ((i * 167) % 1050);
    const y = 277 + ((i * 73) % 375);
    const size = 5 + ((i * 19) % 26);
    room.fillStyle(i % 3 === 0 ? 0xe1b6a1 : 0x544d65, 0.18).fillEllipse(x, y, size, 2 + (i % 4));
  }

  const vault = scene.add.graphics().setName('crystal-grotto:cavern-walls');
  contour(vault, 0x24233b, [
    [0, 0],
    [1280, 0],
    [1280, 187],
    [1138, 122],
    [1024, 158],
    [938, 169],
    [791, 120],
    [680, 158],
    [525, 184],
    [422, 157],
    [312, 205],
    [210, 292],
    [93, 448],
    [0, 500],
  ]);
  contour(vault, 0x34314e, [
    [0, 71],
    [196, 60],
    [381, 24],
    [535, 71],
    [688, 40],
    [778, 53],
    [700, 125],
    [537, 156],
    [431, 135],
    [309, 181],
    [230, 250],
    [119, 337],
    [43, 409],
    [0, 429],
  ]);
  contour(vault, 0x32495b, [
    [827, 0],
    [1028, 0],
    [1091, 46],
    [1192, 40],
    [1280, 106],
    [1280, 577],
    [1215, 530],
    [1197, 450],
    [1211, 330],
    [1138, 256],
    [1141, 161],
    [1077, 111],
    [994, 98],
    [917, 140],
    [804, 128],
  ]);
  contour(vault, 0x23283e, [
    [0, 180],
    [112, 207],
    [158, 289],
    [125, 388],
    [95, 474],
    [111, 582],
    [177, 651],
    [278, 720],
    [0, 720],
  ]);
  contour(vault, 0x484259, [
    [0, 240],
    [87, 256],
    [113, 302],
    [81, 399],
    [45, 471],
    [64, 566],
    [125, 654],
    [0, 687],
  ]);
  contour(vault, 0x20283d, [
    [1213, 320],
    [1280, 280],
    [1280, 720],
    [969, 720],
    [1094, 668],
    [1177, 599],
    [1207, 512],
    [1187, 435],
  ]);

  // A fractured skylight and banks of hollow quartz make the cave feel like a resonant chamber.
  contour(
    vault,
    0x90d0d6,
    [
      [717, 0],
      [867, 0],
      [816, 64],
      [770, 89],
      [736, 68],
    ],
    0.64,
  );
  contour(
    vault,
    0xd3eee2,
    [
      [744, 0],
      [832, 0],
      [792, 49],
      [759, 59],
    ],
    0.87,
  );
  contour(
    vault,
    0x88b9c2,
    [
      [737, 14],
      [815, 12],
      [971, 438],
      [709, 403],
    ],
    0.1,
  );
  contour(
    vault,
    0xbacfd1,
    [
      [769, 10],
      [798, 12],
      [880, 425],
      [755, 418],
    ],
    0.11,
  );
  const palette = { face: 0x527e9a, light: 0xaed6d2, shadow: 0x283e58, glimmer: 0xa4a3d2 };
  for (const [x, y, width, height, lean] of [
    [152, 329, 56, 187, -32],
    [199, 250, 62, 194, -26],
    [255, 204, 57, 173, -16],
    [298, 178, 41, 133, -13],
    [350, 160, 47, 122, -8],
    [400, 146, 33, 99, 12],
    [855, 223, 47, 115, -16],
    [895, 195, 65, 157, -6],
    [946, 175, 51, 142, 9],
    [1011, 141, 44, 129, 20],
    [1165, 310, 50, 154, 22],
    [1178, 371, 44, 111, 17],
    [135, 588, 63, 121, -15],
    [165, 604, 40, 73, 15],
    [1104, 559, 40, 80, 16],
    [1129, 563, 54, 136, 11],
    [1161, 550, 34, 65, 13],
  ]) {
    crystalShard(vault, x, y, width, height, lean, palette);
  }

  const water = scene.add.graphics().setName('crystal-grotto:pool');
  contour(
    water,
    0x3d5962,
    SHORE.map(([x, y]) => [640 + (x - 640) * 1.035, 474 + (y - 474) * 1.13]),
  );
  contour(water, 0x77b8ae, SHORE);
  contour(
    water,
    0x327f88,
    SHORE.map(([x, y]) => [640 + (x - 640) * 0.985, 474 + (y - 474) * 0.91]),
  );
  contour(
    water,
    0x245a73,
    SHORE.map(([x, y]) => [640 + (x - 640) * 0.91, 471 + (y - 474) * 0.71]),
  );
  contour(
    water,
    0x619caa,
    [
      [558, 465],
      [635, 426],
      [714, 409],
      [767, 410],
      [829, 439],
      [764, 476],
      [670, 504],
      [633, 488],
    ],
    0.6,
  );
  for (let i = 0; i < 29; i += 1) {
    const x = 396 + ((i * 137) % 495);
    const y = 443 + ((i * 47) % 74);
    water
      .fillStyle(i % 3 === 0 ? 0xc6eee1 : 0x98d4d1, 0.27)
      .fillEllipse(x, y, 15 + (i % 5) * 10, 1 + (i % 3));
  }
  const ripples = scene.add.graphics({ x: 686, y: 451 }).setName('crystal-grotto:pool-reflections');
  for (let i = 0; i < 4; i += 1) {
    ripples.lineStyle(2, 0xd3f7e8, 0.48 - i * 0.07).strokeEllipse(0, 0, 34 + i * 40, 9 + i * 12);
  }
  scene.tweens.add({
    targets: ripples,
    scale: 1.29,
    alpha: 0.38,
    duration: 2500,
    yoyo: true,
    repeat: -1,
  });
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
