import type Phaser from 'phaser';
import { worldDepthForY } from './WorldDepth';

export function drawSalon(scene: Phaser.Scene, depth: number): void {
  const path = scene.add.graphics().setDepth(worldDepthForY(1, 0));
  for (const width of [94, 80]) {
    path.fillStyle(width === 94 ? 0xd6c197 : 0xf1e2bf);
    for (let i = 0; i <= 90; i++) {
      const x = 425 + 66 * (1 - Math.cos((i / 90) * Math.PI));
      path.fillCircle(x, 583 + i * 5, width / 2);
    }
  }
  const g = scene.add.graphics({ x: 425, y: 585 }).setName('mane-attraction').setDepth(depth);
  g.fillStyle(0x413355, 0.2).fillEllipse(0, 0, 292, 54);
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

export function drawHornsmith(scene: Phaser.Scene, x: number, y: number, scale = 1): void {
  const g = scene.add.graphics({ x, y }).setName('hornsmith-artisan').setScale(scale);
  g.setDepth(worldDepthForY(y, 0.5));
  g.fillStyle(0x1b1641, 0.34).fillEllipse(0, 0, 94, 20);
  for (const side of [-1, 1]) {
    g.fillStyle(0x422a42).fillRoundedRect(19 * side - 16, -25, 32, 27, 9);
    g.fillStyle(0x82452e).fillEllipse(21 * side, -8, 32, 14);
    g.fillStyle(0x287887).fillCircle(31 * side, -52, 17);
    g.fillStyle(0xffb87c).fillCircle(38 * side, -41, 11);
    g.fillStyle(0xe88d58).fillCircle(34 * side, -87, 10);
  }
  g.fillStyle(0x583035).fillRoundedRect(-32, -69, 64, 49, 10);
  g.fillStyle(0xa05533).fillRoundedRect(-28, -66, 56, 40, 8);
  g.fillStyle(0xffcf72).fillRect(-28, -34, 56, 4);
  g.fillStyle(0x803521).fillEllipse(0, -77, 77, 82);
  g.fillStyle(0xffbf84).fillEllipse(0, -90, 68, 55);
  g.fillStyle(0x134a61).fillTriangle(-39, -101, 17, -149, 38, -101);
  g.fillStyle(0x3ca29f).fillRoundedRect(-39, -114, 78, 15, 7);
  g.fillStyle(0xffce69).fillCircle(5, -108, 10);
  g.fillStyle(0xb37aff).fillCircle(5, -108, 7);
  for (const side of [-1, 1]) {
    const eye = side * 15;
    g.fillStyle(0x522534).fillEllipse(eye, -88, 9, 13);
    g.fillStyle(0xffffff).fillCircle(eye - 2, -91, 2);
    g.lineStyle(2, 0xbd6b29).strokeCircle(eye, -88, 12);
    for (let i = 0; i < 4; i++) {
      g.fillStyle(i % 2 ? 0xc4551f : 0xe57a2b).fillCircle(side * (22 - i * 5), -70 + i * 8, 13);
    }
    g.fillStyle(0xffa448).fillEllipse(eye, -72, 34, 13);
  }
  g.fillStyle(0xff9559).fillEllipse(0, -79, 22, 14);
  g.fillStyle(0xffda78).fillRoundedRect(-10, -42, 20, 8, 3);
  g.fillStyle(0xa75cf4).fillTriangle(32, -48, 51, -87, 56, -53);
  g.fillStyle(0xe3caff).fillTriangle(41, -51, 51, -87, 48, -51);
}

export function drawWorkshopDoor(scene: Phaser.Scene, open: boolean): void {
  const g = scene.add
    .graphics({ x: 151, y: 246 })
    .setName(open ? 'hornsmith-door-open' : 'hornsmith-door')
    .setDepth(2);
  g.fillStyle(0x492f67).fillRoundedRect(-76, -118, 152, 135, 52);
  g.fillStyle(open ? 0xffcf72 : 0x78569b).fillRoundedRect(-62, -106, 124, 122, 48);
  g.fillStyle(open ? 0x352046 : 0x554081).fillRoundedRect(-53, -96, 106, 112, 40);
  if (!open) drawHornsmith(scene, 166, 277, 0.92);
  else {
    g.fillStyle(0xffdf8a, 0.4).fillTriangle(-38, -3, -72, 70, 65, 70);
    scene.add.text(151, 183, 'Workshop', { color: '#ffedc7' }).setOrigin(0.5).setDepth(6);
  }
}
