import Phaser from 'phaser';
import { isInteractionModalActive, setInteractionModalActive } from './InteractionModalState';

const activeTransitions = new WeakSet<Phaser.Game>();

export function isWorldDoorTransitionActive(scene: Phaser.Scene): boolean {
  return activeTransitions.has(scene.game);
}

/** A committed physical transition owns its source until the next scene is ready.
 * A ready synchronous destination need not render even one loading frame; a cold
 * lazy scene or slow asset preload keeps the same overlay across source shutdown.
 * Denied interactions never call this; rejected work or a callback that elects
 * not to change scenes releases the overlay and input without an artificial delay.
 */
export function runWorldDoorTransition(
  scene: Phaser.Scene,
  destination: string,
  activate: () => unknown,
): void {
  const game = scene.game;
  if (activeTransitions.has(game)) return;
  activeTransitions.add(game);
  const hadModal = isInteractionModalActive(scene);
  if (!hadModal) setInteractionModalActive(scene, true);
  const player = scene.children.getByName(
    'world-player-unicorn',
  ) as Phaser.Physics.Arcade.Sprite | null;
  player?.setVelocity(0, 0);
  const keyboard = scene.input.keyboard;
  const keyboardEnabled = keyboard?.enabled;
  if (keyboard) keyboard.enabled = false;
  const restoreKeyboard = () => {
    if (keyboard && keyboardEnabled !== undefined) keyboard.enabled = keyboardEnabled;
  };

  const overlay = document.createElement('div');
  overlay.className = 'world-door-transition';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  const message = document.createElement('span');
  message.textContent = `Travelling to ${destination}…`;
  overlay.append(message);
  game.canvas.parentElement?.append(overlay);

  let departed = false;
  let operationFinished = false;
  let completedFrames = 0;
  const onShutdown = () => {
    departed = true;
    restoreKeyboard();
  };
  const finish = () => {
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
    game.events.off(Phaser.Core.Events.POST_STEP, check);
    game.events.off(Phaser.Core.Events.DESTROY, finish);
    if (!departed) restoreKeyboard();
    if (!hadModal) setInteractionModalActive(scene, false);
    overlay.remove();
    activeTransitions.delete(game);
  };
  const check = () => {
    if (departed) {
      // Includes a restart of the same scene key; RUNNING is reached after preload/create.
      const readyWorld = game.scene
        .getScenes(true)
        .some(
          (current) =>
            current.sys.settings.status === Phaser.Scenes.RUNNING &&
            (!!current.children.getByName('world-player-unicorn') ||
              current.scene.key === 'TitleScene'),
        );
      if (readyWorld) finish();
    } else if (operationFinished && ++completedFrames >= 2) {
      // Scene starts are queued by Phaser. Give the queue a step, not a fixed loading delay.
      finish();
    }
  };
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, onShutdown);
  game.events.on(Phaser.Core.Events.POST_STEP, check);
  game.events.once(Phaser.Core.Events.DESTROY, finish);
  try {
    Promise.resolve(activate()).then(
      () => {
        operationFinished = true;
      },
      (error: unknown) => {
        console.warn('World door could not open', error);
        finish();
      },
    );
  } catch (error) {
    finish();
    throw error;
  }
}
