import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import {
  createUiActionHitTarget,
  createUiText,
  drawUiPanel,
  drawUiPanelShadow,
} from '../ui/UiPrimitives';

const PALETTES = {
  purple: { fill: 0x64388a, edge: 0xe2beff, light: 0xd39df6 },
  gold: { fill: 0xffd47e, edge: 0xfff0c6, light: 0xfffbdd },
  pearl: { fill: 0xfff8ee, edge: 0xe7c9f1, light: 0xffffff },
  plum: { fill: 0x3b234e, edge: 0xd8b4ee, light: 0xc396e0 },
} as const;

type RaceTone = keyof typeof PALETTES;

export const RACE_JUMP_TARGET = 'r6-wp6.18h:canvas-jump-target';
export const RACE_JUMP_PLATE = 'r6-wp6.18h:canvas-jump-shadow';
export const RACE_JUMP_LABEL = 'r6-wp6.18h:canvas-jump-label';
export const RACE_JUMP_HINT = 'r6-wp6.18h:canvas-jump-hint';
export const RACE_PROGRESS_WIDTH = 360;
export const RACE_RACER_DISPLAY = { width: 138, height: 112, originY: 0.82 } as const;
const HUD_DEPTH = 100;

export function createRacePlate(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  tone: RaceTone,
  radius = Math.min(30, height / 2),
): Phaser.GameObjects.Container {
  const { fill, edge, light } = PALETTES[tone];
  const graphics = scene.add.graphics();
  drawUiPanelShadow(graphics, 0, 0, width, height, radius, {
    offsetX: 0,
    offsetY: 5,
    alpha: 0.3,
  });
  drawUiPanel(graphics, 0, 0, width, height, { fill, stroke: edge, lineWidth: 2, radius });
  graphics.fillStyle(light, 0.21);
  graphics.fillRoundedRect(-width / 2 + 5, -height / 2 + 5, width - 10, height / 2 - 4, {
    tl: radius - 5,
    tr: radius - 5,
    bl: 5,
    br: 5,
  });
  return scene.add.container(x, y, [graphics]).setSize(width, height);
}

export function raceRacerDepth(laneOffset: number): number {
  return 30 + laneOffset / 10;
}

export function createRaceJumpMarker(scene: Phaser.Scene, x: number, y: number): void {
  const sign = createRacePlate(scene, x, y, 94, 34, 'plum', 16)
    .setName('race-obstacle-jump-marker')
    .setDepth(19);
  sign.add(
    createUiText(scene, 0, 0, '↑  Jump', {
      color: UI_DESIGN_TOKENS.colour.creamText,
      fontSize: '16px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
}

export function createRaceNameTag(
  scene: Phaser.Scene,
  x: number,
  y: number,
  name: string,
  accent: number,
  depth: number,
): { label: Phaser.GameObjects.Text; plate: Phaser.GameObjects.Container } {
  const label = createUiText(scene, x, y, name, {
    color: UI_DESIGN_TOKENS.colour.creamText,
    fontSize: '15px',
    fontStyle: 'bold',
  })
    .setOrigin(0.5, 1)
    .setDepth(depth);
  const width = Math.max(label.width + 38, 58);
  const plate = createRacePlate(scene, x, y - 10, width, 26, 'plum', 13).setDepth(depth - 0.1);
  const accentMark = scene.add.graphics();
  accentMark.fillStyle(accent, 1);
  accentMark.fillCircle(-width / 2 + 12, 0, 3.5);
  accentMark.fillTriangle(-4, 12, 4, 12, 0, 17);
  plate.add(accentMark);
  return { label, plate };
}

export function positionRaceNameTag(
  tag: ReturnType<typeof createRaceNameTag>,
  x: number,
  y: number,
): void {
  tag.plate.setPosition(x, y - 10);
  tag.label.setPosition(x, y);
}

export function createRaceHud(
  scene: Phaser.Scene,
  title: string,
  participants: number,
  collectables?: number,
) {
  const centre = GAME_WIDTH / 2;
  createRacePlate(scene, centre, 57, 830, 86, 'plum')
    .setName('race-hud-card')
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH);

  const stats = (x: number, y: number, text: string, fontSize: string, color = '#fff8ed') =>
    createUiText(scene, x, y, text, { color, fontSize, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 2);
  stats(centre, 36, title, '25px');
  createRacePlate(scene, centre - 317, 73, 109, 30, 'purple', 15)
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH + 1);
  const position = stats(centre - 317, 73, `1st / ${participants}`, '17px');
  const x = centre - RACE_PROGRESS_WIDTH / 2;
  const track = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH + 1);
  track.fillStyle(0x271635, 1).fillRoundedRect(x - 3, 65, RACE_PROGRESS_WIDTH + 6, 16, 8);
  const progress = scene.add
    .rectangle(x, 73, 1, 8, 0xffd47e)
    .setOrigin(0, 0.5)
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH + 2);
  const time = collectables === undefined ? null : stats(centre + 235, 73, '0.0s', '17px');
  const sparkles =
    collectables === undefined
      ? null
      : stats(centre + 327, 73, `✦ 0/${collectables}`, '17px', '#ffe5a6');
  const status = stats(centre, 118, '', '17px', '#39284a')
    .setBackgroundColor('#fff8eef4')
    .setPadding(12, 5)
    .setVisible(false);
  return { progress, position, time, sparkles, status };
}

export function addRaceJumpControl(scene: Phaser.Scene, onPress: (pressed: boolean) => void): void {
  const x = GAME_WIDTH - 116;
  const y = GAME_HEIGHT - 92;
  const plate = createRacePlate(scene, x, y, 166, 105, 'gold', 34)
    .setName(RACE_JUMP_PLATE)
    .setScrollFactor(0)
    .setDepth(109);
  const target = createUiActionHitTarget(scene, x, y, 170, 108, RACE_JUMP_TARGET)
    .setScrollFactor(0)
    .setDepth(112);
  createUiText(scene, x, y - 10, '↑  Jump', {
    fontSize: '26px',
    fontStyle: 'bold',
  })
    .setOrigin(0.5)
    .setName(RACE_JUMP_LABEL)
    .setScrollFactor(0)
    .setDepth(110);
  createUiText(scene, x, y + 23, 'Tap or Space', {
    fontSize: '14px',
    fontStyle: 'bold',
  })
    .setOrigin(0.5)
    .setName(RACE_JUMP_HINT)
    .setScrollFactor(0)
    .setDepth(111);

  target.on('pointerdown', () => {
    plate.setScale(0.96);
    onPress(true);
  });
  const release = (): void => {
    plate.setScale(1);
    onPress(false);
  };
  target.on('pointerup', release);
  target.on('pointerupoutside', release);
  target.on('pointerout', release);
}

export function addRaceBackControl(scene: Phaser.Scene, label: string, onPress: () => void): void {
  const text = createUiText(scene, 0, 0, `‹  ${label}`, {
    color: UI_DESIGN_TOKENS.colour.creamText,
    fontSize: '17px',
    fontStyle: 'bold',
  }).setOrigin(0.5);
  const width = Math.max(144, text.width + 29);
  const plate = createRacePlate(scene, 18 + width / 2, 42, width, 48, 'plum', 24)
    .setName('race-canvas-back')
    .setScrollFactor(0)
    .setDepth(112);
  plate.add(text).setInteractive({ useHandCursor: true }).on('pointerdown', onPress);
}
