import type Phaser from 'phaser';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { DEFAULT_UNICORN_APPEARANCE, type UnicornAppearance } from '../player/UnicornAppearance';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { ensureResidentAppearanceTexture } from '../population/SupportingResidentArt';
import { createCharacterNameTag } from '../ui/CharacterNameTag';
import { createUiText } from '../ui/UiPrimitives';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { GRAND_FINAL_VENUE_LAYOUT as L } from './GrandFinalLocation';
import { createGrandFinalTrain } from './GrandFinalRailArt';
import type { MapPoint } from './MapTraversal';
import { worldDepthForY } from './WorldDepth';

const GOLD = 0xe7bb6f;
const STONE = 0xe6d0aa;
const INK = 0x55445f;
const REGION_COLOURS = [0xec9abf, 0x82c7db, 0xa6cf8a, 0xecc77f] as const;

function sign(scene: Phaser.Scene, x: number, y: number, text: string, width: number, depth: number, colour = 0x674d78): void {
  const g = scene.add.graphics({ x, y }).setDepth(depth);
  g.fillStyle(0x43364f).fillRoundedRect(-width / 2 - 4, -24, width + 8, 48, 12);
  g.fillStyle(GOLD).fillRoundedRect(-width / 2, -21, width, 42, 9);
  g.fillStyle(colour).fillRoundedRect(-width / 2 + 3, -18, width - 6, 36, 7);
  createUiText(scene, x, y, text, {
    color: '#fff1d2',
    fontSize: '22px',
    fontStyle: 'bold',
  }).setOrigin(0.5).setDepth(depth + 0.1);
}

function tree(g: Phaser.GameObjects.Graphics, x: number, y: number, colour: number): void {
  g.fillStyle(0x395d4f, 0.18).fillEllipse(x + 12, y + 11, 96, 34);
  g.fillStyle(0x886b54).fillRoundedRect(x - 10, y - 48, 20, 62, 6);
  g.fillStyle(0x5e8e6b).fillEllipse(x, y - 47, 104, 103);
  g.fillStyle(colour).fillEllipse(x - 20, y - 65, 66, 80);
  g.fillStyle(0xe8f3c4, 0.3).fillEllipse(x - 30, y - 85, 26, 34);
}

function flowerBed(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number): void {
  g.fillStyle(0xb49a74).fillRoundedRect(x - w / 2, y - 27, w, 54, 25);
  g.fillStyle(0x5c936e).fillRoundedRect(x - w / 2 + 5, y - 22, w - 10, 44, 20);
  for (let i = 0; i < Math.floor(w / 20); i++) {
    const px = x - w / 2 + 16 + i * 20;
    const py = y + ((i % 3) - 1) * 10;
    g.fillStyle(REGION_COLOURS[i % 4]).fillCircle(px, py, 7);
    g.fillStyle(0xfff4be).fillCircle(px, py, 2.6);
  }
}

function pennant(g: Phaser.GameObjects.Graphics, x: number, y: number, colour: number): void {
  g.fillStyle(0x785e56).fillRoundedRect(x - 3, y - 85, 6, 91, 3);
  g.fillStyle(GOLD).fillCircle(x, y - 86, 6);
  g.fillStyle(colour).fillTriangle(x + 3, y - 81, x + 48, y - 61, x + 3, y - 43);
}

function building(scene: Phaser.Scene, x: number, y: number, title: string, roof: number, trim: number, kind: 'information' | 'kart' | 'cafe' | 'club'): void {
  const depth = worldDepthForY(y + 110);
  const g = scene.add.graphics({ x, y }).setDepth(depth);
  g.fillStyle(0x526453, 0.2).fillRoundedRect(-222, 81, 460, 48, 18);
  g.fillStyle(0x8b736d).fillRoundedRect(-210, -105, 420, 215, 18);
  g.fillStyle(0xffead0).fillRoundedRect(-203, -99, 406, 200, 13);
  g.fillStyle(0xf0d4ae).fillRect(-203, 63, 406, 38);
  for (const side of [-1, 1]) {
    const wx = side * 124;
    g.fillStyle(trim).fillRoundedRect(wx - 58, -20, 116, 91, 12);
    g.fillStyle(0xa9d4d8).fillRoundedRect(wx - 52, -14, 104, 79, 9);
    g.fillStyle(0xe6f6ed).fillTriangle(wx - 45, -9, wx + 28, -9, wx - 45, 49);
    g.lineStyle(4, trim).lineBetween(wx, -13, wx, 64);
    g.lineBetween(wx - 52, 25, wx + 52, 25);
    g.fillStyle(0xb99476).fillRoundedRect(wx - 65, 65, 130, 9, 4);
  }
  g.fillStyle(0x634d64).fillRoundedRect(-46, 11, 92, 95, 14);
  g.fillStyle(trim).fillRoundedRect(-39, 18, 78, 82, 9);
  g.fillStyle(0xe6bc70).fillCircle(25, 64, 4);
  g.fillStyle(0xd2ad83).fillRoundedRect(-61, 100, 122, 12, 5);
  g.fillStyle(INK).fillRoundedRect(-231, -139, 462, 85, 18);
  g.fillStyle(roof).fillRoundedRect(-224, -146, 448, 79, 17);
  g.fillStyle(0xffffff, 0.13).fillRoundedRect(-215, -139, 430, 18, 10);
  g.lineStyle(2, INK, 0.3);
  for (let xx = -205; xx < 210; xx += 26) g.lineBetween(xx, -126, xx + 14, -73);
  g.fillStyle(trim).fillRoundedRect(-228, -75, 456, 18, 8);
  if (kind === 'cafe') {
    for (let i = 0; i < 10; i++) {
      g.fillStyle(i % 2 ? 0xffe8c1 : 0xe4a1b8).fillRoundedRect(-190 + i * 38, -6, 38, 25, 6);
    }
  }
  if (kind === 'kart') {
    // A recognisable race-car garage, not a generic shop label.
    g.fillStyle(0x454c63).fillRoundedRect(-70, 4, 140, 100, 9);
    g.fillStyle(0x667886).fillRect(-63, 10, 126, 37);
    for (let yy = 14; yy < 49; yy += 9) {
      g.lineStyle(2, 0x93a8af).lineBetween(-60, yy, 60, yy);
    }
    g.fillStyle(0xeac16f).fillRect(-64, 94, 128, 10);
  }
  sign(scene, x, y - 90, title, 330, depth + 0.1, trim);
}

function kart(g: Phaser.GameObjects.Graphics, x: number, y: number, colour: number): void {
  g.fillStyle(0x454052, 0.23).fillEllipse(x, y + 23, 116, 35);
  for (const side of [-1, 1]) {
    g.fillStyle(0x303c49).fillRoundedRect(x + side * 39 - 13, y - 32, 26, 37, 7);
    g.fillRoundedRect(x + side * 39 - 15, y + 14, 30, 38, 8);
    g.fillStyle(0xe5c17c).fillCircle(x + side * 39, y + 32, 6);
  }
  g.fillStyle(INK).fillRoundedRect(x - 37, y - 44, 74, 89, 26);
  g.fillStyle(colour).fillRoundedRect(x - 33, y - 41, 66, 82, 23);
  g.fillStyle(0xffffff, 0.24).fillRoundedRect(x - 24, y - 34, 11, 61, 6);
  g.fillStyle(0x574c66).fillRoundedRect(x - 21, y - 3, 42, 37, 12);
  g.fillStyle(0xa6dce6).fillRoundedRect(x - 22, y - 23, 44, 14, 7);
  g.lineStyle(5, GOLD).strokeCircle(x, y - 2, 10);
  g.fillStyle(0xffeab2).fillCircle(x - 17, y - 35, 4).fillCircle(x + 17, y - 35, 4);
  g.fillStyle(GOLD).fillRoundedRect(x - 44, y + 34, 88, 8, 4);
}

function drawGrandChampionMonument(scene: Phaser.Scene): void {
  const { x, y } = L.trophy;
  const g = scene.add.graphics({ x, y: y - 92 }).setDepth(worldDepthForY(y + 92));
  g.setName('grand-final-trophy-display');
  g.fillStyle(0x4c6655, 0.2).fillEllipse(10, 87, 324, 67);
  g.fillStyle(0x8c796d).fillRoundedRect(-144, 18, 288, 166, 36);
  g.fillStyle(0xf2d9ad).fillRoundedRect(-138, 10, 276, 153, 32);
  g.fillStyle(0xb59ca1).fillRoundedRect(-114, -6, 228, 140, 28);
  g.fillStyle(0x765779).fillRoundedRect(-105, -13, 210, 131, 25);
  g.fillStyle(0xf1ce8b).fillRoundedRect(-88, 72, 176, 34, 11);
  g.fillStyle(0x55445f).fillRoundedRect(-80, 77, 160, 24, 8);
  // Tall sculpted cup with the four landscapes in its enamel, crystal crown and wing handles.
  g.fillStyle(0x8c5d53).fillRoundedRect(-53, 5, 106, 35, 12);
  g.fillStyle(GOLD).fillRoundedRect(-47, 0, 94, 32, 10);
  g.fillStyle(0xa9754d).fillRoundedRect(-18, -63, 36, 71, 12);
  g.fillStyle(0xffe4a0).fillRoundedRect(-12, -65, 19, 70, 9);
  for (const side of [-1, 1]) {
    g.lineStyle(18, 0x98694e).strokeEllipse(side * 90, -112, 81, 100);
    g.lineStyle(12, 0xf4ce7b).strokeEllipse(side * 90, -112, 81, 100);
    g.lineStyle(4, 0xffedb7).strokeEllipse(side * 90, -115, 77, 94);
    g.fillStyle(0xe6ad65).fillTriangle(side * 64, -87, side * 137, -102, side * 97, -55);
  }
  g.fillStyle(0x91604c).fillRoundedRect(-88, -168, 176, 126, 52);
  g.fillStyle(0xefb960).fillRoundedRect(-82, -164, 164, 118, 48);
  g.fillStyle(0xffdc88).fillEllipse(0, -162, 164, 34);
  g.fillStyle(0xa97856).fillEllipse(0, -161, 144, 19);
  for (const [index, colour] of REGION_COLOURS.entries()) {
    g.fillStyle(colour).fillRoundedRect(-61 + index * 31, -133, 26, 58, 10);
    g.fillStyle(0xfff1c6, 0.6).fillRoundedRect(-58 + index * 31, -128, 6, 46, 3);
  }
  g.fillStyle(0xffebae).fillCircle(0, -102, 30);
  g.lineStyle(4, 0xab7755).strokeCircle(0, -102, 30);
  g.fillStyle(0x9161b7).fillTriangle(-18, -104, 18, -104, 0, -82);
  g.fillTriangle(-18, -104, 18, -104, 0, -123);
  // An oversized faceted crystal and five-point halo above the bowl.
  g.fillStyle(0x8f63bd).fillTriangle(-32, -177, 32, -177, 0, -241);
  g.fillStyle(0xbda9ec).fillTriangle(-32, -177, 0, -241, -6, -183);
  g.fillStyle(0x9de8e5).fillTriangle(-6, -183, 0, -241, 32, -177);
  g.lineStyle(3, 0xffdf92).strokeCircle(0, -216, 49);
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const sx = Math.cos(angle) * 144;
    const sy = -115 + Math.sin(angle) * 110;
    g.fillStyle(0xffe9a7).fillTriangle(sx - 8, sy, sx + 8, sy, sx, sy - 14);
    g.fillTriangle(sx - 8, sy, sx + 8, sy, sx, sy + 14);
  }
  createUiText(scene, x, y - 3, 'GRAND CHAMPION', {
    color: '#fff1c9', fontSize: '15px', fontStyle: 'bold',
  }).setOrigin(0.5).setDepth(g.depth + 0.1);
}

export function createGrandFinalVillageArt(scene: Phaser.Scene): void {
  const floor = scene.add.graphics().setName('grand-final-venue-floor').setDepth(0);
  floor.fillStyle(0x91be91).fillRect(0, 0, L.width, L.height);
  for (let i = 0; i < 145; i++) {
    const x = 45 + ((i * 173) % 1830);
    const y = 45 + ((i * 127) % 1400);
    floor.fillStyle(i % 2 ? 0xa4cc99 : 0x7ca981, 0.6).fillEllipse(x, y, 45, 16);
  }
  // A broad promenade with a circular trophy plaza and connecting side streets.
  floor.fillStyle(0xbca27d).fillRoundedRect(716, 205, 488, 1130, 62);
  floor.fillStyle(STONE).fillRoundedRect(728, 214, 464, 1112, 55);
  floor.fillStyle(0xf3e1bd).fillRoundedRect(746, 226, 428, 1092, 48);
  for (const y of [640, 1040]) {
    floor.fillStyle(0xbca27d).fillRoundedRect(80, y - 65, 1760, 130, 25);
    floor.fillStyle(STONE).fillRoundedRect(90, y - 54, 1740, 108, 19);
    floor.fillStyle(0xf5e3c2).fillRoundedRect(100, y - 43, 1720, 86, 16);
  }
  floor.fillStyle(0xb19b8c).fillCircle(960, 730, 268);
  floor.fillStyle(0xf6e4c1).fillCircle(960, 730, 252);
  floor.lineStyle(5, 0xc4a87d).strokeCircle(960, 730, 230);
  floor.lineStyle(2, 0xd4b98e).strokeCircle(960, 730, 206);
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    floor.fillStyle(REGION_COLOURS[i % 4]).fillCircle(
      960 + Math.cos(angle) * 237, 730 + Math.sin(angle) * 237, 5,
    );
  }
  for (const x of [100, 620, 1300, 1820]) {
    for (const y of [280, 770, 1150]) tree(floor, x, y, 0x9bc88f);
  }
  for (const x of [360, 1560]) {
    flowerBed(floor, x, 692, 230);
    flowerBed(floor, x, 1102, 230);
  }
  for (const x of [685, 1235]) {
    pennant(floor, x, 408, REGION_COLOURS[x === 685 ? 0 : 1]);
    pennant(floor, x, 1022, REGION_COLOURS[x === 685 ? 2 : 3]);
  }
  building(scene, 360, 455, 'Champions Welcome', 0x9d7cb6, 0x715986, 'information');
  building(scene, 1560, 455, 'Unicart Showroom', 0x669da5, 0x456c78, 'kart');
  building(scene, 360, 855, 'Victory Cafe', 0xe6a3b2, 0x9a5e79, 'cafe');
  building(scene, 1560, 855, 'Athletes Clubhouse', 0x91b98f, 0x597d69, 'club');
  const showroom = scene.add.graphics().setName('grand-final-unicart-display').setDepth(worldDepthForY(605));
  showroom.fillStyle(0x806d76).fillRoundedRect(1360, 571, 400, 51, 15);
  showroom.fillStyle(0xb5a09c).fillRoundedRect(1370, 578, 380, 35, 10);
  for (const [i, colour] of [0xd99dc6, 0x81c6d2, 0xe4ba6a].entries()) {
    kart(showroom, 1430 + i * 130, 577, colour);
  }
  for (const [i, name] of ['Blossom', 'Crystal', 'Golden'].entries()) {
    createUiText(scene, 1430 + i * 130, 632, name, {
      color: '#514264',
      fontSize: '15px',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(worldDepthForY(632));
  }
  sign(scene, 1560, 659, 'VIEW ONLY · WIN TO UNLOCK', 350, worldDepthForY(659), 0x456c78);
  drawGrandChampionMonument(scene);

  // The north stadium is a landmark, with terraces and a tall central triumphal entrance.
  const stadium = scene.add.graphics().setDepth(worldDepthForY(260));
  stadium.fillStyle(0x6c557d).fillRoundedRect(48, 0, 1824, 215, 32);
  stadium.fillStyle(0xd8c4d0).fillRoundedRect(58, 12, 1804, 192, 26);
  for (let y = 36; y < 195; y += 39) {
    stadium.fillStyle(0xa997b5).fillRoundedRect(69, y, 1782, 28, 6);
    for (let x = 90; x < 1840; x += 36) {
      stadium.fillStyle(REGION_COLOURS[(x + y) % 4]).fillCircle(x, y + 9, 9);
    }
  }
  stadium.fillStyle(0x453a61).fillRoundedRect(650, 80, 620, 205, 32);
  stadium.fillStyle(0x9b7aae).fillRoundedRect(660, 91, 600, 184, 28);
  stadium.fillStyle(0x5b4a73).fillRoundedRect(730, 144, 460, 141, 24);
  stadium.fillStyle(0x7d6b99).fillRoundedRect(743, 157, 434, 128, 20);
  stadium.fillStyle(0x41395a).fillRect(778, 190, 364, 95);
  for (const x of [680, 1240]) {
    stadium.fillStyle(0xd4ac73).fillRoundedRect(x - 44, 125, 88, 163, 13);
    stadium.fillStyle(0xf8dc9d).fillRoundedRect(x - 38, 131, 76, 148, 10);
    stadium.fillStyle(0xa985a7).fillRect(x - 38, 164, 76, 68);
    stadium.fillStyle(GOLD).fillCircle(x, 127, 13);
  }
  for (let i = 0; i < 18; i++) {
    const x = 105 + i * 100;
    stadium.fillStyle(REGION_COLOURS[i % 4]).fillTriangle(x, 202, x + 43, 202, x + 21, 246);
  }
  sign(scene, 960, 128, 'VALLEY GRAND FINAL', 490, stadium.depth + 0.1);
  createUiText(scene, 960, 260, 'GALLOP   •   SURF   •   GRAND PRIX', {
    color: '#fff0cd', fontSize: '19px', fontStyle: 'bold',
  }).setOrigin(0.5).setDepth(stadium.depth + 0.1).setName('grand-final-start-gate');

  // Southern platform and protected track. The train is visible on arrival and departure.
  floor.fillStyle(0xb6a69b).fillRect(0, 1250, L.width, 100);
  floor.fillStyle(0xe5d6bf).fillRect(0, 1250, L.width, 89);
  floor.fillStyle(0xe9c36d).fillRect(0, 1337, L.width, 10);
  floor.fillStyle(0x8c9795).fillRect(0, 1350, L.width, 170);
  for (let x = 0; x < L.width; x += 42) {
    floor.fillStyle(0x6f6666).fillRoundedRect(x, 1396, 22, 102, 3);
  }
  floor.fillStyle(0xc7c9c6).fillRect(0, 1410, L.width, 9).fillRect(0, 1480, L.width, 9);
  createGrandFinalTrain(scene, 960, 1500).setScale(1.35).setDepth(worldDepthForY(1495));
  sign(scene, 960, 1240, 'Grand Final Station · Platform 1', 448, worldDepthForY(1240));
  createUiText(scene, 960, 1290, 'RETURN EXPRESS  →  STARLIGHT BEACH', {
    color: '#4c5167', fontSize: '19px', fontStyle: 'bold',
  }).setOrigin(0.5).setDepth(worldDepthForY(1290)).setName('grand-final-return-sign');
  for (const x of [240, 1680]) {
    const bench = scene.add.graphics({ x, y: 1284 }).setDepth(worldDepthForY(1284));
    bench.fillStyle(0x8d6b61).fillRoundedRect(-90, -18, 180, 33, 8);
    bench.fillStyle(0xcfa17a).fillRoundedRect(-83, -14, 166, 20, 6);
  }
}

type Visitor = { id: string; name: string; position: MapPoint; appearance: UnicornAppearance; line: string; accent: number; residentId?: string };

const visitingChampions: readonly Visitor[] = [
  { id: 'aurora', name: 'Aurora', position: { x: 465, y: 278 }, appearance: { ...DEFAULT_UNICORN_APPEARANCE, bodyColour: 'peach', maneColour: 'rose', tailColour: 'rose', marking: 'heart', accessory: 'ribbon' }, line: 'I travelled from the Blossom Highlands after winning my mountain Cup. The Valley is beautiful!', accent: 0xec9abf },
  { id: 'glimmer', name: 'Glimmer', position: { x: 1450, y: 278 }, appearance: { ...DEFAULT_UNICORN_APPEARANCE, bodyColour: 'lavender', maneColour: 'ice', tailColour: 'ice', hornStyle: 'crystal', marking: 'sparkles' }, line: 'I won the Snowbell Cup. Now I must learn how to surf!', accent: 0x82c7db },
  { id: 'thistle', name: 'Thistle', position: { x: 600, y: 1080 }, appearance: { ...DEFAULT_UNICORN_APPEARANCE, bodyColour: 'mint', maneColour: 'midnight', tailColour: 'midnight', hornStyle: 'moon', accessory: 'scarf' }, line: 'I came from the Emerald Hills Cup. My friends are cheering for every racer.', accent: 0xa6cf8a },
  { id: 'sunburst', name: 'Sunburst', position: { x: 1310, y: 1090 }, appearance: { ...DEFAULT_UNICORN_APPEARANCE, bodyColour: 'buttercup', maneColour: 'coral', tailColour: 'coral', maneStyle: 'crest', accessory: 'bell' }, line: 'I won the Golden Sands Cup. I cannot wait for the Grand Prix!', accent: 0xecc77f },
];

const residentVisitors = [
  ['tansy', 315, 280, 'Welcome! Every champion gets a warm welcome here.'],
  ['maple', 310, 1020, 'The Victory Cafe is full of racers and wonderful snacks.'],
  ['juniper', 130, 690, 'All the regional flags look magnificent together.'],
  ['fern', 580, 690, 'Look at that enormous trophy! I wonder who will win.'],
  ['coral', 1800, 690, 'The surfing stage will be amazing. Good luck!'],
  ['skipper', 600, 1170, 'You made it all the way from the Beach. I am proud of you!'],
  ['echo', 1310, 690, 'Listen to everyone cheering at the stadium.'],
  ['poppy', 300, 1140, 'We came to cheer on the champions!'],
  ['sandy', 1700, 1135, 'Have a look at the Unicarts before you race.'],
  ['copper', 1130, 1275, 'The Return Express will be here whenever you are ready.'],
  ['seaglass', 1560, 283, 'There are so many talented racers here from beyond the Valley.'],
  ['quill', 1800, 1100, 'The Athletes Clubhouse is a lovely place to meet new friends.'],
] as const;

export const GRAND_FINAL_VISITOR_POINTS = [
  ...visitingChampions.map(({ id, position }) => ({ id, position })),
  ...residentVisitors.map(([id, x, y]) => ({ id, position: { x, y } })),
];

export function createGrandFinalVillageTargets(scene: Phaser.Scene): InteractionTarget[] {
  const visitors: Visitor[] = [...visitingChampions];
  for (const [id, x, y, line] of residentVisitors) {
    const resident = R6_SUPPORTING_RESIDENTS.find((entry) => entry.id === `resident:${id}`);
    if (!resident) continue;
    visitors.push({
      id, name: resident.name, position: { x, y }, appearance: resident.appearance,
      line, accent: 0xe8bbd4, residentId: resident.id,
    });
  }
  const targets: InteractionTarget[] = visitors.map((visitor, index) => {
    const { x, y } = visitor.position;
    const depth = worldDepthForY(y, 0.2);
    const texture = ensureResidentAppearanceTexture(
      scene, `grand-final-visitor:${visitor.id}`, visitor.appearance, 'idle',
    );
    scene.add.sprite(x, y, texture).setDisplaySize(146, 100).setOrigin(0.5, 0.78)
      .setFlipX(index % 2 === 0).setDepth(depth).setName(`grand-final-visitor:${visitor.id}`);
    createCharacterNameTag(scene, x, y - 86, visitor.name, visitor.accent, depth + 0.1);
    return {
      id: `interaction:grand-final-visitor:${visitor.id}`,
      label: visitor.name, actionLabel: 'Talk', actionKind: 'talk',
      position: visitor.position, interactionRadius: 86, priority: 12,
      result: { type: 'callback', activate: () => {
        if (visitor.residentId) {
          getWorldConversationPresenter().startShort(scene, visitor.residentId, visitor.name, visitor.line);
        } else {
          getWorldFeedbackPresenter(scene).showGuidance(`${visitor.name}: ${visitor.line}`, 7000);
        }
      } },
    };
  });
  const places = [
    { id: 'information', label: 'Champions Welcome', point: L.information, text: 'Welcome to the Championship Village. Follow the grand promenade north to the stadium.' },
    { id: 'showroom', label: 'Unicart Showroom', point: L.showroom, text: 'Look at the Blossom, Crystal and Golden Racer displays! Win the Valley Grand Final to earn your own Unicart. Customisation and driving will unlock with the champion reward in a future pass.' },
    { id: 'cafe', label: 'Victory Cafe', point: L.cafe, text: 'Meet visiting racers and enjoy the festival. Today the cafe is celebrating all Cup finalists.' },
    { id: 'athletes', label: 'Athletes Clubhouse', point: L.athletes, text: 'A meeting place for champions from around the world. Gallop, surf and kart racing await at the stadium!' },
    { id: 'trophy', label: 'Grand Champion Trophy', point: L.trophyApproach, text: 'The ultimate prize, forged in gold and crystal with the colours of all four Cups. Only the Grand Final winner can earn it.' },
  ];
  for (const place of places) {
    targets.push({
      id: `interaction:grand-final-${place.id}`,
      label: place.label, actionLabel: 'Inspect', actionKind: 'inspect',
      position: place.point, interactionRadius: 105, priority: 20,
      result: { type: 'callback', activate: () => getWorldFeedbackPresenter(scene).showGuidance(place.text, 8000) },
    });
  }
  return targets;
}
