import { raceViewKey } from './RaceInterface';
import { getRaceScenery } from './RaceScenery';
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';

export const RACE_COUNTDOWN_CUES = ['3', '2', '1', 'GO!'] as const;
export const RACE_COUNTDOWN_INTERVAL_MS = 620;

export type RaceCountdownCue = (typeof RACE_COUNTDOWN_CUES)[number];

export interface RaceCountdownState {
  cue: RaceCountdownCue;
  cueIndex: number;
  readyToRace: boolean;
}

export interface RaceSpeedStreak {
  shape: Phaser.GameObjects.Rectangle;
  speed: number;
  resetOffset: number;
}

export function resolveRaceCountdown(elapsedMs: number): RaceCountdownState {
  const safeElapsedMs = Math.max(0, elapsedMs);
  const cueIndex = Math.min(
    RACE_COUNTDOWN_CUES.length - 1,
    Math.floor(safeElapsedMs / RACE_COUNTDOWN_INTERVAL_MS),
  );

  return {
    cue: RACE_COUNTDOWN_CUES[cueIndex],
    cueIndex,
    readyToRace: cueIndex === RACE_COUNTDOWN_CUES.length - 1,
  };
}

function addCourseLandmark(
  scene: Phaser.Scene,
  x: number,
  groundY: number,
  scenery: ReturnType<typeof getRaceScenery>,
): void {
  if (scenery.landmark === 'crystal') {
    const crystals = scene.add
      .graphics()
      .setPosition(x, groundY + 6)
      .setDepth(2);
    for (const { offset, height } of [
      { offset: -44, height: 73 },
      { offset: 8, height: 166 },
      { offset: 56, height: 105 },
    ]) {
      crystals.fillStyle(scenery.near, 0.9);
      crystals.fillTriangle(offset - 16, 0, offset - 23, -height * 0.73, offset + 8, -height);
      crystals.fillTriangle(offset - 16, 0, offset + 8, -height, offset + 27, -height * 0.69);
      crystals.fillTriangle(offset - 16, 0, offset + 27, -height * 0.69, offset + 20, 0);
      crystals.fillStyle(scenery.accent, 0.72);
      crystals.fillTriangle(offset - 23, -height * 0.73, offset + 8, -height, offset + 4, 0);
    }
    return;
  }
  if (scenery.landmark === 'pine') {
    for (const [layer, height] of [130, 104, 80].entries()) {
      scene.add
        .triangle(
          x,
          groundY - 25 - layer * 36,
          0,
          height,
          height / 2,
          0,
          height,
          height,
          scenery.verge,
        )
        .setStrokeStyle(2, scenery.near, 0.9)
        .setDepth(2);
    }
    return;
  }
  if (scenery.landmark === 'dune') {
    const dunes = scene.add.graphics().setPosition(x, groundY).setDepth(2);
    dunes.fillStyle(scenery.near, 0.94).fillEllipse(0, 0, 240, 98);
    for (const offset of [-32, 0, 40]) {
      dunes.lineStyle(3, 0x6b957e, 0.94);
      dunes.lineBetween(offset, -7, offset - 6, -49);
      dunes.lineBetween(offset, -9, offset + 13, -35);
    }
    return;
  }
  const trunkY = groundY - 58;
  scene.add.rectangle(x, trunkY, 14, 116, 0x745747, 0.9).setDepth(1);
  if (scenery.landmark === 'blossom') {
    scene.add.circle(x - 20, trunkY - 66, 42, 0xe798af, 0.92).setDepth(2);
    scene.add.circle(x + 22, trunkY - 73, 47, 0xf3aec7, 0.92).setDepth(2);
    scene.add.circle(x + 2, trunkY - 101, 39, 0xffc8da, 0.92).setDepth(2);
    for (const [dx, dy] of [
      [-31, -74],
      [23, -87],
      [8, -110],
    ]) {
      scene.add.circle(x + dx, trunkY + dy, 6, 0xffebda, 0.88).setDepth(2.5);
    }
    return;
  }
  scene.add.circle(x - 20, trunkY - 66, 42, 0x5eaa76, 0.92).setDepth(2);
  scene.add.circle(x + 22, trunkY - 73, 47, 0x69b77e, 0.92).setDepth(2);
  scene.add.circle(x + 2, trunkY - 101, 39, 0x78c88a, 0.92).setDepth(2);
}

export function raceLandscape(courseId: string) {
  const { landmark } = getRaceScenery(courseId);
  if (landmark === 'ocean' || landmark === 'dune') return 'shore';
  if (landmark === 'pine') return 'woods';
  if (landmark === 'crystal') return 'brook';
  return 'meadow';
}

const PARALLAX = 0.12;
export function landscapeWidth(worldWidth: number) {
  return GAME_WIDTH + Math.ceil(Math.max(0, worldWidth - GAME_WIDTH) * PARALLAX) + 4;
}

export function createLayeredRaceBackdrop(
  scene: Phaser.Scene,
  worldWidth: number,
  groundY: number,
  courseId: string,
): void {
  const scenery = getRaceScenery(courseId);
  const region = raceLandscape(courseId);
  const key = raceViewKey(region);
  if (scene.textures.exists(key)) {
    const surf = scenery.landmark === 'ocean';
    const height = surf ? 555 : groundY;
    // Only the distant view drifts. Keep all playable objects in course space.
    scene.add
      .image(-2, 0, key)
      .setOrigin(0)
      .setDisplaySize(landscapeWidth(worldWidth), height)
      .setScrollFactor(PARALLAX, 1)
      .setDepth(-18)
      .setName(surf ? 'surf-ocean-backdrop' : 'race-panorama-' + region);
    scene.add
      .rectangle(worldWidth / 2, height / 2, worldWidth, height, scenery.sky, surf ? 0.12 : 0.065)
      .setDepth(-17);
    scene.add
      .rectangle(
        worldWidth / 2,
        height,
        worldWidth,
        (GAME_HEIGHT - height) * 2,
        surf ? scenery.track : scenery.verge,
      )
      .setDepth(-20);
    return;
  }
  // Retain procedural scenery if the picture cannot load.
  scene.add
    .rectangle(worldWidth / 2, GAME_HEIGHT / 2, worldWidth, GAME_HEIGHT, scenery.sky, 1)
    .setDepth(-20);
  scene.add.rectangle(worldWidth / 2, 235, worldWidth, 470, scenery.haze, 0.24).setDepth(-19);

  scene.add
    .circle(GAME_WIDTH - 175, 118, 76, scenery.light, 0.42)
    .setScrollFactor(0.04, 1)
    .setDepth(-18);
  scene.add
    .circle(GAME_WIDTH - 175, 118, 48, scenery.light, 0.62)
    .setScrollFactor(0.04, 1)
    .setDepth(-17);

  if (scenery.landmark === 'ocean') {
    const sea = scene.add.graphics().setName('surf-ocean-backdrop').setDepth(-7);
    sea.fillStyle(scenery.distant).fillRect(0, 286, worldWidth, GAME_HEIGHT - 286);
    sea.lineStyle(3, scenery.rim, 0.8).lineBetween(0, 288, worldWidth, 288);
    for (let row = 0; row < 6; row++) {
      const y = 320 + row * 44;
      sea.fillStyle(row % 2 === 0 ? scenery.near : scenery.track, 0.4);
      sea.fillRect(0, y, worldWidth, 33);
      for (let x = 40 + row * 41; x < worldWidth; x += 190) {
        sea.fillStyle(scenery.rim, 0.34).fillEllipse(x, y + 8, 75 + row * 6, 3);
      }
    }
    return;
  }

  for (let x = -160, index = 0; x < worldWidth + 500; x += 620, index += 1) {
    const distantY = groundY - 92 - (index % 2) * 18;
    scene.add
      .ellipse(x, distantY, 780, 330, scenery.distant, index % 2 === 0 ? 0.78 : 0.6)
      .setScrollFactor(0.2, 1)
      .setDepth(-8);
    scene.add
      .ellipse(x + 170, groundY - 35, 690, 250, scenery.near, index % 2 === 0 ? 0.96 : 0.77)
      .setScrollFactor(0.58, 1)
      .setDepth(-2);

    if (index % 2 === 0) {
      const cloudX = x + 260;
      const cloudY = 150 + (index % 3) * 44;
      const cloud = scene.add.container(cloudX, cloudY).setScrollFactor(0.28, 1).setDepth(-12);
      cloud.add([
        scene.add.circle(-28, 6, 30, 0xffffff, 0.74),
        scene.add.circle(4, -7, 38, 0xffffff, 0.78),
        scene.add.circle(42, 8, 28, 0xffffff, 0.72),
        scene.add.ellipse(7, 18, 128, 42, 0xffffff, 0.7),
      ]);
    }
  }

  for (let x = 680, index = 0; x < worldWidth - 220; x += 760, index += 1) {
    addCourseLandmark(scene, x, groundY, scenery);

    if (index % 2 === 1) {
      scene.add
        .triangle(x + 92, groundY - 142, 0, 0, 54, 18, 0, 36, scenery.accent, 0.92)
        .setDepth(3);
    }
  }
}

export function createRaceSpeedStreaks(scene: Phaser.Scene, count = 18): RaceSpeedStreak[] {
  const streaks: RaceSpeedStreak[] = [];

  for (let index = 0; index < count; index += 1) {
    const width = 24 + (index % 5) * 11;
    const y = 150 + ((index * 73) % Math.max(120, GAME_HEIGHT - 270));
    const x = (index * 127) % (GAME_WIDTH + 180);
    const shape = scene.add
      .rectangle(x, y, width, 3 + (index % 2), 0xffffff, 0.16 + (index % 4) * 0.045)
      .setName('race-speed-streak')
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(90)
      .setVisible(false);

    streaks.push({
      shape,
      speed: 520 + (index % 6) * 72,
      resetOffset: (index * 41) % 180,
    });
  }

  return streaks;
}

export function updateRaceSpeedStreaks(
  streaks: readonly RaceSpeedStreak[],
  deltaMs: number,
  active: boolean,
  intensity = 1,
): void {
  const safeIntensity = Math.max(0.5, Math.min(intensity, 1.8));
  const deltaSeconds = Math.max(0, Math.min(deltaMs, 50)) / 1000;

  for (const streak of streaks) {
    if (!active) {
      streak.shape.setVisible(false);
      continue;
    }

    streak.shape.x -= streak.speed * safeIntensity * deltaSeconds;
    if (streak.shape.x + streak.shape.width < 0) {
      streak.shape.x = GAME_WIDTH + streak.resetOffset;
    }

    const overlapsViewport = streak.shape.x < GAME_WIDTH && streak.shape.x + streak.shape.width > 0;
    streak.shape.setVisible(overlapsViewport);
  }
}

export function playRaceFinishBurst(scene: Phaser.Scene): void {
  const colours = [0xf18dad, 0xf5c968, 0x7cc6d8, 0xa6d77a, 0xc69be0, 0xfff1bd];
  const originX = GAME_WIDTH * 0.57;
  const originY = GAME_HEIGHT * 0.28;

  for (let index = 0; index < 30; index += 1) {
    const angle = (Math.PI * 2 * index) / 30;
    const distance = 170 + (index % 6) * 28;
    const piece = scene.add
      .rectangle(
        originX + Math.cos(angle) * 18,
        originY + Math.sin(angle) * 12,
        11 + (index % 3) * 4,
        6 + (index % 2) * 4,
        colours[index % colours.length],
        1,
      )
      .setScrollFactor(0)
      .setDepth(146)
      .setAngle(index * 19);

    scene.tweens.add({
      targets: piece,
      x: originX + Math.cos(angle) * distance,
      y: originY + Math.sin(angle) * distance + 90,
      angle: piece.angle + 180 + (index % 5) * 45,
      alpha: 0,
      duration: 720 + (index % 5) * 85,
      ease: 'Quad.Out',
      onComplete: () => piece.destroy(),
    });
  }
}
