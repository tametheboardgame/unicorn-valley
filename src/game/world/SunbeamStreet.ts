import Phaser from 'phaser';
import {
  getBrowserAtmosphericTimeService,
  type AtmosphericTimeState,
} from '../atmosphere/AtmosphericTimeService';
import {
  SUNBEAM_VILLAGE_LAYOUT as village,
  SUNBEAM_VILLAGE_LAYERS as layers,
} from './SunbeamVillageLayout';
import { villageScenery } from './VillageScenery';
import { SceneryCopy } from './WorldScenery';

const atlas = 'sunbeam:street';
export function preloadStreet(scene: Phaser.Scene) {
  if (!scene.textures.exists(atlas))
    scene.load.atlas(atlas, '/art/moonflower/village.webp', '/art/moonflower/village.json');
}

export function villagePicture(scene: Phaser.Scene, key: string, x: number, y: number) {
  return scene.add
    .existing(new SceneryCopy(scene, x, y, atlas, key))
    .setName(`sunbeam-paint:${key}`);
}

export function streetGround(scene: Phaser.Scene) {
  // Map colours, grass and stonework share a single opaque plate. Keep the
  // smaller flowers sharp and cull them individually at the camera boundary.
  const { width, height } = village.map;
  const roads = villagePicture(scene, 'roads', width / 2, height / 2)
    .setDisplaySize(width, height)
    .setName('sunbeam-composition:path-network');
  scene.add.container(0, 0, [roads]).setName('sunbeam-composition:base').setDepth(layers.path);
  const pockets = {
    'west-approach': [355, 1082],
    'high-street': [1135, 600],
    'central-plaza': [1190, 825],
    'willow-garden': [297, 1330],
    residential: [1935, 1790],
    'east-approach': [2660, 1082],
  } as const;
  for (const [i, { id }] of village.districts.entries()) {
    const [x, y] = pockets[id];
    villagePicture(scene, 'clover', x, y)
      .setScale(0.68 + (i % 3) * 0.17)
      .setFlipX(i % 2 === 0)
      .setName(`sunbeam-district:${id}`)
      .setDepth(layers.path + 0.04);
  }
  const { centre } = village.plaza;
  villagePicture(scene, 'square', centre.x, centre.y)
    .setDepth(layers.plaza)
    .setName('sunbeam-composition:plaza');
}

const shops = [
  ['bakery', 'bakery', 'SUNBEAM BAKERY', 0, 0, -116, 148, -244],
  ['accessoryShop', 'accessory-shop', 'TWINKLE & THREAD', 18, 24, -102, 160, -265],
  ['library', 'library', 'STORY HOUSE', 0, 0, -102, 175, -332],
] as const;
const roofTops = [-150, -174, -142];
const entrances = [-36, 48, -72];

export function createHighStreet(scene: Phaser.Scene) {
  const art = (key: string, x: number, y: number) => villagePicture(scene, key, x, y);
  const lights: Phaser.GameObjects.Image[] = [];
  for (const [i, [building, id, title, doorX, signX, signY, bottom, top]] of shops.entries()) {
    const { x, y, doorstep } = village.buildings[building];
    const prefix = `village-shopfront:${id}`;
    const boutique = i === 1;
    const parts: Phaser.GameObjects.GameObject[] = [
      scene.add.zone(0, 0, 2, 2).setName(`${prefix}:identity`),
      boutique
        ? art('turret', -144, -211).setName(`${prefix}:feature:turret`)
        : art('chimney', i === 0 ? -148 : 142, i === 0 ? -196 : -236).setName(
            `${prefix}:feature:chimney`,
          ),
      art(`wall${i}`, 0, (top + bottom + 23) / 2).setName(`${prefix}:structure`),
    ];
    if (i === 2) parts.push(art('round', 0, -183).setName(`${prefix}:feature:attic-window`));
    for (const side of ['left', 'right']) {
      const u = boutique ? (side === 'left' ? -105 : 132) : side === 'left' ? -118 : 118;
      const v = 46;
      const name = `${prefix}:window:${side}`;
      if (i === 0)
        parts.push(
          scene.add
            .circle(u, v - 28, 43, 0x85cbdd)
            .setStrokeStyle(6, 0xffedbb)
            .setName(`${name}:arch`),
        );
      const pane = boutique
        ? scene.add.ellipse(u, v, 102, 96, 0x91e3f0)
        : scene.add.rectangle(u, v, 94, 85, 0x95e0ee);
      const light = art('evening', u, v);
      lights.push(light);
      parts.push(
        pane.setStrokeStyle(7, 0xffefcc).setName(name),
        light,
        art(`window${i}`, u, v + 1),
      );
      if (boutique && side === 'left')
        parts.push(art('bow', u, v).setName(`${prefix}:window-display`));
    }
    const sill = doorstep.y - y;
    parts.push(
      scene.add
        .circle(doorX, sill - 115, 53, 0x84403a)
        .setStrokeStyle(7, 0xffe6b0)
        .setName(`${prefix}:door-arch`),
      art(`door${i}`, doorX, sill - 85)
        .setScale(0.96, 0.93)
        .setName(`${prefix}:door`),
      scene.add.rectangle(doorX, sill - 8, 151, 21, 0xbe7654).setStrokeStyle(4, 0x653949),
      scene.add.rectangle(doorX, sill - 17, 148, 11, 0xffcf87).setStrokeStyle(3, 0x95553a),
    );
    // The carved fascia hangs below the roof on two rods so the name clears
    // the HUD when the camera centres on the approach.
    parts.push(
      scene.add.container(0, -5 - signY, [
        scene.add
          .rectangle(signX, signY, 274, 58, [0x883439, 0x66366f, 0x254e71][i])
          .setName(`${prefix}:sign`),
        art('fascia', signX, signY),
        scene.add
          .text(signX, signY, title, {
            fontFamily: 'Georgia, serif',
            fontStyle: 'bold',
            fontSize: '19px',
            color: '#fff4cc',
          })
          .setOrigin(0.5),
      ]),
    );
    for (const s of [-1, 1]) parts.push(art('lantern', s * 177, -48).setScale(0.87));
    villageScenery(scene, x, y, parts, 355).setName(`${prefix}:wall`).setDepth(layers.structure);
  }
  for (const [index, home] of village.residences.entries()) {
    const i = index + 3,
      dx = entrances[index],
      bottom = home.height / 2 - 10;
    const prefix = `sunbeam-residence:${home.id}`;
    const parts: Phaser.GameObjects.GameObject[] = [
      art('hedge', index === 2 ? 124 : -96, bottom - 5)
        .setScale(0.8)
        .setName(`${prefix}:garden`),
    ];
    if (index === 0)
      parts.push(art('chimney', 102, -84).setScale(0.65).setName(`${prefix}:chimney`));
    const floor = [103, 111, 99][index];
    parts.push(
      art(`wall${i}`, 0, (floor + roofTops[index] + 23) / 2).setName(`${prefix}:structure`),
    );
    if (index === 1)
      parts.push(art('round', 22, -92).setScale(0.71).setName(`${prefix}:attic-window`));
    for (const [j, x] of [[-112, 82], [-62], [26, 112]][index].entries()) {
      const light = art('evening', x, 38)
        .setScale(0.65)
        .setName(`${prefix}:window:${j + 1}`);
      lights.push(light);
      parts.push(light);
    }
    parts.push(
      art(`door${i}`, dx, bottom - 52)
        .setScale(0.66, 0.64)
        .setName(`${prefix}:door`),
      scene.add
        .rectangle(dx, bottom + 5, 102, 20, 0xc88052)
        .setStrokeStyle(4, 0x723b44)
        .setName(`${prefix}:step`),
      scene.add.rectangle(dx, bottom - 2, 103, 9, 0xffda93).setStrokeStyle(2, 0x944535),
      art('lantern', dx + (index === 1 ? -1 : 1) * 44, bottom - 68).setScale(0.58),
    );
    if (index === 2)
      parts.push(
        art('hedge', dx, bottom - 114)
          .setScale(0.88, 0.53)
          .setName(`${prefix}:porch-canopy`),
      );
    villageScenery(scene, home.x, home.y, parts, 254).setName(prefix).setDepth(layers.structure);
  }
  const time = getBrowserAtmosphericTimeService();
  const illuminate = (state: AtmosphericTimeState) => {
    for (const light of lights)
      light.setAlpha(state === 'night' ? 1 : state === 'sunset' ? 0.78 : 0.08);
  };
  illuminate(time.getState());
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, time.subscribe(illuminate));
}
