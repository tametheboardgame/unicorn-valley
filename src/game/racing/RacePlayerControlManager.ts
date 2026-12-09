import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { createRacePlate } from './RaceInterface';
import { resolveRaceRunning, updateRaceKeyboardArmed } from './RaceManualControl';
import type { RaceRunState } from './RaceRun';

const MANUAL_CONTROL_SCENES = new Set(['NovaTutorialRaceScene', 'RaceScene']);

interface RaceSceneRuntime extends Phaser.Scene {
  runState: RaceRunState;
  exitRace(): void;
}

interface RaceControlState {
  runBackground: Phaser.GameObjects.Container;
  runLabel: Phaser.GameObjects.Text;
  runHint: Phaser.GameObjects.Text;
  runZone: Phaser.GameObjects.Zone;
  rightKey: Phaser.Input.Keyboard.Key | null;
  dKey: Phaser.Input.Keyboard.Key | null;
  enterKey: Phaser.Input.Keyboard.Key | null;
  eKey: Phaser.Input.Keyboard.Key | null;
  keyboardArmed: boolean;
  touchRunning: boolean;
  continueWasDown: boolean;
  returnToNovaZone: Phaser.GameObjects.Zone | null;
}

function asRaceScene(scene: Phaser.Scene): RaceSceneRuntime {
  return scene as unknown as RaceSceneRuntime;
}

export class RacePlayerControlManager {
  private readonly states = new WeakMap<Phaser.Scene, RaceControlState>();

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.PRE_STEP, this.update, this);
  }

  private update(): void {
    for (const scene of this.game.scene.getScenes(true)) {
      if (!MANUAL_CONTROL_SCENES.has(scene.scene.key)) {
        continue;
      }

      const runtime = asRaceScene(scene);
      if (!runtime.runState?.movement) {
        continue;
      }

      const state = this.ensureScene(scene);
      const rightDown = state.rightKey?.isDown ?? false;
      const dDown = state.dKey?.isDown ?? false;
      state.keyboardArmed = updateRaceKeyboardArmed(state.keyboardArmed, rightDown, dDown);

      const running = resolveRaceRunning(state.keyboardArmed, rightDown, dDown, state.touchRunning);
      runtime.runState.forwardControlMultiplier = runtime.runState.movement.finished
        ? 0
        : running
          ? 1
          : 0;

      state.runBackground.setScale(running ? 0.96 : 1);
      state.runLabel.setScale(running ? 1.04 : 1);

      if (runtime.runState.movement.finished) {
        state.runZone.disableInteractive();
        state.runBackground.setAlpha(0.45);
        state.runLabel.setAlpha(0.45);
        state.runHint.setAlpha(0.45);
        state.touchRunning = false;

        if (scene.scene.key === 'NovaTutorialRaceScene' && !state.returnToNovaZone) {
          state.returnToNovaZone = this.createReturnToNovaZone(scene);
        }
      }

      const continueDown = (state.enterKey?.isDown ?? false) || (state.eKey?.isDown ?? false);
      if (
        scene.scene.key === 'NovaTutorialRaceScene' &&
        runtime.runState.movement.finished &&
        continueDown &&
        !state.continueWasDown
      ) {
        runtime.exitRace();
      }
      state.continueWasDown = continueDown;
    }
  }

  private ensureScene(scene: Phaser.Scene): RaceControlState {
    const existing = this.states.get(scene);
    if (existing) {
      return existing;
    }

    const keyboard = scene.input.keyboard;
    const rightKey = keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT, true) ?? null;
    const dKey = keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D) ?? null;
    const enterKey = keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER) ?? null;
    const eKey = keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.E) ?? null;

    const x = 116;
    const y = GAME_HEIGHT - 92;
    const surf = Boolean(scene.children.getByName('surf-player-board'));
    const runBackground = createRacePlate(scene, x, y, 166, 105, 'purple', 34)
      .setName('race-run-button')
      .setScrollFactor(0)
      .setDepth(110);
    const runLabel = scene.add
      .text(x, y - 9, surf ? 'Surf  →' : 'Run  →', {
        color: '#fff8ed',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
      })
      .setName('race-run-label')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(111);
    const runHint = scene.add
      .text(x, y + 25, surf ? 'Hold to surf' : 'Hold or → / D', {
        color: '#f0d9ff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
      })
      .setName('race-run-hint')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(111);
    const runZone = scene.add
      .zone(x, y, 170, 108)
      .setName('race-run-touch-zone')
      .setScrollFactor(0)
      .setDepth(112)
      .setInteractive({ useHandCursor: true });

    const state: RaceControlState = {
      runBackground,
      runLabel,
      runHint,
      runZone,
      rightKey,
      dKey,
      enterKey,
      eKey,
      keyboardArmed: !(rightKey?.isDown || dKey?.isDown),
      touchRunning: false,
      continueWasDown: false,
      returnToNovaZone: null,
    };

    const stopTouchRunning = (): void => {
      state.touchRunning = false;
    };

    runZone.on('pointerdown', () => {
      state.touchRunning = true;
    });
    runZone.on('pointerup', stopTouchRunning);
    runZone.on('pointerout', stopTouchRunning);
    runZone.on('pointerupoutside', stopTouchRunning);

    this.states.set(scene, state);

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      state.touchRunning = false;
      this.states.delete(scene);
    });

    return state;
  }

  private createReturnToNovaZone(scene: Phaser.Scene): Phaser.GameObjects.Zone {
    const zone = scene.add
      .zone(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 137, 380, 118)
      .setName('race-return-to-nova-touch-zone')
      .setScrollFactor(0)
      .setDepth(220)
      .setInteractive({ useHandCursor: true });

    zone.on('pointerdown', () => {
      zone.disableInteractive();
      asRaceScene(scene).exitRace();
    });

    return zone;
  }
}

let browserRacePlayerControlManager: RacePlayerControlManager | null = null;

export function getRacePlayerControlManager(game: Phaser.Game): RacePlayerControlManager {
  browserRacePlayerControlManager ??= new RacePlayerControlManager(game);
  return browserRacePlayerControlManager;
}
