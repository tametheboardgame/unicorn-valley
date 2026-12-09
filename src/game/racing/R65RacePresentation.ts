import type Phaser from 'phaser';
import { BROOK_BRIDGE_RUN_RACE_ID, CRYSTAL_CASCADE_RACE_ID } from '../../content/r5RaceIds';
import {
  GLOWFERN_SPRINT_RACE_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
} from '../../content/r65RaceExpansion';
import { GAME_WIDTH } from '../config/gameConstants';
import type { RaceCourseDefinition } from './RaceCourse';
import { getRaceShortcut } from './RaceShortcut';

interface RaceTheme {
  background: string;
  terrain: number;
  accent: number;
  secondary: number;
  icon: string;
}

const THEMES: Readonly<Record<string, RaceTheme>> = {
  [PETAL_PARADE_RACE_ID]: {
    background: '#a8e4f2',
    terrain: 0x8ccd78,
    accent: 0xf3a7ce,
    secondary: 0xffda72,
    icon: '🌸',
  },
  [MOONCAP_TRAIL_RACE_ID]: {
    background: '#294b48',
    terrain: 0x466b4d,
    accent: 0xb8e58a,
    secondary: 0xcab4e7,
    icon: '🍄',
  },
  [MOSSY_HOLLOW_DASH_RACE_ID]: {
    background: '#b9dabb',
    terrain: 0x6f9559,
    accent: 0xd9bd74,
    secondary: 0xf5dba1,
    icon: '🍂',
  },
  [GLOWFERN_SPRINT_RACE_ID]: {
    background: '#638297',
    terrain: 0x539485,
    accent: 0x9cf3d8,
    secondary: 0xd0efd9,
    icon: '🌿',
  },
  [SHORELINE_SURGE_RACE_ID]: {
    background: '#8fdcf0',
    terrain: 0xe6d196,
    accent: 0x7bd4e4,
    secondary: 0xf5d7b2,
    icon: '🐚',
  },
};

const COURSE_START_X = 260;
const COURSE_GROUND_Y = 575;

export function createR65RacePresentation(
  scene: Phaser.Scene,
  course: RaceCourseDefinition,
): Phaser.GameObjects.Container | null {
  const courseId = course.id;
  if (courseId === CRYSTAL_CASCADE_RACE_ID) {
    return createCrystalCascadePresentation(scene, course);
  }
  if (courseId === BROOK_BRIDGE_RUN_RACE_ID) {
    return createBrookBridgePresentation(scene, courseId);
  }
  const theme = THEMES[courseId];
  if (!theme) {
    return null;
  }

  const worldWidth = course.length + 760;
  scene.cameras.main.setBackgroundColor(theme.background);
  const objects: Phaser.GameObjects.GameObject[] = [
    scene.add.rectangle(worldWidth / 2, 250, worldWidth, 500, theme.terrain, 0.18),
    scene.add.rectangle(
      worldWidth / 2,
      courseId === SHORELINE_SURGE_RACE_ID ? 704 : 690,
      worldWidth,
      courseId === SHORELINE_SURGE_RACE_ID ? 94 : 110,
      theme.terrain,
      0.62,
    ),
  ];

  for (let x = 480, index = 0; x < COURSE_START_X + course.length - 120; x += 410, index += 1) {
    objects.push(
      scene.add
        .text(x, index % 2 === 0 ? 470 : 670, index % 3 === 0 ? theme.icon : '✦', {
          color: index % 2 === 0 ? '#fff7cf' : '#ffffff',
          fontFamily: 'system-ui, sans-serif',
          fontSize: index % 3 === 0 ? '34px' : '24px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setAlpha(0.72),
    );
  }

  const shortcut = getRaceShortcut(courseId);
  if (shortcut) {
    const entryX = COURSE_START_X + shortcut.entryStartProgress;
    const exitX = COURSE_START_X + shortcut.entryEndProgress + shortcut.progressSkip;
    objects.push(
      scene.add
        .rectangle((entryX + exitX) / 2, 500, Math.max(180, exitX - entryX), 48, theme.accent, 0.54)
        .setStrokeStyle(4, theme.secondary, 0.9),
      scene.add
        .text(
          entryX + 120,
          446,
          `${shortcut.label.toUpperCase()} ↗\nJump into the glowing route!`,
          {
            color: '#4f4d62',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            align: 'center',
            backgroundColor: '#fff9e8e8',
            padding: { x: 9, y: 5 },
          },
        )
        .setOrigin(0.5),
    );
  }

  return scene.add.container(0, 0, objects).setName(`r6.5-wp12-race-theme:${courseId}`).setDepth(8);
}

function createCrystalCascadePresentation(
  scene: Phaser.Scene,
  course: RaceCourseDefinition,
): Phaser.GameObjects.Container {
  const worldWidth = course.length + 760;
  const scenery: Phaser.GameObjects.GameObject[] = [];

  const deepWater = scene.add.rectangle(worldWidth / 2, 650, worldWidth, 150, 0x3f9fb3, 0.86);
  const current = scene.add.rectangle(worldWidth / 2, 590, worldWidth, 76, 0x8be5e7, 0.74);
  const foam = scene.add.rectangle(worldWidth / 2, 552, worldWidth, 8, 0xe9ffff, 0.78);
  scenery.push(deepWater, current, foam);

  for (let x = 390, index = 0; x < worldWidth - 120; x += 260, index += 1) {
    const arrow = scene.add
      .text(x, 590 + (index % 2) * 14, index % 3 === 0 ? '◇  ➜' : '≈  ➜', {
        color: index % 3 === 0 ? '#f2d8ff' : '#e8ffff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setAlpha(0.72);
    scenery.push(arrow);
  }

  for (const [index, x] of [480, 980, 1510, 2050, 3190, 3680].entries()) {
    const crystal = scene.add
      .text(x, index % 2 === 0 ? 490 : 675, index % 3 === 0 ? '💎' : '✦', {
        color: '#e8ffff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: index % 3 === 0 ? '38px' : '29px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    scenery.push(crystal);
    scene.tweens.add({
      targets: crystal,
      alpha: { from: 0.42, to: 1 },
      y: crystal.y - 8,
      duration: 900 + index * 95,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  for (const obstacle of course.obstacles) {
    const x = COURSE_START_X + obstacle.progress;
    if (obstacle.kind === 'log') {
      scenery.push(
        scene.add
          .ellipse(x, COURSE_GROUND_Y - 38, obstacle.width + 18, 30, 0x765641, 1)
          .setStrokeStyle(4, 0xa47a58, 1),
      );
    } else {
      for (const offset of [-38, -12, 14, 40]) {
        scenery.push(
          scene.add
            .rectangle(
              x + offset,
              COURSE_GROUND_Y - 54,
              9,
              obstacle.clearanceHeight + 22,
              0x4c956f,
              1,
            )
            .setAngle(offset / 8),
        );
      }
    }
  }

  const shortcut = getRaceShortcut(course.id);
  if (shortcut) {
    const entryX = COURSE_START_X + shortcut.entryStartProgress;
    const exitX = COURSE_START_X + shortcut.entryEndProgress + shortcut.progressSkip;
    const prismLane = scene.add
      .rectangle((entryX + exitX) / 2, 500, exitX - entryX, 56, 0xcbb2ff, 0.62)
      .setStrokeStyle(5, 0xf5e9ff, 0.85)
      .setAngle(-2);
    const prismLabel = scene.add
      .text(entryX + 90, 440, 'PRISM CURRENT ↗\nJump into the glowing stream!', {
        color: '#4f4771',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        align: 'center',
        backgroundColor: '#f5ecfff0',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5);
    scenery.push(prismLane, prismLabel);
    for (let x = entryX + 45; x < exitX - 20; x += 92) {
      scenery.push(
        scene.add
          .text(x, 500, '✦ ➜', {
            color: '#fff5ff',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '20px',
            fontStyle: 'bold',
          })
          .setOrigin(0.5),
      );
    }
  }

  return scene.add
    .container(0, 0, scenery)
    .setName('crystal-cascade-course-presentation')
    .setDepth(7);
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

function createBrookBridgePresentation(
  scene: Phaser.Scene,
  courseId: string,
): Phaser.GameObjects.Container {
  const art = scene.add.graphics();
  const deckY = COURSE_GROUND_Y + 5;
  const twoSpans = [
    { centre: COURSE_START_X + 820, width: 520 },
    { centre: COURSE_START_X + 2760, width: 610 },
  ];
  for (const { centre, width } of twoSpans) {
    const left = centre - width / 2;
    const right = centre + width / 2;
    art.fillStyle(0x559fb6).fillRoundedRect(left - 24, deckY + 17, width + 48, 133, 20);
    for (let x = left; x < right; x += 64) {
      art.lineStyle(3, 0xafebed, 0.75).lineBetween(x, deckY + 98, x + 34, deckY + 98);
      art.lineStyle(2, 0xdaf9f0, 0.68).lineBetween(x + 11, deckY + 127, x + 47, deckY + 127);
    }
    for (const x of [left + 28, centre, right - 28]) {
      art.fillStyle(0x56657f).fillRoundedRect(x - 14, deckY + 34, 28, 49, 7);
      art.fillStyle(0x8bafbf).fillRect(x - 10, deckY + 39, 8, 41);
    }
    art.fillStyle(0x795660).fillRoundedRect(left - 4, deckY, width + 8, 49, 9);
    art.fillStyle(0xc6a783).fillRoundedRect(left, deckY - 3, width, 41, 7);
    for (let x = left + 32; x < right - 8; x += 32) {
      art.lineStyle(2, 0x997c74, 0.76).lineBetween(x, deckY + 1, x + 4, deckY + 34);
    }
    art.lineStyle(4, 0xf4d1a5).lineBetween(left + 8, deckY + 34, right - 8, deckY + 34);
    for (const x of [left + 24, right - 24]) {
      art.fillStyle(0x657799).fillRoundedRect(x - 5, deckY - 35, 10, 36, 3);
      art.fillStyle(0xf9e9ba).fillCircle(x, deckY - 37, 6);
    }
  }
  return scene.add.container(0, 0, [art]).setName(`r6.5-wp12-race-theme:${courseId}`).setDepth(8);
}
