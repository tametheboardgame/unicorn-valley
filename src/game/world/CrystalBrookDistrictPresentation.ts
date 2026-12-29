import { brookArt, jewelGarden } from './CrystalBrookArt';
import Phaser from 'phaser';
import { CRYSTAL_BROOK_CRYSTAL_SITES, CRYSTAL_BROOK_REFLECTION_POOL } from './CrystalBrookMap';
import { worldDepthForY } from './WorldDepth';

// H6.5A: crystals share area-owned positions with their base collision footprints.
interface CrystalPalette {
  face: number;
  light: number;
  shadow: number;
  glimmer: number;
}
function polygon(
  graphics: Phaser.GameObjects.Graphics,
  points: readonly (readonly [number, number])[],
): void {
  graphics.fillPoints(
    points.map(([x, y]) => new Phaser.Math.Vector2(x, y)),
    true,
  );
}

export function crystalShard(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  foot: number,
  width: number,
  height: number,
  lean: number,
  palette: CrystalPalette,
): void {
  const peak = x + lean;
  graphics.fillStyle(palette.shadow, 0.98);
  polygon(graphics, [
    [x - width * 0.51, foot],
    [x - width * 0.34, foot - height * 0.43],
    [peak, foot - height],
    [x + width * 0.37, foot - height * 0.4],
    [x + width * 0.52, foot],
  ]);
  graphics.fillStyle(palette.face, 0.99);
  polygon(graphics, [
    [x - width * 0.35, foot - height * 0.42],
    [peak, foot - height],
    [x + width * 0.1, foot - height * 0.3],
    [x - width * 0.06, foot],
    [x - width * 0.51, foot],
  ]);
  graphics.fillStyle(palette.light, 0.85);
  polygon(graphics, [
    [peak, foot - height],
    [x + width * 0.37, foot - height * 0.4],
    [x + width * 0.1, foot - height * 0.3],
  ]);
  graphics.fillStyle(palette.glimmer, 0.58);
  polygon(graphics, [
    [x + width * 0.1, foot - height * 0.3],
    [x + width * 0.52, foot],
    [x - width * 0.06, foot],
  ]);
  graphics.lineStyle(1.8, 0xf4ffff, 0.65);
  graphics.beginPath();
  graphics.moveTo(peak, foot - height + 7);
  graphics.lineTo(x - width * 0.06, foot - 6);
  graphics.strokePath();
}

function createCrystalGrove(
  scene: Phaser.Scene,
  site: (typeof CRYSTAL_BROOK_CRYSTAL_SITES)[number],
): void {
  const variant = ['gorge', 'opal', 'mirror', 'prism', 'upstream'].indexOf(site.district);
  brookArt(scene)(
    'garden-' + site.district,
    site.x,
    site.y,
    264,
    222,
    (p) => jewelGarden(p, variant),
    worldDepthForY(site.y, 0.16),
  )
    .setOrigin(0.5, 178 / 222)
    .setScale(site.scale)
    .setFlipX(site.x % 3 === 0)
    .setName('crystal-brook:crystal-grove:' + site.id);
}

function createCrystalDistrictFloors(scene: Phaser.Scene): void {
  const ground = scene.add
    .graphics()
    .setName('crystal-brook:crystal-district-floors')
    .setDepth(1.24);
  for (const [colour, points] of [
    [
      0xb6dce8,
      [
        [100, 350],
        [960, 310],
        [1320, 710],
        [1100, 1060],
        [250, 900],
      ],
    ],
    [
      0xd6c4e8,
      [
        [1100, 310],
        [2290, 260],
        [2640, 710],
        [2150, 1110],
        [1430, 1000],
      ],
    ],
    [
      0xa9dfe4,
      [
        [1600, 1510],
        [1950, 1440],
        [2520, 1590],
        [2800, 2070],
        [1740, 2060],
      ],
    ],
    [
      0xb8e9d3,
      [
        [2740, 250],
        [3490, 230],
        [3470, 1410],
        [2950, 1250],
      ],
    ],
  ] as const) {
    ground.fillStyle(colour, 0.13);
    polygon(ground, points);
  }
}

export function createCrystalBrookDistrictPresentation(scene: Phaser.Scene): void {
  createCrystalDistrictFloors(scene);
  for (const site of CRYSTAL_BROOK_CRYSTAL_SITES) {
    createCrystalGrove(scene, site);
  }
}

export function createCrystalBrookReflectionPoolPresentation(scene: Phaser.Scene): void {
  const { x, y } = CRYSTAL_BROOK_REFLECTION_POOL;
  const outer = scene.add
    .graphics()
    .setPosition(x, y)
    .setName('crystal-brook:reflection-pool-outer')
    .setDepth(3);
  outer.fillStyle(0x5c9299, 0.78);
  polygon(outer, [
    [-158, 0],
    [-125, -53],
    [-68, -76],
    [28, -70],
    [115, -48],
    [162, -9],
    [128, 41],
    [56, 69],
    [-61, 65],
    [-135, 38],
  ]);
  const inner = scene.add
    .graphics()
    .setPosition(x, y)
    .setName('crystal-brook:reflection-pool-inner')
    .setDepth(3.03);
  inner.fillStyle(0x9ce1e1, 0.79);
  polygon(inner, [
    [-134, -3],
    [-100, -42],
    [-42, -58],
    [35, -54],
    [125, -26],
    [130, 1],
    [89, 43],
    [12, 53],
    [-75, 46],
  ]);
  const deep = scene.add
    .graphics()
    .setPosition(x, y)
    .setName('crystal-brook:reflection-pool-deep')
    .setDepth(3.06);
  deep.fillStyle(0x579ca6, 0.34);
  polygon(deep, [
    [-65, 12],
    [-38, -24],
    [31, -31],
    [73, -5],
    [52, 24],
    [0, 37],
  ]);
  deep.lineStyle(4, 0xedffff, 0.47);
  for (const [fromX, fromY, toX, toY] of [
    [-98, -14, -35, -22],
    [10, 6, 80, 1],
    [-33, 29, 25, 24],
  ] as const) {
    deep.beginPath();
    deep.moveTo(fromX, fromY);
    deep.lineTo(toX, toY);
    deep.strokePath();
  }
}
