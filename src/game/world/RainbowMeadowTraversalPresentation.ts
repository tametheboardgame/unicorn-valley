import { meadowPicture, meadowMotion } from './MeadowArt';
import type Phaser from 'phaser';
import { createRainbowMeadowBoundaryPresentation } from './RainbowMeadowBoundaryPresentation';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';
import { worldDepthForY } from './WorldDepth';

function createStructuralPaths(scene: Phaser.Scene): void {
  const { width, height } = RAINBOW_MEADOW_LAYOUT.bounds;
  meadowPicture(scene, width / 2, height / 2, 'paths')
    .setDisplaySize(width, height)
    .setName('rainbow-meadow:path-network')
    .setDepth(0.5);
}

function createSunbeamThreshold(scene: Phaser.Scene): void {
  const gateway = RAINBOW_MEADOW_LAYOUT.sunbeamGateway;
  const { x, y } = gateway.position;

  for (const yOffset of [-104, 104]) {
    const postY = y + yOffset;
    const postDepth = worldDepthForY(postY, -0.18);
    meadowPicture(scene, x, postY, 'pillar')
      .setOrigin(0.5, 72 / 124)
      .setName(`rainbow-meadow:sunbeam-threshold:post:${yOffset}`)
      .setDepth(postDepth);
    const hedgeY = postY + Math.sign(yOffset) * 76;
    meadowPicture(scene, x, hedgeY, 'topiary')
      .setName('rainbow-meadow:sunbeam-threshold:hedge')
      .setDepth(worldDepthForY(hedgeY, -0.12));
  }

  for (const yOffset of [-44, 0, 44]) {
    const stoneY = y + yOffset;
    meadowPicture(scene, x, stoneY, 'step')
      .setScale(0.72)
      .setName('rainbow-meadow:sunbeam-threshold:stone')
      .setDepth(3.1);
  }

  for (let index = 1; index <= 3; index += 1) {
    const sparkleX = x - (30 + index * 28);
    const sparkleY = y + (index - 2) * 25;
    const sparkle = meadowPicture(scene, sparkleX, sparkleY, 'glint')
      .setAlpha(0.6)
      .setName('rainbow-meadow:sunbeam-threshold:sparkle')
      .setDepth(worldDepthForY(sparkleY, 0.16));
    meadowMotion(
      sparkle,
      scene.tweens.add({
        targets: sparkle,
        alpha: 0.9,
        scale: 1.35,
        duration: 650 + index * 120,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      }),
    );
  }
}

export function createRainbowMeadowTraversalPresentation(scene: Phaser.Scene): void {
  createStructuralPaths(scene);
  createSunbeamThreshold(scene);
  createRainbowMeadowBoundaryPresentation(scene);
}
