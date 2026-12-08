import type Phaser from 'phaser';
import {
  BEACH_COAST,
  BEACH_CUP_DOOR,
  BEACH_PERIMETER,
  BEACH_TRANSPORT,
  STARLIGHT_BEACH_MAP,
} from './StarlightBeachMap';
import { worldDepthForY } from './WorldDepth';

export function createBeachCoastalArt(scene: Phaser.Scene): void {
  const { width, height } = STARLIGHT_BEACH_MAP;
  const coast = BEACH_COAST;
  const sand = scene.add.graphics().setDepth(0).setName('beach-coastal-ground');
  sand.fillStyle(0xf3d9a1).fillRect(0, 0, width, height);
  sand.fillStyle(0xeac68c).fillRect(0, 1850, width, 120);
  sand.fillStyle(0x7bd0d6).fillRect(0, coast.waterY - 75, width, height - coast.waterY + 75);
  sand.fillStyle(0x429dbd).fillRect(0, coast.waterY, width, height - coast.waterY);
  for (let x = 0; x < width; x += 150) {
    const ripple = (x % 420) / 14;
    sand.fillStyle(0xe6f7df, 0.9).fillEllipse(x + 75, coast.waterY - 68 + ripple, 165, 18);
    sand.fillStyle(0xc4e8df, 0.45).fillEllipse(x + 75, coast.waterY + 12 + ripple, 155, 8);
    sand.fillStyle(0x8ed4db, 0.36).fillEllipse(x + 25, coast.waterY + 145 + ripple, 110, 9);
    sand.fillStyle(0x8ed4db, 0.22).fillEllipse(x + 90, coast.waterY + 415 - ripple, 134, 9);
  }
  const dunes = scene.add.graphics().setDepth(2).setName('beach-natural-perimeter');
  for (const edge of BEACH_PERIMETER) {
    const left = edge.x - edge.width / 2;
    const top = edge.y - edge.height / 2;
    const rock = edge.id === 'headland-east';
    dunes.fillStyle(rock ? 0x9e9690 : 0xd3ad6c).fillRect(left, top, edge.width, edge.height);
    const horizontal = edge.width > edge.height;
    const length = horizontal ? edge.width : edge.height;
    for (let offset = 0; offset < length; offset += 115) {
      const x = horizontal ? left + offset + 60 : edge.x;
      const y = horizontal ? edge.y : top + offset + 60;
      const w = horizontal ? 190 : edge.width + 16;
      const h = horizontal ? edge.height + 22 : 180;
      dunes.fillStyle(rock ? 0xa9a49a : 0xe5c288).fillEllipse(x, y, w, h);
      dunes
        .fillStyle(rock ? 0x807d79 : 0xc89e64, 0.65)
        .fillEllipse(x + 10, y + 24, w * 0.84, h * 0.64);
      dunes.fillStyle(rock ? 0xc7beb0 : 0xf5d6a0).fillEllipse(x - 14, y - 22, w * 0.68, h * 0.48);
      if (!rock) {
        for (const dx of [-11, 0, 11]) {
          dunes.lineStyle(4, 0x82915f).lineBetween(x, y - 10, x + dx, y - 36);
        }
      }
    }
  }
  for (const x of [48, 152]) {
    for (const y of [820, 1420]) {
      dunes.fillStyle(0x877a60).fillRoundedRect(x - 8, y - 48, 16, 73, 5);
      dunes.fillStyle(0x698f73).fillEllipse(x, y - 60, 100, 128);
      dunes.fillStyle(0x95ad81).fillEllipse(x - 15, y - 80, 62, 85);
    }
  }
}

function sign(scene: Phaser.Scene, x: number, y: number, label: string, colour = '#365a67'): void {
  scene.add
    .text(x, y, label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '19px',
      fontStyle: 'bold',
      color: '#fff5db',
      backgroundColor: colour,
      padding: { x: 12, y: 7 },
      align: 'center',
    })
    .setOrigin(0.5)
    .setName(`beach-landmark:${label}`)
    .setDepth(worldDepthForY(y, 0.5));
}

export function createBeachTransportArt(scene: Phaser.Scene): void {
  const { station, pier, arcade } = BEACH_TRANSPORT;
  const coast = BEACH_COAST;
  const routes = scene.add.graphics().setDepth(3);
  routes.lineStyle(82, 0xe7c58d, 0.9).lineBetween(1540, 1195, station.position.x, 710);
  routes.lineBetween(1420, 1160, coast.pierX, coast.deckStart + 8);
  routes.beginPath();
  routes.moveTo(2830, 1320);
  routes.lineTo(3010, 1100);
  routes.lineTo(BEACH_CUP_DOOR.approach.x, BEACH_CUP_DOOR.approach.y);
  routes.strokePath();
  routes.fillStyle(0xc8b398).fillRoundedRect(1160, 333, 840, 118, 15);
  routes.lineStyle(14, 0x978474).lineBetween(1170, 361, 1990, 361);
  routes.lineStyle(3, 0xeee5cf).lineBetween(1170, 352, 1990, 352);
  routes.lineBetween(1170, 370, 1990, 370);
  for (let x = 1175; x < 1990; x += 34) {
    routes.lineStyle(5, 0x8c7160).lineBetween(x, 342, x, 380);
    routes.fillStyle(0x8c7060).fillRoundedRect(x - 4, 397, 8, 34, 3);
  }
  routes.lineStyle(6, 0xf9e6bd).lineBetween(1170, 406, 1990, 406);
  routes.fillStyle(0xc6b495).fillRoundedRect(1290, 603, 580, 114, 16);
  routes.lineStyle(4, 0xffe4aa).lineBetween(1300, 703, 1860, 703);
  const stationArt = scene.add.graphics().setDepth(worldDepthForY(617));
  stationArt.fillStyle(0xa26b72).fillRoundedRect(1390, 481, 380, 136, 12);
  stationArt.fillStyle(0xf5e3bf).fillRoundedRect(1401, 493, 358, 116, 10);
  stationArt.fillStyle(0x55747e).fillTriangle(1366, 503, 1580, 426, 1794, 503);
  stationArt.lineStyle(5, 0x8ca4a1).lineBetween(1410, 485, 1580, 434);
  stationArt.lineBetween(1580, 434, 1748, 485);
  stationArt.fillStyle(0x89596e).fillRoundedRect(1548, 534, 64, 79, 15);
  for (const x of [1436, 1668]) {
    stationArt.fillStyle(0x71828a).fillRoundedRect(x, 527, 74, 52, 8);
    stationArt.fillStyle(0xb8d5c9).fillRoundedRect(x + 6, 533, 62, 37, 5);
    stationArt.lineStyle(3, 0x71828a).lineBetween(x + 37, 532, x + 37, 572);
  }
  for (const x of [1320, 1810]) {
    stationArt.fillStyle(0x8c6e58).fillRoundedRect(x, 645, 72, 18, 6);
    stationArt.fillStyle(0x725b50).fillRect(x + 7, 663, 7, 16);
    stationArt.fillRect(x + 58, 663, 7, 16);
  }
  stationArt.fillStyle(0x57808c).fillRoundedRect(1280, 590, 600, 29, 7);
  stationArt.fillStyle(0xe5d5ad).fillRoundedRect(1290, 598, 580, 10, 5);
  sign(scene, station.position.x, 470, station.label);

  const deck = scene.add.graphics().setDepth(4).setName('beach-pleasure-pier');
  const neckWidth = coast.pierRight - coast.pierLeft;
  deck
    .fillStyle(0x82674e)
    .fillRoundedRect(
      coast.pierLeft - 12,
      coast.deckStart,
      neckWidth + 24,
      coast.deckJoin - coast.deckStart + 12,
      12,
    );
  deck.fillRoundedRect(
    coast.deckLeft - 12,
    coast.deckJoin - 4,
    coast.deckRight - coast.deckLeft + 24,
    coast.deckEnd - coast.deckJoin + 20,
    14,
  );
  deck
    .fillStyle(0xc9a681)
    .fillRect(coast.pierLeft, coast.deckStart, neckWidth, coast.deckJoin - coast.deckStart);
  deck.fillRoundedRect(
    coast.deckLeft,
    coast.deckJoin,
    coast.deckRight - coast.deckLeft,
    coast.deckEnd - coast.deckJoin,
    12,
  );
  for (let y = coast.deckStart + 17; y < coast.deckEnd; y += 21) {
    const wide = y >= coast.deckJoin;
    deck
      .lineStyle(2, 0x9a7b68, 0.55)
      .lineBetween(
        wide ? coast.deckLeft : coast.pierLeft,
        y,
        wide ? coast.deckRight : coast.pierRight,
        y,
      );
  }
  for (const rail of STARLIGHT_BEACH_MAP.colliders.filter(({ id }) => id.includes('pier-'))) {
    deck
      .fillStyle(0xffdfaa)
      .fillRoundedRect(
        rail.x - rail.width / 2,
        rail.y - rail.height / 2,
        rail.width,
        rail.height,
        5,
      );
    const vertical = rail.height > rail.width;
    const length = vertical ? rail.height : rail.width;
    for (let offset = 25; offset < length; offset += 83) {
      const x = vertical ? rail.x : rail.x - length / 2 + offset;
      const y = vertical ? rail.y - length / 2 + offset : rail.y;
      deck.fillStyle(0x795c69).fillCircle(x, y, 10);
      deck.fillStyle(0xf7e2aa).fillCircle(x, y - 4, 6);
    }
  }
  sign(scene, coast.pierX, coast.deckStart - 35, pier.label);
  const ferry = scene.add.graphics().setDepth(5);
  ferry.lineStyle(4, 0xf3d8a1).lineBetween(coast.deckRight, 2480, 1770, 2510);
  ferry.fillStyle(0x385c73, 0.35).fillEllipse(1875, 2550, 330, 130);
  ferry.fillStyle(0x745476).fillRoundedRect(1735, 2504, 290, 78, 37);
  ferry.fillStyle(0xf7dcae).fillRoundedRect(1740, 2504, 278, 32, 15);
  ferry.fillStyle(0xabd9cd).fillRoundedRect(1820, 2420, 120, 90, 18);
  ferry.fillStyle(0x60998e).fillRoundedRect(1807, 2408, 146, 30, 12);
  ferry.fillStyle(0xf7eac7).fillRoundedRect(1834, 2448, 88, 34, 6);
  const chart = scene.add.graphics().setDepth(worldDepthForY(pier.position.y));
  chart.fillStyle(0x85654f).fillRoundedRect(pier.position.x - 48, pier.position.y - 55, 96, 50, 8);
  chart.fillStyle(0xf5e3ae).fillRoundedRect(pier.position.x - 42, pier.position.y - 50, 84, 35, 5);
  chart.fillStyle(0x80b4b2).fillEllipse(pier.position.x - 15, pier.position.y - 32, 25, 14);
  chart.fillEllipse(pier.position.x + 18, pier.position.y - 33, 22, 12);
  sign(scene, pier.position.x, pier.position.y - 76, 'Island chart');

  const arcadeArt = scene.add.graphics().setDepth(worldDepthForY(2445));
  arcadeArt.fillStyle(0x9f687f).fillRoundedRect(850, 2285, 300, 160, 13);
  arcadeArt.fillStyle(0xffd6bb).fillRoundedRect(860, 2295, 280, 145, 10);
  arcadeArt.fillStyle(0xa65e96).fillTriangle(826, 2304, 1000, 2208, 1174, 2304);
  for (let x = 860; x < 1140; x += 35) {
    arcadeArt.fillStyle(x % 2 ? 0xf4b6c8 : 0xffefcb).fillRect(x, 2300, 35, 21);
  }
  arcadeArt.fillStyle(0x7a587f).fillRoundedRect(966, 2350, 68, 90, 10);
  arcadeArt.lineStyle(3, 0xf3c981).lineBetween(1000, 2355, 1000, 2435);
  for (const x of [881, 1059]) {
    arcadeArt.fillStyle(0x799ea6).fillRoundedRect(x, 2342, 60, 58, 8);
    arcadeArt.fillStyle(0xc6e4d4).fillRoundedRect(x + 5, 2347, 50, 45, 5);
    arcadeArt.lineStyle(3, 0x799ea6).lineBetween(x + 30, 2347, x + 30, 2392);
  }
  sign(scene, arcade.position.x, 2285, arcade.label, '#975d90');
  sign(scene, arcade.position.x, 2340, 'OPENING SOON', '#975d90');

  const club = scene.add.graphics().setDepth(worldDepthForY(700));
  club.fillStyle(0x527b86).fillRoundedRect(2940, 550, 380, 150, 16);
  club.fillStyle(0xffe8c3).fillRoundedRect(2950, 560, 360, 133, 12);
  club.fillStyle(0x488d99).fillTriangle(2910, 567, 3130, 452, 3350, 567);
  club.fillStyle(0x588096).fillRoundedRect(3085, 600, 90, 100, 18);
  for (const x of [2990, 3210]) {
    club.fillStyle(0x75b3bd).fillRoundedRect(x, 594, 63, 50, 9);
    club.fillStyle(0xc6e4d4).fillRoundedRect(x + 6, 600, 51, 38, 6);
    club.lineStyle(4, 0xf3ce8f).lineBetween(x + 31, 600, x + 31, 637);
  }
  for (const x of [2950, 3310]) {
    club.lineStyle(5, 0x8f745a).lineBetween(x, 554, x, 470);
    club.fillStyle(0xea9ca6).fillTriangle(x, 470, x + 52, 484, x, 498);
  }
  sign(scene, BEACH_CUP_DOOR.position.x, 528, 'Starlight Beach Cup');
}
