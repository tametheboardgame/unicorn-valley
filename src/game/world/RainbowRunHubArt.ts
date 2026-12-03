import Phaser from 'phaser';
import { createRaceCourseGate } from '../racing/RaceCourseGateArt';
import { createRacePlate } from '../racing/RaceInterface';
import { createUiText } from '../ui/UiPrimitives';
import { RAINBOW_RUN_HUB_LAYOUT as layout } from './RainbowRunHubMap';
import { worldDepthForY } from './WorldDepth';

const RIBBONS = [0xe890ac, 0xeab875, 0xf3d789, 0x9dcd8e, 0x83c6ca, 0xb49ad0];

function roofDome(x: number, eaveY: number, halfWidth: number, rise: number) {
  const segments = 32;
  return Array.from({ length: segments + 1 }, (_, segment) => {
    const angle = (Math.PI * segment) / segments;
    return new Phaser.Math.Vector2(x - Math.cos(angle) * halfWidth, eaveY - Math.sin(angle) * rise);
  });
}

function sign(scene: Phaser.Scene, x: number, y: number, width: number, title: string) {
  const plate = createRacePlate(scene, x, y, width, 44, 'plum');
  plate.add(
    createUiText(scene, 0, 0, title, {
      color: '#fff5e6',
      fontSize: '19px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
  return plate;
}

function drawPavilion(scene: Phaser.Scene): void {
  const { x, y } = layout.clubhouse.position;
  const art = scene.add
    .graphics()
    .setName('rainbow-run-hub:clubhouse')
    .setDepth(worldDepthForY(y + 148));
  art.fillStyle(0x6c6956, 0.23).fillEllipse(x + 14, y + 147, 565, 113);
  art.fillStyle(0xb18479, 1).fillRoundedRect(x - 251, y + 117, 502, 46, 20);
  art.fillStyle(0xe4c3a2, 1).fillRoundedRect(x - 246, y + 114, 492, 33, 16);
  art.fillStyle(0x765374, 1).fillRoundedRect(x - 241, y - 54, 482, 190, 36);
  art.fillStyle(0xffe7b6, 1).fillRoundedRect(x - 229, y - 45, 458, 171, 30);
  art.fillStyle(0xddaa91, 1).fillRoundedRect(x - 214, y + 101, 428, 24, 9);
  for (const side of [-1, 1]) {
    const wx = x + side * 145;
    art.fillStyle(0x74485d, 1).fillRoundedRect(wx - 52, y + 1, 104, 92, 28);
    art.fillStyle(0x8abfb8, 1).fillRoundedRect(wx - 44, y + 8, 88, 76, 21);
    art.fillStyle(0xc0e4cc, 1).fillRoundedRect(wx - 38, y + 15, 76, 48, 16);
    art.lineStyle(5, 0x74485d, 1).lineBetween(wx, y + 7, wx, y + 86);
    art.lineBetween(wx - 43, y + 48, wx + 43, y + 48);
    art.fillStyle(0x966760, 1).fillRoundedRect(wx - 55, y + 81, 110, 18, 7);
    for (let i = 0; i < 5; i += 1) {
      art.fillStyle(RIBBONS[i], 1).fillCircle(wx - 38 + i * 19, y + 79 - (i % 2) * 7, 7);
    }
  }
  art.fillStyle(0x795577, 1).fillRoundedRect(x - 52, y + 6, 104, 127, 39);
  art.fillStyle(0xaa7198, 1).fillRoundedRect(x - 43, y + 12, 86, 119, 33);
  art.fillStyle(0xf6cd8b, 1).fillCircle(x + 23, y + 83, 6);
  const eaveY = y - 35;
  art.fillStyle(0x5d4168, 1).fillPoints(roofDome(x, eaveY, 265, 148), true);
  art.fillStyle(0x865d94, 1).fillPoints(roofDome(x, eaveY, 254, 138), true);
  art.fillStyle(0xb879a3, 1).fillEllipse(x - 14, y - 103, 338, 114);
  art.fillStyle(0xe3a5b2, 0.55).fillEllipse(x - 48, y - 130, 234, 60);
  art.lineStyle(3, 0x705278, 0.55);
  for (const offset of [-170, -94, 0, 94, 170]) {
    art.lineBetween(x + offset * 0.54, y - 154, x + offset, eaveY);
  }
  art.fillStyle(0x5d4168, 1).fillRoundedRect(x - 265, eaveY - 3, 530, 29, 13);
  for (let i = 0; i < 11; i += 1) {
    const flag = x - 210 + i * 42;
    art
      .fillStyle(RIBBONS[i % RIBBONS.length], 1)
      .fillTriangle(flag - 13, eaveY + 1, flag + 13, eaveY + 1, flag, eaveY + 21);
  }
  sign(scene, x, y - 74, 264, 'Rainbow Run Clubhouse').setDepth(art.depth + 1);
}

export function createRainbowRunHubArt(scene: Phaser.Scene): void {
  const { x, y } = layout.centre;
  const art = scene.add.graphics().setName('rainbow-run-hub:ground');
  art.fillStyle(0x83ad76, 1).fillRect(0, 0, layout.bounds.width, layout.bounds.height);
  art.fillStyle(0xa3c787, 1).fillEllipse(x, y - 76, 2070, 1260);
  art.fillStyle(0xb4d393, 1).fillEllipse(x - 45, y - 60, 1815, 1150);
  const foliage = [0x4e946e, 0x6da676, 0x7bb081];
  for (let i = 0; i < 34; i += 1) {
    const angle = (i * Math.PI) / 17;
    const px = x + Math.cos(angle) * (825 + (i % 3) * 40);
    const py = y - 72 + Math.sin(angle) * (478 + (i % 3) * 21);
    if (Math.abs(px - x) < 180 && py > y) continue;
    const r = 40 + (i % 4) * 9;
    art.fillStyle(0x426849, 0.23).fillEllipse(px + 17, py + 17, r * 2.4, r * 0.9);
    art.fillStyle(0x755c56, 1).fillRoundedRect(px - 6, py - 32, 12, 48, 5);
    art.fillStyle(foliage[i % 3], 1).fillEllipse(px, py - 35, r * 2.1, r * 1.65);
    art.fillStyle(0xc6dc9e, 0.45).fillEllipse(px - r * 0.27, py - r, r * 1.32, r * 0.91);
  }
  const ring = scene.add.graphics().setName('rainbow-run-hub:promenade').setDepth(1);
  ring.fillStyle(0xcaa988, 1).fillEllipse(x, y + 5, 1560, 928);
  ring.fillStyle(0xf2dfbb, 1).fillEllipse(x, y, 1526, 897);
  ring.fillStyle(0xceb58c, 1).fillEllipse(x, y - 2, 1140, 631);
  ring.fillStyle(0xb5d695, 1).fillEllipse(x, y - 8, 1109, 595);
  ring.fillStyle(0xe7d2a6, 1).fillEllipse(x, y + 104, 1170, 258);
  ring.fillStyle(0xffe9c2, 1).fillEllipse(x, y + 97, 1140, 228);
  ring.fillStyle(0xd0ae89, 1).fillRoundedRect(x - 99, y + 327, 198, 311, 36);
  ring.fillStyle(0xf5dfb9, 1).fillRoundedRect(x - 82, y + 325, 164, 311, 35);
  for (let i = 0; i < 68; i += 1) {
    const angle = (i * Math.PI) / 34;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ring.fillStyle(0xfff2d3, 0.9).fillEllipse(x + cos * 733, y + sin * 425, 16, 7);
    const px = x + cos * (566 + (i % 4) * 9);
    const py = y - 6 + sin * (295 + (i % 3) * 8);
    ring.fillStyle(RIBBONS[i % RIBBONS.length], 1).fillCircle(px, py, 5 + (i % 3));
    ring.fillStyle(0xfff2d4, 1).fillCircle(px, py, 2);
  }
  const pads = [
    [layout.tutorialGate.position, 0xa278be],
    [layout.raceGate.position, 0xe6a75e],
    [layout.expandedRaceEntries.petalParade, 0xdf89b6],
    [layout.expandedRaceEntries.meadowTrial, 0x77b7ad],
  ] as const;
  for (const [point, accent] of pads) {
    ring.fillStyle(0x826957, 0.24).fillEllipse(point.x, point.y + 17, 244, 98);
    ring.fillStyle(0xfef1d4, 1).fillEllipse(point.x, point.y + 8, 235, 88);
    ring.lineStyle(4, accent, 0.9).strokeEllipse(point.x, point.y + 8, 219, 73);
  }
  drawPavilion(scene);
  createRaceCourseGate(
    scene,
    layout.tutorialGate.position.x,
    layout.tutorialGate.position.y,
    'Nova’s First Run',
    0xc7a2df,
  )
    .setName('rainbow-run-hub:nova-gate')
    .setDepth(worldDepthForY(layout.tutorialGate.position.y));
  createRaceCourseGate(
    scene,
    layout.raceGate.position.x,
    layout.raceGate.position.y,
    'Sunrise Sprint',
    0xecc179,
  )
    .setName('rainbow-run-hub:race-gate')
    .setDepth(worldDepthForY(layout.raceGate.position.y));
  createRaceCourseGate(
    scene,
    layout.meadowExit.position.x,
    layout.meadowExit.position.y,
    'Rainbow Meadow',
    0x90c4a0,
  ).setDepth(worldDepthForY(layout.meadowExit.position.y));
}

export function createRainbowRunClubhouseArt(scene: Phaser.Scene): void {
  const art = scene.add.graphics().setName('rainbow-run-clubhouse:interior');
  art.fillStyle(0x623f57, 1).fillRect(0, 0, 1280, 720);
  art.fillStyle(0xc79679, 1).fillRoundedRect(76, 126, 1128, 526, 38);
  art.fillStyle(0xf2d0a3, 1).fillRoundedRect(88, 182, 1104, 453, 33);
  for (let i = 0; i < 10; i += 1) {
    art.lineStyle(2, 0xb67b74, 0.35).lineBetween(92, 227 + i * 40, 1187, 227 + i * 40);
  }
  art.fillStyle(0xba7d94, 1).fillRoundedRect(87, 95, 1106, 146, 36);
  art.fillStyle(0xf5d5b1, 1).fillRoundedRect(99, 104, 1082, 117, 29);
  art.fillStyle(0xcc9893, 1).fillRoundedRect(104, 195, 1072, 31, 12);
  art.fillStyle(0xe3a0aa, 1).fillRoundedRect(452, 326, 376, 309, 46);
  art.lineStyle(4, 0xffdb9e, 0.91).strokeRoundedRect(469, 344, 342, 278, 34);
  art.fillStyle(0x986479, 1).fillRoundedRect(525, 260, 230, 56, 14);
  art.fillStyle(0xe9b698, 1).fillRoundedRect(530, 260, 220, 37, 11);
  art.fillStyle(0xf3bd65, 1).fillRoundedRect(610, 217, 60, 52, 17);
  art.fillStyle(0xfce6a2, 1).fillEllipse(640, 218, 57, 16);
  art.fillStyle(0xf3bd65, 1).fillRoundedRect(630, 259, 20, 18, 5);
  for (const x of [340, 940]) {
    art.fillStyle(0xcd937f, 1).fillEllipse(x, 380, 242, 98);
    art.lineStyle(3, 0xf7e2ac, 1).strokeEllipse(x, 380, 225, 82);
    art.fillStyle(0x9e6f85, 1).fillRoundedRect(x - 103, 132, 206, 51, 16);
    art.fillStyle(0x5d4266, 1).fillRoundedRect(x - 103, 184, 206, 10, 5);
    RIBBONS.forEach((colour, i) => {
      const pin = x - 72 + i * 29;
      art.fillStyle(colour, 1).fillCircle(pin, 149, 10);
      art.fillTriangle(pin - 6, 151, pin + 6, 151, pin, 177);
    });
  }
  sign(scene, 640, 148, 268, 'Racer Clubhouse').setDepth(5);
  sign(scene, 640, 635, 167, '‹ Race plaza').setDepth(5);
}
