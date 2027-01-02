import Phaser from 'phaser';
import { worldDepthForY } from './WorldDepth';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { DEFAULT_UNICORN_APPEARANCE } from '../player/UnicornAppearance';

const sheet = 'meadow:salon';
export const SALON_HOST = { x: 535, y: 434 };

export function preloadSalon(scene: Phaser.Scene) {
  if (!scene.textures.exists(sheet)) {
    scene.load.atlas(sheet, '/art/moonflower/salon.webp', '/art/moonflower/salon.json');
  }
}

export function drawStylingStation(scene: Phaser.Scene) {
  scene.add.image(325, 375, sheet, 'styling-station').setName('salon-styling-station').setDepth(3);
}

// The three apertures are cut into one painting. An image behind the wall
// can cross all three panes without a mask, render target or per-frame upload.
export function furnishSalon(scene: Phaser.Scene) {
  for (const x of [330, 640, 950]) scene.add.image(x, 189, sheet, 'glass').setDepth(-4);
  scene.add.image(640, 360, sheet, 'salon').setName('service-interior');
  const { x, y } = SALON_HOST;
  if (!scene.textures.exists('salon-stylist')) {
    createUnicornAppearanceTexture(scene, 'salon-stylist', {
      ...DEFAULT_UNICORN_APPEARANCE,
      bodyColour: 'peach',
      maneStyle: 'cascade',
      maneColour: '#bc428d',
      tailColour: '#6b41ae',
      accessory: 'bow',
    });
  }
  scene.add.image(x, y + 55, sheet, 'shadow').setDepth(0.4);
  scene.add
    .image(x, y, 'salon-stylist')
    .setName('salon-stylist')
    .setDisplaySize(212, 175)
    .setDepth(worldDepthForY(y, 0.5));
  scene.add.image(x, 195, 'salon-stylist').setDisplaySize(152, 125).setAlpha(0.81).setDepth(-3);
}

export function followSalonPlayer(scene: Phaser.Scene) {
  const player = scene.children.getByName('world-player-unicorn');
  if (!(player instanceof Phaser.GameObjects.Sprite)) return;
  const reflection = scene.add
    .image(player.x, 198, player.texture.key)
    .setName('salon-reflection')
    .setAlpha(0.9)
    .setDepth(-2);
  const shadow = scene.add.image(player.x, player.y + 29, sheet, 'shadow').setDepth(0.5);
  const follow = () => {
    shadow.setPosition(player.x, player.y + 29);
    if (reflection.frame !== player.frame)
      reflection.setTexture(player.texture.key, player.frame.name);
    const scale = 220 / (220 + Math.max(0, player.y - 380));
    reflection
      .setPosition(player.x, 198 - 9 * (1 - scale))
      .setDisplaySize(168 * scale, 138 * scale)
      .setFlipX(player.flipX)
      .setAngle(player.angle);
  };
  follow();
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow),
  );
}
