import { generateGraphicsTextureOnce } from '../visual/PaintedGraphicsTexture';
import { formatShimmers } from '../economy/formatShimmers';
import { golfPrice } from '../economy/MoonbeamRoundService';
import type Phaser from 'phaser';
import { ARCADE_ROUND_PRICE } from '../economy/StarlightArcadeService';
import { createUiText } from '../ui/UiPrimitives';
import type { CollisionRectangle } from './MapTraversal';
import {
  type ArcadeFloor,
  arcadeBayEntrance,
  arcadeBayWalls,
  CLOUD_CLAW_CABINET,
  PEARL_PITCH_CABINET,
  PIER_PUCK_CABINET,
  STARLIGHT_ARCADE_BAYS,
  STARLIGHT_ARCADE_BENCHES,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_GAME_BAYS,
  STARLIGHT_ARCADE_MAP,
  STARLIGHT_ARCADE_STAIRS,
  STARLIGHT_ARCADE_UPPER_MAP,
  STARLIGHT_ARCADE_VENDING,
  STARLIGHT_GOLF_HOLES,
  STARLIGHT_MAZE_CHART,
  STARLIGHT_PRIZE_COUNTER,
  STARLIGHT_REELS_CABINETS,
} from './StarlightArcadeMap';
import { worldDepthForY } from './WorldDepth';

const INK = 0x423351;
const GOLD = 0xffdb99;
const STONE_CAP = 0xffe3bf;
const WALNUT = 0x633e47;

export function createStarlightArcadeArt(scene: Phaser.Scene): void {
  createFloorBackdrop(scene, 'ground', drawGroundDetails);
  for (const partition of STARLIGHT_ARCADE_MAP.colliders.filter(({ id }) =>
    id.endsWith('counter-wall'),
  )) {
    drawPartition(scene, partition);
  }
  drawCabinet(scene);
  drawClawCabinet(scene);
  for (const cabinet of STARLIGHT_REELS_CABINETS) drawReelsCabinet(scene, cabinet);
  drawVendingMachines(scene);
  drawMazeChart(scene);
  drawPrizeCounter(scene);
  drawGameBays(scene);
  drawStairs(scene, 'ground');
}

function drawGroundDetails(art: Phaser.GameObjects.Graphics): void {
  for (const { x, y, width: benchWidth, height: benchHeight } of STARLIGHT_ARCADE_BENCHES) {
    art.fillStyle(INK).fillRoundedRect(x - benchWidth / 2, y - 36, benchWidth, benchHeight, 23);
    art
      .fillStyle(0xad86ab)
      .fillRoundedRect(x - benchWidth / 2 + 8, y - 27, benchWidth - 16, 43, 18);
    art.fillStyle(GOLD).fillRoundedRect(x - benchWidth / 2 + 14, y + 16, benchWidth - 28, 8, 4);
  }
  const { x: exitX, y: exitY } = STARLIGHT_ARCADE_EXIT;
  art.fillStyle(WALNUT).fillRoundedRect(exitX - 116, exitY + 13, 232, 54, 8);
  art.fillStyle(0xca9b80).fillRoundedRect(exitX - 110, exitY + 16, 220, 43, 6);
  art.fillStyle(STONE_CAP).fillRect(exitX - 108, exitY + 21, 216, 6);
  art.lineStyle(3, 0xa77770).lineBetween(exitX - 107, exitY + 46, exitX + 107, exitY + 46);
}

function createFloorBackdrop(
  scene: Phaser.Scene,
  floor: ArcadeFloor,
  details: (art: Phaser.GameObjects.Graphics) => void,
): void {
  const map = floor === 'upper' ? STARLIGHT_ARCADE_UPPER_MAP : STARLIGHT_ARCADE_MAP;
  const name = floor === 'upper' ? 'starlight-arcade-upper' : 'starlight-arcade-interior';
  const key = `${name}:backdrop`;
  if (!scene.textures.exists(key)) {
    // Below 2,048 px in either direction, with no live Graphics tessellation during walking.
    const art = scene.make.graphics({ x: 0, y: 0 }, false).scaleCanvas(0.5, 0.5);
    drawFloorShell(art, floor);
    details(art);
    generateGraphicsTextureOnce(art, key, map.width / 2, map.height / 2).destroy();
  }
  scene.add.image(0, 0, key).setOrigin(0).setScale(2).setName(name);
  for (const bay of STARLIGHT_ARCADE_BAYS[floor]) {
    for (const segment of arcadeBayWalls(bay)) drawPartition(scene, segment);
  }
  for (const wall of map.colliders.filter(
    ({ id }) => id.startsWith('front-') || id === 'left-wall' || id === 'right-wall',
  )) {
    drawPartition(scene, wall);
  }
}

function drawFloorShell(art: Phaser.GameObjects.Graphics, floor: ArcadeFloor): void {
  const upper = floor === 'upper';
  const { width, height } = upper ? STARLIGHT_ARCADE_UPPER_MAP : STARLIGHT_ARCADE_MAP;
  const middle = width / 2;
  const floorBottom = height - 68;
  art.fillStyle(0x292542).fillRect(0, 0, width, height);
  art.fillStyle(0x514361).fillRoundedRect(56, 55, width - 112, height - 100, 44);
  art.fillStyle(0xe4bf9e).fillRect(103, 181, width - 206, floorBottom - 181);
  for (let row = 0, y = 181; y < floorBottom; y += 54, row++) {
    art
      .fillStyle(row % 2 ? 0xf2ceb0 : 0xe9c0a4)
      .fillRect(103, y, width - 206, Math.min(52, floorBottom - y));
    art.lineStyle(2, 0xb58087, 0.32).lineBetween(103, y, width - 103, y);
    for (let x = row % 2 ? 178 : 290; x < width - 110; x += 226) {
      art.lineBetween(x, y, x, Math.min(y + 52, floorBottom));
    }
  }

  art.fillStyle(upper ? 0x594c79 : 0x685487).fillRoundedRect(94, 69, width - 188, 128, 30);
  art.fillStyle(0x866e9d).fillRect(104, 95, width - 208, 91);
  art.fillStyle(GOLD).fillRect(103, 190, width - 206, 4);
  for (const x of [312, 767, width - 767, width - 312]) {
    art.fillStyle(INK).fillRoundedRect(x - 111, 94, 222, 80, 26);
    art.fillStyle(0x7797b2).fillRoundedRect(x - 104, 101, 208, 64, 23);
    art.fillStyle(0xa7c7c8).fillEllipse(x, 148, 197, 26);
    sparkle(art, x - 37, 128, 11, 0xffe4ae);
    sparkle(art, x + 42, 127, 7, 0xffe4ae);
  }
  art
    .fillStyle(upper ? 0x7a7ba1 : 0x547d91)
    .fillRoundedRect(middle - 236, 520, 472, floorBottom - 548, 68);
  art.lineStyle(4, GOLD, 0.86).strokeRoundedRect(middle - 224, 533, 448, floorBottom - 574, 58);
  for (let y = 600; y < floorBottom - 60; y += 155) {
    sparkle(art, middle, y, 13, 0xffe0a9);
    sparkle(art, middle - 61, y + 24, 6, 0xffe0a9);
    sparkle(art, middle + 65, y - 21, 6, 0xffe0a9);
  }

  for (const bay of STARLIGHT_ARCADE_BAYS[floor]) {
    const { x, y, width: bayWidth, height: bayHeight, colour } = bay;
    art.fillStyle(colour).fillRoundedRect(x, y, bayWidth, bayHeight, 24);
    art
      .lineStyle(3, GOLD, 0.67)
      .strokeRoundedRect(x + 23, y + 24, bayWidth - 46, bayHeight - 48, 16);
    const entrance = arcadeBayEntrance(bay);
    const entranceOffset = bay.opensTo === 'east' ? -21 : 21;
    art.fillStyle(colour).fillRoundedRect(entrance.x - 44, entrance.y - 46, 88, 92, 15);
    sparkle(art, entrance.x + entranceOffset, entrance.y - 24, 9, GOLD);
    sparkle(art, entrance.x + entranceOffset, entrance.y + 24, 9, GOLD);
  }
}

function drawPartition(scene: Phaser.Scene, wall: CollisionRectangle): void {
  const { x, y, width, height } = wall;
  const key = `starlight-arcade:wall:${width}x${height}`;
  if (!scene.textures.exists(key)) {
    const shape = scene.make.graphics({ x: 0, y: 0 }, false).scaleCanvas(0.5, 0.5);
    shape.fillStyle(INK, 0.27).fillRoundedRect(0, 7, width + 6, height + 3, 7);
    shape.fillStyle(WALNUT).fillRoundedRect(0, 0, width, height, 7);
    shape.fillStyle(0xbd897b).fillRoundedRect(3, 3, width - 6, height - 6, 5);
    shape.fillStyle(STONE_CAP).fillRoundedRect(3, 1, width - 6, height - 13, 5);
    shape.lineStyle(2, 0xfff3d8).strokeRoundedRect(5, 2, width - 10, height - 16, 4);
    generateGraphicsTextureOnce(
      shape,
      key,
      Math.ceil((width + 6) / 2),
      Math.ceil((height + 10) / 2),
    ).destroy();
  }
  scene.add
    .image(x - width / 2, y - height / 2, key)
    .setOrigin(0)
    .setScale(2)
    .setDepth(worldDepthForY(y + height / 2, 0.14));
}

function drawCabinet(scene: Phaser.Scene): void {
  const { x, y } = PEARL_PITCH_CABINET.display;
  const art = scene.add.graphics({ x, y }).setName('starlight-cabinet:pearl-pitch').setDepth(1);
  art.fillStyle(0x563d55, 0.29).fillEllipse(0, 74, 228, 38);
  art.fillStyle(INK).fillRoundedRect(-101, -95, 202, 174, 17);
  art.fillStyle(0x477c87).fillRoundedRect(-92, -88, 184, 153, 13);
  art.fillStyle(0xf0c48d).fillRoundedRect(-86, -82, 172, 26, 7);
  art.fillStyle(0x35364c).fillRoundedRect(-77, -50, 154, 83, 11);
  art.fillStyle(0x5da4b8).fillRoundedRect(-69, -42, 138, 67, 7);
  art.fillStyle(0xfad18e).fillEllipse(0, -25, 52, 22);
  art.fillStyle(0x40748c).fillEllipse(0, -25, 37, 12);
  art.lineStyle(2, 0xe6e8d3, 0.85).lineBetween(0, -10, 0, 11);
  art.fillStyle(0xffedce).fillCircle(0, 12, 10);
  art.fillStyle(0xffffff).fillCircle(-3, 9, 4);
  art.fillStyle(0x392c49).fillRoundedRect(-91, 32, 182, 30, 8);
  art.fillStyle(GOLD).fillCircle(-45, 45, 10);
  art.fillStyle(0xe997c3).fillCircle(42, 43, 7);
  art.fillStyle(0x9cdbcd).fillCircle(62, 47, 6);
  label(scene, x, y - 69, PEARL_PITCH_CABINET.title, 19, '#4c3455');
  drawPricePlate(scene, art, x, y);
}

function drawReelsCabinet(
  scene: Phaser.Scene,
  cabinet: (typeof STARLIGHT_REELS_CABINETS)[number],
): void {
  const { x, y } = cabinet.display;
  const art = scene.add.graphics({ x, y }).setName(`starlight-cabinet:${cabinet.id}`).setDepth(1);
  art.fillStyle(0x563d55, 0.29).fillEllipse(0, 74, 226, 38);
  art.fillStyle(INK).fillRoundedRect(-101, -95, 202, 174, 17);
  art.fillStyle(cabinet.colour).fillRoundedRect(-92, -88, 184, 153, 13);
  art.fillStyle(GOLD).fillRoundedRect(-85, -80, 170, 25, 10);
  for (const offset of [-54, 0, 54]) {
    art.fillStyle(0xffe4bc).fillRoundedRect(offset - 24, -39, 48, 57, 7);
    art.fillStyle(INK).fillRoundedRect(offset - 20, -35, 40, 49, 5);
    sparkle(art, offset, -11, 13, offset === 0 ? 0xf3c0d7 : GOLD);
  }
  art.fillStyle(INK).fillRoundedRect(-87, 30, 174, 24, 8);
  art.fillStyle(0x99d6c7).fillCircle(-65, 42, 6);
  label(scene, x, y - 67, 'Starlight Reels', 18, '#4c3455');
  label(scene, x, y + 42, cabinet.level, 16, '#ffe4bc');
  drawPricePlate(scene, art, x, y);
}

function drawVendingMachines(scene: Phaser.Scene): void {
  for (const { id, title, x, y, width, height, colour } of STARLIGHT_ARCADE_VENDING) {
    const left = -width / 2;
    const top = -height / 2;
    const art = scene.add.graphics({ x, y }).setName(`starlight-vending:${id}`).setDepth(1);
    art.fillStyle(INK, 0.25).fillEllipse(2, 56, width + 16, 18);
    art.fillStyle(INK).fillRoundedRect(left, top, width, height, 12);
    art.fillStyle(colour).fillRoundedRect(left + 6, top + 5, width - 12, height - 11, 8);
    art.fillStyle(GOLD).fillRoundedRect(left + 9, top + 8, width - 18, 20, 5);
    art.fillStyle(0x354058).fillRoundedRect(-44, -22, 65, 54, 5);
    for (const row of [-17, 7]) {
      art.fillStyle(0x91acbc).fillRect(-42, row + 18, 60, 2);
      for (const [slot, wrapper] of [0xffca83, 0xc7e0c4, 0xf2a2b8].entries()) {
        const productX = -36 + slot * 18;
        art.fillStyle(wrapper).fillRoundedRect(productX, row, 11, 16, 3);
        art.fillStyle(0xfff0cd).fillRect(productX + 2, row + 5, 7, 3);
      }
    }
    art.fillStyle(0x99d6c7).fillCircle(35, -6, 5);
    art.fillStyle(INK).fillRoundedRect(-27, 38, 54, 9, 4);
    label(scene, x, y + top + 18, title, 14, '#462e3b');
  }
}

function drawMazeChart(scene: Phaser.Scene): void {
  const { id, x, y, width, height } = STARLIGHT_MAZE_CHART;
  const art = scene.add.graphics({ x, y }).setName(`starlight-bay:${id}`).setDepth(1);
  art.fillStyle(INK).fillRoundedRect(-width / 2, -height / 2, width, height, 11);
  art.fillStyle(0x47496e).fillRoundedRect(-69, -34, 138, 64, 8);
  art
    .lineStyle(2, 0xaeb8df, 0.8)
    .lineBetween(-51, 6, -28, -15)
    .lineBetween(-28, -15, 1, 0)
    .lineBetween(1, 0, 36, -19)
    .lineBetween(36, -19, 55, 4);
  for (const [starX, starY] of [
    [-51, 6],
    [-28, -15],
    [1, 0],
    [36, -19],
    [55, 4],
  ]) {
    sparkle(art, starX, starY, 5, GOLD);
  }
  drawSignFace(art, 0, 29, 112, 25);
  label(scene, x, y + 29, 'Moon Map', 15, '#462e3b');
}

function drawClawCabinet(scene: Phaser.Scene): void {
  const { x, y } = CLOUD_CLAW_CABINET.display;
  const art = scene.add.graphics({ x, y }).setName('starlight-cabinet:cloud-claw').setDepth(1);
  art.fillStyle(INK).fillRoundedRect(-101, -95, 202, 174, 17);
  art.fillStyle(0xac76a2).fillRoundedRect(-92, -88, 184, 153, 13);
  art.fillStyle(GOLD).fillRoundedRect(-85, -80, 170, 25, 10);
  art.fillStyle(0x494967).fillRoundedRect(-80, -48, 160, 87, 13);
  art.fillStyle(0x9bb3c9).fillRoundedRect(-73, -41, 146, 73, 9);
  art.lineStyle(4, 0xffedc8).lineBetween(0, -38, 0, -18);
  art.lineBetween(0, -18, -12, -10).lineBetween(0, -18, 12, -10);
  for (const [offset, colour] of [
    [-48, 0xefabc4],
    [0, 0xfad48d],
    [48, 0x9fdbca],
  ]) {
    art.fillStyle(colour).fillRoundedRect(offset - 17, 4, 34, 25, 10);
  }
  art.fillStyle(INK).fillRoundedRect(-74, 42, 148, 20, 7);
  label(scene, x, y - 67, CLOUD_CLAW_CABINET.title, 19, '#4c3455');
  drawPricePlate(scene, art, x, y);
}

function drawPricePlate(
  scene: Phaser.Scene,
  art: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
) {
  drawSignFace(art, 0, 70, 124, 24);
  label(scene, x, y + 70, `${formatShimmers(ARCADE_ROUND_PRICE)}`, 15, '#462e3b');
}

function drawPrizeCounter(scene: Phaser.Scene): void {
  const { x, y, width } = STARLIGHT_PRIZE_COUNTER.display;
  const art = scene.add
    .graphics({ x, y })
    .setName('starlight-prize-counter')
    .setDepth(worldDepthForY(y + 42));
  art.fillStyle(INK).fillRoundedRect(-width / 2, -48, width, 96, 22);
  art.fillStyle(0x93749f).fillRoundedRect(-width / 2 + 9, -37, width - 18, 71, 15);
  art.fillStyle(0xf9d797).fillRoundedRect(-width / 2, -39, width, 16, 9);
  art.fillStyle(0x5e4a76).fillRoundedRect(-122, -14, 244, 41, 15);
  label(scene, x, y + 6, STARLIGHT_PRIZE_COUNTER.title, 25, '#fff1ca').setDepth(
    worldDepthForY(y + 43),
  );
  sparkle(art, -146, 8, 10, GOLD);
  sparkle(art, 146, 8, 10, GOLD);
}

function drawSignFace(
  art: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const left = x - width / 2;
  const top = y - height / 2;
  art.fillStyle(0x402d3d, 0.34).fillRoundedRect(left + 3, top + 5, width, height, 6);
  art.fillStyle(WALNUT).fillRoundedRect(left, top, width, height, 6);
  art.fillStyle(0xedbd83).fillRoundedRect(left + 3, top + 3, width - 6, height - 8, 4);
  art.fillStyle(0xffdfaa).fillRect(left + 8, top + 5, width - 16, 3);
  for (const bolt of [left + 10, left + width - 10]) {
    art.fillStyle(0x805644).fillCircle(bolt, y, 2.5);
    art.fillStyle(0xffdfaa).fillCircle(bolt - 0.6, y - 0.7, 0.8);
  }
}

function sparkle(
  art: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  size: number,
  colour: number,
): void {
  art.fillStyle(colour).fillTriangle(x, y - size, x - size * 0.38, y, x + size * 0.38, y);
  art.fillTriangle(x, y + size, x - size * 0.38, y, x + size * 0.38, y);
  art.fillTriangle(x - size, y, x, y - size * 0.34, x, y + size * 0.34);
  art.fillTriangle(x + size, y, x, y - size * 0.34, x, y + size * 0.34);
}

function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size: number,
  colour: string,
): Phaser.GameObjects.Text {
  return createUiText(scene, x, y, text, {
    color: colour,
    fontSize: `${size}px`,
    fontStyle: 'bold',
  })
    .setOrigin(0.5)
    .setDepth(2);
}

function drawGameBays(scene: Phaser.Scene): void {
  const puckTable = {
    id: PIER_PUCK_CABINET.id,
    name: PIER_PUCK_CABINET.title,
    kind: 'hockey',
    ...PIER_PUCK_CABINET.display,
  } as const;
  for (const { id, kind, name, x, y, width, height } of [
    puckTable,
    ...STARLIGHT_ARCADE_GAME_BAYS,
  ]) {
    const art = scene.add.graphics({ x, y }).setName(`starlight-bay:${id}`);
    const halfW = width / 2;
    const halfH = height / 2;
    art.fillStyle(0x67465c, 0.22).fillRoundedRect(-halfW - 4, -halfH + 8, width + 9, height, 17);
    art.fillStyle(INK).fillRoundedRect(-halfW, -halfH, width, height, 15);
    art.fillStyle(0xaa7894).fillRoundedRect(-halfW + 7, -halfH + 7, width - 14, height - 18, 11);
    if (kind === 'hockey' || kind === 'pool') {
      const hockey = kind === 'hockey';
      art
        .fillStyle(hockey ? 0xadced6 : 0x416e67)
        .fillRoundedRect(-halfW + 15, -halfH + 14, width - 30, height - 31, 10);
      art.lineStyle(3, hockey ? 0x7c7898 : 0x90ae92, 0.86);
      art.lineBetween(-halfW + 15, 0, halfW - 15, 0).strokeCircle(0, 0, 25);
      if (hockey) {
        art.fillStyle(0xc76282).fillCircle(18, 61, 13);
        art.fillStyle(0x536ea2).fillCircle(-15, -60, 13);
        art.fillStyle(INK).fillCircle(9, -25, 7);
        for (const end of [-halfH + 14, halfH - 17]) {
          art.fillStyle(INK).fillRoundedRect(-19, end - 5, 38, 10, 4);
        }
      } else {
        for (const pocketY of [-halfH + 20, 0, halfH - 22]) {
          art
            .fillStyle(0x314646)
            .fillCircle(-halfW + 17, pocketY, 9)
            .fillCircle(halfW - 17, pocketY, 9);
        }
        for (const [ballX, ballY, colour] of [
          [-12, 41, 0xffe6b4],
          [3, -32, 0xde8b93],
          [13, -50, 0x9ba6e0],
          [-7, -50, 0xddba72],
        ]) {
          art.fillStyle(colour).fillCircle(ballX, ballY, 7);
        }
        art.lineStyle(4, 0xd6a36e).lineBetween(-31, 68, -12, -8);
      }
    } else if (kind === 'dance') {
      art.fillStyle(0x4b4a73).fillRoundedRect(-halfW + 14, -halfH + 12, width - 28, height - 25, 9);
      for (const [i, arrow] of ['←', '↓', '↑', '→'].entries()) {
        const slot = -57 + 38 * i;
        art.fillStyle(i % 2 ? 0x895a9d : 0x63869e).fillRoundedRect(slot - 16, -21, 32, 42, 6);
        label(scene, x + slot, y, arrow, 24, '#fff1ca');
      }
    } else if (kind === 'darts') {
      art.fillStyle(0x4d385d).fillRoundedRect(-halfW + 13, -halfH + 12, width - 26, height - 23, 9);
      for (const [radius, colour] of [
        [26, 0xd69eb7],
        [20, 0x675b85],
        [13, 0xa6cfbc],
        [6, GOLD],
      ]) {
        art.fillStyle(colour).fillCircle(0, -1, radius);
      }
    } else {
      art.fillStyle(0x2e2b50).fillRoundedRect(-halfW + 14, -halfH + 13, width - 28, height - 27, 9);
      art.lineStyle(4, 0x9ba5d8);
      art
        .beginPath()
        .moveTo(-69, 20)
        .lineTo(-69, -16)
        .lineTo(-26, -16)
        .lineTo(-26, 12)
        .lineTo(21, 12)
        .lineTo(21, -15)
        .lineTo(66, -15)
        .lineTo(66, 21)
        .strokePath();
      sparkle(art, 65, 21, 8, GOLD);
    }
    const signWidth = kind === 'hockey' || kind === 'pool' ? 176 : width - 12;
    drawSignFace(art, 0, halfH + 12, signWidth, 44);
    label(scene, x, y + halfH + 4, name, 17, '#462e3b');
    label(scene, x, y + halfH + 21, `${formatShimmers(ARCADE_ROUND_PRICE)}`, 13, '#623f4f');
  }
}

function drawStairs(scene: Phaser.Scene, floor: ArcadeFloor): void {
  const downstairs = floor === 'upper';
  const { x, y } = STARLIGHT_ARCADE_STAIRS[floor];
  const art = scene.add
    .graphics({ x, y })
    .setName(`starlight-arcade-stairs:${floor}`)
    .setDepth(worldDepthForY(y + 12));
  if (downstairs) {
    art.fillStyle(WALNUT).fillRoundedRect(-123, -8, 246, 89, 11);
    art.fillStyle(INK).fillRoundedRect(-104, -4, 208, 78, 7);
    art.fillStyle(STONE_CAP).fillRoundedRect(-107, -12, 214, 18, 5);
  } else {
    art.fillStyle(WALNUT).fillRoundedRect(-132, -149, 264, 164, 56);
    art.fillStyle(STONE_CAP).fillRoundedRect(-126, -143, 252, 153, 51);
    art.fillStyle(INK).fillRoundedRect(-107, -126, 214, 132, 44);
  }

  const nearY = downstairs ? 8 : -8;
  const farY = downstairs ? 70 : -110;
  for (let step = 6; step >= 0; step--) {
    const tread = nearY + ((farY - nearY) * step) / 7;
    const span = 194 - step * 9;
    const rise = downstairs ? 9 : 14;
    art.fillStyle(downstairs && step > 2 ? 0x9c6870 : 0xc88974);
    art.fillRoundedRect(-span / 2, tread - rise / 2, span, rise, 3);
    art.lineStyle(2, STONE_CAP, 0.9).lineBetween(-span / 2 + 4, tread, span / 2 - 4, tread);
  }
  for (const side of [-1, 1]) {
    const post = side * 110;
    art.fillStyle(WALNUT).fillRoundedRect(post - 8, nearY - 28, 16, 41, 5);
    art.lineStyle(11, WALNUT).lineBetween(post, nearY - 26, side * 79, farY - 12);
    art.lineStyle(4, STONE_CAP).lineBetween(post, nearY - 29, side * 79, farY - 15);
    art.fillStyle(GOLD).fillCircle(post, nearY - 28, 8);
  }
}

export function createStarlightGolfArt(scene: Phaser.Scene): void {
  createFloorBackdrop(scene, 'upper', drawGolfPlanters);
  drawStairs(scene, 'upper');
  const guide = scene.add.graphics().setName('moonbeam-start-guide');
  guide.fillStyle(INK).fillRoundedRect(1150, 1110, 420, 84, 24);
  guide.lineStyle(3, GOLD).strokeRoundedRect(1150, 1110, 420, 84, 24);
  label(scene, 1360, 1135, 'Tap a numbered tee to play', 22, '#fff6d9');
  label(scene, 1360, 1167, `${formatShimmers(golfPrice)} · 6 holes · 1–10 players`, 18, '#ffdb99');
  for (const course of STARLIGHT_GOLF_HOLES) {
    const { id, kind, number, x, y, width, height, side } = course;
    const trail = scene.add.graphics({ x, y }).setName(`starlight-golf-hole:${id}`);
    const halfW = width / 2;
    const halfH = height / 2;
    trail
      .fillStyle(0x805b70, 0.24)
      .fillRoundedRect(-halfW - 5, -halfH + 10, width + 11, height, 50);
    trail.fillStyle(0x3c545e).fillRoundedRect(-halfW, -halfH, width, height, 46);
    trail.fillStyle(0xe1b887).fillRoundedRect(-halfW + 6, -halfH + 6, width - 12, height - 12, 42);
    trail
      .fillStyle(0x568577)
      .fillRoundedRect(-halfW + 14, -halfH + 14, width - 28, height - 28, 37);
    trail
      .fillStyle(0x7bab87)
      .fillRoundedRect(-halfW + 23, -halfH + 22, width - 46, height - 44, 34);
    trail.lineStyle(3, 0xaad0a1, 0.7).lineBetween(-halfW + 55, 0, halfW - 55, 0);
    const direction = side === 'left' ? 1 : -1;
    const teeX = (halfW - 62) * direction;
    const flagX = -teeX;
    trail.fillStyle(0xe1b887).fillCircle(teeX, 0, 23);
    trail.fillStyle(0x415b63).fillCircle(teeX, 0, 18);
    label(scene, x + teeX, y, String(number), 20, '#fff6d9').setName(`starlight-golf-tee:${id}`);
    const flagY = kind === 'bank' ? -30 : 17;
    trail.fillStyle(0x394e52).fillEllipse(flagX, flagY, 29, 15);
    trail.lineStyle(4, 0xffeed0).lineBetween(flagX, flagY, flagX, flagY - 57);
    trail
      .fillStyle(kind === 'gate' ? 0xa694d1 : 0xe3a1a8)
      .fillTriangle(flagX, flagY - 58, flagX + 38, flagY - 47, flagX, flagY - 36);
    if (kind === 'bank') {
      trail.lineStyle(12, 0xe1a886).lineBetween(-23, 28, 103, 57);
      trail.fillStyle(0xead39e).fillEllipse(-64, -26, 82, 48);
      trail.lineStyle(2, 0xba8d72).lineBetween(-64, -42, -58, -17).lineBetween(-64, -42, -81, -20);
    }
    if (kind === 'gate') {
      trail.fillStyle(0x72a7b8).fillRoundedRect(-38, -halfH + 23, 77, height - 46, 12);
      trail.fillStyle(0xf2cb93).fillRoundedRect(-39, -12, 79, 24, 6);
      trail.lineStyle(3, 0xb07782).lineBetween(-32, 0, 33, 0);
    }
    if (kind === 'bumpers') {
      for (const [offset, depth] of [
        [-64, 22],
        [0, -22],
        [64, 22],
      ]) {
        trail.fillStyle(0x795b67).fillEllipse(offset, depth + 4, 49, 29);
        trail.fillStyle(0xd1a681).fillEllipse(offset, depth, 46, 26);
        trail.lineStyle(2, 0x997285).lineBetween(offset - 10, depth, offset + 11, depth + 3);
      }
    }
    if (kind === 'bridge') {
      for (const streamX of [-65, 65]) {
        trail.fillStyle(0x6e9eb6).fillRoundedRect(streamX - 31, -halfH + 23, 62, height - 46, 12);
        trail.fillStyle(0xe8c598).fillRoundedRect(streamX - 36, -13, 72, 26, 5);
        trail.lineStyle(2, 0xaf836f).lineBetween(streamX - 23, -9, streamX - 23, 9);
        trail.lineBetween(streamX + 23, -9, streamX + 23, 9);
      }
    }
    if (kind === 'moon') {
      trail.fillStyle(0xdfb889).fillCircle(0, -5, 47);
      trail.fillStyle(0x7bab87).fillCircle(20, -16, 42);
      sparkle(trail, 7, -21, 9, GOLD);
    }
  }
}

function drawGolfPlanters(art: Phaser.GameObjects.Graphics): void {
  for (const [x, y] of [
    [1090, 910],
    [1580, 558],
    [1090, 1275],
    [2180, 1350],
  ]) {
    art.fillStyle(0xc39588).fillEllipse(x, y + 20, 85, 32);
    art
      .fillStyle(0x5c8577)
      .fillEllipse(x, y, 52, 46)
      .fillEllipse(x - 17, y - 14, 37, 40);
    sparkle(art, x + 12, y - 10, 8, 0xffda95);
  }
}
