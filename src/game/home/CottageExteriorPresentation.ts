import { gladeArt } from '../world/GladeArt';
import type Phaser from 'phaser';

export const COTTAGE_EXTERIOR_SLOT_IDS = [
  'roof',
  'wall-finish',
  'door',
  'windows',
  'window-boxes',
  'flowerbeds',
  'porch',
] as const;

export type CottageExteriorSlotId = (typeof COTTAGE_EXTERIOR_SLOT_IDS)[number];

export interface CottageExteriorStyle {
  roof: 'moon-plum-shingle';
  wallFinish: 'warm-cream-plaster';
  door: 'berry-oak-arched';
  windows: 'soft-blue-cottage';
  windowBoxes: 'lavender-mix';
  flowerbeds: 'moonflower-mix';
  porch: 'honey-stone';
}

export const DEFAULT_COTTAGE_EXTERIOR_STYLE: Readonly<CottageExteriorStyle> = {
  roof: 'moon-plum-shingle',
  wallFinish: 'warm-cream-plaster',
  door: 'berry-oak-arched',
  windows: 'soft-blue-cottage',
  windowBoxes: 'lavender-mix',
  flowerbeds: 'moonflower-mix',
  porch: 'honey-stone',
};

const PREFIX = 'cottage-exterior';

interface CottageExteriorAnchor {
  x: number;
  y: number;
}

export function renderCottageExterior(
  scene: Phaser.Scene,
  anchor: CottageExteriorAnchor,
  _style: Readonly<CottageExteriorStyle> = DEFAULT_COTTAGE_EXTERIOR_STYLE,
): void {
  const { x, y } = anchor;
  gladeArt(scene, 'cottage', x, y - 14, 10).setName(`${PREFIX}:wall-finish:main`);
  scene.add
    .text(x, y - 27, 'Moonflower Cottage', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#fff3cb',
    })
    .setOrigin(0.5)
    .setName(`${PREFIX}:plaque:name`)
    .setDepth(11);
  for (const [id, dx] of [
    ['left', -125],
    ['right', 133],
  ] as const) {
    gladeArt(scene, 'bed', x + dx, y + 173, 11)
      .setName(`${PREFIX}:flowerbeds:${id}`)
      .setFlipX(dx > 0);
  }
}
