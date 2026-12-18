import type Phaser from 'phaser';
import { worldDepthForY } from './WorldDepth';
import { drawHornsmith } from './UnicornServiceArt';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { DEFAULT_UNICORN_APPEARANCE } from '../player/UnicornAppearance';

export const SALON_HOST = { x: 535, y: 434 };
export const WORKSHOP_HOST = { x: 565, y: 448 };

export function furnishServiceRoom(scene: Phaser.Scene, salon: boolean): void {
  const g = scene.add.graphics().setName('service-interior');
  const gold = 0xffda80;
  const ink = salon ? 0x793553 : 0x312344;
  const wood = salon ? 0xd05984 : 0x784264;
  const box = (x: number, y: number, w: number, h: number, colour: number, r = 6) => {
    g.fillStyle(ink).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, r);
    g.fillStyle(colour).fillRoundedRect(x, y, w, h, r);
  };
  g.fillStyle(salon ? 0xffd1c8 : 0x41345f).fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 14; i++) {
    g.fillStyle(salon ? 0xffe4d4 : 0x584579).fillRect(i * 100, 0, 47, 346);
    for (let j = 0; j < 7; j++) {
      const x = i * 105 - (j % 2) * 52;
      g.fillStyle(salon ? 0xf5a3b2 : 0x276479).fillRect(x, 342 + j * 60, 104, 59);
    }
  }
  box(0, 324, 1280, 24, wood);
  if (salon) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.fillStyle(0xffd3bc).fillEllipse(640 + Math.cos(a) * 236, 454 + Math.sin(a) * 65, 182, 85);
    }
    g.fillStyle(0xffecbf).fillEllipse(640, 455, 429, 135);
    for (const x of [331, 640, 949]) {
      for (const size of [1, 0.91, 0.81]) {
        const colour = size === 1 ? ink : size > 0.9 ? gold : 0xabdfdf;
        g.fillStyle(colour);
        for (const side of [-1, 1]) g.fillCircle(x + side * 42 * size, 172, 56 * size);
        g.fillTriangle(x - 94 * size, 191, x + 94 * size, 191, x, 172 + 112 * size);
      }
      g.lineStyle(8, 0xffffff, 0.65).lineBetween(x - 44, 197, x - 11, 160);
      for (const dx of [-85, -58, -29, 29, 58, 85]) {
        g.fillStyle(0xffffed).fillCircle(x + dx, 123 + Math.abs(Math.abs(dx) - 49) * 0.42, 6);
      }
      box(x - 125, 266, 250, 17, gold);
      for (const dx of [-95, -69, 82]) {
        g.fillStyle(gold).fillRect(x + dx - 6, 227, 12, 16);
        box(x + dx - 9, 239, 18, 25, dx < -80 ? 0xbf82ff : 0x67c7bc);
      }
      g.fillStyle(gold)
        .fillEllipse(x, 375, 97, 22)
        .fillRect(x - 10, 326, 20, 50);
      box(x - 56, 279, 112, 70, 0xd6477e, 22);
      box(x - 65, 328, 130, 25, 0xff94a7, 11);
      g.fillStyle(gold).fillCircle(x, 306, 6);
    }
    for (const x of [192, 1088]) {
      for (const dx of [-24, 0, 24]) box(x + dx, 10, 30, 315, 0x65bfb4, 14);
      box(x - 26, 213, 85, 15, gold);
    }
    createUnicornAppearanceTexture(scene, 'salon-stylist', {
      ...DEFAULT_UNICORN_APPEARANCE,
      bodyColour: 'peach',
      maneStyle: 'cascade',
      maneColour: '#bc428d',
      tailColour: '#6b41ae',
      accessory: 'bow',
    });
    scene.add
      .image(SALON_HOST.x, SALON_HOST.y, 'salon-stylist')
      .setName('salon-stylist')
      .setDisplaySize(212, 175)
      .setDepth(worldDepthForY(SALON_HOST.y, 0.5));
  } else {
    box(260, 367, 760, 176, 0x153f5d, 40);
    g.lineStyle(4, gold).strokeRoundedRect(275, 379, 730, 151, 35);
    box(309, 98, 662, 209, 0x30234c, 65);
    for (let i = 0; i < 7; i++) {
      const x = 382 + i * 86;
      const hue = [gold, 0xba8bfd, 0x59dddb, 0xff88bd][i % 4];
      g.fillStyle(hue).fillTriangle(x - 21, 248, x + 18, 158, x + 21, 248);
      g.lineStyle(4, 0xfff9dc).lineBetween(x - 10, 222, x + 15, 210);
      box(x - 29, 245, 58, 12, gold);
    }
    box(282, 264, 716, 75, wood);
    for (const x of [367, 540, 713, 886]) {
      box(x - 68, 278, 136, 47, 0x4b3256);
      g.fillStyle(gold).fillCircle(x, 300, 7);
    }
    box(171, 194, 131, 155, 0x65557a, 39);
    box(187, 235, 98, 110, 0x291b47, 38);
    for (const dx of [-25, 0, 25]) {
      g.fillStyle(0xf47030).fillTriangle(220 + dx, 340, 236 + dx, 263 + dx, 255 + dx, 340);
      g.fillStyle(gold).fillEllipse(236 + dx, 325, 22, 38);
    }
    for (const x of [140, 1078, 1140]) {
      g.fillStyle(0x9869e1).fillTriangle(x - 40, 365, x + 15, 191, x + 40, 365);
      g.fillStyle(0xd4bdff).fillTriangle(x - 20, 342, x + 15, 191, x, 313);
    }
    drawHornsmith(scene, WORKSHOP_HOST.x, WORKSHOP_HOST.y, 0.42);
  }
  for (const x of [80, 1200]) {
    box(x - 61, 116, 122, 229, wood);
    for (let j = 0; j < 3; j++) {
      box(x - 49, 127 + 69 * j, 98, 55, ink);
      for (const dx of [-28, 0, 28]) {
        const y = 159 + 69 * j;
        g.fillStyle(gold).fillRect(x + dx - 5, y - 22, 10, 15);
        g.fillStyle(dx ? 0x7ce4e4 : 0xff99bc).fillCircle(x + dx, y, 12);
      }
    }
  }
  for (const x of [245, 1035]) {
    g.fillStyle(ink).fillRect(x - 3, 0, 6, 120);
    g.fillStyle(gold, 0.2).fillCircle(x, 127, 55);
    box(x - 18, 105, 36, 48, gold, 14);
    g.fillStyle(0xfff7c5).fillEllipse(x, 129, 26, 37);
  }
  // Keep the threshold visible above the contextual action banner.
  box(561, 584, 158, 52, wood, 17);
  g.lineStyle(3, gold).strokeRoundedRect(568, 591, 144, 38, 12);
  g.lineStyle(6, 0xfff3d0).lineBetween(623, 604, 641, 617).lineBetween(639, 617, 657, 604);
}
