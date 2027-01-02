import Phaser from 'phaser';
import { SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import { NOVA_FIRST_RACE_QUEST_ID } from '../../content/r3Quests';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { isSunriseSprintUnlocked } from '../racing/RaceProgression';
import { createRacePlate } from '../racing/RaceInterface';
import { launchRainbowRunRace } from '../racing/RaceMiniGameAdapter';
import { resolveRaceEntryPrompt } from '../racing/RacePlaytestRecoveryManager';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import { createUiText } from '../ui/UiPrimitives';
import { getNovaFirstRacePhase, hasFinishedSunriseSprint } from './NovaFirstRaceStory';

export const NOVA_RACE_DECISION_NAME = 'nova-race-decision';
export const NOVA_RACE_DECISION_YES_NAME = 'nova-race-decision-yes';
export const NOVA_RACE_DECISION_NO_NAME = 'nova-race-decision-no';

/**
 * Keeps Nova's post-conversation race choice in the active race hub after the
 * conversation-only NovaStoryScene was retired by WP19E.
 */
export function openNovaRaceDecision(scene: Phaser.Scene): boolean {
  if (scene.scene.key !== 'RainbowRunEntryScene') return false;
  const saveService = getBrowserSaveService();
  const save = saveService.load() ?? saveService.createNewGame();
  if (hasFinishedSunriseSprint(save)) return false;
  const progress = getBrowserQuestEngine().getProgress(NOVA_FIRST_RACE_QUEST_ID);
  const phase = isSunriseSprintUnlocked(save) ? 'complete' : getNovaFirstRacePhase(progress);
  if (phase !== 'ready-to-race' && phase !== 'complete') {
    return false;
  }
  if (scene.children.getByName(NOVA_RACE_DECISION_NAME)) {
    return true;
  }

  const copy = resolveRaceEntryPrompt(phase);
  let closed = false;

  const centreX = GAME_WIDTH / 2;
  const centreY = GAME_HEIGHT / 2;
  const actionY = 65;
  const container = createRacePlate(scene, centreX, centreY, 640, 290, 'pearl')
    .setName(NOVA_RACE_DECISION_NAME)
    .setScrollFactor(0)
    .setDepth(20_300);
  const yesButton = createRacePlate(scene, -145, actionY, 240, 68, 'gold');
  yesButton.add(
    createUiText(scene, 0, 0, copy.yesLabel, {
      fontSize: '22px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
  const noButton = createRacePlate(scene, 145, actionY, 220, 68, 'purple');
  noButton.add(
    createUiText(scene, 0, 0, 'Not now', {
      color: UI_DESIGN_TOKENS.colour.creamText,
      fontSize: '20px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
  container.add([
    createUiText(scene, 0, -84, copy.title, {
      fontSize: '32px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
    createUiText(scene, 0, -28, copy.detail, {
      color: UI_DESIGN_TOKENS.colour.softInk,
      align: 'center',
      wordWrap: { width: 560 },
    }).setOrigin(0.5),
    yesButton,
    noButton,
    createUiText(scene, 0, 121, 'Enter / E / Space = yes   •   Esc = not now', {
      color: UI_DESIGN_TOKENS.colour.softInk,
      fontSize: '15px',
    }).setOrigin(0.5),
  ]);
  const yesZone = scene.add
    .zone(centreX - 145, centreY + actionY, 250, 84)
    .setName(NOVA_RACE_DECISION_YES_NAME)
    .setScrollFactor(0)
    .setDepth(20_310)
    .setInteractive({ useHandCursor: true });
  const noZone = scene.add
    .zone(centreX + 145, centreY + actionY, 230, 84)
    .setName(NOVA_RACE_DECISION_NO_NAME)
    .setScrollFactor(0)
    .setDepth(20_310)
    .setInteractive({ useHandCursor: true });

  setInteractionModalActive(scene, true);

  const cleanup = (): void => {
    if (closed) return;
    closed = true;
    globalThis.removeEventListener?.('keydown', onKeyDown, true);
    yesZone.destroy();
    noZone.destroy();
    container.destroy(true);
    setInteractionModalActive(scene, false);
  };

  const accept = (): void => {
    if (closed) return;
    cleanup();
    if (phase === 'complete') {
      void launchRainbowRunRace(scene, {
        courseId: SUNRISE_SPRINT_RACE_ID,
        returnScene: 'RainbowRunEntryScene',
      });
      return;
    }
    scene.scene.start(copy.targetScene, copy.payload);
  };

  const decline = (): void => {
    if (closed) return;
    cleanup();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) return;
    if (['Enter', 'KeyE', 'Space'].includes(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      accept();
      return;
    }
    if (event.code === 'Escape' || event.code === 'KeyN') {
      event.preventDefault();
      event.stopImmediatePropagation();
      decline();
    }
  };

  yesZone.on('pointerdown', accept);
  noZone.on('pointerdown', decline);
  globalThis.addEventListener?.('keydown', onKeyDown, true);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
  return true;
}
