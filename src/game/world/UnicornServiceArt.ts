import { SceneryDrawing } from './WorldScenery';
import type Phaser from 'phaser';
import { worldDepthForY } from './WorldDepth';

export function drawSalon(scene: Phaser.Scene, depth: number): void {
  const g = scene.add
    .existing(new SceneryDrawing(scene, [-214, -300, 214, 66]))
    .setPosition(425, 585)
    .setName('mane-attraction')
    .setDepth(depth);
  g.fillStyle(0x413355, 0.2).fillEllipse(0, 0, 292, 54);
  for (const [width, y] of [
    [100, 17],
    [88, 6],
  ]) {
    g.fillStyle(0x98665b).fillRoundedRect(-width / 2, y, width, 17, 7);
    g.fillStyle(0xffdaaf).fillRoundedRect(-width / 2 + 2, y, width - 4, 12, 6);
  }
  g.fillStyle(0x854568).fillRoundedRect(-126, -138, 252, 143, 18);
  g.fillStyle(0xffe6cd).fillRoundedRect(-120, -131, 240, 130, 15);
  for (const x of [-80, 80]) {
    g.fillStyle(0x854568).fillRoundedRect(x - 32, -90, 64, 72, 28);
    g.fillStyle(0x96e3df).fillRoundedRect(x - 27, -85, 54, 64, 25);
    g.fillStyle(0xfff6cf).fillRect(x - 2, -85, 4, 62);
    g.fillRect(x - 26, -56, 52, 4);
    g.fillStyle(0x4a977a).fillEllipse(x, -17, 75, 23);
    for (const dx of [-23, -8, 8, 23]) g.fillStyle(0xef7ca5).fillCircle(x + dx, -23, 8);
  }
  g.fillStyle(0x82435d).fillRoundedRect(-38, -97, 76, 101, 34);
  g.fillStyle(0xd85087).fillRoundedRect(-32, -91, 64, 91, 30);
  g.fillStyle(0xffdf78).fillCircle(19, -33, 5);
  g.fillStyle(0x8b376e).fillTriangle(-151, -113, 0, -232, 151, -113);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const x = side * (124 - i * 5);
      const y = -140 - 0.12 * i * i;
      g.fillStyle(0x843667).fillCircle(x, y, 36);
      g.fillStyle(0xdb518d).fillCircle(x, y - 3, 31);
      g.fillStyle(0xff96b3).fillCircle(x, y - 16, 14);
    }
    const curl = 123 * side;
    g.fillStyle(0x8d346e).fillCircle(curl, -153, 21);
    g.fillStyle(0xf874a8).fillCircle(curl + side * 4, -156, 14);
    g.lineStyle(6, 0xffda77).strokeCircle(side * 17, -174, 12);
    g.lineBetween(side * 10, -182, -side * 25, -221);
  }
  g.fillStyle(0xffeba1).fillCircle(0, -194, 6);
  g.fillStyle(0x613657).fillRoundedRect(-122, -144, 244, 42, 20);
  g.lineStyle(3, 0xffd898).strokeRoundedRect(-122, -144, 244, 42, 20);
  scene.add
    .text(425, 462, 'The Mane Attraction', {
      fontFamily: 'system-ui',
      fontStyle: 'bold',
      fontSize: '19px',
      color: '#fff3da',
    })
    .setOrigin(0.5)
    .setDepth(depth + 0.01);
}

export const HORNSMITH_SPEAKER = 'resident:hornsmith';
export const HORNSMITH_TEXTURE = 'painted-hornsmith';

export function preloadHornsmith(scene: Phaser.Scene): void {
  if (!scene.textures.exists(HORNSMITH_TEXTURE)) {
    scene.load.image(HORNSMITH_TEXTURE, '/assets/unicorn/hornsmith.webp');
  }
}

export function drawHornsmith(scene: Phaser.Scene, x: number, y: number, scale: number): void {
  const height = 149 * scale;
  const depth = worldDepthForY(y, 0.5);
  scene.add.ellipse(x, y, height * 0.65, height * 0.12, 0x1b1641, 0.34).setDepth(depth - 0.01);
  const smith = scene.add.image(x, y, HORNSMITH_TEXTURE).setName('hornsmith-artisan');
  smith
    .setOrigin(0.5, 1)
    .setScale(height / smith.height)
    .setDepth(depth);
}
