import { carvedPanel, SceneryGroup } from './WorldScenery';
import { decorateMeadow, updateMeadowCrystalBrookEffects } from './MeadowGorge';
import { brookSign, cupArch } from './BrookWaymarks';
import { willowCrown, woodPiece, woodTree, groveArch, mushroom } from './WoodsArt';
import Phaser from 'phaser';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import {
  CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD,
  CRYSTAL_BROOK_WOODS_THRESHOLD,
  CRYSTAL_BROOK_WOODS_SIGN,
} from './CrystalBrookMap';
import { worldDepthForY } from './WorldDepth';

const ANCHOR_NAME = 'r6-region-gateway-art-anchor';
const DETAIL_PREFIX = 'r6-region-gateway-art';

interface Point {
  x: number;
  y: number;
}

function name<T extends Phaser.GameObjects.GameObject>(object: T, id: string): T {
  object.setName(`${DETAIL_PREFIX}:${id}`);
  return object;
}

function drawRoundedPath(
  scene: Phaser.Scene,
  id: string,
  points: readonly Point[],
  outerWidth: number,
  innerWidth: number,
  outerColour = 0xb89b70,
  innerColour = 0xe9d6a8,
): void {
  const graphics = name(scene.add.graphics().setDepth(16.25), `${id}:path`);
  const draw = (width: number, colour: number, alpha: number) => {
    graphics.lineStyle(width, colour, alpha);
    graphics.beginPath();
    graphics.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) {
      graphics.lineTo(point.x, point.y);
    }
    graphics.strokePath();
    graphics.fillStyle(colour, alpha);
    for (const point of points) {
      graphics.fillCircle(point.x, point.y, width / 2);
    }
  };
  draw(outerWidth, outerColour, 0.94);
  draw(innerWidth, innerColour, 0.98);
}

function createWoodlandThreshold(
  scene: Phaser.Scene,
  id: string,
  x: number,
  y: number,
  label: string,
): void {
  const arch = woodPiece(scene, 'western-gate', 16, -62, 330, 284, (p) => {
    groveArch(p, true);
    carvedPanel(p, 54, 52, 222, 51);
    for (const x of [73, 257]) p.star(x, 78, 7, '#ffcf6b');
  }).setScale(0.86);
  const objects = [
    arch,
    scene.add
      .text(15, -115, '← ' + label, {
        color: '#fff4bf',
        fontFamily: 'system-ui, sans-serif',
        fontStyle: 'bold',
        fontSize: '19px',
      })
      .setOrigin(0.5),
  ];
  name(
    scene.add.container(x, y, objects).setDepth(worldDepthForY(y, 0.78)),
    `${id}:woodland-threshold`,
  );
}

function createBrookEastWoodland(scene: Phaser.Scene): void {
  // Keep trunks behind the rock perimeter and canopy above it; a single
  // woodland container cannot interleave both correctly.
  const trees = () => scene.add.existing(new SceneryGroup(scene, [3120, 110, 3980, 2250]));
  const woodlandTrunks = name(trees().setDepth(5.85), 'crystal-brook:east-woodland-trunks');
  const woodland = name(trees().setDepth(6.45), 'crystal-brook:east-woodland');

  const treePositions = [
    [3345, 430, 0.78],
    [3470, 455, 1.04],
    [3610, 500, 0.88],
    [3710, 590, 1.16],
    [3492, 690, 0.68],
    [3505, 735, 1.08],
    [3655, 790, 0.94],
    [3750, 900, 1.2],
    [3420, 990, 0.76],
    [3540, 1025, 1.14],
    [3685, 1080, 0.9],
    [3770, 1190, 1.24],
    [3385, 1280, 0.72],
    [3525, 1300, 1.08],
    [3680, 1365, 0.98],
    [3560, 1495, 1.12],
    [3705, 1550, 0.9],
    [3330, 1715, 0.86],
    [3495, 1690, 1.18],
    [3650, 1770, 0.96],
    [3750, 1880, 1.2],
    [3390, 1960, 0.78],
    [3545, 1990, 1.1],
    [3695, 2060, 0.92],
  ] as const;

  for (const [index, [x, y, scale]] of treePositions.entries()) {
    const trunkWidth = (index % 3 === 0 ? 34 : 39) * scale;
    const trunkHeight = (index % 4 === 0 ? 154 : 178) * scale;
    const lean = index % 2 === 0 ? -5 : 4;
    const spread = 0.9 + (index % 5) * 0.05;

    woodlandTrunks.add(
      scene.add
        .rectangle(x, y, trunkWidth, trunkHeight, 0x544638, 1)
        .setStrokeStyle(3, 0x3f372f, 0.84)
        .setAngle(lean),
    );
    const blue = index % 2 === 0;
    woodland.add(
      woodPiece(
        scene,
        'willow-' + (index % 2),
        x,
        y - 98 * scale,
        224,
        184,
        (p) => willowCrown(p, blue),
        6.45,
      )
        .setScale(scale * spread, scale)
        .setFlipX(index % 3 === 0),
    );
  }

  // Keep low woodland undergrowth away from the actual walk-through exit.
  for (const [x, y, width, height, angle] of [
    [3440, 1850, 118, 58, -5],
    [3610, 1890, 130, 62, 9],
  ] as const) {
    woodlandTrunks.add([
      scene.add.ellipse(x, y, width, height, 0x4f8057, 0.86).setAngle(angle),
      scene.add
        .ellipse(x + 30, y - 10, width * 0.72, height * 0.8, 0x5d9361, 0.78)
        .setAngle(-angle),
    ]);
  }

  const post = CRYSTAL_BROOK_WOODS_SIGN;
  const woodsSign = scene.add
    .container(post.x, post.y)
    .setDepth(worldDepthForY(post.y, 0.42))
    .setAngle(-2);
  woodsSign.add(brookSign(scene, 'WHISPERING WOODS  →'));
  name(woodsSign, 'crystal-brook:whispering-woods-sign');

  // Semantic exit only: the visible language is trail + enclosing trees + stone waymarker.
  name(
    scene.add.zone(
      CRYSTAL_BROOK_WOODS_THRESHOLD.position.x,
      CRYSTAL_BROOK_WOODS_THRESHOLD.position.y,
      160,
      180,
    ),
    'crystal-brook:woods-path-exit',
  );
}

function createCrystalCupRacewayExit(scene: Phaser.Scene, x: number, y: number): void {
  const objects = cupArch(scene);
  name(
    scene.add.container(x, y, objects).setDepth(worldDepthForY(y + 120, 0.82)),
    'crystal-cup-raceway:edge-exit',
  );
}

// The last pair of points on each bank of the basin straddles the
// outlet. Insert the stream here, then round the entire outline together.
// The far end stays open beyond the map. No stroke or cap crosses the neck.
function decorateBrook(scene: Phaser.Scene): void {
  createBrookEastWoodland(scene);

  createCrystalCupRacewayExit(
    scene,
    CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.position.x,
    CRYSTAL_BROOK_CRYSTAL_CUP_THRESHOLD.position.y,
  );
}

function decorateWoods(scene: Phaser.Scene): void {
  createWoodlandThreshold(scene, 'woods-brook', 120, 1090, 'Crystal Brook');
  drawRoundedPath(
    scene,
    'woods-entry-trail',
    [
      { x: 120, y: 1090 },
      { x: 420, y: 1090 },
      { x: 690, y: 1020 },
      { x: 930, y: 920 },
    ],
    84,
    58,
    0x5b5848,
    0x91866a,
  );

  const forest = name(
    scene.add.container(0, 0).setDepth(6.15),
    'whispering-woods:production-upgrade',
  );
  for (const [x, y, scale] of [
    [390, 430, 1.15],
    [930, 350, 1.05],
    [1770, 380, 1.25],
    [2300, 390, 1.08],
    [3020, 420, 1.22],
  ] as const)
    woodTree(scene, x, y, scale);
  for (const [x, y, colour] of [
    [850, 1340, 0xc5ddf4],
    [940, 1390, 0xd8c6f1],
    [1080, 1360, 0xb9edc5],
    [1950, 1640, 0xc5ddf4],
    [2350, 1700, 0xd8c6f1],
    [2880, 1440, 0xb9edc5],
  ] as const) {
    forest.add(
      woodPiece(scene, 'edge-cap-' + colour, x, y, 124, 126, (p) =>
        mushroom(p, 62, 91, 1.1, colour === 0xc5ddf4 ? 1 : 3),
      ),
    );
  }
  const light = name(scene.add.graphics().setDepth(5.7), 'whispering-woods:light-shafts');
  light.fillStyle(0xd9efc7, 0.075);
  light.fillTriangle(710, 0, 940, 0, 1250, 1180);
  light.fillTriangle(2150, 0, 2370, 0, 2030, 1140);
}

function decorateScene(scene: Phaser.Scene): void {
  if (scene.scene.key === 'RainbowMeadowScene') {
    decorateMeadow(scene);
  } else if (scene.scene.key === 'CrystalBrookScene') {
    decorateBrook(scene);
  } else if (scene.scene.key === 'WhisperingWoodsScene') {
    decorateWoods(scene);
  }
}

export class R6RegionGatewayArtManager {
  private readonly refresh = new RefreshThrottle(120);

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private update(): void {
    if (!this.refresh.shouldRun(this.game.loop.time)) {
      return;
    }

    for (const scene of this.game.scene.getScenes(true)) {
      if (
        scene.scene.key !== 'RainbowMeadowScene' &&
        scene.scene.key !== 'CrystalBrookScene' &&
        scene.scene.key !== 'WhisperingWoodsScene'
      ) {
        continue;
      }
      if (scene.children.getByName(ANCHOR_NAME)) {
        if (scene.scene.key === 'RainbowMeadowScene') {
          updateMeadowCrystalBrookEffects(scene);
        }
        continue;
      }
      scene.add.zone(-64, -64, 2, 2).setName(ANCHOR_NAME).setVisible(false);
      decorateScene(scene);
      if (scene.scene.key === 'RainbowMeadowScene') {
        updateMeadowCrystalBrookEffects(scene);
      }
    }
  }
}

let manager: R6RegionGatewayArtManager | null = null;

export function getR6RegionGatewayArtManager(game: Phaser.Game): R6RegionGatewayArtManager {
  manager ??= new R6RegionGatewayArtManager(game);
  return manager;
}
