import { createPaintedCanvasTexture } from '../visual/PaintedCanvasTexture';
import type Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import { bagDuration, bagPose } from '../inventory/BagTiming';

type Brush = CanvasRenderingContext2D;

function star(ctx: Brush, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.34 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

function satchel(ctx: Brush, pose: ReturnType<typeof bagPose>) {
  if (!pose.size) return;
  ctx.save();
  ctx.translate(191, 166);
  ctx.scale(pose.size, pose.size);
  const panel = (x: number, y: number, w: number, h: number, colour: string | CanvasGradient) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();
  };
  ctx.fillStyle = 'rgba(54,22,66,.26)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#623353';
  const hide = ctx.createLinearGradient(0, -30, 0, 0);
  hide.addColorStop(0, '#ffc277');
  hide.addColorStop(1, '#a34a28');
  panel(6, -43, 18, 33, '#743d73');
  panel(-21, -29, 42, 29, hide);
  ctx.strokeStyle = '#ffcd70';
  panel(-17, -23, 34, 16, '#703460');
  ctx.fillStyle = '#fff090';
  star(ctx, 0, -13, 7);
  ctx.shadowColor = '#ffc649';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffef92';
  ctx.beginPath();
  ctx.ellipse(0, -29, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const p = (pose.sparkle + i * 0.39) % 1;
    ctx.fillStyle = i % 2 ? '#fffce1' : '#ffcd59';
    star(ctx, Math.sin(i * 7.4) * 27, -29 - p * 43, 4 * Math.sin(Math.PI * p));
  }
  ctx.fillStyle = `rgba(255,252,198,${pose.flash})`;
  star(ctx, 0, -22, 48 * pose.flash);
  ctx.restore();
}

// The painted idle frame is 244 × 202. Pivot the head, horn and forelock
// together at the neck. The feet stay fixed against the paused world.
function drawLook(ctx: Brush, art: CanvasImageSource, bow: number) {
  const neck = new Path2D('M108 0 H244 V100 H154 Q131 85 108 81 Z');
  ctx.save();
  const body = new Path2D(neck);
  body.rect(0, 0, 244, 202);
  ctx.clip(body, 'evenodd');
  ctx.drawImage(art, 0, 0, 244, 202);
  ctx.restore();
  ctx.save();
  ctx.translate(137, 92);
  ctx.rotate(bow * 0.91);
  ctx.translate(-137, -92);
  ctx.clip(neck);
  ctx.drawImage(art, 0, 0, 244, 202);
  ctx.restore();
}

export function playBagSummon(
  scene: Phaser.Scene,
  returnKey: string,
  closing: boolean,
  done: () => void,
): boolean {
  const duration = bagDuration(getBrowserAccessibilitySettingsStore().load(), closing);
  if (!duration) return false;
  const world = scene.game.scene.keys[returnKey];
  const player = world?.children.getByName('world-player-unicorn') as
    | Phaser.GameObjects.Sprite
    | undefined;
  if (!player?.visible) return false;
  const key = player.texture.key.split('--')[0];
  if (!scene.textures.exists(key)) return false;
  const source = scene.textures.get(key).getSourceImage();
  if (!(source instanceof HTMLCanvasElement) || source.width !== 244 || source.height !== 202)
    return false;
  const cam = world.cameras.main;
  const x = cam.x + (player.x - cam.worldView.x) * cam.zoom;
  const y = cam.y + (player.y - cam.worldView.y) * cam.zoom;
  const paintFrame = (ctx: Brush, progress: number) => {
    ctx.clearRect(0, 0, 244, 202);
    const pose = bagPose(progress, closing);
    drawLook(ctx, source, pose.bow);
    satchel(ctx, pose);
  };
  const created = createPaintedCanvasTexture(scene, 'bag-summon-pose', 244, 202, (context) =>
    paintFrame(context, 0),
  );
  if (!created) return false;
  const texture = created.texture;
  const width = player.displayWidth * cam.zoom;
  const facingLeft = x + width * 0.5 > cam.width || (player.flipX && x > width * 0.5);
  const image = scene.add
    .image(x, y, texture)
    .setName('bag-summon')
    .setOrigin(player.originX, player.originY)
    .setDisplaySize(width, player.displayHeight * cam.zoom)
    .setFlipX(facingLeft);
  const draw = (progress: number) => {
    paintFrame(texture.getContext(), progress);
    texture.refresh();
  };
  const cleanup = () => {
    scene.events.off('shutdown', cleanup);
    if (player.active) player.setVisible(true);
    image.destroy();
    scene.textures.remove(texture.key);
  };
  scene.events.once('shutdown', cleanup);
  player.setVisible(false);
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration,
    onUpdate: (t) => draw(t.getValue() ?? 0),
    onComplete: () => {
      cleanup();
      done();
    },
  });
  return true;
}
