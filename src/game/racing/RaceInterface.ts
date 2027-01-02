import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import { createGlossPlate as createRacePlate } from '../ui/UiGlossPlate';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { mountPodiumAnnouncement, type PodiumAnnouncement } from './PodiumAnnouncer';

export {
  createCharacterNameTag as createRaceNameTag,
  positionCharacterNameTag as positionRaceNameTag,
} from '../ui/CharacterNameTag';
export { createRacePlate };

export const RACE_JUMP_TARGET = 'r6-wp6.18h:canvas-jump-target';
export const RACE_JUMP_PLATE = 'r6-wp6.18h:canvas-jump-shadow';
export const RACE_JUMP_LABEL = 'r6-wp6.18h:canvas-jump-label';
export const RACE_JUMP_HINT = 'r6-wp6.18h:canvas-jump-hint';
export const RACE_CUP_VICTORY_ACTIVE = 'race-cup-victory-active';
export const RACE_PROGRESS_WIDTH = 360;
export const RACE_RACER_DISPLAY = { width: 168, height: 136, originY: 0.82 } as const;
const HUD_DEPTH = 100;

export function raceRacerDepth(laneOffset: number): number {
  return 30 + laneOffset / 10;
}

export function createRaceBoostZone(
  scene: Phaser.Scene,
  startX: number,
  endX: number,
  ground: (x: number) => number,
): void {
  const centre = (startX + endX) / 2;
  const pad = scene.add.graphics().setDepth(6);
  for (const [width, colour] of [
    [52, 0x9c664b],
    [47, 0xfff5c9],
    [40, 0xf7b94e],
  ]) {
    pad
      .lineStyle(width, colour, 0.94)
      .beginPath()
      .moveTo(startX, ground(startX) + 18);
    for (let x = startX + 8; x < endX; x += 8) pad.lineTo(x, ground(x) + 18);
    pad.lineTo(endX, ground(endX) + 18).strokePath();
  }
  for (let x = startX + 18; x < endX - 25; x += 48) {
    const y = ground(x) + 18;
    pad
      .lineStyle(6, 0x763e72)
      .beginPath()
      .moveTo(x, y - 10)
      .lineTo(x + 15, ground(x + 15) + 18)
      .lineTo(x, y + 10)
      .strokePath();
  }
  const groundY = ground(centre) - 47;
  raceSign(scene, 'boost')
    .setPosition(centre, groundY - 76)
    .setDepth(12);
}

export function createRaceJumpMarker(scene: Phaser.Scene, x: number, y: number): void {
  raceSign(scene, 'jump').setPosition(x, y).setDepth(19);
}

export function raceSign(scene: Phaser.Scene, action: 'jump' | 'duck' | 'boost') {
  const boost = action === 'boost';
  const sign = createRacePlate(
    scene,
    0,
    0,
    boost ? 103 : 94,
    boost ? 36 : 34,
    boost ? 'gold' : 'plum',
    16,
  ).setName(boost ? 'race-boost-sign' : 'race-obstacle-' + action + '-marker');
  sign.add(
    createUiText(scene, 0, 0, boost ? '✦  Boost' : action === 'jump' ? '↑  Jump' : '↓  Duck', {
      color: boost ? '#493053' : UI_DESIGN_TOKENS.colour.creamText,
      fontSize: '16px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
  return sign;
}

export function createRaceSparkleCounter(
  scene: Phaser.Scene,
  x: number,
  y: number,
  total: number,
  name: string,
  depth = 0,
): (collected: number) => void {
  const plate = createRacePlate(scene, x, y, 105, 30, 'gold', 15)
    .setName(`${name}-plate`)
    .setScrollFactor(0)
    .setDepth(depth);
  const formatCount = (collected: number) => `✦ ${collected} / ${total}`;
  const text = createUiText(scene, 0, 0, formatCount(0), {
    color: '#493053',
    fontSize: '17px',
    fontStyle: 'bold',
  })
    .setOrigin(0.5)
    .setName(name);
  plate.add(text);
  let previous = 0;
  return (collected) => {
    if (collected === previous) return;
    text.setText(formatCount(collected));
    scene.tweens.killTweensOf(plate);
    plate.setScale(1);
    if (collected > previous && !isReducedMotionEnabled()) {
      scene.tweens.add({
        targets: plate,
        scale: 1.09,
        duration: 140,
        yoyo: true,
        ease: 'Sine.InOut',
      });
    }
    previous = collected;
  };
}

export function createRaceHud(
  scene: Phaser.Scene,
  title: string,
  participants: number,
  collectables?: number,
  counterName = 'race-hud-sparkles',
) {
  const centre = GAME_WIDTH / 2;
  const card = createRacePlate(scene, centre, 57, 830, 86, 'plum')
    .setName('race-hud-card')
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH);

  const stats = (x: number, y: number, text: string, fontSize: string, color = '#fff8ed') =>
    createUiText(scene, x, y, text, { color, fontSize, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 2);
  const heading = stats(centre, 36, title, '25px');
  const placePlate = createRacePlate(scene, centre - 317, 73, 109, 30, 'purple', 15)
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH + 1);
  const position = stats(centre - 317, 73, participants ? `1st / ${participants}` : '', '17px');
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
  const clock =
    collectables === undefined
      ? createRacePlate(scene, centre + 310, 73, 116, 30, 'purple').setDepth(HUD_DEPTH + 1)
      : null;
  const time = stats(centre + (clock ? 310 : 235), 73, participants ? '0.0s' : '', '17px');
  const setSparkles =
    collectables === undefined
      ? null
      : createRaceSparkleCounter(scene, centre + 327, 73, collectables, counterName, HUD_DEPTH + 1);
  const status = createRacePlate(scene, centre, 133, 550, 52, 'pearl', 22)
    .setName('race-hud-guidance')
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH + 1)
    .setVisible(false);
  const statusText = createUiText(scene, 0, 0, '', {
    color: '#39284a',
    fontSize: '17px',
    fontStyle: 'bold',
    align: 'center',
    wordWrap: { width: 500 },
  }).setOrigin(0.5);
  status.add(statusText);
  // Independent of the standard guidance panel: never replace race instructions.
  const snackPlate = createRacePlate(scene, centre + 350, 132, 124, 48, 'gold', 14)
    .setName('race-hud-snack-plate')
    .setScrollFactor(0)
    .setDepth(HUD_DEPTH + 1)
    .setVisible(false);
  const snackLabel = createUiText(scene, 0, 0, '', {
    color: '#39284a',
    fontSize: '16px',
    fontStyle: 'bold',
    align: 'center',
  })
    .setName('race-hud-snack-boost')
    .setOrigin(0.5);
  snackPlate.add(snackLabel);
  let hudVisible = true;
  let snackSeconds = 0;
  const syncSnack = () => snackPlate.setVisible(hudVisible && snackSeconds > 0);
  return {
    clock,
    heading,
    setSnackBoost: (seconds: number, applied: boolean) => {
      snackSeconds = seconds;
      const label = applied ? `⚡ Boost ${seconds}s` : `Snack ${seconds}s\nNo speed boost`;
      if (snackLabel.text !== label) snackLabel.setText(label);
      syncSnack();
    },
    setVisible: (visible: boolean) => {
      hudVisible = visible;
      syncSnack();
      for (const part of [heading, card, placePlate, position, track, progress, time])
        part.setVisible(visible);
      clock?.setVisible(visible);
      if (!visible) status.setVisible(false);
      if (setSparkles)
        (
          scene.children.getByName(counterName + '-plate') as Phaser.GameObjects.Container
        )?.setVisible(visible);
    },
    progress,
    position,
    time,
    setSparkles,
    showStatus: (message: string): void => {
      statusText.setText(message);
      status.setVisible(true);
    },
    hideStatus: (): void => {
      status.setVisible(false);
    },
  };
}

export function addRaceJumpControl(
  scene: Phaser.Scene,
  onPress: (pressed: boolean) => void,
  surf = false,
): void {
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
  createUiText(scene, x, y + 23, surf ? '↑ / W / Space' : 'Space / ↑ / W', {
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
  const width = 184;
  text.setScale(Math.min(1, (width - 22) / text.width));
  const plate = createRacePlate(scene, 18 + width / 2, 42, width, 48, 'plum', 24)
    .setName('race-canvas-back')
    .setData('backLabel', 'Back to ' + label)
    .setScrollFactor(0)
    .setDepth(112);
  plate.add(text).setInteractive({ useHandCursor: true }).on('pointerdown', onPress);
}

// Race-only art. Share loaded textures across the Cup, trail and Grand Final.
export const RACE_REGIONS = ['meadow', 'brook', 'woods', 'shore'] as const;
export type RaceRegion = (typeof RACE_REGIONS)[number];
export function raceViewKey(region: RaceRegion) {
  return 'race-view-' + region;
}
export function loadRaceView(scene: Phaser.Scene, region: RaceRegion) {
  const key = raceViewKey(region);
  if (!scene.textures.exists(key)) scene.load.image(key, 'art/racing/' + region + '.webp');
}

interface VisibilityGameObject extends Phaser.GameObjects.GameObject {
  setVisible(visible: boolean): this;
}

interface InputGameObject extends Phaser.GameObjects.GameObject {
  input: Phaser.Types.Input.InteractiveObject | null;
}

function canSetVisible(object: Phaser.GameObjects.GameObject): object is VisibilityGameObject {
  return 'setVisible' in object && typeof object.setVisible === 'function';
}

function hasInput(object: Phaser.GameObjects.GameObject): object is InputGameObject {
  return 'input' in object;
}

export function setRaceDeck(scene: Phaser.Scene, enabled: boolean) {
  for (const name of [
    RACE_JUMP_TARGET,
    RACE_JUMP_PLATE,
    RACE_JUMP_LABEL,
    RACE_JUMP_HINT,
    'race-run-button',
    'race-run-label',
    'race-run-hint',
    'race-run-touch-zone',
    'surf-trick-plate',
    'surf-trick-title',
    'surf-trick-ready',
    'surf-trick-count',
    'surf-trick-target',
    'race-assistance-control',
    'race-assistance-toggle',
    'race-canvas-back',
  ]) {
    const object = scene.children.getByName(name);
    if (object && canSetVisible(object)) {
      object.setVisible(enabled);
    }
  }

  for (const object of [
    scene.children.getByName(RACE_JUMP_TARGET),
    scene.children.getByName('race-run-touch-zone'),
    scene.children.getByName('surf-trick-target'),
    scene.children.getByName('race-assistance-toggle'),
    scene.children.getByName('race-canvas-back'),
  ]) {
    if (object && hasInput(object) && object.input) {
      object.input.enabled = enabled;
    }
  }
}

export const RACE_RESULTS_ACTIVE = 'race-results-active';
export const RESULT_ACTIONS = [
  { y: 417, width: 288, height: 64 },
  { y: 497, width: 238, height: 56 },
] as const;

interface FinishAction {
  label: string;
  name?: string;
  press?: () => void;
}

// Shared, screen-fixed results. Recovery zones use these same action bounds.
// Allow room for multiple new awards without leaving empty slots in practice.
export function raceResult(
  scene: Phaser.Scene,
  title: string,
  summary: string,
  detail: string,
  actions: readonly FinishAction[],
  announcement: PodiumAnnouncement | null = null,
) {
  const text = (y: number, value: string, size: number, colour = '#fff8ed', width = 570) =>
    createUiText(scene, 0, y, value, {
      fontSize: size + 'px',
      fontStyle: 'bold',
      color: colour,
      align: 'center',
      wordWrap: { width },
    }).setOrigin(0.5);
  const rewards = text(0, detail, 18, '#f5e4ff').setName('race-finish-rewards');
  const line = text(0, summary, 22);
  const announcer = announcement
    ? text(0, `Announcer: ${announcement.speech}\n${announcement.result}`, 17, '#ffdf9e').setName(
        'race-announcer-caption',
      )
    : null;
  const extra =
    Math.max(0, rewards.height - 30) +
    Math.max(0, line.height - 34) +
    (announcer ? announcer.height + 12 : 0);
  const centre = 350 - extra / 2;
  const root = createRacePlate(scene, 640, centre, 642, 394 + extra, 'plum')
    .setDepth(150)
    .setScrollFactor(0);
  const headline = text(202 - extra - centre, title, 36, '#fff2cd');
  line.y = 264 - extra - centre + Math.max(0, line.height - 34) / 2;
  rewards.y = 327 - Math.max(0, rewards.height - 30) / 2 - centre;
  root.add([headline, line, rewards]);
  if (announcer) {
    announcer.y = line.y + line.height / 2 + 9 + announcer.height / 2;
    root.add(announcer);
  }
  for (const side of [-1, 1]) {
    if (headline.width < 484)
      root.add(text(headline.y, '✦', 32, '#ffd783').setX(side * (headline.width / 2 + 38)));
  }
  for (const [i, action] of actions.entries()) {
    const { y, width, height } = RESULT_ACTIONS[actions.length === 1 ? 1 : i];
    const plate = createRacePlate(
      scene,
      0,
      y - centre,
      actions.length === 1 ? 288 : width,
      actions.length === 1 ? 64 : height,
      i ? 'purple' : 'gold',
    );
    const label = text(
      0,
      action.label,
      i ? 20 : 21,
      i ? '#fff6e7' : '#482b56',
      action.label.length > 21 ? 198 : width - 20,
    );
    if (action.label.startsWith('Back to')) label.setName('race-finish-exit-label');
    plate.add(label);
    if (action.name) plate.setName(action.name);
    if (action.press) plate.setInteractive({ useHandCursor: true }).on('pointerdown', action.press);
    root.add(plate);
  }
  setRaceDeck(scene, false);
  scene.data.set(RACE_RESULTS_ACTIVE, true);
  root.once('destroy', () => scene.data.remove(RACE_RESULTS_ACTIVE));
  mountPodiumAnnouncement(scene, root, announcement);
  if (!isReducedMotionEnabled())
    scene.tweens.add({ targets: root.setAlpha(0), alpha: 1, duration: 185 });
  return root;
}
