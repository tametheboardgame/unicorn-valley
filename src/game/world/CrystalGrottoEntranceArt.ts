import { SceneryDrawing } from './WorldScenery';
import Phaser from 'phaser';
import { crystalShard } from './CrystalBrookDistrictPresentation';
import { CRYSTAL_BROOK_GROTTO_THRESHOLD } from './CrystalBrookMap';
import { worldDepthForY } from './WorldDepth';

const GROTTO_CRYSTAL = { face: 0xd2a5f1, light: 0xffedff, shadow: 0x9473c2, glimmer: 0xffd4ed };

function polygon(
  graphics: Phaser.GameObjects.Graphics,
  points: readonly (readonly [number, number])[],
): void {
  graphics.fillPoints(
    points.map(([x, y]) => new Phaser.Math.Vector2(x, y)),
    true,
  );
}

const GROTTO_CLEFT = [
  [-79, 25],
  [-76, -41],
  [-52, -93],
  [-9, -128],
  [41, -112],
  [76, -62],
  [82, 12],
  [68, 28],
] as const;

export function createCrystalBrookGrottoPresentation(
  scene: Phaser.Scene,
): Phaser.GameObjects.Graphics {
  const { x, y } = CRYSTAL_BROOK_GROTTO_THRESHOLD.position;
  const rock = scene.add
    .existing(new SceneryDrawing(scene, [-300, -330, 300, 144]))
    .setPosition(x, y)
    .setName('crystal-brook:grotto:authored-arch')
    .setDepth(worldDepthForY(y, -0.68));

  rock.fillStyle(0x263b49, 0.27).fillEllipse(0, 29, 433, 99);
  const slabs = [
    {
      colour: 0x365666,
      points: [
        [-215, 1],
        [-188, -96],
        [-166, -172],
        [-92, -228],
        [-20, -239],
        [43, -201],
        [98, -217],
        [163, -178],
        [205, -77],
        [221, 12],
        [153, 36],
        [-173, 33],
      ],
    },
    {
      colour: 0x4f6b7c,
      points: [
        [-215, 1],
        [-188, -96],
        [-166, -172],
        [-92, -228],
        [-20, -239],
        [-36, -201],
        [-99, -168],
        [-119, -69],
        [-153, 16],
      ],
    },
    {
      colour: 0x617b89,
      points: [
        [-166, -172],
        [-92, -228],
        [-20, -239],
        [-36, -201],
        [-107, -193],
      ],
    },
    {
      colour: 0x557988,
      points: [
        [43, -201],
        [98, -217],
        [163, -178],
        [205, -77],
        [221, 12],
        [162, 21],
        [146, -86],
        [104, -145],
      ],
    },
    {
      colour: 0x668c94,
      points: [
        [43, -201],
        [98, -217],
        [163, -178],
        [146, -156],
        [104, -172],
      ],
    },
    {
      colour: 0x324653,
      points: [
        [-144, 24],
        [-126, -72],
        [-94, -141],
        [-19, -175],
        [38, -161],
        [88, -127],
        [117, -52],
        [129, 26],
        [70, 43],
        [-103, 43],
      ],
    },
    {
      colour: 0x8f9a8d,
      points: [
        [-105, 27],
        [-100, -55],
        [-66, -116],
        [-13, -152],
        [49, -133],
        [92, -77],
        [104, 18],
        [79, 30],
        [75, -51],
        [41, -109],
        [-9, -125],
        [-54, -89],
        [-77, -38],
        [-80, 30],
      ],
    },
  ] as const;
  for (const { colour, points } of slabs) {
    rock.fillStyle(colour);
    polygon(rock, points);
  }

  rock.fillStyle(0x152735);
  polygon(rock, GROTTO_CLEFT);
  rock.fillStyle(0x4d6469).fillEllipse(0, 28, 198, 36);
  for (let i = 0; i < 4; i += 1) {
    const width = 95 + i * 21;
    const tread = 24 + i * 10;
    rock.fillStyle(0x3b5861).fillRoundedRect(-width / 2, tread, width, 14, 4);
    rock
      .fillStyle(i % 2 === 0 ? 0x9aab9f : 0x7c9997)
      .fillRoundedRect(-width / 2, tread, width, 8, 4);
  }

  // Two thin cascades cut through the shelves beside the dry stone approach.
  for (const [bank, base, length, width] of [
    [-155, 10, 185, 34],
    [145, 20, 159, 27],
  ]) {
    rock.fillStyle(0x7fcace, 0.46).fillEllipse(bank, base + 9, width * 3.1, 24);
    rock.fillStyle(0xc3f3e3, 0.52).fillEllipse(bank, base + 8, width * 2.1, 12);
    for (let i = 0; i < 5; i += 1) {
      rock
        .lineStyle(3 + i * 0.7, 0xc3f3e3, 0.22 + i * 0.08)
        .lineBetween(bank + i * 5 - 8, base - length + i * 3, bank + i * 4 - 8, base);
    }
    rock.fillStyle(0xe3fff4, 0.58).fillEllipse(bank + 3, base - length, width, 7);
  }
  for (const [px, py, width, height, lean] of [
    [-186, -19, 29, 57, -10],
    [-126, 25, 22, 46, -9],
    [126, 31, 28, 58, 11],
    [182, -19, 39, 89, 12],
    [198, -16, 20, 45, 8],
    [65, -160, 22, 51, 7],
  ]) {
    crystalShard(rock, px, py, width, height, lean, GROTTO_CRYSTAL);
  }
  for (const [px, py, width] of [
    [-179, -111, 27],
    [-119, -160, 43],
    [111, -143, 24],
    [177, -90, 24],
    [-187, 26, 25],
    [180, 34, 31],
  ]) {
    rock.fillStyle(0x294b52, 0.52).fillEllipse(px, py, width, 10);
    rock.fillStyle(0x83a68f, 0.68).fillEllipse(px, py - 3, width * 0.86, 7);
  }
  return rock;
}

export function drawGrottoThresholdSeal(art: Phaser.GameObjects.Graphics, open: boolean): void {
  art.fillStyle(open ? 0x102b3a : 0x303545);
  polygon(art, GROTTO_CLEFT);
  if (open) {
    const light = [
      [-55, 22],
      [-37, -37],
      [0, -77],
      [35, -38],
      [61, 22],
    ] as const;
    art.fillStyle(0x245a65);
    polygon(art, light);
    art.fillStyle(0x68b3ab, 0.55);
    polygon(art, [
      [-31, 25],
      [-10, -23],
      [22, -33],
      [48, 25],
    ]);
    for (let step = 0; step < 4; step += 1) {
      art.fillStyle(0xc1f9de, 0.5).fillEllipse(step * 3, 22 - step * 10, 101 - step * 19, 4);
    }
    return;
  }

  // The bronze musical staff spans the sealed stone like a lock.
  art.fillStyle(0x41465c);
  polygon(art, [
    [-63, 15],
    [-62, -42],
    [-42, -80],
    [-8, -109],
    [30, -98],
    [61, -55],
    [66, 14],
  ]);
  for (let line = 0; line < 5; line += 1) {
    art.lineStyle(2, 0xe0bf80, 0.64).lineBetween(-52, -51 + line * 10, 53, -51 + line * 10);
  }
  for (const [index, colour] of [0x9dd7ff, 0xa5f5d8, 0xf1beff].entries()) {
    const x = (index - 1) * 31;
    const y = -14 - index * 11;
    art.fillStyle(colour, 0.18).fillCircle(x + 3, y - 8, 22);
    art.fillStyle(colour).fillEllipse(x, y, 14, 10);
    art.lineStyle(3, colour).lineBetween(x + 6, y, x + 6, y - 25);
    art.lineBetween(x + 6, y - 25, x + 15, y - 18);
  }
  art.lineStyle(2, 0xf4d79d, 0.86).strokeCircle(-6, -78, 9);
  art.fillStyle(0xffe4a2).fillCircle(-6, -78, 3);
}
