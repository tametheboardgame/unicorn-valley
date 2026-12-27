import type Phaser from 'phaser';
import { CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import { GAME_WIDTH } from '../config/gameConstants';
import type { RaceCourseDefinition } from './RaceCourse';
import { createRaceBoostZone, createRaceJumpMarker, createRacePlate } from './RaceInterface';
import { getRaceShortcut } from './RaceShortcut';
import { raceIncline, raceRise } from './RaceTerrain';
import { paintTrack } from './RaceTrack';

import { painted, plantVerge } from '../visual/VisualTighteningManager';
export { loadRaceKit } from '../visual/VisualTighteningManager';

export function raceSparkle(scene: Phaser.Scene, x: number, y: number) {
  const token =
    painted(scene, 'sparkle', 0, 0, 43, 45, 0)?.setOrigin(0.5) ??
    scene.add.star(0, 0, 4, 9, 21, 0xffda74).setStrokeStyle(3, 0x834a92);
  return scene.add
    .container(x, y, [scene.add.circle(0, 0, 26, 0xffec98, 0.32), token])
    .setDepth(22);
}

function gateway(scene: Phaser.Scene, x: number, ground: number, finish: boolean) {
  const foot = ground - 42;
  const paint = scene.add.graphics().setDepth(6);
  if (finish) {
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 2; j++)
        paint
          .fillStyle((i + j) % 2 ? 0xfff9e9 : 0x604265, 0.84)
          .fillRect(x - 13 + j * 13, ground - 52 + i * 13, 13, 13);
  } else paint.fillStyle(0xfff9ea, 0.87).fillRect(x - 4, ground - 53, 8, 131);
  for (const side of [-1, 1]) {
    const leg = x + side * 80;
    paint.fillStyle(0x3c2d49, 0.29).fillEllipse(leg, foot, 52, 11);
    paint.fillStyle(0x59445a, 0.14).fillEllipse(leg + 12, foot + 5, 72, 8);
  }
  if (!painted(scene, 'gate', x, foot + 4, 235, 238, 10)) {
    for (const side of [-1, 1])
      paint.fillStyle(0x634769).fillRoundedRect(x + side * 80 - 10, foot - 176, 20, 176, 6);
    paint.fillStyle(0xffdf98).fillRoundedRect(x - 96, foot - 192, 192, 42, 13);
  }
  scene.add
    .text(x, foot - 170, finish ? 'FINISH!' : 'START', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#5b3051',
    })
    .setOrigin(0.5)
    .setDepth(11);
}

export function createR65RacePresentation(
  scene: Phaser.Scene,
  course: RaceCourseDefinition,
  start: number,
  base: number,
  width: number,
) {
  const id = course.id;
  const end = start + course.length;
  const ground = (x: number) => base - raceRise(id, x - start);
  const slope = (x: number) => raceIncline(id, x - start);
  paintTrack(scene, id, start, base, width);
  const edge = scene.add
    .graphics()
    .setDepth(5)
    .setName(
      id === CRYSTAL_CASCADE_RACE_ID
        ? 'crystal-cascade-course-presentation'
        : 'r6.5-wp12-race-theme:' + id,
    );
  gateway(scene, start - 72, base, false);
  gateway(scene, end, base, true);
  plantVerge(scene, id, start, end, width, ground, slope);
  // Give the right-facing pennant room beside the jump and boost signs.
  for (let d = 490; d < course.length - 200; d += 50) {
    if (
      course.obstacles.some((o) => Math.abs(o.progress - d - 24) < 138) ||
      course.boostZones.some(
        (b) => Math.abs((b.startProgress + b.endProgress) / 2 - d - 24) < 130,
      ) ||
      course.collectables.some((c) => Math.abs(c.progress - d) < 57)
    )
      continue;
    const x = start + d;
    const foot = ground(x) - 62;
    const flag = painted(scene, 'flag', x, foot + 4, 85, 126, 6);
    if (flag) {
      edge.fillStyle(0x46394e, 0.3).fillEllipse(x, foot, 48, 8);
      flag.setOrigin(0.205, 1).setName('race-course-pennant');
    }
    d += 405;
  }
  for (const boost of course.boostZones) {
    createRaceBoostZone(scene, start + boost.startProgress, start + boost.endProgress, ground);
  }
  for (const obstacle of course.obstacles) {
    const x = start + obstacle.progress;
    const y = ground(x);
    const w = obstacle.width;
    const h = obstacle.clearanceHeight;
    const art =
      obstacle.kind === 'log' ? 'log' : obstacle.kind === 'crystal-hurdle' ? 'crystals' : 'rail';
    scene.add
      .ellipse(x, y + 5, w + 24, 17, 0x422c3a, 0.31)
      .setRotation(slope(x))
      .setDepth(14);
    const prop = painted(scene, art, x, y + 5, w + 8, h + 5, 16);
    if (prop) prop.setRotation(slope(x)).setName('race-obstacle:' + obstacle.id);
    else
      scene.add
        .rectangle(x, y - h / 2, w, h, 0x774156)
        .setName('race-obstacle:' + obstacle.id)
        .setStrokeStyle(4, 0xffdf87)
        .setRotation(slope(x))
        .setDepth(16);
    // Above the pickup arc, clear of the token at the apex of a jump.
    createRaceJumpMarker(scene, x, y - 196);
  }
  const shortcut = getRaceShortcut(id);
  if (shortcut) {
    const from = start + shortcut.entryStartProgress;
    const to = start + shortcut.entryEndProgress + shortcut.progressSkip;
    const y = ground(from);
    const crystal = id === CRYSTAL_CASCADE_RACE_ID;
    const lane = scene.add.graphics().setDepth(8);
    for (let x = from; x < to - 22; x += 40) {
      const offset = ground(x) - 79 - 16 * Math.sin((Math.PI * (x - from)) / (to - from));
      lane
        .lineStyle(10, 0xffeab4, 0.85)
        .beginPath()
        .moveTo(x, offset - 10)
        .lineTo(x + 13, offset)
        .lineTo(x, offset + 10)
        .strokePath();
      lane.lineStyle(5, crystal ? 0x9956df : 0x29886d).strokePath();
    }
    createRacePlate(scene, (from + to) / 2, y - 183, 314, 54, 'pearl', 19).setDepth(16);
    scene.add
      .text(
        (from + to) / 2,
        y - 183,
        shortcut.label.toUpperCase() +
          ' ↗\nJump into the glowing ' +
          (crystal ? 'stream!' : 'route!'),
        {
          color: '#50345c',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          align: 'center',
        },
      )
      .setOrigin(0.5)
      .setDepth(17);
  }
}
export function showCrystalCascadeShortcutFeedback(scene: Phaser.Scene): void {
  const note = scene.add
    .text(GAME_WIDTH / 2, 142, '✦ Prism Current! The shortcut carried you ahead! ✦', {
      color: '#54436f',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      backgroundColor: '#f2e9fff2',
      padding: { x: 13, y: 7 },
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(221);
  scene.cameras.main.flash(170, 227, 208, 255, false);
  scene.time.delayedCall(1800, () => note.destroy());
}
