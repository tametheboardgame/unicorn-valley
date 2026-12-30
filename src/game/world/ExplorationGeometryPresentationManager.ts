import { LANTERN_SIGN } from './WhisperingWoodsMap';
import { FIELD_SIGN } from './MoonflowerGladeMap';
import { brookSign } from './BrookWaymarks';
import Phaser from 'phaser';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import { CRYSTAL_BROOK_GROTTO_CUE, CRYSTAL_BROOK_SHALLOW_STREAM_HINT } from './CrystalBrookMap';
import { worldDepthForY } from './WorldDepth';

const PRESENTATION_ANCHOR_NAME = 'exploration-geometry-presentation-anchor';
const EXPLORATION_GEOMETRY_SUPPORTED_SCENES = new Set<string>([
  'MoonflowerGladeScene',
  'CrystalBrookScene',
  'WhisperingWoodsScene',
]);

interface HintDefinition {
  startsWith: string;
  replacement: string;
  x: number;
  y: number;
}

interface BranchCueDefinition {
  id: string;
  text: string;
  x: number;
  y: number;
}

const HINTS: Readonly<Partial<Record<string, HintDefinition>>> = {
  CrystalBrookScene: {
    startsWith: 'Follow the water, hop between stones',
    replacement: 'The pale stream is shallow here. Follow it to find little treasures.',
    x: CRYSTAL_BROOK_SHALLOW_STREAM_HINT.x,
    y: CRYSTAL_BROOK_SHALLOW_STREAM_HINT.y,
  },
  WhisperingWoodsScene: {
    startsWith: 'The little green lights always follow a safe path.',
    replacement: 'Follow the green lights',
    x: 620,
    y: 971,
  },
};

const BRANCH_CUES: Readonly<Partial<Record<string, readonly BranchCueDefinition[]>>> = {
  MoonflowerGladeScene: [
    {
      id: 'moonflower-field',
      text: '🌺 Moonflower Field ↓',
      ...FIELD_SIGN,
    },
  ],
  CrystalBrookScene: [
    {
      id: 'prism-grotto',
      text: '🌈 Prism Grotto ↘',
      x: CRYSTAL_BROOK_GROTTO_CUE.x,
      y: CRYSTAL_BROOK_GROTTO_CUE.y,
    },
  ],
  WhisperingWoodsScene: [
    {
      id: 'lantern-clearing',
      text: 'Lantern Clearing ↗',
      ...LANTERN_SIGN,
    },
  ],
};

function replaceLegacyHint(scene: Phaser.Scene): void {
  const definition = HINTS[scene.scene.key];
  if (!definition) {
    return;
  }

  const legacyHint = scene.children.list.find(
    (object): object is Phaser.GameObjects.Text =>
      object instanceof Phaser.GameObjects.Text && object.text.startsWith(definition.startsWith),
  );
  if (!legacyHint) {
    return;
  }

  if (scene.scene.key === 'WhisperingWoodsScene') {
    legacyHint.setStyle({
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      backgroundColor: '#174e4c',
      color: '#fff1c9',
      padding: { x: 12, y: 7 },
    });
    scene.add.rectangle(definition.x, definition.y + 27, 12, 40, 0x74413b).setDepth(12);
    scene.add
      .rectangle(
        definition.x,
        definition.y,
        legacyHint.setText(definition.replacement).width + 12,
        legacyHint.height + 9,
        0x174e4c,
      )
      .setDepth(13)
      .setStrokeStyle(4, 0xefba67);
  }
  legacyHint
    .setText(definition.replacement)
    .setName('region-world-guidance')
    .setPosition(definition.x, definition.y)
    .setOrigin(0.5)
    .setScrollFactor(1)
    .setDepth(16);
}

function createBranchCue(scene: Phaser.Scene, cue: BranchCueDefinition): void {
  if (cue.id === 'prism-grotto') {
    scene.add
      .container(cue.x, cue.y, brookSign(scene, cue.text))
      .setName('region-branch-cue:' + cue.id)
      .setDepth(worldDepthForY(cue.y, 0.45));
    return;
  }
  const post = scene.add.rectangle(0, 24, 12, 58, 0x785f47, 1);
  const board = scene.add
    .rectangle(0, -4, 220, 48, 0xf5e5bd, 0.96)
    .setStrokeStyle(4, 0xa78262, 0.95);
  const label = scene.add
    .text(0, -4, cue.text, {
      color: '#5c4a56',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      align: 'center',
    })
    .setOrigin(0.5);

  scene.add
    .container(cue.x, cue.y, [post, board, label])
    .setName(`region-branch-cue:${cue.id}`)
    .setDepth(worldDepthForY(cue.y, 0.45));
}

function decorateScene(scene: Phaser.Scene): void {
  replaceLegacyHint(scene);
  for (const cue of BRANCH_CUES[scene.scene.key] ?? []) {
    createBranchCue(scene, cue);
  }
}

export class ExplorationGeometryPresentationManager {
  private readonly syncThrottle = new RefreshThrottle(120);

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private update(): void {
    if (!this.syncThrottle.shouldRun(this.game.loop.time)) {
      return;
    }

    for (const scene of this.game.scene.getScenes(true)) {
      if (!EXPLORATION_GEOMETRY_SUPPORTED_SCENES.has(scene.scene.key)) {
        continue;
      }
      if (scene.children.getByName(PRESENTATION_ANCHOR_NAME)) {
        continue;
      }

      scene.add.zone(-64, -64, 2, 2).setName(PRESENTATION_ANCHOR_NAME).setVisible(false);
      decorateScene(scene);
    }
  }
}

let manager: ExplorationGeometryPresentationManager | null = null;

export function getExplorationGeometryPresentationManager(
  game: Phaser.Game,
): ExplorationGeometryPresentationManager {
  manager ??= new ExplorationGeometryPresentationManager(game);
  return manager;
}
