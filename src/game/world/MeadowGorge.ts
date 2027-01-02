import Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';
import { meadowPicture, meadowMotion } from './MeadowArt';
import { worldDepthForY } from './WorldDepth';
import { SceneryGroup } from './WorldScenery';
const area = RAINBOW_MEADOW_LAYOUT.crystalBrookGatewayArea;
const { waterfall: fall, sign } = area;
const prefix = 'r6-region-gateway-art:meadow-crystal-brook:';
type Point = { x: number; y: number };

function pointInPolygon(point: Point, polygon: readonly Point[]): boolean {
  let inside = false;
  for (
    let current = 0, previous = polygon.length - 1;
    current < polygon.length;
    previous = current++
  ) {
    const a = polygon[current];
    const b = polygon[previous];
    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || 1) + a.x;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

function isWet(x: number, y: number) {
  if (x < 2650 || y < 920) return false;
  const { points, outerWidth } = area.outletStream;
  if (y >= points[0].y) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      if (y <= b.y)
        return Math.abs(x - Phaser.Math.Linear(a.x, b.x, (y - a.y) / (b.y - a.y))) < outerWidth / 2;
    }
    return false;
  }
  return (
    pointInPolygon({ x, y }, area.pool.shoreline) &&
    !area.steppingStones.some(
      (s) => ((x - s.x) / s.width) ** 2 + ((y - s.y) / s.height) ** 2 <= 0.25,
    )
  );
}

function makeGorge(scene: Phaser.Scene) {
  const art = (id: string, frame: string, x: number, y: number, depth: number) =>
    meadowPicture(scene, x, y, frame)
      .setDepth(depth)
      .setName(prefix + id);
  // The pool and channel share their outline, including the narrowing mouth.
  art('pool', 'basin', 2600, 880, 2.5).setOrigin(0).setScale(2);
  art('shallow-water', 'wet-light', 2760, 1115, 2.56);
  art('deep-water', 'wet-light', 2930, 1250, 2.56).setFlipX(true);
  art('outlet-stream', 'wet-light', 3065, 1550, 2.56).setAngle(57).setScale(0.78);
  art('deep-outlet-channel', 'wet-light', 3095, 1664, 2.56).setAngle(-64).setScale(0.62);
  for (const [x, y, s] of [
    [2822, 1299, 0.8],
    [2904, 1349, 0.65],
    [3127, 1342, 1],
    [3015, 1049, 0.75],
    [3077, 1704, 0.5],
  ]) {
    meadowPicture(scene, x, y, 'pad').setScale(s).setDepth(2.7);
    meadowPicture(scene, x + 12 * s, y - 10 * s, 'lotus')
      .setScale(s)
      .setDepth(2.71);
  }
  for (const [x, y, s] of [
    [2690, 1082, 0.82],
    [2830, 1402, 0.74],
    [3130, 1500, 0.75],
    [3025, 1620, 0.52],
    [3136, 1734, 0.7],
    [2975, 1860, 0.7],
    [3110, 1960, 0.61],
    [2950, 2040, 0.53],
  ]) {
    meadowPicture(scene, x, y, 'pond-reeds')
      .setOrigin(0.5, 0.84)
      .setScale(s)
      .setFlipX(x > 3100)
      .setDepth(worldDepthForY(y, -0.3));
  }
  area.steppingStones.forEach((s, i) => {
    art(`stepping-stone:${i}`, 'stepping', s.x, s.y, 3.06)
      .setAngle(s.angle)
      .setDisplaySize(s.width + 12, s.height + 10);
  });
  area.rocks.forEach((r, i) => {
    art(`gateway-rock:${i}`, `crag-${r.kind}`, r.x, r.y, worldDepthForY(r.y, 0.42))
      .setDisplaySize(r.width, r.height)
      .setAngle(r.angle);
  });
  area.crystals.forEach((c, i) => {
    art(`gateway-crystal:${i}`, 'quartz', c.x, c.y, worldDepthForY(c.y, 0.5))
      .setOrigin(0.5, 0.85)
      .setScale(c.scale);
  });
  const depth = worldDepthForY(fall.y, 0.44);
  art('hidden-recess', 'recess', fall.x, fall.y, depth - 0.08);
  for (const [i, [kind, dx, dy, w, h, angle]] of (
    [
      ['spire', -58, -190, 126, 156, -8],
      ['cluster', 92, -158, 182, 126, 4],
      ['wedge', 112, 12, 142, 204, 6],
      ['slab', 56, 190, 184, 82, -4],
    ] as const
  ).entries()) {
    art(`waterfall-cliff-rock:${i}`, `crag-${kind}`, fall.x + dx, fall.y + dy, depth - 0.04)
      .setDisplaySize(w, h)
      .setAngle(angle);
  }
  // All four strands share one clock. Scroll only the streaks, keeping the lip and plunge fixed.
  const strands = fall.curtains.map((config, i) => {
    const x = fall.x + config.side * config.closedOffset;
    const sheet = meadowPicture(scene, 0, 0, 'fall')
      .setDisplaySize(config.width + 12, fall.height + 12)
      .setFlipX(i % 2 === 1);
    const light = meadowPicture(scene, 0, 36, 'spray-light').setCrop(0, 0, 56, 320);
    const group = scene.add
      .existing(new SceneryGroup(scene, [-42, -200, 42, 200]))
      .setPosition(x, fall.y)
      .add([sheet, light])
      .setDepth(depth + i * 0.002)
      .setName(`${prefix}waterfall-curtain-${config.id}`);
    return { group, light, config };
  });
  const clock = { offset: 0 };
  const lip = art(
    'waterfall',
    'foam',
    fall.x,
    fall.y - fall.height / 2,
    depth + 0.01,
  ).setDisplaySize(191, 44);
  meadowMotion(
    lip,
    scene.tweens.add({
      targets: clock,
      offset: 72,
      duration: 510,
      repeat: -1,
      onUpdate: () => {
        const view = scene.cameras.main.worldView;
        if (view.right < fall.x - 170 || view.bottom < fall.y - 200 || view.top > fall.y + 200)
          return;
        for (let i = 0; i < strands.length; i++) {
          const crop = 72 - ((Math.floor(clock.offset) + i * 23) % 72);
          strands[i].light.setCrop(0, crop, 56, 320).setY(36 - crop);
        }
      },
    }),
  );
  art('waterfall-splash', 'foam', fall.x - 10, fall.y + 151, depth + 0.02).setDisplaySize(265, 83);
  art('waterfall-foam', 'wet-light', fall.x - 45, fall.y + 197, 3.17).setScale(1.45);
  const ripple = scene.add
    .ellipse(0, 0, 92, 28, 0xd8ffff, 0.28)
    .setStrokeStyle(3, 0xefffff, 0.38)
    .setVisible(false)
    .setName(`${prefix}wading-ripple`);
  meadowMotion(
    ripple,
    scene.tweens.add({
      targets: ripple,
      scaleX: { from: 0.82, to: 1.18 },
      scaleY: { from: 0.82, to: 1.08 },
      alpha: { from: 0.12, to: 0.34 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    }),
  );
  const post = worldDepthForY(sign.y + 72);
  art('sign-post', 'upright', sign.x, sign.y + 36, post).setDisplaySize(40, 85);
  art('sign', 'signboard', sign.x, sign.y, post + 0.02).setDisplaySize(218, 81);
  scene.add
    .text(sign.x, sign.y, 'CRYSTAL BROOK →', {
      color: '#fff7d5',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setDepth(post + 0.04);
  return { strands, ripple, open: false };
}

const effects = new WeakMap<Phaser.Scene, ReturnType<typeof makeGorge>>();

export function decorateMeadow(scene: Phaser.Scene) {
  effects.set(scene, makeGorge(scene));
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => effects.delete(scene));
}

export function updateMeadowCrystalBrookEffects(scene: Phaser.Scene) {
  const state = effects.get(scene);
  const player = scene.children.getByName('world-player-unicorn');
  if (!state || !(player instanceof Phaser.Physics.Arcade.Sprite)) return;
  const { x, y } = player;
  const gateway = RAINBOW_MEADOW_LAYOUT.crystalBrookGateway.position;
  const open = Phaser.Math.Distance.Between(x, y, gateway.x, gateway.y) <= fall.openRadius;
  if (open !== state.open) {
    state.open = open;
    const reduced = getBrowserAccessibilitySettingsStore().load().reducedMotion;
    for (const { group, config } of state.strands) {
      scene.tweens.killTweensOf(group);
      const to = fall.x + config.side * (open ? config.openOffset : config.closedOffset);
      const alpha = open ? 0.74 : 1;
      if (reduced) group.setX(to).setAlpha(alpha);
      else
        scene.tweens.add({
          targets: group,
          x: to,
          alpha,
          duration: open ? 320 : 420,
          ease: 'Sine.InOut',
        });
    }
  }
  state.ripple.setVisible(isWet(x, y + 18));
  if (state.ripple.visible) state.ripple.setPosition(x, y + 30).setDepth(worldDepthForY(y, 0.28));
}
