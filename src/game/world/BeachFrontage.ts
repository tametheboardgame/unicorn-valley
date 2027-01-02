import type Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import { SceneryCopy } from './WorldScenery';
import { worldDepthForY } from './WorldDepth';
import {
  BEACH_COAST,
  BEACH_PENNANTS,
  BEACH_POOLS,
  BEACH_SIGN_FEET,
  BEACH_STATION,
  BEACH_TRANSPORT,
  STARLIGHT_BEACH_MAP,
} from './StarlightBeachMap';

const sheet = 'beach:strand';
export function preloadBeachArt(scene: Phaser.Scene) {
  if (!scene.textures.exists(sheet))
    scene.load.atlas(sheet, '/art/moonflower/beach.webp', '/art/moonflower/beach.json');
}
export function beachPicture(
  scene: Phaser.Scene,
  frame: string,
  x: number,
  y: number,
  depth: number,
) {
  return scene.add.existing(new SceneryCopy(scene, x, y, sheet, frame)).setDepth(depth);
}
function sign(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  depth: number,
  size = 19,
  coral = false,
  subtitle?: string,
) {
  const text = scene.add
    .text(x, y - (subtitle ? 9 : 0), label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color: '#fff5df',
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(depth + 0.03)
    .setName(`beach-landmark:${label}`);
  const board = beachPicture(scene, coral ? 'coral-sign' : 'sea-sign', x, y, depth)
    .setDisplaySize(Math.max(text.width + 62, 145), subtitle ? 78 : size + 36)
    .setName(`beach-sign:${label}`);
  const layers = [board, text];
  if (subtitle)
    layers.push(
      scene.add
        .text(x, y + 15, subtitle, {
          fontFamily: 'system-ui, sans-serif',
          fontStyle: 'bold',
          fontSize: '13px',
          color: '#ffe499',
        })
        .setOrigin(0.5)
        .setDepth(depth + 0.04),
    );
  return layers;
}
function post(scene: Phaser.Scene, foot: { x: number; y: number }, label: string) {
  const { x, y } = foot;
  const depth = worldDepthForY(y, 0.52);
  beachPicture(scene, 'sign-foot', x, y - 36, depth).setName(`beach-post:${label}`);
  sign(scene, x, y - 69, label, depth + 0.01);
}
function createStation(scene: Phaser.Scene, ready: boolean) {
  const s = BEACH_STATION;
  for (let i = 0; i < 6; i++)
    beachPicture(scene, 'railway', i * 612, 91, 3)
      .setOrigin(0)
      .setScale(2)
      .setName(i ? `beach-track:${i}` : 'beach-railway-through-line');
  beachPicture(scene, 'station', 1110, 180, 4)
    .setOrigin(0)
    .setScale(2)
    .setName('beach-station-platform');
  for (const x of [1210, 1950])
    beachPicture(scene, 'lamp', x, 238, worldDepthForY(301)).setScale(0.67);
  sign(scene, 1365, 282, 'Platform 1', worldDepthForY(310), 17);
  const { x, y } = BEACH_TRANSPORT.station.position;
  const depth = worldDepthForY(y, 0.6);
  beachPicture(scene, 'sea-sign', x, y - 49, depth)
    .setDisplaySize(240, 111)
    .setName('beach-departures-board');
  scene.add
    .text(x, y - 72, 'Departures', {
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color: '#fff4db',
      fontSize: '19px',
    })
    .setOrigin(0.5)
    .setName('beach-landmark:Departures')
    .setDepth(depth + 0.04);
  scene.add
    .text(x, y - 34, ready ? 'GRAND FINAL EXPRESS\nPLATFORM 1' : 'NO SERVICES YET', {
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color: '#ffde89',
      fontSize: '15px',
      align: 'center',
    })
    .setOrigin(0.5)
    .setName('beach-departures-service')
    .setDepth(depth + 0.04);
  const front = worldDepthForY(s.buildingFront, 0.55);
  beachPicture(scene, 'ticket-hall', s.centreX, 595, front)
    .setScale(4 / 3)
    .setName('beach-ticket-hall');
  const roof = beachPicture(scene, 'canopy', s.centreX, 478, front + 0.05)
    .setScale(4 / 3)
    .setName('beach-station-roof');
  const fascia = sign(
    scene,
    s.centreX,
    539,
    'Starlight Station',
    front + 0.09,
    24,
    false,
    'UNICORN LAND RAIL',
  );
  return [roof, ...fascia];
}
function createPier(scene: Phaser.Scene) {
  const c = BEACH_COAST;
  beachPicture(scene, 'deck', 600, 1760, 4).setOrigin(0).setScale(2).setName('beach-pleasure-pier');
  for (const [x, y] of [
    [c.pierLeft, c.deckStart],
    [c.pierRight, c.deckStart],
    [c.pierLeft, 2090],
    [c.pierRight, 2090],
    [c.deckLeft, 2680],
    [c.deckRight, 2680],
    [c.deckRight, 2250],
    [c.jettyRight, 2420],
  ])
    beachPicture(scene, 'lamp', x, y - 82, worldDepthForY(y, 0.4));
  post(scene, BEACH_SIGN_FEET.pier, 'Starlight Pier');
  const chart = BEACH_TRANSPORT.pier.position;
  beachPicture(scene, 'chart', chart.x, chart.y - 26, worldDepthForY(chart.y)).setName(
    'beach-island-chart',
  );
  sign(scene, chart.x, chart.y - 88, 'Island chart', worldDepthForY(chart.y, 0.04), 17);
  const depth = worldDepthForY(2480);
  beachPicture(scene, 'arcade', 980, 2320, depth)
    .setScale(4 / 3)
    .setName('beach-starlight-arcade');
  sign(scene, 980, 2229, 'Starlight Arcade', depth + 0.04, 25, true);
  sign(scene, 980, 2348, 'FREE PLAY', depth + 0.04, 16, true);
  beachPicture(scene, 'ferry', 2450, 2464, 5).setName('beach-ferry');
  sign(scene, 2450, 2532, 'Starlight Ferry', 5.1, 16);
  beachPicture(scene, 'gate', c.gateX, 2530, worldDepthForY(2530, 0.6))
    .setDisplaySize(43, 234)
    .setName('beach-ferry-closed-gate');
  sign(scene, c.gateX, c.jettyTop - 23, 'Ferry closed', worldDepthForY(c.jettyTop, 0.6), 17, true);
}
function shore(scene: Phaser.Scene) {
  for (let i = 0; i < 3; i++)
    beachPicture(scene, 'sea', 600 + i * 1200, 2430, 0)
      .setScale(2)
      .setFlipX(i % 2 === 1)
      .setName(i ? `beach-sea:${i}` : 'beach-coastal-ground');
  beachPicture(scene, 'strand', 0, 0, 1)
    .setOrigin(0)
    .setScale(2)
    .setName('beach-boardwalk-network');
  for (const { x, y, width, id } of STARLIGHT_BEACH_MAP.colliders) {
    const point = id.startsWith('collision:moonlit-rock');
    if (!point && !id.startsWith('collision:shell-cove-rock')) continue;
    beachPicture(scene, point ? 'violet' : 'rose', x, y - 19, worldDepthForY(y + 22))
      .setScale(width / 128)
      .setFlipX(id.endsWith('middle'))
      .setName(`beach:${id}`);
  }
  for (const [x, y, scale] of [
    [545, 784, 0.8],
    [640, 660, 0.91],
    [1060, 666, 0.75],
    [1138, 826, 0.83],
    [3192, 1396, 0.7],
    [3280, 1632, 0.8],
    [311, 876, 1.06],
  ])
    beachPicture(scene, 'spray', x, y - 28, worldDepthForY(y)).setScale(scale);
  for (const { x, y, frame } of BEACH_PENNANTS)
    beachPicture(scene, frame, x, y, worldDepthForY(y, 0.58)).setOrigin(19 / 112, 105 / 120);
  for (const landmark of STARLIGHT_BEACH_MAP.landmarks)
    post(scene, BEACH_SIGN_FEET[landmark.id], landmark.label);
  beachPicture(scene, 'castle', 3130, 552, worldDepthForY(700))
    .setScale(1.25)
    .setName('beach-cup-sandcastle');
  sign(scene, 3130, 547, 'Starlight Beach Cup', worldDepthForY(700, 0.08), 21);
}
export function createBeachFrontage(scene: Phaser.Scene, ready: boolean) {
  shore(scene);
  createPier(scene);
  const canopy = createStation(scene, ready);
  const foam = Array.from({ length: 8 }, (_, i) =>
    beachPicture(scene, 'wash', 207 + i * 458, 1904, 1.5)
      .setFlipX(i % 2 === 1)
      .setName(`beach-surf:${i}`),
  );
  const lights = [
    [724, 759],
    [996, 808],
    [1803, 1588],
    [2024, 1652],
    [2215, 1464],
    [3100, 1632],
    [471, 1809],
    [1692, 1892],
    [2640, 1810],
  ].map(([x, y], i) =>
    beachPicture(scene, 'twinkle', x, y, 2.45).setName(
      i ? `beach-glint:${i}` : 'wp18f-world-experience:shell-cove',
    ),
  );
  const wake = beachPicture(scene, 'wake', 0, 0, 5).setName('beach-hoof-ripple').setVisible(false);
  const shade = beachPicture(scene, 'shade', 0, 0, 5).setName('beach-contact-shadow');
  const motion = scene.tweens.add({
    targets: foam,
    y: 1925,
    alpha: { from: 0.83, to: 0.3 },
    duration: 2400,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  const shimmer = scene.tweens.add({
    targets: lights,
    alpha: { from: 0.28, to: 1 },
    scale: { from: 0.45, to: 1 },
    duration: 1290,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  const store = getBrowserAccessibilitySettingsStore();
  function sync({ reducedMotion }: { reducedMotion: boolean }) {
    for (const tween of [motion, shimmer]) {
      if (reducedMotion) tween.pause();
      else if (tween.isPaused()) tween.resume();
    }
  }
  sync(store.load());
  scene.events.once('shutdown', store.subscribe(sync));
  let inside = false;
  let lastX = Number.NaN;
  let lastY = Number.NaN;
  return (x: number, y: number, hall: boolean, offBoards: boolean) => {
    if (x === lastX && y === lastY) return;
    lastX = x;
    lastY = y;
    if (inside !== hall) {
      inside = hall;
      for (const layer of canopy) layer.setAlpha(hall ? 0.14 : 1);
    }
    const wet =
      offBoards &&
      BEACH_POOLS.some(
        (p) => ((x - p.x) / (p.width * 0.47)) ** 2 + ((y + 18 - p.y) / (p.height * 0.45)) ** 2 < 1,
      );
    shade.setPosition(x, y + 26).setVisible(!wet);
    wake.setVisible(wet);
    if (wet) wake.setPosition(x, y + 27).setDepth(worldDepthForY(y, 0.72));
  };
}
