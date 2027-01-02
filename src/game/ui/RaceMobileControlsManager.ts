import Phaser from 'phaser';
import { raceHudClearance } from './RaceHudClearance';
import '../../raceMobileControls.css';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import {
  RACE_CUP_VICTORY_ACTIVE,
  RACE_JUMP_TARGET,
  RACE_RESULTS_ACTIVE,
  setRaceDeck,
} from '../racing/RaceInterface';
import type { GrandFinalRaceScene } from '../scenes/GrandFinalRaceScene';
import type { NovaTutorialRaceScene } from '../scenes/NovaTutorialRaceScene';
import type { RaceScene } from '../scenes/RaceScene';
import { browserUsesLandscapeTabletPresentation } from './LandscapeTabletPresentation';
import { browserHasRaceTouchCapability } from './RaceTouchCapability';

const RACE_SCENE_KEYS = new Set(['RaceScene', 'NovaTutorialRaceScene', 'GrandFinalRaceScene']);
const SYNC_INTERVAL_MS = 80;
const RUN_TOUCH_ZONE_NAME = 'race-run-touch-zone';

function findNestedByName(
  objects: readonly Phaser.GameObjects.GameObject[],
  name: string,
): Phaser.GameObjects.GameObject | null {
  for (const object of objects) {
    if (object.name === name) {
      return object;
    }
    if (object instanceof Phaser.GameObjects.Container) {
      const nested = findNestedByName(object.list, name);
      if (nested) {
        return nested;
      }
    }
  }
  return null;
}

export class RaceMobileControlsManager {
  private readonly syncThrottle = new RefreshThrottle(SYNC_INTERVAL_MS);
  private readonly pointerQuery =
    globalThis.matchMedia?.('(pointer: coarse), (any-pointer: coarse)') ?? null;
  private readonly root: HTMLElement;
  private readonly helpButton: HTMLButtonElement;
  private readonly runButton: HTMLButtonElement;
  private readonly jumpButton: HTMLButtonElement;
  private readonly trickButton: HTMLButtonElement;
  private readonly trickHint: HTMLSpanElement;
  private readonly hint: HTMLParagraphElement;
  private readonly snack: HTMLSpanElement;
  private surfControls: boolean | null = false;
  private finalStage: 'gallop' | 'surf' | 'kart' | null = null;
  private readonly leaveButton: HTMLButtonElement;
  private readonly pauseButton: HTMLButtonElement;
  private readonly resumeButton: HTMLButtonElement;
  private readonly restartButton: HTMLButtonElement;
  private readonly shell: HTMLElement;
  private runHeld = false;
  private jumpHeld = false;
  private runHeldTarget: Phaser.GameObjects.GameObject | null = null;
  private jumpHeldTarget: Phaser.GameObjects.GameObject | null = null;
  private pausedRaceScene: Phaser.Scene | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.shell = document.querySelector<HTMLElement>('#game-shell') ?? document.body;

    this.root = document.createElement('section');
    this.root.className = 'race-mobile-controls';
    this.root.dataset.raceMobileControls = 'true';
    this.root.setAttribute('aria-label', 'Race controls');
    this.root.hidden = true;

    const copy = document.createElement('div');
    copy.className = 'race-mobile-copy';
    const heading = document.createElement('h2');
    heading.textContent = 'Race controls';
    this.snack = document.createElement('span');
    this.snack.className = 'race-mobile-snack';
    this.snack.hidden = true;
    heading.append(this.snack);
    this.hint = document.createElement('p');
    this.hint.textContent = 'Hold RUN to race. Tap JUMP to clear obstacles.';
    copy.append(heading, this.hint);

    const controls = document.createElement('div');
    controls.className = 'race-mobile-control-grid';

    this.runButton = document.createElement('button');
    this.runButton.type = 'button';
    this.runButton.className = 'race-mobile-button race-mobile-run';
    this.runButton.dataset.raceAction = 'run';
    this.runButton.innerHTML = '<strong>RUN</strong><span>Hold to run</span>';
    this.runButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.pressRun();
    });
    for (const eventName of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      this.runButton.addEventListener(eventName, () => this.releaseRun());
    }

    this.jumpButton = document.createElement('button');
    this.jumpButton.type = 'button';
    this.jumpButton.className = 'race-mobile-button race-mobile-jump';
    this.jumpButton.dataset.raceAction = 'jump';
    this.jumpButton.innerHTML = '<strong>JUMP</strong><span>Clear the obstacle</span>';
    this.jumpButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.pressJump();
    });
    for (const eventName of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      this.jumpButton.addEventListener(eventName, () => this.releaseJump());
    }

    this.trickButton = document.createElement('button');
    this.trickButton.type = 'button';
    this.trickButton.className = 'race-mobile-button race-mobile-trick';
    this.trickButton.dataset.raceAction = 'trick';
    this.trickButton.hidden = true;
    const trickLabel = document.createElement('strong');
    trickLabel.textContent = 'TRICK';
    this.trickHint = document.createElement('span');
    this.trickHint.textContent = 'Jump first';
    this.trickButton.append(trickLabel, this.trickHint);
    this.trickButton.addEventListener('click', (event) => {
      if (event.detail !== 0) return;
      this.pressTrick();
      this.finalScene(this.currentRaceScene())
        ?.children.getByName('grand-final-control:trick')
        ?.emit('pointerup');
    });
    this.trickButton.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      this.pressTrick();
    });
    for (const event of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      this.trickButton.addEventListener(event, () => {
        this.finalScene(this.currentRaceScene())
          ?.children.getByName('grand-final-control:trick')
          ?.emit('pointerup');
      });
    }

    this.helpButton = document.createElement('button');
    this.helpButton.type = 'button';
    this.helpButton.className = 'race-mobile-button race-mobile-help';
    this.helpButton.dataset.raceAction = 'help';
    this.helpButton.textContent = 'Race help';
    this.helpButton.addEventListener('click', () => this.toggleHelp());

    this.leaveButton = document.createElement('button');
    this.leaveButton.type = 'button';
    this.leaveButton.className = 'race-mobile-button race-mobile-leave';
    this.leaveButton.dataset.raceAction = 'leave';
    this.leaveButton.textContent = '← Leave race';
    this.leaveButton.addEventListener('click', () => this.leaveRace());

    this.pauseButton = document.createElement('button');
    this.pauseButton.type = 'button';
    this.pauseButton.className = 'race-mobile-button race-mobile-pause';
    this.pauseButton.dataset.raceAction = 'pause';
    this.pauseButton.textContent = 'Ⅱ Pause';
    this.pauseButton.addEventListener('click', () => this.pauseRace());

    this.resumeButton = document.createElement('button');
    this.resumeButton.type = 'button';
    this.resumeButton.className = 'race-mobile-button race-mobile-resume';
    this.resumeButton.dataset.raceAction = 'resume';
    this.resumeButton.textContent = '▶ Resume';
    this.resumeButton.addEventListener('click', () => this.resumeRace());

    this.restartButton = document.createElement('button');
    this.restartButton.type = 'button';
    this.restartButton.className = 'race-mobile-button race-mobile-restart';
    this.restartButton.dataset.raceAction = 'restart';
    this.restartButton.textContent = '↻ Restart race';
    this.restartButton.hidden = true;
    this.restartButton.addEventListener('click', () => {
      const final = this.finalScene(this.currentRaceScene());
      if (!final) return;
      this.releaseHeldControls();
      final.restartRace();
      this.sync();
    });

    controls.append(
      this.runButton,
      this.jumpButton,
      this.trickButton,
      this.helpButton,
      this.leaveButton,
      this.pauseButton,
      this.resumeButton,
      this.restartButton,
    );
    this.root.append(copy, controls);
    this.shell.append(this.root);

    globalThis.addEventListener('blur', this.releaseHeldControls);
    globalThis.addEventListener('pagehide', this.releaseHeldControls);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.releaseHeldControls();
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      globalThis.removeEventListener('blur', this.releaseHeldControls);
      globalThis.removeEventListener('pagehide', this.releaseHeldControls);
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.shell.classList.remove('race-mobile-controls-active');
      this.shell.style.removeProperty('--final-header-space');
      this.root.remove();
    });
    this.pointerQuery?.addEventListener('change', () => this.sync());
  }

  private readonly releaseHeldControls = (): void => {
    this.releaseRun();
    this.releaseJump();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.releaseHeldControls();
    }
  };

  private update(): void {
    if (!this.syncThrottle.shouldRun(this.game.loop.time)) {
      return;
    }
    this.sync();
  }

  private sync(): void {
    const scene = this.activeRaceScene() ?? this.pausedRaceScene;
    const final = this.finalScene(scene);
    const inCeremony =
      scene?.data.get(RACE_CUP_VICTORY_ACTIVE) === true ||
      final?.mobileControlState().finished === true;
    const active = Boolean(scene && !inCeremony && browserHasRaceTouchCapability());
    const tabletMode = active && browserUsesLandscapeTabletPresentation();

    const results = scene?.data.get(RACE_RESULTS_ACTIVE) === true;
    this.root.hidden = !active || results;
    const snackPlate = scene?.children.getByName('race-hud-snack-plate');
    const snackLabel =
      snackPlate instanceof Phaser.GameObjects.Container
        ? findNestedByName(snackPlate.list, 'race-hud-snack-boost')
        : null;
    // Canvas HUD gets very small on portrait phones. Mirror the same live indicator
    // in readable CSS-sized text, never another expiry clock.
    const snackVisible =
      active &&
      !results &&
      !this.pausedRaceScene &&
      !final?.mobileControlState().paused &&
      snackPlate instanceof Phaser.GameObjects.Container &&
      snackPlate.visible &&
      snackLabel instanceof Phaser.GameObjects.Text;
    this.snack.hidden = !snackVisible;
    if (snackVisible && this.snack.textContent !== snackLabel.text.replace('\n', ' · ')) {
      this.snack.textContent = snackLabel.text.replace('\n', ' · ');
    }
    this.root.classList.toggle('is-landscape-tablet', tabletMode);
    this.root.classList.toggle(
      'is-paused',
      Boolean(this.pausedRaceScene) || final?.mobileControlState().paused === true,
    );
    this.root.classList.toggle('is-grand-final', Boolean(final));
    this.restartButton.hidden = !final?.mobileControlState().paused;
    if (active && scene) {
      const back =
        final?.mobileControlState().backLabel ??
        scene.children.getByName('race-canvas-back')?.getData('backLabel');
      if (back && this.leaveButton.textContent !== back) this.leaveButton.textContent = back;
    }
    this.shell.classList.toggle('race-mobile-controls-active', active && !tabletMode && !results);
    this.syncTabletBounds(tabletMode);
    if (
      this.shell.style.getPropertyValue('--final-header-space') &&
      (!final || !active || tabletMode)
    ) {
      this.shell.style.removeProperty('--final-header-space');
    }
    if (active && (final || tabletMode)) {
      const controls = this.shell.querySelector<HTMLElement>('.global-game-controls');
      const origin = tabletMode ? this.game.canvas : this.shell;
      const clearance = raceHudClearance(
        origin.getBoundingClientRect().top,
        controls?.getBoundingClientRect().bottom,
      );
      if (tabletMode) {
        this.root.style.setProperty('--race-pause-clearance', `${clearance}px`);
      } else {
        this.shell.style.setProperty('--final-header-space', `${clearance}px`);
      }
    }

    if (!scene) {
      this.releaseHeldControls();
      if (this.finalStage !== null) this.surfControls = null;
      this.finalStage = null;
      return;
    }

    this.setCanvasControlsEnabled(scene, !active && !inCeremony && !results);
    if (active) {
      if (final) this.syncGrandFinal(final);
      else {
        if (this.finalStage !== null) {
          this.finalStage = null;
          this.surfControls = null;
        }
        this.syncSurfControls(scene);
        this.syncHelpLabel(scene);
      }
    } else {
      this.releaseHeldControls();
    }
  }

  private syncTabletBounds(tabletMode: boolean): void {
    if (!tabletMode) {
      for (const property of ['left', 'top', 'width', 'height']) {
        this.root.style.removeProperty(property);
      }
      return;
    }
    const bounds = this.game.canvas.getBoundingClientRect();
    this.root.style.left = `${bounds.left}px`;
    this.root.style.top = `${bounds.top}px`;
    this.root.style.width = `${bounds.width}px`;
    this.root.style.height = `${bounds.height}px`;
  }

  private activeRaceScene(): Phaser.Scene | null {
    // A deferred scene shares the key while its code loads, before any
    // controls exist. Never let Pause capture that temporary scene.
    const race = this.game.scene
      .getScenes(true)
      .find((scene) => RACE_SCENE_KEYS.has(scene.scene.key));
    return race && this.runTarget(race) ? race : null;
  }

  private finalScene(scene: Phaser.Scene | null): GrandFinalRaceScene | null {
    return scene?.scene.key === 'GrandFinalRaceScene' ? (scene as GrandFinalRaceScene) : null;
  }

  private syncGrandFinal(scene: GrandFinalRaceScene): void {
    const state = scene.mobileControlState();
    if (this.finalStage !== state.stage) {
      if (this.finalStage === 'kart' || state.stage === 'kart') this.releaseHeldControls();
      this.finalStage = state.stage;
      this.root.classList.toggle('is-surf', state.stage !== 'kart');
      this.trickButton.hidden = state.stage === 'kart';
      this.runButton.innerHTML =
        state.stage === 'kart'
          ? '<strong>LEFT</strong><span>Steer left</span>'
          : state.stage === 'surf'
            ? '<strong>SURF</strong><span>Hold to surf</span>'
            : '<strong>RUN</strong><span>Hold to run</span>';
      this.jumpButton.innerHTML =
        state.stage === 'kart'
          ? '<strong>RIGHT</strong><span>Steer right</span>'
          : state.stage === 'surf'
            ? '<strong>JUMP</strong><span>Catch some air</span>'
            : '<strong>JUMP</strong><span>Clear the obstacle</span>';
      const title = this.trickButton.querySelector('strong');
      if (title) title.textContent = state.stage === 'surf' ? 'TRICK' : 'DUCK';
    }
    if (this.hint.textContent !== state.instruction) this.hint.textContent = state.instruction;
    const hint =
      state.stage === 'surf'
        ? `${state.trickReady ? 'Trick ready' : 'Jump first'} · ${state.tricks}`
        : 'Hold under low arches';
    if (this.trickHint.textContent !== hint) this.trickHint.textContent = hint;
    this.trickButton.classList.toggle('is-ready', state.stage === 'surf' && state.trickReady);
    this.resumeButton.textContent = state.saveFailed ? 'Retry save' : '▶ Resume';
  }

  private currentRaceScene(): Phaser.Scene | null {
    const scene = this.activeRaceScene() ?? this.pausedRaceScene;
    return scene?.data.get(RACE_CUP_VICTORY_ACTIVE) === true ||
      this.finalScene(scene)?.mobileControlState().finished
      ? null
      : scene;
  }

  private setCanvasControlsEnabled(scene: Phaser.Scene, enabled: boolean): void {
    const final = this.finalScene(scene);
    if (final) {
      final.setMobileControlsActive(!enabled);
      return;
    }
    setRaceDeck(scene, enabled);
  }

  private syncSurfControls(scene: Phaser.Scene): void {
    const surf = Boolean(scene.children.getByName('surf-trick-target'));
    if (surf !== this.surfControls) {
      const title = this.trickButton.querySelector('strong');
      if (title) title.textContent = 'TRICK';
      this.resumeButton.textContent = '▶ Resume';
      this.surfControls = surf;
      this.root.classList.toggle('is-surf', surf);
      this.trickButton.hidden = !surf;
      this.runButton.innerHTML = surf
        ? '<strong>SURF</strong><span>Hold to surf</span>'
        : '<strong>RUN</strong><span>Hold to run</span>';
      this.jumpButton.innerHTML = surf
        ? '<strong>JUMP</strong><span>Catch some air</span>'
        : '<strong>JUMP</strong><span>Clear the obstacle</span>';
      this.hint.textContent = surf
        ? 'Hold SURF to ride. Tap JUMP, then tap TRICK in the air.'
        : 'Hold RUN to race. Tap JUMP to clear obstacles.';
    }
    if (surf) {
      const hint = scene.children.getByName('surf-trick-ready');
      const count = scene.children.getByName('surf-trick-count');
      const status = hint instanceof Phaser.GameObjects.Text ? hint.text : 'Jump first';
      const landed = count instanceof Phaser.GameObjects.Text ? count.text : 'Tricks: 0';
      const text = `${status} · ${landed.replace('Tricks: ', '')}`;
      if (this.trickHint.textContent !== text) this.trickHint.textContent = text;
      this.trickButton.classList.toggle('is-ready', status === 'Trick ready');
    }
  }

  private pressTrick(): void {
    if (this.pausedRaceScene) return;
    const scene = this.currentRaceScene();
    const final = this.finalScene(scene);
    if (final?.mobileControlState().paused) return;
    const target = scene?.children.getByName(
      final ? 'grand-final-control:trick' : 'surf-trick-target',
    );
    if (!target) return;
    void getVerticalSliceAudio().unlock();
    target.emit('pointerdown');
  }

  private syncHelpLabel(scene: Phaser.Scene): void {
    const label = findNestedByName(scene.children.list, 'race-assistance-toggle-label');
    const on = label instanceof Phaser.GameObjects.Text && label.text === 'ON';
    const text = on ? 'Race help: Extra help' : 'Race help: Standard';
    if (this.helpButton.textContent === text) return;
    this.helpButton.textContent = text;
    this.helpButton.setAttribute('aria-pressed', String(on));
    this.helpButton.title = this.surfControls
      ? 'Ride a little faster'
      : 'Run faster and clear jumps more easily';
  }

  private runTarget(scene: Phaser.Scene): Phaser.GameObjects.GameObject | null {
    return scene.children.getByName(
      this.finalScene(scene) ? 'grand-final-control:left' : RUN_TOUCH_ZONE_NAME,
    );
  }

  private jumpTarget(scene: Phaser.Scene): Phaser.GameObjects.GameObject | null {
    return scene.children.getByName(
      this.finalScene(scene) ? 'grand-final-control:right' : RACE_JUMP_TARGET,
    );
  }

  private pressRun(): void {
    if (this.runHeld || this.pausedRaceScene) {
      return;
    }
    const scene = this.currentRaceScene();
    const target = scene ? this.runTarget(scene) : null;
    if (!target) {
      return;
    }

    this.runHeld = true;
    this.runHeldTarget = target;
    this.runButton.classList.add('is-active');
    target.once(Phaser.GameObjects.Events.DESTROY, this.releaseRun);
    void getVerticalSliceAudio().unlock();
    target.emit('pointerdown');
  }

  private readonly releaseRun = (): void => {
    const target = this.runHeldTarget;
    if (!target) {
      return;
    }
    this.runHeld = false;
    this.runHeldTarget = null;
    this.runButton.classList.remove('is-active');
    target.off(Phaser.GameObjects.Events.DESTROY, this.releaseRun);
    target.emit('pointerup');
  };

  private pressJump(): void {
    if (this.jumpHeld || this.pausedRaceScene) {
      return;
    }
    const scene = this.currentRaceScene();
    const target = scene ? this.jumpTarget(scene) : null;
    if (!target) {
      return;
    }

    this.jumpHeld = true;
    this.jumpHeldTarget = target;
    this.jumpButton.classList.add('is-active');
    target.once(Phaser.GameObjects.Events.DESTROY, this.releaseJump);
    void getVerticalSliceAudio().unlock();
    target.emit('pointerdown');
  }

  private readonly releaseJump = (): void => {
    const target = this.jumpHeldTarget;
    if (!target) {
      return;
    }
    this.jumpHeld = false;
    this.jumpHeldTarget = null;
    this.jumpButton.classList.remove('is-active');
    target.off(Phaser.GameObjects.Events.DESTROY, this.releaseJump);
    target.emit('pointerup');
  };

  private toggleHelp(): void {
    const scene = this.currentRaceScene();
    if (!scene) {
      return;
    }
    const target = scene.children.getByName('race-assistance-toggle');
    if (!target) {
      return;
    }
    void getVerticalSliceAudio().unlock();
    target.emit('pointerdown');
    this.syncHelpLabel(scene);
  }

  private pauseRace(): void {
    const scene = this.currentRaceScene();
    const final = this.finalScene(scene);
    if (final) {
      this.releaseHeldControls();
      final.toggleMobilePause();
      this.sync();
      return;
    }
    if (!scene || this.pausedRaceScene || !browserUsesLandscapeTabletPresentation()) {
      return;
    }
    this.releaseHeldControls();
    this.pausedRaceScene = scene;
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.pausedRaceScene !== scene) {
        return;
      }
      this.pausedRaceScene = null;
      this.sync();
    });
    scene.scene.pause();
    this.sync();
  }

  private resumeRace(): void {
    const final = this.finalScene(this.activeRaceScene());
    if (final) {
      final.toggleMobilePause();
      this.sync();
      return;
    }
    const scene = this.pausedRaceScene;
    if (!scene) {
      return;
    }
    if (scene.scene.isPaused()) {
      scene.scene.resume();
    }
    this.pausedRaceScene = null;
    this.sync();
  }

  private leaveRace(): void {
    const scene = this.currentRaceScene();
    if (!scene) {
      return;
    }
    this.releaseHeldControls();
    if (scene.scene.isPaused()) {
      scene.scene.resume();
    }
    this.pausedRaceScene = null;
    // The old canvas Exit object was retired; call the scene's canonical exit
    // route so mobile Leave uses the same checkpoint/return logic as keyboard exit.
    void getVerticalSliceAudio().unlock();
    (scene as RaceScene | NovaTutorialRaceScene | GrandFinalRaceScene).exitRace();
  }
}

let manager: RaceMobileControlsManager | null = null;

export function getRaceMobileControlsManager(game: Phaser.Game): RaceMobileControlsManager {
  manager ??= new RaceMobileControlsManager(game);
  return manager;
}
