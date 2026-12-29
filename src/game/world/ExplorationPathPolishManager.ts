import { trailDetails } from './WoodsArt';
import Phaser from 'phaser';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import { EXPLORATION_MAIN_ROUTES, type ExplorationPathPoint } from './ExplorationPathRoutes';
import { WOODS_CUP_PATH, WOODS_BEACH_PASSAGE } from './WhisperingWoodsMap';

const PATH_POLISH_ANCHOR = 'exploration-path-polish-anchor';
const PATH_POLISH_NAME = 'exploration-path-polish';

interface Stroke {
  points: readonly ExplorationPathPoint[];
  width: number;
  colour: number;
  alpha: number;
  depth: number;
}

const MOONFLOWER_WESTERN_GATE_THRESHOLD = [
  { x: -140, y: 900 },
  { x: 125, y: 900 },
  { x: 315, y: 900 },
] as const;

const MOONFLOWER_COTTAGE_BRANCH = [
  { x: 620, y: 900 },
  { x: 600, y: 805 },
  { x: 560, y: 705 },
] as const;

const MOONFLOWER_FIELD_BRANCH = [
  { x: 1770, y: 900 },
  { x: 1818, y: 1045 },
  { x: 1890, y: 1185 },
] as const;

const PATHS: Readonly<Partial<Record<string, readonly Stroke[]>>> = {
  MoonflowerGladeScene: [
    {
      points: MOONFLOWER_WESTERN_GATE_THRESHOLD,
      width: 128,
      colour: 0xd7c18f,
      alpha: 1,
      depth: 2.42,
    },
    {
      points: MOONFLOWER_WESTERN_GATE_THRESHOLD,
      width: 108,
      colour: 0xf0dfb2,
      alpha: 1,
      depth: 2.43,
    },
    {
      points: EXPLORATION_MAIN_ROUTES.MoonflowerGladeScene,
      width: 128,
      colour: 0xd7c18f,
      alpha: 1,
      depth: 2.42,
    },
    {
      points: EXPLORATION_MAIN_ROUTES.MoonflowerGladeScene,
      width: 108,
      colour: 0xf0dfb2,
      alpha: 1,
      depth: 2.43,
    },
    {
      points: MOONFLOWER_COTTAGE_BRANCH,
      width: 82,
      colour: 0xd7c18f,
      alpha: 1,
      depth: 2.42,
    },
    {
      points: MOONFLOWER_COTTAGE_BRANCH,
      width: 64,
      colour: 0xf0dfb2,
      alpha: 1,
      depth: 2.43,
    },
    {
      points: MOONFLOWER_FIELD_BRANCH,
      width: 92,
      colour: 0xd7c18f,
      alpha: 1,
      depth: 2.42,
    },
    {
      points: MOONFLOWER_FIELD_BRANCH,
      width: 72,
      colour: 0xf0dfb2,
      alpha: 0.98,
      depth: 2.43,
    },
  ],
  WhisperingWoodsScene: [
    {
      points: [...EXPLORATION_MAIN_ROUTES.WhisperingWoodsScene, { x: 3130, y: 805 }],
      width: 132,
      colour: 0xdab075,
      alpha: 1,
      depth: 2.42,
    },
    {
      points: WOODS_CUP_PATH.points,
      width: WOODS_CUP_PATH.width,
      colour: 0xdab075,
      alpha: 1,
      depth: 2.42,
    },
    {
      points: [
        { x: 2170, y: 1050 },
        { x: 2340, y: 1320 },
        { x: 2810, y: 1590 },
        { x: WOODS_BEACH_PASSAGE.deckStart, y: WOODS_BEACH_PASSAGE.threshold.y },
      ],
      width: 80,
      colour: 0xdab075,
      alpha: 1,
      depth: 2.42,
    },
    {
      points: [
        { x: 2340, y: 1320 },
        { x: 2150, y: 1580 },
      ],
      width: 56,
      colour: 0xdab075,
      alpha: 1,
      depth: 2.42,
    },
  ],
};

function softenBends(points: readonly ExplorationPathPoint[]) {
  const curved = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1];
    const enter = Phaser.Math.Linear;
    for (let j = 0; j <= 8; j++) {
      const t = j / 8;
      const axis = (k: 'x' | 'y') =>
        Phaser.Math.Interpolation.QuadraticBezier(
          t,
          enter(b[k], a[k], 0.23),
          b[k],
          enter(b[k], c[k], 0.23),
        );
      curved.push({ x: axis('x'), y: axis('y') });
    }
  }
  curved.push(points[points.length - 1]);
  return curved;
}
function drawRoundedStroke(scene: Phaser.Scene, stroke: Stroke, smooth = false): void {
  if (stroke.points.length < 2) {
    return;
  }
  const graphics = scene.add.graphics().setName(PATH_POLISH_NAME).setDepth(stroke.depth);
  graphics.lineStyle(stroke.width, stroke.colour, stroke.alpha);
  graphics.beginPath();
  graphics.moveTo(stroke.points[0].x, stroke.points[0].y);
  for (const point of stroke.points.slice(1)) {
    graphics.lineTo(point.x, point.y);
  }
  graphics.strokePath();
  graphics.fillStyle(stroke.colour, stroke.alpha);
  // Sampled curves are continuous strokes. A disc at every sample makes WebGL
  // triangulate hundreds of overlaid circles per frame. Only cap their ends.
  const caps = smooth ? [stroke.points[0], stroke.points[stroke.points.length - 1]] : stroke.points;
  for (const point of caps) {
    graphics.fillCircle(point.x, point.y, stroke.width / 2);
  }
}

export class ExplorationPathPolishManager {
  private readonly refresh = new RefreshThrottle(120);

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
    });
  }

  private update(): void {
    if (!this.refresh.shouldRun(this.game.loop.time)) {
      return;
    }
    for (const scene of this.game.scene.getScenes(true)) {
      const strokes = PATHS[scene.scene.key];
      if (!strokes || scene.children.getByName(PATH_POLISH_ANCHOR)) {
        continue;
      }

      scene.add.zone(-64, -64, 2, 2).setName(PATH_POLISH_ANCHOR).setVisible(false);
      for (const stroke of strokes) {
        if (scene.scene.key === 'WhisperingWoodsScene') {
          const path = { ...stroke, points: softenBends(stroke.points) };
          // Group strokes by depth so side paths blend at the junctions.
          for (const [extra, colour, depth] of [
            [30, 0x215445, 2.01],
            [21, 0x8db45c, 2.08],
            [10, 0x805146, 2.16],
            [4, 0xf8d394, 2.33],
          ]) {
            drawRoundedStroke(scene, { ...path, width: stroke.width + extra, colour, depth }, true);
          }
          trailDetails(scene, stroke.points, stroke.width);
          drawRoundedStroke(scene, path, true);
          continue;
        }
        drawRoundedStroke(scene, stroke);
      }
    }
  }
}

let manager: ExplorationPathPolishManager | null = null;

export function getExplorationPathPolishManager(game: Phaser.Game): ExplorationPathPolishManager {
  manager ??= new ExplorationPathPolishManager(game);
  return manager;
}
