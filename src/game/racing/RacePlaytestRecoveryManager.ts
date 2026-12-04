import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import type { NovaFirstRacePhase } from '../story/NovaFirstRaceStory';
import type { RaceRunState } from './RaceRun';

export const RACE_ENTRY_CONFIRMATION_NAME = 'race-entry-confirmation';
export const RACE_ENTRY_SIGN_NAME = 'race-entry-shared-start-sign';
export const RACE_FINISH_RESTART_ZONE_NAME = 'race-finish-restart-zone';
export const RACE_FINISH_EXIT_ZONE_NAME = 'race-finish-exit-zone';

interface RaceSceneRuntime extends Phaser.Scene {
  runState: RaceRunState;
  finishPanel?: Phaser.GameObjects.Container | null;
  restartRace(): void;
  exitRace(): void;
}

export interface RaceEntryPromptCopy {
  title: string;
  detail: string;
  yesLabel: string;
  targetScene: string;
  payload?: object;
}

export function resolveRaceEntryPrompt(phase: NovaFirstRacePhase): RaceEntryPromptCopy {
  if (phase === 'ready-to-race') {
    return {
      title: "Start Nova's First Run?",
      detail: 'A gentle practice race with Nova.',
      yesLabel: 'Yes, start!',
      targetScene: 'NovaTutorialRaceScene',
    };
  }

  if (phase === 'complete') {
    return {
      title: 'Start Sunrise Sprint?',
      detail: 'The full Rainbow Run race starts here too.',
      yesLabel: 'Yes, race!',
      targetScene: 'RaceScene',
    };
  }

  if (phase === 'result-ready') {
    return {
      title: 'Go back to Nova?',
      detail: 'Nova is waiting to hear how your first run went.',
      yesLabel: 'Yes, find Nova',
      targetScene: 'RainbowRunEntryScene',
    };
  }

  return {
    title: 'Meet Nova before racing?',
    detail: 'Nova will show you how Rainbow Run works.',
    yesLabel: 'Yes, meet Nova',
    targetScene: 'RainbowRunEntryScene',
  };
}

function asRaceScene(scene: Phaser.Scene): RaceSceneRuntime {
  return scene as unknown as RaceSceneRuntime;
}

/**
 * Input for the race finish panel, including screen-fixed touch zones.
 *
 * Rainbow Run entry/quest ownership moved to RainbowRunEntryScene in H4.4A. This manager no
 * longer watches Rainbow Meadow or creates race-entry presentation there.
 */
export class RacePlaytestRecoveryManager {
  private readonly finishScenes = new WeakSet<Phaser.Scene>();

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.PRE_STEP, this.update, this);
  }

  private update(): void {
    for (const scene of this.game.scene.getScenes(true)) {
      if (scene.scene.key === 'RaceScene') {
        this.updateRaceFinish(scene);
      }
    }
  }

  private updateRaceFinish(scene: Phaser.Scene): void {
    const runtime = asRaceScene(scene);
    if (
      !runtime.runState?.movement.finished ||
      !runtime.finishPanel ||
      this.finishScenes.has(scene)
    ) {
      return;
    }

    this.installFinishControls(runtime);
  }

  private installFinishControls(scene: RaceSceneRuntime): void {
    this.finishScenes.add(scene);
    const keyboard = scene.input.keyboard;
    const restart = (): void => scene.restartRace();
    const exit = (): void => scene.exitRace();
    const restartFromKeyboard = (event: KeyboardEvent): void => {
      if (!event.repeat) restart();
    };
    const exitFromKeyboard = (event: KeyboardEvent): void => {
      if (!event.repeat) exit();
    };
    keyboard?.on('keydown-ENTER', restartFromKeyboard);
    keyboard?.on('keydown-R', restartFromKeyboard);
    keyboard?.on('keydown-M', exitFromKeyboard);

    const y = GAME_HEIGHT / 2 + 190;
    const restartZone = scene.add
      .zone(GAME_WIDTH / 2 - 145, y, 250, 88)
      .setName(RACE_FINISH_RESTART_ZONE_NAME)
      .setScrollFactor(0)
      .setDepth(260)
      .setInteractive({ useHandCursor: true });
    const exitZone = scene.add
      .zone(GAME_WIDTH / 2 + 145, y, 250, 88)
      .setName(RACE_FINISH_EXIT_ZONE_NAME)
      .setScrollFactor(0)
      .setDepth(260)
      .setInteractive({ useHandCursor: true });

    restartZone.on('pointerdown', restart);
    exitZone.on('pointerdown', exit);

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard?.off('keydown-ENTER', restartFromKeyboard);
      keyboard?.off('keydown-R', restartFromKeyboard);
      keyboard?.off('keydown-M', exitFromKeyboard);
      this.finishScenes.delete(scene);
    });
  }
}

let browserRacePlaytestRecoveryManager: RacePlaytestRecoveryManager | null = null;

export function getRacePlaytestRecoveryManager(game: Phaser.Game): RacePlaytestRecoveryManager {
  browserRacePlaytestRecoveryManager ??= new RacePlaytestRecoveryManager(game);
  return browserRacePlaytestRecoveryManager;
}
