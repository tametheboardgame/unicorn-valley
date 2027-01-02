import type Phaser from 'phaser';
import { UI_DESIGN_TOKENS } from './UiDesignSystem';
import { createGlossPlate } from './UiGlossPlate';
import { createUiText } from './UiPrimitives';

export function createCharacterNameTag(
  scene: Phaser.Scene,
  x: number,
  y: number,
  name: string,
  accent: number,
  depth: number,
): { label: Phaser.GameObjects.Text; plate: Phaser.GameObjects.Container } {
  const label = createUiText(scene, x, y, name, {
    color: UI_DESIGN_TOKENS.colour.creamText,
    fontSize: '15px',
    fontStyle: 'bold',
  })
    .setOrigin(0.5, 1)
    .setDepth(depth);
  const width = Math.max(label.width + 38, 58);
  const plate = createGlossPlate(scene, x, y - 10, width, 26, 'plum', 13).setDepth(depth - 0.1);
  const accentMark = scene.add.graphics();
  accentMark.fillStyle(accent, 1);
  accentMark.fillCircle(-width / 2 + 12, 0, 3.5);
  accentMark.fillTriangle(-4, 12, 4, 12, 0, 17);
  plate.add(accentMark);
  return { label, plate };
}

export function positionCharacterNameTag(
  tag: ReturnType<typeof createCharacterNameTag>,
  x: number,
  y: number,
): void {
  tag.plate.setPosition(x, y - 10);
  tag.label.setPosition(x, y);
}

export function createResidentNameTag(
  scene: Phaser.Scene,
  name: string,
  y: number,
  accent = 0xe8baef,
): Phaser.GameObjects.Container {
  const tag = createCharacterNameTag(scene, 0, 0, name, accent, 0);
  tag.label.setName('unicorn-name-tag-label');
  return scene.add.container(0, y, [tag.plate, tag.label]).setName('unicorn-name-tag');
}

// Supporting residents are anchored near the hooves. Half a frame is only
// correct for a centred origin, and leaves the plate across their eyes.
export function unicornNameTagY(sprite: Phaser.GameObjects.Sprite) {
  return sprite.y - sprite.displayOriginY * Math.abs(sprite.scaleY) - 3;
}

export function followUnicornNameTag(
  sprite: Phaser.GameObjects.Sprite,
  name: string,
  accent?: number,
): ((newName: string) => void) | undefined {
  if (!name.trim()) return;
  const scene = sprite.scene;
  let tag = createResidentNameTag(scene, name, 0, accent);
  const update = () => {
    tag.setPosition(sprite.x, unicornNameTagY(sprite));
    tag.setDepth(sprite.depth + 0.01).setVisible(sprite.visible && sprite.alpha > 0);
  };
  update();
  scene.events.on('postupdate', update);
  sprite.once('destroy', () => {
    scene.events.off('postupdate', update);
    tag.destroy();
  });
  return (newName) => {
    if (name === newName) return;
    name = newName;
    tag.destroy();
    tag = createResidentNameTag(scene, name, 0, accent);
    update();
  };
}
