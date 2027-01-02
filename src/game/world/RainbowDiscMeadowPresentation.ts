import Phaser from 'phaser';
import { meadowMotion, meadowPicture } from './MeadowArt';
import type { UnicornAppearance } from '../player/UnicornAppearance';
import { createResidentAppearanceSprite } from '../population/SupportingResidentArt';
import { createRainbowDiscRing, resolveRainbowDiscHornCatchPoint } from './RainbowDiscArt';
import { worldDepthForY } from './WorldDepth';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';

export const RAINBOW_DISC_PLAYER_APPEARANCES: readonly UnicornAppearance[] = [
  {
    bodyColour: 'cream',
    eyeColour: 'violet',
    maneStyle: 'swept',
    maneColour: 'coral',
    tailStyle: 'plume',
    tailColour: 'coral',
    hornStyle: 'star',
    marking: 'star',
    accessory: 'ribbon',
  },
  {
    bodyColour: 'mint',
    eyeColour: 'blue',
    maneStyle: 'fluffy',
    maneColour: 'plum',
    tailStyle: 'curl',
    tailColour: 'plum',
    hornStyle: 'classic',
    marking: 'freckles',
    accessory: 'none',
  },
  {
    bodyColour: 'sky',
    eyeColour: 'amber',
    maneStyle: 'crest',
    maneColour: 'gold',
    tailStyle: 'swish',
    tailColour: 'gold',
    hornStyle: 'short',
    marking: 'moon',
    accessory: 'scarf',
  },
  {
    bodyColour: 'peach',
    eyeColour: 'green',
    maneStyle: 'braid',
    maneColour: 'aqua',
    tailStyle: 'braid',
    tailColour: 'aqua',
    hornStyle: 'spiral',
    marking: 'heart',
    accessory: 'flower',
  },
  {
    bodyColour: 'lavender',
    eyeColour: 'aqua',
    maneStyle: 'cascade',
    maneColour: 'ice',
    tailStyle: 'ribbon',
    tailColour: 'lilac',
    hornStyle: 'crystal',
    marking: 'sparkles',
    accessory: 'bow',
  },
] as const;

function createMeadowRecreationSign(
  scene: Phaser.Scene,
  sign: { x: number; y: number; legOffset: number },
  name: string,
  title: string,
) {
  const { x, y, legOffset } = sign;
  const depth = worldDepthForY(y + 125);
  for (const side of [-1, 1]) {
    meadowPicture(scene, x + side * legOffset, y + 68, 'upright')
      .setName(name + (side < 0 ? '-leg-left' : '-leg-right'))
      .setDepth(depth);
  }
  meadowPicture(scene, x, y, 'signboard')
    .setDisplaySize(220, 87)
    .setName(name)
    .setDepth(depth + 0.03);
  meadowPicture(scene, x - legOffset, y, 'ring')
    .setScale(0.34)
    .setDepth(depth + 0.04);
  scene.add
    .text(x + 18, y, title, {
      color: '#fff8da',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      fontSize: '14px',
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(depth + 0.05);
}

export function createRainbowDiscMeadowPresentation(scene: Phaser.Scene): void {
  const layout = RAINBOW_MEADOW_LAYOUT.rainbowDisc;
  const { x, y } = layout.centre;
  meadowPicture(scene, x, y + 24, 'shadow')
    .setDisplaySize(990, 496)
    .setDepth(1.92)
    .setName('rainbow-disc:lawn-shadow');
  meadowPicture(scene, x, y, 'disc-lawn').setScale(2).setDepth(1.94).setName('rainbow-disc:lawn');
  meadowPicture(scene, x, y, 'chalk')
    .setScale(2)
    .setDepth(1.98)
    .setName('rainbow-disc:field-markings');
  layout.pennants.forEach((p, i) => {
    const right = i % 2 === 1;
    const depth = worldDepthForY(p.y + 35);
    meadowPicture(scene, p.x, p.y, 'staff')
      .setDepth(depth)
      .setName(`rainbow-disc:pennant-post:${i}`);
    meadowPicture(scene, p.x, p.y - 35, `pennant-${i % 2}`)
      .setFlipX(right)
      .setOrigin(right ? 1 : 0, 0.2)
      .setName(`rainbow-disc:pennant:${i}`)
      .setDepth(depth + 0.01);
  });
  const { practice } = layout;
  createMeadowRecreationSign(scene, layout.sign, 'rainbow-disc:sign', 'RAINBOW DISC\nPLAY ↓');
  createMeadowRecreationSign(
    scene,
    practice.sign,
    'rainbow-disc:practice-sign',
    'DISC PRACTICE\nTHROW ↓',
  );
  meadowPicture(scene, practice.throwLine.x + 194, practice.targetBaseY - 90, 'range')
    .setScale(2)
    .setDepth(2)
    .setName('rainbow-disc:practice-range');
  practice.targets.forEach((target, i) => {
    const depth = worldDepthForY(practice.targetBaseY);
    const base = practice.targetBaseY;
    const top = target.y + target.radius - 3;
    meadowPicture(scene, target.x, (base + top) / 2, 'staff')
      .setDisplaySize(20, base - top + 12)
      .setDepth(depth);
    meadowPicture(scene, target.x, target.y, 'ring')
      .setScale(target.radius * 0.022)
      .setDepth(depth + 0.01);
    meadowPicture(scene, target.x, base + 6, 'ribbon')
      .setDisplaySize(108, 44)
      .setDepth(depth + 0.02);
    scene.add
      .text(target.x, base + 5, ['1 Easy', '2 Med', '3 Hard'][i], {
        fontFamily: 'system-ui, sans-serif',
        fontStyle: 'bold',
        color: '#fff8da',
        fontSize: '14px',
      })
      .setOrigin(0.5)
      .setDepth(depth + 0.03);
  });

  const movementOffsets = [
    { x: 34, y: 16 },
    { x: 72, y: -34 },
    { x: 58, y: 46 },
    { x: -76, y: -38 },
    { x: -58, y: 42 },
  ] as const;

  const sprites = layout.players.map((player, index) => {
    const appearance = RAINBOW_DISC_PLAYER_APPEARANCES[index] ?? RAINBOW_DISC_PLAYER_APPEARANCES[0];
    const sprite = createResidentAppearanceSprite(
      scene,
      `rainbow-disc-player:${player.id}:idle`,
      `rainbow-disc:player:${player.id}`,
      appearance,
    )
      .setPosition(player.x, player.y)
      .setDepth(worldDepthForY(player.y + 12, 0.18));

    const movement = movementOffsets[index] ?? movementOffsets[0];
    const shadow = meadowPicture(scene, player.x, player.y + 14, 'shadow').setDepth(2.4);
    meadowMotion(
      sprite,
      scene.tweens.add({
        targets: sprite,
        x: player.x + movement.x,
        y: player.y + movement.y,
        duration: 1800 + index * 220,
        yoyo: true,
        repeat: -1,
        delay: index * 160,
        ease: 'Sine.InOut',
        onYoyo: () => sprite.setFlipX(movement.x > 0),
        onRepeat: () => sprite.setFlipX(movement.x < 0),
        onUpdate: () => {
          sprite.setDepth(worldDepthForY(sprite.y + 12, 0.18));
          shadow.setPosition(sprite.x, sprite.y + 14);
        },
      }),
    );
    return sprite;
  });

  const hornPoint = (sprite: Phaser.GameObjects.Sprite, index: number): { x: number; y: number } =>
    resolveRainbowDiscHornCatchPoint(
      sprite,
      RAINBOW_DISC_PLAYER_APPEARANCES[index] ?? RAINBOW_DISC_PLAYER_APPEARANCES[0],
    );

  const firstPlayer = sprites[0];
  const firstHorn = firstPlayer ? hornPoint(firstPlayer, 0) : { x, y };
  const disc = createRainbowDiscRing(
    scene,
    'rainbow-disc:ambient-disc',
    firstHorn.x,
    firstHorn.y,
    18,
    7,
  )
    .setScale(1, 0.58)
    .setDepth(worldDepthForY(firstHorn.y, 0.42));

  // One clock for toss, catch and hold. Pausing it freezes the disc with its players.
  if (sprites.length < 2) return;
  let index = 0;
  const pass = { ms: 0 };
  const face = () => {
    const a = sprites[index],
      b = sprites[(index + 1) % sprites.length];
    a.setFlipX(b.x < a.x);
    b.setFlipX(a.x < b.x);
  };
  meadowMotion(
    disc,
    scene.tweens.add({
      targets: pass,
      ms: 1300,
      duration: 1300,
      delay: 700,
      repeat: -1,
      onStart: face,
      onRepeat: () => {
        index = (index + 1) % sprites.length;
        face();
      },
      onUpdate: () => {
        const next = (index + 1) % sprites.length;
        const a = sprites[index],
          b = sprites[next];
        const t = Phaser.Math.Easing.Sine.InOut(Math.min(1, pass.ms / 820));
        a.setAngle((a.flipX ? -7 : 7) * Math.sin(Math.PI * Math.min(1, pass.ms / 240)));
        b.setAngle(
          (b.flipX ? -6 : 6) * Math.sin(Math.PI * Phaser.Math.Clamp((pass.ms - 820) / 240, 0, 1)),
        );
        const start = hornPoint(a, index),
          end = hornPoint(b, next);
        disc
          .setPosition(
            Phaser.Math.Linear(start.x, end.x, t),
            Phaser.Math.Linear(start.y, end.y, t) - Math.sin(Math.PI * t) * 44,
          )
          .setAngle(t * 540)
          .setDepth(worldDepthForY(disc.y, 0.42));
      },
    }),
  );
}
