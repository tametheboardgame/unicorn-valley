import type Phaser from 'phaser';
import { BEACH_TRANSPORT } from './StarlightBeachMap';
import { worldDepthForY } from './WorldDepth';

export function createBeachTransportArt(scene: Phaser.Scene): void {
  const { station, pier } = BEACH_TRANSPORT;
  const routes = scene.add.graphics().setDepth(3);
  routes.lineStyle(64, 0xe8c58d, 0.8).lineBetween(1540, 1195, station.position.x, 710);
  routes.lineBetween(1420, 1160, 1180, 1826);
  routes.lineStyle(17, 0x998a77, 0.9).lineBetween(1230, 419, 1910, 419);
  routes.lineStyle(2, 0xece0c3).lineBetween(1230, 415, 1910, 415);
  routes.lineBetween(1230, 423, 1910, 423);
  for (let x = 1248; x < 1904; x += 29) {
    routes.lineStyle(5, 0x826c61).lineBetween(x, 407, x, 431);
  }
  routes.fillStyle(0xc6b495).fillRoundedRect(1350, 601, 460, 102, 16);
  routes.lineStyle(4, 0xffe4aa).lineBetween(1360, 686, 1800, 686);

  const depot = scene.add.graphics().setDepth(worldDepthForY(592));
  depot.fillStyle(0x9f6e70).fillRoundedRect(1390, 481, 380, 136, 12);
  depot.fillStyle(0xf2daaf).fillRoundedRect(1401, 493, 358, 116, 10);
  depot.fillStyle(0x55747e).fillTriangle(1366, 503, 1580, 426, 1794, 503);
  depot.lineStyle(5, 0x8ca4a1).lineBetween(1410, 485, 1580, 434);
  depot.lineBetween(1580, 434, 1748, 485);
  depot.fillStyle(0x89596e).fillRoundedRect(1548, 534, 64, 79, 15);
  for (const x of [1436, 1668]) {
    depot.fillStyle(0x71828a).fillRoundedRect(x, 527, 74, 52, 8);
    depot.fillStyle(0xb8d5c9).fillRoundedRect(x + 6, 533, 62, 37, 5);
    depot.lineStyle(3, 0x71828a).lineBetween(x + 37, 532, x + 37, 572);
  }

  const boardwalk = scene.add.graphics().setDepth(4);
  boardwalk.fillStyle(0x846070).fillRoundedRect(1057, 1818, 246, 365, 13);
  boardwalk.fillStyle(0xc5a17d).fillRoundedRect(1064, 1820, 232, 355, 10);
  for (let y = 1837; y < 2172; y += 19) {
    boardwalk.lineStyle(2, 0x9c7b72, 0.65).lineBetween(1078, y, 1284, y);
  }
  for (const x of [1070, 1290]) {
    boardwalk.lineStyle(6, 0xfcdaa1).lineBetween(x, 1832, x, 2170);
    for (let y = 1845; y < 2180; y += 73) {
      boardwalk.fillStyle(0x775d6b).fillRoundedRect(x - 7, y - 12, 14, 27, 4);
      boardwalk.fillStyle(0xf6dfa8).fillCircle(x, y - 13, 6);
    }
  }
  boardwalk.lineStyle(6, 0xfcdaa1).lineBetween(1070, 2170, 1290, 2170);

  const boat = scene.add.graphics().setDepth(5);
  boat.lineStyle(3, 0xf3d8a1).lineBetween(1290, 2038, 1382, 2073);
  boat.fillStyle(0x385c73, 0.35).fillEllipse(1480, 2104, 245, 75);
  boat.fillStyle(0x745476).fillRoundedRect(1352, 2057, 245, 56, 27);
  boat.fillStyle(0xf7dcae).fillRoundedRect(1356, 2059, 230, 24, 12);
  boat.fillStyle(0xabd9cd).fillRoundedRect(1415, 1998, 109, 64, 16);
  boat.fillStyle(0x60998e).fillRoundedRect(1403, 1988, 136, 25, 12);
  boat.fillStyle(0xf7eac7).fillRoundedRect(1435, 2022, 68, 23, 6);

  for (const landmark of [station, pier]) {
    const { x, y } = landmark.position;
    const signY = landmark === pier ? 1818 : y - 150;
    scene.add
      .text(x, signY, landmark.label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#fff5db',
        backgroundColor: '#365a67',
        padding: { x: 12, y: 7 },
      })
      .setOrigin(0.5)
      .setName(`beach-landmark:${landmark.label}`)
      .setDepth(worldDepthForY(signY));
  }
}
