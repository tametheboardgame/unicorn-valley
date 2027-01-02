import Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import {
  getBrowserAtmosphericTimeService,
  type AtmosphericTimeState,
} from '../atmosphere/AtmosphericTimeService';
import { UI_FONT } from '../ui/uiTheme';
import type { VillageInteriorDefinition } from './VillageInteriorMap';
import { worldDepthForY } from './WorldDepth';

const atlas = 'sunbeam:shops';
// The glass in the 206 × 258 frame is centred six pixels above its midpoint.
const mirrorX = 1190;
const glassY = 648;
const glassRadius = 70;
const mirrorFoot = 761;

export function preloadShopArt(scene: Phaser.Scene) {
  if (!scene.textures.exists(atlas))
    scene.load.atlas(atlas, '/art/moonflower/shops.webp', '/art/moonflower/shops.json');
}

export function paintShop(scene: Phaser.Scene, map: VillageInteriorDefinition) {
  const bakery = map.id === 'bakery';
  const prefix = `village-interior:${map.id}:`;
  const picture = (frame: string, x: number, y: number, foot: number, name = frame) =>
    scene.add
      .image(x, y, atlas, frame)
      .setName(prefix + name)
      .setDepth(worldDepthForY(foot, 0.1));
  const lettering = (text: string, x: number, y: number, foot: number, size = 15) =>
    scene.add
      .text(x, y, text, {
        fontFamily: UI_FONT,
        fontStyle: 'bold',
        fontSize: `${size}px`,
        color: '#fff6df',
      })
      .setOrigin(0.5)
      .setDepth(worldDepthForY(foot, 0.18))
      .setName(`${prefix}sign:${text}`);
  // Keep the doorway on the floor, below the hooves when leaving.
  picture(map.id, map.width / 2, map.height / 2, 0, 'room-shell')
    .setDisplaySize(map.width, map.height)
    .setDepth(1);
  picture('exit-gap', map.anchors.exit.position.x, map.roomShell.bottom - 21, 0).setDepth(3);
  const lights = [385, 1115].map((x) => picture('light', x, 251, 0).setDepth(2).setScale(1.54));
  const daylight = getBrowserAtmosphericTimeService();
  const lightWindows = (state: AtmosphericTimeState) => {
    for (const lamp of lights)
      lamp.setAlpha(state === 'night' ? 1 : state === 'sunset' ? 0.8 : 0.14);
  };
  lightWindows(daylight.getState());
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, daylight.subscribe(lightWindows));
  const counter = map.anchors.counter.position;
  if (bakery) {
    for (const bread of [false, true]) {
      const x = bread ? 1090 : counter.x;
      picture('counter', x, 465, 504, bread ? 'bread-counter' : 'counter');
      picture(bread ? 'bread-case' : 'patisserie-case', x, 335, 504);
      lettering(bread ? 'Fresh bread' : 'Cakes & pastries', x, 460, 504, 18);
    }
    for (const [x, kind, title] of [
      [420, 'cupcake', 'Cupcakes'],
      [1080, 'doughnut', 'Doughnuts'],
    ] as const) {
      picture(`${kind}-display`, x, 636, 720);
      picture('plaque', x, 697, 720, `${kind}-plaque`);
      lettering(title, x, 697, 720, 16);
    }
    const recipes = map.anchors['primary-feature'].position;
    picture('recipe-shelf', recipes.x, 704, 810);
    const x = map.anchors['secondary-feature'].position.x;
    picture('cake-table', x, 722, 779);
    const cake = picture('wobbly-cake', x, 720, 780).setScale(0.91, 0.77).setOrigin(0.5, 0.93);
    picture('magic-cake-dome', x, 642, 781).setScale(0.93, 0.78);
    // One sprite local to the Bakery, with no repaint or new texture on a tick.
    const fire = scene.add
      .sprite(750, 313, atlas, 'hearth-00')
      .setName(`${prefix}oven-fire`)
      .setDepth(1.5)
      .setOrigin(0.5, 1)
      .setScale(1.5);
    fire.anims.create({
      key: 'flicker',
      frames: scene.anims.generateFrameNames(atlas, {
        prefix: 'hearth-',
        start: 0,
        end: 19,
        zeroPad: 2,
      }),
      frameRate: 16,
      repeat: -1,
    });
    const settings = getBrowserAccessibilitySettingsStore();
    const still = settings.load().reducedMotion;
    if (!still) fire.play('flicker');
    const wobble = scene.tweens.add({
      paused: still,
      targets: cake,
      angle: { from: -1.9, to: 1.9 },
      duration: 1350,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
    const changeMotion = settings.subscribe(({ reducedMotion }) => {
      if (reducedMotion) {
        fire.stop().setFrame('hearth-00');
        wobble.pause();
        cake.setAngle(0);
      } else {
        fire.play('flicker', true);
        if (wobble.isPaused()) wobble.resume();
      }
    });
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, changeMotion);
    picture('cafe-table', 1210, 827, 899);
    for (const seat of [1118, 1302]) picture('cafe-stool', seat, 873, 900);
    return;
  }
  picture('wall-rack', 280, 505, 635);
  picture('style-desk', counter.x, 369, 453, 'counter');
  lettering('Style desk', counter.x, 411, 453, 17);
  picture('display-ribbons', 500, 626, 696);
  picture('display-home', 830, 692, 761);
  picture('silvering', mirrorX, glassY, mirrorFoot);
  picture('mirror', mirrorX, glassY + 6, mirrorFoot).setDepth(worldDepthForY(mirrorFoot, 0.18));
}

export function frameShop(
  scene: Phaser.Scene,
  shop: 'bakery' | 'accessory-shop',
  keeper: Phaser.GameObjects.Container | null,
) {
  const player = scene.children.getByName('world-player-unicorn');
  if (!(player instanceof Phaser.GameObjects.Sprite)) return;
  // The shared exploration follow sets its look-ahead on each post-update.
  // Ease the counter into view as the player leaves the threshold, without
  // moving the controls, zooming the room or losing the southern exit.
  const camera = scene.cameras.main;
  const nameplate = keeper?.getByName('unicorn-name-tag');
  const frame = () => {
    if (!player.body) return;
    const lift = Phaser.Math.Clamp((player.y - 486) * 0.68, 0, 260);
    // Ease back to normal framing on the mirror side so the fixed Try on
    // button doesn't hide the unicorn standing in front of the glass.
    const byMirror = shop === 'accessory-shop' ? Phaser.Math.SmoothStep(player.x, 780, 1140) : 0;
    camera.followOffset.y = Math.min(260, camera.followOffset.y + lift * (1 - byMirror));
    // At the doorway the currency counter can cover part of the baker's
    // name. Reveal it as soon as the whole plate clears the HUD.
    if (keeper && nameplate instanceof Phaser.GameObjects.Container) {
      const bottom = (keeper.y + nameplate.y - camera.worldView.y) * camera.zoom;
      nameplate.setAlpha(Phaser.Math.Clamp((bottom - 111) / 14, 0, 1));
    }
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, frame);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, frame),
  );
  if (shop !== 'accessory-shop') return;
  // The rim sits above the reflection and cuts its corners to the oval.
  // Crop to the width of the glass so nothing spills out beyond the frame.
  const reflection = scene.add
    .image(mirrorX, glassY, player.texture.key)
    .setName('village-interior:accessory-shop:reflection')
    .setDepth(worldDepthForY(mirrorFoot, 0.14))
    .setVisible(false);
  const webGL = scene.renderer.type === Phaser.WEBGL;
  let lastX = NaN;
  let lastY = NaN;
  const reflect = () => {
    const { x, y, flipX, texture, frame } = player;
    if (lastX === x && lastY === y && flipX === reflection.flipX && frame === reflection.frame)
      return;
    lastX = x;
    lastY = y;
    const distance = y - mirrorFoot;
    // Perspective from the nearest standing position to the back of the aisle.
    const scale = 170 / (170 + Math.max(0, distance - 24));
    const width = 144 * scale;
    const offset = (x - mirrorX) * 0.92;
    if (distance <= 0 || Math.abs(offset) >= glassRadius + width / 2) {
      reflection.setVisible(false);
      return;
    }
    if (frame !== reflection.frame) reflection.setTexture(texture.key, frame.name);
    const left = Math.max(0, width / 2 - glassRadius - offset);
    const right = Math.max(0, width / 2 - glassRadius + offset);
    // Phaser 4.2 Canvas places a flipped crop in display coordinates.
    // Its WebGL quad flips the trimmed edges too. Shift the pivot by
    // their difference so both renderers keep the same pixels in the rim.
    const pivot = webGL && flipX ? 0.5 + (right - left) / width : 0.5;
    reflection
      .setVisible(true)
      .setFlipX(flipX)
      .setOrigin(pivot, 0.5)
      .setAlpha(0.92 * Phaser.Math.SmoothStep(distance, 0, 24))
      .setPosition(mirrorX + offset, glassY - 24 * (1 - scale))
      .setDisplaySize(width, 118 * scale)
      .setCrop(
        left / reflection.scaleX,
        0,
        (width - left - right) / reflection.scaleX,
        reflection.height,
      );
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, reflect);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, reflect),
  );
}

export function shopIllustration(
  scene: Phaser.Scene,
  frame: string,
  x: number,
  y: number,
  size: number,
) {
  return scene.add
    .image(x, y, atlas, frame)
    .setDisplaySize(size, size)
    .setScrollFactor(0)
    .setName(`shop-picture:${frame}`);
}

export function fittingPortrait(
  scene: Phaser.Scene,
  panel: Phaser.GameObjects.Container,
  x: number,
) {
  const player = scene.children.getByName('world-player-unicorn');
  if (!(player instanceof Phaser.GameObjects.Sprite)) return;
  const silvering = scene.add
    .image(x, 376 - 6 * 1.53, atlas, 'silvering')
    .setScale(1.53)
    .setScrollFactor(0);
  const mirror = scene.add.image(x, 376, atlas, 'mirror').setScale(1.53).setScrollFactor(0);
  const pony = scene.add
    .image(x, 375, player.texture.key)
    .setDisplaySize(213, 175)
    .setFlipX(player.flipX)
    .setScrollFactor(0)
    .setName('twinkle-fitting-portrait');
  panel.add([silvering, pony, mirror]);
}

export function shopHeading(scene: Phaser.Scene, panel: Phaser.GameObjects.Container) {
  for (const side of [-1, 1])
    panel.add(
      scene.add
        .image(640 + side * 433, 130, atlas, 'flourish')
        .setScale(0.87)
        .setFlipX(side === 1)
        .setScrollFactor(0),
    );
}

interface ShopCard {
  item: string;
  title: string;
  detail: string;
  index: number;
  count: number;
  boutique: boolean;
  locked: boolean;
}

// Spend the whole row on a single tray of three. The four ribbons need a wider
// description, and the pastry case has a second row with two centred specials.
export function shopCard(
  scene: Phaser.Scene,
  panel: Phaser.GameObjects.Container,
  options: ShopCard,
) {
  const { item, title, detail, count, index, boutique, locked } = options;
  const tall = count <= 3,
    wide = count === 4;
  const columns = wide ? 2 : 3;
  const row = Math.floor(index / columns);
  const visible = Math.min(columns, count - row * columns);
  const width = wide ? 498 : 326,
    height = tall ? 302 : 158;
  const x = 640 + ((index % columns) - (visible - 1) / 2) * (width + 16);
  const y = tall ? 425 : 336 + row * 170;
  const edge = x - width / 2,
    top = y - height / 2;
  const card = scene.add.graphics().setScrollFactor(0).setName(`shop-card:${item}`);
  card.fillStyle(0x4b253f, 0.16).fillRoundedRect(edge + 3, top + 6, width, height, 22);
  card
    .fillStyle(locked ? 0xf4eaf3 : 0xfffdf0)
    .lineStyle(3, locked ? 0xb396be : boutique ? 0xa967a9 : 0xc47964)
    .fillRoundedRect(edge, top, width, height, 22)
    .strokeRoundedRect(edge, top, width, height, 22);
  const artX = tall ? x : edge + (wide ? 65 : 51);
  const artY = tall ? top + 61 : y - (wide ? 2 : 24);
  const radius = tall ? 52 : wide ? 51 : 41;
  card.fillStyle(locked ? 0xeadbea : boutique ? 0xf2ddfa : 0xffe3bd).fillCircle(artX, artY, radius);
  card.lineStyle(2, locked ? 0xc5a7cc : 0xe0ab65).strokeCircle(artX, artY, radius);
  const left = tall ? x : edge + (wide ? 130 : 103);
  const textWidth = tall ? width - 36 : width - (wide ? 145 : 113);
  const label = (value: string, yy: number, sz: number, bold = false) =>
    scene.add
      .text(left, yy, value, {
        fontFamily: UI_FONT,
        fontStyle: bold ? 'bold' : 'normal',
        fontSize: `${sz}px`,
        color: bold ? '#502642' : '#573b56',
        align: tall ? 'center' : 'left',
        wordWrap: { width: textWidth },
        lineSpacing: 1,
      })
      .setOrigin(tall ? 0.5 : 0, 0.5)
      .setScrollFactor(0);
  const heading = label(
    title,
    tall ? top + 136 : top + 26,
    tall ? 20 : wide ? 19 : 16,
    true,
  ).setName(`shop-title:${item}`);
  const info = label(detail, tall ? top + 187 : top + 73, tall ? 16 : wide ? 15 : 13).setName(
    `shop-info:${item}`,
  );
  panel.add([card, shopIllustration(scene, item, artX, artY, radius * 1.75), heading, info]);
  return { x: wide ? x + 49 : x, y: y + height / 2 - 32 };
}
